import mongoose from 'mongoose';
import env from './env.js';

let listenersAttached = false;

const attachConnectionListeners = () => {
  if (listenersAttached) return;
  listenersAttached = true;

  mongoose.connection.on('connected', () => {
    console.info(
      `[DB] Connected to MongoDB (host: ${mongoose.connection.host}, db: ${mongoose.connection.name})`
    );
  });

  mongoose.connection.on('error', (err) => {
    console.error(`[DB] MongoDB connection error: ${err.message}`);
  });

  mongoose.connection.on('disconnected', () => {
    console.warn('[DB] MongoDB disconnected');
  });
};

/**
 * Connect to MongoDB Atlas before starting the HTTP server.
 */
export const connectDB = async () => {
  attachConnectionListeners();
  await mongoose.connect(env.MONGODB_URI, {
    serverSelectionTimeoutMS: 10000,
  });
};

/**
 * Gracefully close the MongoDB connection on process shutdown.
 */
export const disconnectDB = async () => {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.connection.close();
  }
};
