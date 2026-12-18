import mongoose from 'mongoose';

export const EVENT_FORMATS = ['Workshop', 'Competition'];
export const EVENT_STATUSES = ['draft', 'published'];

const eventSchema = new mongoose.Schema(
  {
    code: {
      type: String,
      required: true,
      unique: true,
      immutable: true,
    },
    title: {
      type: String,
      required: true,
      trim: true,
    },
    description: {
      type: String,
      required: true,
      trim: true,
    },
    format: {
      type: String,
      enum: EVENT_FORMATS,
      required: true,
    },
    capacity: {
      type: Number,
      required: true,
      min: 1,
      max: 22,
    },
    entryFee: {
      type: Number,
      required: true,
      min: 0,
      max: 4500,
    },
    openingTime: {
      type: Date,
      required: true,
    },
    closingTime: {
      type: Date,
      required: true,
    },
    status: {
      type: String,
      enum: EVENT_STATUSES,
      default: 'draft',
      index: true,
    },
    organizer: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
  },
  {
    timestamps: true,
  }
);

export const Event = mongoose.model('Event', eventSchema);
