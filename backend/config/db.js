const mongoose = require('mongoose');

module.exports = async () => {
  const uri = process.env.MONGODB_URI || process.env.MONGO_URI;

  if (!uri) {
    throw new Error('Missing database connection string. Set MONGODB_URI (or MONGO_URI) in environment variables.');
  }

  try {
    await mongoose.connect(uri);

    console.log('MongoDB connected successfully');
  } catch (error) {
    console.error('MongoDB connection failed:', error.message);
    throw error;
  }
};
