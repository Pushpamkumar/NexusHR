const { PrismaClient } = require('@prisma/client');
const mongoose = require('mongoose');
const dotenv = require('dotenv');

dotenv.config();

// Initialize Prisma Client for PostgreSQL
const prisma = new PrismaClient({
  log: process.env.NODE_ENV === 'development' ? ['query', 'info', 'warn', 'error'] : ['error'],
});

// Initialize MongoDB connection via Mongoose
const connectMongoDB = async () => {
  const uri = process.env.MONGODB_URI;
  if (!uri) {
    console.error('MongoDB connection URI not found in environment variables.');
    process.exit(1);
  }

  try {
    await mongoose.connect(uri);
    console.log('Successfully connected to MongoDB.');
  } catch (error) {
    console.error('Error connecting to MongoDB:', error.message);
    // In production, we might retry with backoff, but let's fail fast during startup
    process.exit(1);
  }
};

// Monitor MongoDB connection events
mongoose.connection.on('error', (err) => {
  console.error(`MongoDB connection error: ${err}`);
});

mongoose.connection.on('disconnected', () => {
  console.warn('MongoDB disconnected. Attempting to reconnect...');
});

module.exports = {
  prisma,
  connectMongoDB,
  mongoose
};
