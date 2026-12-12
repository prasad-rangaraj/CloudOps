import path from 'node:path';
import { fileURLToPath } from 'node:url';
import mongoose from 'mongoose';
import env from './env.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const mongoCacheDir = path.resolve(__dirname, '../../node_modules/.cache/mongodb-memory-server');

let memoryServer = null;

/**
 * Connect to MongoDB using MONGO_URI or an in-memory MongoDB instance
 * when USE_IN_MEMORY_DB=true (useful for local demos without a Mongo daemon).
 */
export const connectDatabase = async () => {
  if (mongoose.connection.readyState === 1) {
    return mongoose.connection;
  }

  let uri = env.mongoUri;

  if (env.useInMemoryDb && env.nodeEnv !== 'production') {
    const { MongoMemoryServer } = await import('mongodb-memory-server');
    memoryServer = await MongoMemoryServer.create({
      binary: { downloadDir: mongoCacheDir },
    });
    uri = memoryServer.getUri();
    console.log(`[DB] Using in-memory MongoDB instance at ${uri}`);
  }

  await mongoose.connect(uri);
  console.log(`[DB] Connected to MongoDB (${mongoose.connection.name})`);
  return mongoose.connection;
};

export const disconnectDatabase = async () => {
  await mongoose.disconnect();
  if (memoryServer) {
    await memoryServer.stop();
    memoryServer = null;
  }
};
