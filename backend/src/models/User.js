import mongoose from 'mongoose';

const { Schema } = mongoose;

const userSchema = new Schema(
  {
    googleId: {
      type: String,
      required: true,
      unique: true,
      trim: true,
    },
    email: {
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
      minlength: 2,
      maxlength: 80,
    },
    avatarUrl: {
      type: String,
      default: null,
    },
    role: {
      type: String,
      enum: ['user', 'admin'],
      default: 'user',
      required: true,
    },
    status: {
      type: String,
      enum: ['active', 'suspended'],
      default: 'active',
      required: true,
    },
    preferences: {
      defaultCanvasBg: {
        type: String,
        enum: ['checker-dark', 'checker-light'],
        default: 'checker-dark',
      },
      defaultExportFormat: {
        type: String,
        enum: ['png', 'jpg', 'webp'],
        default: 'png',
      },
      autoSaveProjects: {
        type: Boolean,
        default: true,
      },
      preserveExif: {
        type: Boolean,
        default: false,
      },
    },
    lastLoginAt: {
      type: Date,
      default: Date.now,
    },
  },
  {
    timestamps: true,
    collection: 'users',
  }
);

userSchema.index({ role: 1, status: 1 });

const User = mongoose.model('User', userSchema);

export default User;
