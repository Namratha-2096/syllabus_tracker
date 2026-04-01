import express from 'express';
import Progress from '../models/Progress.js';
import { protect } from '../middleware/authMiddleware.js';
import { broadcastSubjectUpdate } from '../socket.js';

const router = express.Router({ mergeParams: true });

// @route   GET /api/subjects/:subjectId/progress
// @desc    Get all progress records for a subject
// @access  Private
router.get('/', protect, async (req, res) => {
  try {
    const progress = await Progress.find({ subjectId: req.params.subjectId })
      .populate('userId', 'name avatar');
    
    res.json(progress);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server Error' });
  }
});

// @route   PUT /api/subjects/:subjectId/progress
// @desc    Update progress for a specific subtopic
// @access  Private
router.put('/', protect, async (req, res) => {
  const { subtopicId, status } = req.body;

  try {
    const progress = await Progress.findOneAndUpdate(
      { 
        subjectId: req.params.subjectId, 
        userId: req.user._id, 
        subtopicId 
      },
      { 
        status, 
        updatedAt: Date.now() 
      },
      { returnDocument: 'after', upsert: true }
    );

    // Broadcast update to connected clients
    broadcastSubjectUpdate(req.params.subjectId, 'progressUpdated', {
      subtopicId,
      userId: req.user._id,
      status
    });

    res.json(progress);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server Error' });
  }
});

export default router;
