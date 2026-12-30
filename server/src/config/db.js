// MongoDB connection using Mongoose.
// In Phase 1 there is no real database yet, so if MONGO_URI is
// still the placeholder we simply skip connecting.
import mongoose from 'mongoose';
import env from './env.js';

const connectDB = async () => {
  const uri = env.MONGO_URI;

  if (!uri || uri === 'your_mongodb_connection_string') {
    console.log('ℹ️  MongoDB not configured yet (Phase 2). Skipping database connection.');
    return;
  }

  try {
    const conn = await mongoose.connect(uri);
    console.log(`✅ MongoDB connected: ${conn.connection.host}`);
  } catch (error) {
    console.error(`❌ MongoDB connection failed: ${error.message}`);
    // Keep the server running so the frontend can still connect.
  }
};

export const getDbStatus = () => {
  // 0 = disconnected, 1 = connected, 2 = connecting, 3 = disconnecting
  const states = ['disconnected', 'connected', 'connecting', 'disconnecting'];
  return states[mongoose.connection.readyState] || 'unknown';
};

export default connectDB;
