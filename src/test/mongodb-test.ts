import dotenv from 'dotenv';
import mongoose from 'mongoose';

// Load environment variables from .env.local
dotenv.config({ path: '.env.local' });

const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/blind_assistance_system';

async function runTest() {
  console.log('Using MONGODB_URI =', MONGODB_URI);

  try {
    console.log('Connecting to MongoDB...');
    await mongoose.connect(MONGODB_URI, { dbName: process.env.DB_NAME || undefined });
    console.log('Connected to MongoDB');

    const db = mongoose.connection.db;

    // Check if db is available
    if (!db) {
      throw new Error('Database connection not established');
    }

    // List collections
    const collections = await db.listCollections().toArray();
    console.log('Collections in database:');
    collections.forEach((c) => console.log(' -', c.name));

    // If users collection exists, print count
    const userColl = db.collection('users');
    const exists = collections.some((c) => c.name === 'users');

    if (exists) {
      const count = await userColl.countDocuments();
      console.log(`Users collection exists. Count: ${count}`);
    } else {
      console.log('Users collection does not exist (yet).');
    }

    // Close connection
    await mongoose.disconnect();
    console.log('Disconnected from MongoDB');
  } catch (err) {
    console.error('Error connecting to MongoDB:', err);
    process.exit(1);
  }
}

runTest();
