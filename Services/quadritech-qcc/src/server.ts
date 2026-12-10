import "dotenv/config";
import express from "express";
import cors from "cors";
import * as trpcExpress from "@trpc/server/adapters/express";
import { createContext } from "./trpc/init";
import { appRouter } from "./trpc/router";
import {
  authMiddleware,
  loggingMiddleware,
  errorMiddleware,
} from "./middleware/auth";
import { getDB } from "./db/client";

const PORT = parseInt(process.env.PORT || "3000");
const NODE_ENV = process.env.NODE_ENV || "development";

async function startServer() {
  const app = express();

  // Middleware
  app.use(cors());
  app.use(express.json({ limit: "10mb" }));
  app.use(express.urlencoded({ limit: "10mb", extended: true }));
  app.use(loggingMiddleware);
  app.use(authMiddleware);

  // Health check endpoint
  app.get("/health", async (req, res) => {
    try {
      const db = await getDB();
      res.json({
        status: "ok",
        service: "qcc",
        version: "1.0.0",
        environment: NODE_ENV,
        timestamp: new Date().toISOString(),
      });
    } catch (error) {
      res.status(503).json({
        status: "error",
        service: "qcc",
        error: error instanceof Error ? error.message : "Unknown error",
      });
    }
  });

  // tRPC routes
  app.use(
    "/trpc",
    trpcExpress.createExpressMiddleware({
      router: appRouter,
      createContext,
    })
  );

  // Error handling
  app.use(errorMiddleware);

  // Start server
  try {
    const db = await getDB();
    console.log("Database connection established");

    app.listen(PORT, () => {
      console.log(`QCC (Command Center) running on http://localhost:${PORT}`);
      console.log(`Environment: ${NODE_ENV}`);
      console.log(`API: http://localhost:${PORT}/trpc`);
      console.log(`Health: http://localhost:${PORT}/health`);
    });
  } catch (error) {
    console.error("Failed to start server:", error);
    process.exit(1);
  }
}

// Handle shutdown
process.on("SIGINT", () => {
  console.log("Shutting down...");
  process.exit(0);
});

process.on("SIGTERM", () => {
  console.log("Shutting down...");
  process.exit(0);
});

startServer().catch((error) => {
  console.error("Failed to start server:", error);
  process.exit(1);
});
