import express from "express";
import cors from "cors";
import routes from "./routes/index.js";
import { notFound, errorHandler } from "./middleware/error.js";

const app = express();

// CORS — allow the Next.js frontend (and landing pages) to call the API
const corsOrigin = process.env.CORS_ORIGIN
  ? process.env.CORS_ORIGIN.split(",").map((s) => s.trim()).filter(Boolean)
  : "*";
app.use(cors({ origin: corsOrigin,  }));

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
      health: "GET /api/health",
      pages: "GET /api/pages · POST /api/pages · GET /api/pages/:slug",
      orders: "GET /api/orders · POST /api/orders · POST /api/pages/:slug/orders · GET /api/orders/:id · PATCH /api/orders/:id · DELETE /api/orders/:id",
      stats: "GET /api/orders/stats",
    },
  });
});

app.use("/api", routes);

app.use(notFound);
app.use(errorHandler);

export default app;
