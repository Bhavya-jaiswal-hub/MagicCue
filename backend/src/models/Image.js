import mongoose from 'mongoose';

const { Schema } = mongoose;

const imageSchema = new Schema(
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
    cloudinaryPublicId: {
      type: String,
      required: true,
      unique: true,
      trim: true,
    },
    cloudinaryUrl: {
      type: String,
      required: true,
      trim: true,
    },
    originalFilename: {
      type: String,
      required: true,
      trim: true,
    },
    mimeType: {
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
    isOriginal: {
      type: Boolean,
      default: true,
      immutable: true,
    },
  },
  {
    timestamps: { createdAt: true, updatedAt: false },
    collection: 'images',
  }
);

imageSchema.index({ projectId: 1 }, { unique: true });
imageSchema.index({ userId: 1 });

const Image = mongoose.model('Image', imageSchema);

export default Image;
