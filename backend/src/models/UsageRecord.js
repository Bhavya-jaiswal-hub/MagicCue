import mongoose from 'mongoose';

const { Schema } = mongoose;

const usageRecordSchema = new Schema(
  {
    userId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    periodKey: {
      type: String,
      required: true,
      trim: true,
    },
    aiCreditsUsed: {
      type: Number,
      default: 0,
      min: 0,
    },
    aiCreditsLimit: {
      type: Number,
      required: true,
      min: 0,
    },
    standardOpsUsed: {
      type: Number,
      default: 0,
      min: 0,
    },
    standardOpsLimit: {
      type: Number,
      required: true,
      min: 0,
    },
    storageUsedBytes: {
      type: Number,
      default: 0,
      min: 0,
    },
    storageLimitBytes: {
      type: Number,
      required: true,
      min: 0,
    },
  },
  {
    timestamps: true,
    collection: 'usage_records',
  }
);

usageRecordSchema.index({ userId: 1, periodKey: 1 }, { unique: true });

const UsageRecord = mongoose.model('UsageRecord', usageRecordSchema);

export default UsageRecord;
