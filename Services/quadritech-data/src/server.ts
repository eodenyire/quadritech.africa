import express from "express";
import { createHTTPHandler } from "@trpc/server/adapters/standalone";
import { env } from "./env.js";
import { initializeDatabase } from "./db/client.js";
import { router } from "./routes/router.js";

const app = express();

// Middleware
app.use(express.json());

// CORS middleware
app.use((req, res, next) => {
  res.header("Access-Control-Allow-Origin", "*");
  res.header("Access-Control-Allow-Methods", "GET, POST, PUT, DELETE, OPTIONS");
  res.header("Access-Control-Allow-Headers", "Content-Type, Authorization");

  if (req.method === "OPTIONS") {
    res.sendStatus(200);
  } else {
    next();
  }
});

// Health check
app.get("/health", (req, res) => {
  res.json({ status: "ok", service: "quadritech-data", port: env.PORT });
});

// tRPC handler
app.use(
  "/trpc",
  createHTTPHandler({
    router,
    createContext: () => ({}),
  })
);

// Initialize database and start server
async function main() {
  try {
    console.log("🚀 Starting Quadritech Data & Analytics Service");
    console.log(`📊 Service Name: ${env.SERVICE_NAME}`);
    console.log(`🔧 Environment: ${env.NODE_ENV}`);

    // Initialize database
    await initializeDatabase();

    // Start server
    app.listen(env.PORT, () => {
      console.log(`✅ Server running on port ${env.PORT}`);
      console.log(`📡 tRPC endpoint: http://localhost:${env.PORT}/trpc`);
      console.log(`💚 Health check: http://localhost:${env.PORT}/health`);
    });
  } catch (error) {
    console.error("❌ Failed to start server:", error);
    process.exit(1);
  }
}

main();
