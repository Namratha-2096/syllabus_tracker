import mongoose from 'mongoose';

const userSchema = new mongoose.Schema({
  name: { type: String, required: true },
  email: { type: String, required: true, unique: true },
  googleId: { type: String }, // For OAuth later
  avatar: { type: String },
  subjectsJoined: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Subject' }],
  personalSubjects: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Subject' }]
}, { timestamps: true });

export default mongoose.model('User', userSchema);
