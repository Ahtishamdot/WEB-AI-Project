import mongoose from 'mongoose';

// Separate persistent records retain historical snapshots even after roster changes.
const record = fields => new mongoose.Schema(fields, { versionKey: false });
const base = { eventCode: { type: String, index: true, required: true } };
export const Team = mongoose.model('Team', record({
  ...base, name: String, captain: String, members: [String], locked: { type: Boolean, default: false }
}));
export const Invitation = mongoose.model('Invitation', record({
  ...base, teamId: String, teamName: String, sender: String, recipient: String,
  time: Date, outcome: String, resolvedAt: Date
}));
export const Entry = mongoose.model('Entry', record({
  ...base, teamId: String, teamName: String, captain: String,
  roster: [String], rosterNames: [String], division: String, order: Number,
  submittedAt: Date, confirmedAt: Date, status: String, resolvedAt: Date, reason: String
}));
export const Notice = mongoose.model('Notice', record({
  ...base, recipient: {type:String,index:true}, action: String, teamId: String,
  teamName: String, entryId: String, invitationId: String, time: Date, reason: String,
  read: {type:Boolean,default:false}
}));
