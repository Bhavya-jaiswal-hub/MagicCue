import mongoose from 'mongoose';

const { Schema } = mongoose;

const planSchema = new Schema(
  {
    code: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },
    name: {
      type: String,
      required: true,
      trim: true,
    },
    priceAmount: {
      type: Number,
      required: true,
      min: 0,
    },
    currency: {
      type: String,
      required: true,
      default: 'INR',
      uppercase: true,
      trim: true,
    },
    billingCycle: {
      type: String,
      enum: ['free', 'monthly', 'yearly'],
      required: true,
    },
    quotas: {
      monthlyAiCredits: {
        type: Number,
        required: true,
        min: 0,
      },
      monthlyStandardOps: {
        type: Number,
        required: true,
        min: 0,
      },
      maxUploadSizeBytes: {
        type: Number,
        required: true,
        min: 0,
      },
      maxProjects: {
        type: Number,
        required: true,
        min: 0,
      },
      maxStorageBytes: {
        type: Number,
        required: true,
        min: 0,
      },
    },
    features: {
      type: [String],
      default: [],
    },
    isActive: {
      type: Boolean,
      default: true,
    },
  },
  {
    timestamps: true,
    collection: 'plans',
  }
);

planSchema.index({ isActive: 1 });

const Plan = mongoose.model('Plan', planSchema);

export default Plan;
