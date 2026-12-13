import mongoose from 'mongoose';

const { Schema } = mongoose;

const projectSchema = new Schema(
  {
    userId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    name: {
      type: String,
      required: true,
      trim: true,
      minlength: 1,
      maxlength: 100,
    },
    originalImageId: {
      type: Schema.Types.ObjectId,
      ref: 'Image',
      required: true,
    },
    activeVersionId: {
      type: Schema.Types.ObjectId,
      ref: 'ImageVersion',
      required: true,
    },
    versionCount: {
      type: Number,
      default: 1,
      min: 1,
    },
    status: {
      type: String,
      enum: ['active', 'deleted'],
      default: 'active',
    },
    deletedAt: {
      type: Date,
      default: null,
    },
    purgeAfter: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
    collection: 'projects',
  }
);

projectSchema.index({ userId: 1, status: 1, updatedAt: -1 });
projectSchema.index({ userId: 1, name: 1 });

const Project = mongoose.model('Project', projectSchema);

export default Project;
