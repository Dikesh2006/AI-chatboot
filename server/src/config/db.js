import mongoose from 'mongoose';

let connectionPromise = null;

/**
 * Establishes a single shared Mongoose connection. Reuses the active
 * connection or in-flight promise so duplicate connections are never created.
 */
export async function connectDB(mongoUri) {
  if (!mongoUri) {
    throw new Error('MONGODB_URI is required to connect to MongoDB.');
  }

  // 1 = connected
  if (mongoose.connection.readyState === 1) {
    return mongoose.connection;
  }

  // 2 = connecting (reuse in-flight connection promise)
  if (connectionPromise) {
    return connectionPromise;
  }

  mongoose.set('strictQuery', true);

  connectionPromise = mongoose
    .connect(mongoUri, {
      serverSelectionTimeoutMS: 8000,
    })
    .then((conn) => {
      return conn.connection;
    })
    .catch((err) => {
      connectionPromise = null;
      throw err;
    });

  return connectionPromise;
}

export async function disconnectDB() {
  connectionPromise = null;
  if (mongoose.connection.readyState !== 0) {
    await mongoose.disconnect();
  }
}

export function isDbConnected() {
  return mongoose.connection.readyState === 1;
}
