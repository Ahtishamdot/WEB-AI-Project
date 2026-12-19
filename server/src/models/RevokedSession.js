import mongoose from 'mongoose';

// Store only a digest of a signed-out token until its natural expiration.
const schema = new mongoose.Schema({
  _id: String,
  expiresAt: { type: Date, required: true, index: { expireAfterSeconds: 0 } }
}, { versionKey: false });
export const RevokedSession = mongoose.model('RevokedSession', schema);
