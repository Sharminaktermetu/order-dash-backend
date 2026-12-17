import { Router } from "express";
import mongoose from "mongoose";
import pagesRoutes from "./pages.routes.js";
import ordersRoutes from "./orders.routes.js";

const router = Router();

router.get("/health", (req, res) => {
  const states = { 0: "disconnected", 1: "connected", 2: "connecting", 3: "disconnecting" };
  res.json({
    ok: true,
    db: states[mongoose.connection.readyState] || "unknown",
    uptime: Math.round(process.uptime()),
    time: new Date().toISOString(),
  });
});

router.use("/pages", pagesRoutes);
router.use("/orders", ordersRoutes);

export default router;
