import mongoose from 'mongoose';

const subtopicSchema = new mongoose.Schema({
  title: { type: String, required: true },
  locked: { type: Boolean, default: false },
  notes: [
    {
      userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
      userName: { type: String, required: true },
      userAvatar: { type: String },
      text: { type: String, required: true },
      createdAt: { type: Date, default: Date.now }
    }
  ]
});

const topicSchema = new mongoose.Schema({
  title: { type: String, required: true },
  subtopics: [subtopicSchema]
});

const subjectSchema = new mongoose.Schema({
  name: { type: String, required: true },
  isGroup: { type: Boolean, default: false },
  inviteCode: { type: String, sparse: true, unique: true },
  members: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  syllabus: [topicSchema]
}, { timestamps: true });

export default mongoose.model('Subject', subjectSchema);
