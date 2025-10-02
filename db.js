import mongoose from 'mongoose';

export async function connectDB(uri) {
  const mongoUri = uri || process.env.MONGODB_URI;
  if (!mongoUri) throw new Error('MONGODB_URI is not defined');
  mongoose.set('strictQuery', true);
  await mongoose.connect(mongoUri, { dbName: process.env.DB_NAME || 'dev' });
  return mongoose.connection;
}

export async function disconnectDB() {
  await mongoose.disconnect();
}
