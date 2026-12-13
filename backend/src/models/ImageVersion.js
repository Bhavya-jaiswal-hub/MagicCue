import mongoose from 'mongoose';

const { Schema } = mongoose;

const imageVersionSchema = new Schema(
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
    parentVersionId: {
      type: Schema.Types.ObjectId,
      ref: 'ImageVersion',
      default: null,
    },
    operationId: {
      type: Schema.Types.ObjectId,
      ref: 'ImageOperation',
      default: null,
    },
    versionNumber: {
      type: Number,
      required: true,
      min: 1,
    },
    label: {
      type: String,
      required: true,
      trim: true,
    },
    isOriginal: {
      type: Boolean,
      default: false,
    },
    cloudinaryPublicId: {
      type: String,
      required: true,
      trim: true,
    },
    cloudinaryUrl: {
      type: String,
      required: true,
      trim: true,
    },
    format: {
      type: String,
      required: true,
      lowercase: true,
      trim: true,
    },
    width: {
      type: Number,
      required: true,
      min: 1,
    },
    height: {
      type: Number,
      required: true,
      min: 1,
    },
    fileSizeBytes: {
      type: Number,
      required: true,
      min: 0,
    },
  },
  {
    timestamps: { createdAt: true, updatedAt: false },
    collection: 'image_versions',
  }
);

imageVersionSchema.index({ projectId: 1, versionNumber: 1 }, { unique: true });
imageVersionSchema.index({ userId: 1 });

const ImageVersion = mongoose.model('ImageVersion', imageVersionSchema);

export default ImageVersion;
