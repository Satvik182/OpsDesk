import mongoose from "mongoose";

const connectDB = async () => {
  const mongoUri = process.env.MONGO_URI;
  if (!mongoUri) {
    throw new Error("MONGO_URI environment variable is not defined");
  }

  const conn = await mongoose.connect(mongoUri);
  if (process.env.NODE_ENV !== "test") {
    console.log(`MongoDB connected: ${conn.connection.host}`);
  }
  return conn;
};

export default connectDB;
