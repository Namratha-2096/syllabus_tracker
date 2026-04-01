import mongoose from 'mongoose';

const progressSchema = new mongoose.Schema({
  subjectId: { type: mongoose.Schema.Types.ObjectId, ref: 'Subject', required: true },
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  subtopicId: { type: mongoose.Schema.Types.ObjectId, required: true },
  status: { type: String, enum: ['done', 'in_progress', 'not_started'], default: 'not_started' }
}, { timestamps: true });

// Ensure one progress record per user per subtopic
progressSchema.index({ userId: 1, subtopicId: 1 }, { unique: true });

export default mongoose.model('Progress', progressSchema);
