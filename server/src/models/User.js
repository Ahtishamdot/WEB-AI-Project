import mongoose from 'mongoose';

export const USER_ROLES = ['participant', 'organizer', 'judge', 'admin'];
export const ACADEMIC_DIVISIONS = ['A', 'B', 'C'];

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
    },
    email: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      lowercase: true,
    },
    passwordHash: {
      type: String,
      required: true,
    },
    role: {
      type: String,
      enum: USER_ROLES,
      required: true,
      index: true,
    },
    university: {
      type: String,
      trim: true,
      default: '',
    },
    academicDivision: {
      type: String,
      enum: ACADEMIC_DIVISIONS,
      required: function isParticipant() {
        return this.role === 'participant';
      },
    },
  },
  {
    timestamps: true,
  }
);

userSchema.methods.toPublicProfile = function toPublicProfile() {
  const base = {
    id: String(this._id),
    name: this.name,
    email: this.email,
    role: this.role,
    createdAt: this.createdAt,
  };
  if (this.role === 'participant') {
    base.university = this.university;
    base.academicDivision = this.academicDivision;
  } else if (this.university) {
    base.university = this.university;
  }
  return base;
};

export const User = mongoose.model('User', userSchema);
