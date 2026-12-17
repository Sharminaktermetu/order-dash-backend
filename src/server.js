import "dotenv/config";
import mongoose from "mongoose";
import app from "./app.js";
import { connectDB } from "./config/db.js";

const PORT = process.env.PORT || 5000;
const MONGODB_URI = process.env.MONGODB_URI || "mongodb://127.0.0.1:27017/aquaflow";

async function start() {
  try {
    await connectDB(MONGODB_URI);

    const server = app.listen(PORT, () => {
      console.log(`[api] AquaFlow Orders API running at http://localhost:${PORT}`);
      console.log(`[api] Try: http://localhost:${PORT}/api/health`);
    });

    const shutdown = (signal) => {
      console.log(`\n[api] ${signal} received, shutting down...`);
      server.close(async () => {
        await mongoose.disconnect();
        process.exit(0);
      });
    };
    process.on("SIGINT", () => shutdown("SIGINT"));
    process.on("SIGTERM", () => shutdown("SIGTERM"));
  } catch (err) {
    console.error("[api] failed to start:", err.message);
    console.error("[api] is MongoDB running? Check MONGODB_URI in your .env file");
    process.exit(1);
  }
}

start();
