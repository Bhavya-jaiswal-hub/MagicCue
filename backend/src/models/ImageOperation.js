import mongoose from 'mongoose';

const { Schema } = mongoose;

const imageOperationSchema = new Schema(
  {
    userId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    projectId: {
      type: Schema.Types.ObjectId,
      ref: 'Project',
      required: true,
    },
    sourceVersionId: {
      type: Schema.Types.ObjectId,
      ref: 'ImageVersion',
      required: true,
    },
    resultVersionId: {
      type: Schema.Types.ObjectId,
      ref: 'ImageVersion',
      default: null,
    },
    operationType: {
      type: String,
      enum: ['remove_bg', 'resize', 'compress', 'filter', 'convert'],
      required: true,
    },
    provider: {
      type: String,
      enum: ['clearbackdrop', 'cloudinary'],
      required: true,
    },
    parameters: {
      type: Schema.Types.Mixed,
      default: {},
    },
    status: {
      type: String,
      enum: ['pending', 'processing', 'completed', 'failed'],
      required: true,
    },
    creditsCharged: {
      type: Number,
      default: 0,
      min: 0,
    },
    processingTimeMs: {
      type: Number,
      default: null,
    },
    errorCode: {
      type: String,
      default: null,
    },
    errorMessage: {
      type: String,
      default: null,
    },
  },
  {
    timestamps: true,
    collection: 'image_operations',
  }
);

imageOperationSchema.index({ userId: 1, createdAt: -1 });
imageOperationSchema.index({ projectId: 1, createdAt: -1 });
imageOperationSchema.index({ status: 1, createdAt: -1 });

const ImageOperation = mongoose.model('ImageOperation', imageOperationSchema);

export default ImageOperation;
