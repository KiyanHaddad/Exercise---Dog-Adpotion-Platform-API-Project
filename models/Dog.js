import mongoose from 'mongoose';

const dogSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true },
  description: { type: String, trim: true, default: '' },
  status: { type: String, enum: ['available', 'adopted'], default: 'available', index: true },
  owner: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  adoptedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null, index: true },
  thankYouMessage: { type: String, default: null },
}, { timestamps: true });

export const Dog = mongoose.model('Dog', dogSchema);
