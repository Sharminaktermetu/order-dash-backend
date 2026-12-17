import "dotenv/config";
import mongoose from "mongoose";
import { connectDB } from "./config/db.js";
import LandingPage from "./models/LandingPage.js";
import Order from "./models/Order.js";
import { PAGES_SEED, ORDERS_SEED } from "./utils/seedData.js";

const MONGODB_URI = process.env.MONGODB_URI || "mongodb://127.0.0.1:27017/aquaflow";

async function run() {
  await connectDB(MONGODB_URI);

  await LandingPage.deleteMany({});
  await Order.deleteMany({});

  await LandingPage.insertMany(PAGES_SEED);
  await Order.insertMany(ORDERS_SEED);

  console.log(`[seed] inserted ${PAGES_SEED.length} landing pages`);
  console.log(`[seed] inserted ${ORDERS_SEED.length} orders`);
  console.log("[seed] done ✔");

  await mongoose.disconnect();
}

run().catch(async (err) => {
  console.error("[seed] failed:", err.message);
  await mongoose.disconnect().catch(() => {});
  process.exit(1);
});
