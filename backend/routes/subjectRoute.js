import express from 'express';
import mongoose from 'mongoose';
import Subject from '../models/Subject.js';
import User from '../models/User.js';
import { protect } from '../middleware/authMiddleware.js';
import { broadcastSubjectUpdate } from '../socket.js';

const router = express.Router();

// @route   GET /api/subjects
// @desc    Get user's subjects (personal & joined)
// @access  Private
router.get('/', protect, async (req, res) => {
  try {
    const subjects = await Subject.find({
      $or: [
        { createdBy: req.user._id },
        { members: req.user._id }
      ]
    }).populate('createdBy', 'name email');
    res.json(subjects);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server Error' });
  }
});

// @route   POST /api/subjects
// @desc    Create a new subject
// @access  Private
router.post('/', protect, async (req, res) => {
  const { name, isGroup, syllabus } = req.body;

  try {
    const inviteCode = isGroup ? Math.random().toString(36).substring(2, 8).toUpperCase() : undefined;

    const subject = new Subject({
      name,
      isGroup,
      inviteCode,
      createdBy: req.user._id,
      members: [req.user._id],
      syllabus: syllabus || []
    });

    const createdSubject = await subject.save();

    // Add to user's personal subjects list
    await User.findByIdAndUpdate(req.user._id, {
      $push: { personalSubjects: createdSubject._id }
    });

    res.status(201).json(createdSubject);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server Error' });
  }
});

// @route   GET /api/subjects/explore
// @desc    Explore public/group subjects
// @access  Private
router.get('/explore', protect, async (req, res) => {
  try {
    const subjects = await Subject.find({
      isGroup: true,
      createdBy: { $ne: req.user._id },
      members: { $ne: req.user._id }
    }).populate('createdBy', 'name email');

    res.json(subjects);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server Error' });
  }
});

// @route   GET /api/subjects/:id
// @desc    Get single subject by ID
// @access  Private
router.get('/:id', protect, async (req, res) => {
  try {
    const subject = await Subject.findById(req.params.id)
      .populate('members', 'name email avatar')
      .populate('createdBy', 'name');

    if (subject) {
      res.json(subject);
    } else {
      res.status(404).json({ message: 'Subject not found' });
    }
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server Error' });
  }
});

// @route   POST /api/subjects/:id/join
// @desc    Join a group subject (by ID or invite code)
// @access  Private
router.post('/:id/join', protect, async (req, res) => {
  try {
    const identifier = req.params.id;

    // Allow joining by subject ID or invite code.
    let subject;
    if (mongoose.Types.ObjectId.isValid(identifier)) {
      subject = await Subject.findById(identifier);
    }

    if (!subject) {
      subject = await Subject.findOne({ inviteCode: identifier });
    }

    if (!subject) {
      return res.status(404).json({ message: 'Subject not found' });
    }

    if (!subject.isGroup) {
      return res.status(400).json({ message: 'This subject is private' });
    }

    // Check if user already joined
    if (subject.members.includes(req.user._id)) {
      return res.status(400).json({ message: 'Already a member' });
    }

    // Add user to subject members
    subject.members.push(req.user._id);
    await subject.save();

    // Add subject to user's joined list
    await User.findByIdAndUpdate(req.user._id, {
      $push: { subjectsJoined: subject._id }
    });

    broadcastSubjectUpdate(subject._id, 'memberJoined', {
      userId: req.user._id,
      name: req.user.name
    });

    res.json({ message: 'Successfully joined subject', subject });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server Error' });
  }
});

// @route   DELETE /api/subjects/:id/members/:memberId
// @desc    Remove a member from a group (admin only)
// @access  Private
router.delete('/:id/members/:memberId', protect, async (req, res) => {
  try {
    const subject = await Subject.findById(req.params.id);
    if (!subject) {
      return res.status(404).json({ message: 'Subject not found' });
    }

    if (subject.createdBy.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'Not authorized to remove members' });
    }

    const memberId = req.params.memberId;

    if (!subject.members.includes(memberId)) {
      return res.status(400).json({ message: 'Member not found' });
    }

    subject.members = subject.members.filter((m) => m.toString() !== memberId);
    await subject.save();

    // Remove from user's joined list (best effort)
    await User.findByIdAndUpdate(memberId, {
      $pull: { subjectsJoined: subject._id }
    });

    broadcastSubjectUpdate(subject._id, 'memberRemoved', { memberId });

    res.json({ message: 'Member removed', subject });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server Error' });
  }
});

// @route   PUT /api/subjects/:id/subtopic/:subtopicId/lock
// @desc    Lock/unlock a subtopic (admin only)
// @access  Private
router.put('/:id/subtopic/:subtopicId/lock', protect, async (req, res) => {
  const { locked } = req.body;

  try {
    const subject = await Subject.findById(req.params.id);
    if (!subject) {
      return res.status(404).json({ message: 'Subject not found' });
    }

    if (subject.createdBy.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'Not authorized' });
    }

    let updated = false;
    subject.syllabus.forEach((topic) => {
      topic.subtopics.forEach((sub) => {
        if (sub._id.toString() === req.params.subtopicId) {
          sub.locked = Boolean(locked);
          updated = true;
        }
      });
    });

    if (!updated) {
      return res.status(404).json({ message: 'Subtopic not found' });
    }

    await subject.save();
    broadcastSubjectUpdate(subject._id, 'subtopicLocked', {
      subtopicId: req.params.subtopicId,
      locked: Boolean(locked)
    });

    res.json({ message: 'Subtopic lock status updated', subject });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server Error' });
  }
});

// @route   POST /api/subjects/:id/subtopic/:subtopicId/notes
// @desc    Add a note to a subtopic
// @access  Private
router.post('/:id/subtopic/:subtopicId/notes', protect, async (req, res) => {
  const { text } = req.body;

  if (!text || !text.trim()) {
    return res.status(400).json({ message: 'Note text is required' });
  }

  try {
    const subject = await Subject.findById(req.params.id);
    if (!subject) {
      return res.status(404).json({ message: 'Subject not found' });
    }

    const isMember = subject.members.some((m) => m.toString() === req.user._id.toString());
    if (!isMember) {
      return res.status(403).json({ message: 'Not a member of this subject' });
    }

    let added = false;
    subject.syllabus.forEach((topic) => {
      topic.subtopics.forEach((sub) => {
        if (sub._id.toString() === req.params.subtopicId) {
          sub.notes.push({
            userId: req.user._id,
            userName: req.user.name,
            userAvatar: req.user.avatar,
            text
          });
          added = true;
        }
      });
    });

    if (!added) {
      return res.status(404).json({ message: 'Subtopic not found' });
    }

    await subject.save();
    broadcastSubjectUpdate(subject._id, 'subtopicNoteAdded', {
      subtopicId: req.params.subtopicId,
      userId: req.user._id,
      text
    });

    res.json({ message: 'Note added', subject });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server Error' });
  }
});

// @route   PUT /api/subjects/:id
// @desc    Update subject (name, syllabus) by creator
// @access  Private
router.put('/:id', protect, async (req, res) => {
  const { name, syllabus } = req.body;

  try {
    const subject = await Subject.findById(req.params.id);

    if (!subject) {
      return res.status(404).json({ message: 'Subject not found' });
    }

    if (subject.createdBy.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'Not authorized to edit this subject' });
    }

    if (name) subject.name = name;
    if (syllabus) subject.syllabus = syllabus;

    const updatedSubject = await subject.save();
    res.json(updatedSubject);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server Error' });
  }
});

export default router;
