import mongoose from "mongoose";

/**
 * Connect to MongoDB using the given URI.
 * @param {string} uri
 */
export async function connectDB(uri) {
  mongoose.set("strictQuery", true);
  await mongoose.connect(uri);
  console.log(`[db] connected to MongoDB database "${mongoose.connection.name}"`);
  return mongoose.connection;
}
