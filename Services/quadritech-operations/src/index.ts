import express from "express";
import cors from "cors";
import { createExpressMiddleware } from "@trpc/server/adapters/express";
import { initDatabase } from "@/db/client";
import { appRouter } from "@/api/router";
import { createContext } from "@/api/trpc";
import { createAdminRouter } from "@/api/admin.api";
import { logger } from "@/utils/logger";

const app = express();
const PORT = process.env.PORT || 3005;

// Middleware
app.use(express.json());
app.use(
  cors({
    origin: process.env.CORS_ORIGIN || "*",
    credentials: true,
  })
);

// Request logging
app.use((req, res, next) => {
  logger.info(
    { method: req.method, path: req.path },
    `${req.method} ${req.path}`
  );
  next();
});

// Initialize database
app.use((req, res, next) => {
  try {
    initDatabase();
    next();
  } catch (error) {
    logger.error({ error }, "Failed to initialize database");
    res.status(500).json({ error: "Database initialization failed" });
  }
});

// tRPC API
app.use(
  "/api/trpc",
  createExpressMiddleware({
    router: appRouter,
    createContext,
  })
);

// REST Admin API
app.use("/admin/operations", createAdminRouter());

// Health check
app.get("/health", (req, res) => {
  res.json({
    status: "ok",
    service: "operations",
    timestamp: new Date().toISOString(),
  });
});

// Error handling middleware
app.use(
  (
    err: Error,
    req: express.Request,
    res: express.Response,
    next: express.NextFunction
  ) => {
    logger.error({ error: err }, "Unhandled error");
    res.status(500).json({
      error: "Internal server error",
      message: process.env.NODE_ENV === "development" ? err.message : undefined,
    });
  }
);

// Start server
app.listen(PORT, () => {
  logger.info(
    { port: PORT, env: process.env.NODE_ENV },
    `Operations service started on port ${PORT}`
  );
});

// Graceful shutdown
process.on("SIGTERM", () => {
  logger.info("SIGTERM received, shutting down gracefully");
  process.exit(0);
});

process.on("SIGINT", () => {
  logger.info("SIGINT received, shutting down gracefully");
  process.exit(0);
});
