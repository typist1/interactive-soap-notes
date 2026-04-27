import mongoose from 'mongoose';

export interface SigWeeklyOverrideStruct {
  sigMeetingId: string;
  sigName: string;
  weekStart: Date;
  newDate: Date;
  newStartTime: string;
  newEndTime: string;
}

const SigWeeklyOverrideSchema = new mongoose.Schema<SigWeeklyOverrideStruct>({
  sigMeetingId: { type: String, required: true },
  sigName: { type: String, required: true },
  weekStart: { type: Date, required: true },
  newDate: { type: Date, required: true },
  newStartTime: { type: String, required: true },
  newEndTime: { type: String, required: true }
});

SigWeeklyOverrideSchema.index({ sigMeetingId: 1, weekStart: 1 }, { unique: true });

export default (mongoose.models
  .SigWeeklyOverride as mongoose.Model<SigWeeklyOverrideStruct>) ||
  mongoose.model<SigWeeklyOverrideStruct>('SigWeeklyOverride', SigWeeklyOverrideSchema);
