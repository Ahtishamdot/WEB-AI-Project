import mongoose from 'mongoose';

export const PROFILE_ID = 'P08';

const festivalSchema = new mongoose.Schema(
  {
    key: {
      type: String,
      default: 'default',
      unique: true,
    },
    profileId: {
      type: String,
      default: PROFILE_ID,
      immutable: true,
    },
    title: {
      type: String,
      required: true,
      trim: true,
    },
    firstDate: {
      type: String,
      required: true,
    },
    clock: {
      type: Date,
      required: true,
    },
    registrationRevision: { type: Number, default: 0 },
    datesLocked: {
      type: Boolean,
      default: false,
    },
  },
  {
    timestamps: true,
  }
);

export const Festival = mongoose.model('Festival', festivalSchema);
