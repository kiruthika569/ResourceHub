import mongoose from 'mongoose';

export default async function connectDB(uri = process.env.MONGODB_URI) {
  if (!uri) {
    throw new Error('MONGODB_URI is required to connect to MongoDB Atlas');
  }

  if (!/^mongodb(\+srv)?:\/\//.test(uri)) {
    throw new Error('MONGODB_URI must be a MongoDB connection string');
  }

  try {
    await mongoose.connect(uri);
  } catch {
    throw new Error('MongoDB Atlas connection failed');
  }
}
