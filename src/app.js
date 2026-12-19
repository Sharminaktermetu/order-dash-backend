import express from "express";
import cors from "cors";
import routes from "./routes/index.js";
import { notFound, errorHandler } from "./middleware/error.js";
import { connectDB } from "./config/db.js";
import { httpError } from "./utils/httpError.js";

const app = express();

// const corsOrigin = [
//   "https://water.dailyhutbd.com",
//   "http://localhost:3000",
//   "http://localhost:30002",
  
// ];

// app.use(
//   cors({
//     origin: corsOrigin,
//     credentials: true,
//   })
// );
app.use(cors());
app.use(express.json({ limit: "1mb" }));

// Simple request logger
app.use((req, res, next) => {
  const start = Date.now();
  res.on("finish", () => {
    console.log(`${req.method} ${req.originalUrl} → ${res.statusCode} (${Date.now() - start}ms)`);
  });
  next();
});

app.get("/", (req, res) => {
  res.json({
    name: "AquaFlow Orders API",
    status: "ok",
    endpoints: {
      health: "GET /api/health/ok",
      pages: "GET /api/pages · POST /api/pages · GET /api/pages/:slug",
      orders: "GET /api/orders · POST /api/orders · POST /api/pages/:slug/orders · GET /api/orders/:id · PATCH /api/orders/:id · DELETE /api/orders/:id",
      stats: "GET /api/orders/stats",
    },
  });
});

app.use("/api", (req, res, next) => {
  if (req.path === "/health") return next();

  const uri = process.env.MONGODB_URI;
  if (!uri) return next(httpError(503, "Database is not configured (MONGODB_URI is required)"));

  connectDB(uri).then(
    () => next(),
    (err) => {
      console.error("[db] connection failed:", err.message);
      next(httpError(503, "Database unavailable"));
    }
  );
});

app.use("/api", routes);

app.use(notFound);
app.use(errorHandler);

export default app;
