import mongoose from "mongoose";

/**
 * Connect to MongoDB using the given URI.
 * @param {string} uri
 */
export async function connectDB(uri) {
  mongoose.set("strictQuery", true);

  if (mongoose.connection.readyState === 1) return mongoose.connection;
  if (!uri) throw new Error("MONGODB_URI is not configured");
  if (mongoose.connection.readyState === 2) {
    return mongoose.connection.asPromise();
  }

  await mongoose.connect(uri);
  console.log(`[db] connected to MongoDB database "${mongoose.connection.name}"`);
  return mongoose.connection;
}
