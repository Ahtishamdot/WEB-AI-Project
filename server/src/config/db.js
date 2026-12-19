import mongoose from 'mongoose';
import { env } from './env.js';

let memoryServer = null;

export async function connectDatabase(overrideUri = null, { useInMemory = false } = {}) {
  let uri = overrideUri || env.MONGODB_URI;

  if ((useInMemory || (!uri && env.USE_IN_MEMORY_DB)) && env.NODE_ENV !== 'production') {
    const { MongoMemoryReplSet } = await import('mongodb-memory-server');
    memoryServer = await MongoMemoryReplSet.create({replSet:{count:1,args:['--nounixsocket','--wiredTigerCacheSizeGB','0.25']}});
    uri = memoryServer.getUri();
    console.log('Connected to in-memory MongoDB for local preview');
  }

  if (!uri) {
    throw new Error(
      'MONGODB_URI is not configured. Provide a real MongoDB Atlas URI in .env, or run "npm run preview" for local in-memory preview.'
    );
  }

  if (uri.includes('<username>') || uri.includes('<password>') || uri.includes('<cluster>')) {
    throw new Error(
      'MONGODB_URI in .env still contains placeholder values (<username>/<password>/<cluster>). Replace it with your real MongoDB Atlas URI, or run "npm run preview" to test locally without Atlas.'
    );
  }

  mongoose.set('strictQuery', true);
  await mongoose.connect(uri, { serverSelectionTimeoutMS: 8000 });
  return mongoose.connection;
}

export async function disconnectDatabase() {
  await mongoose.disconnect();
  if (memoryServer) {
    await memoryServer.stop();
    memoryServer = null;
  }
}
