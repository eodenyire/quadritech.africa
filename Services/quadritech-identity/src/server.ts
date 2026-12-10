import express from "express";
import cookieParser from "cookie-parser";
import { env, validateEnv } from "@/env";
import { initializeCrypto } from "@/crypto";
import { getDb } from "@/db/client";
import oidcRoutes from "@/routes/oidc";
import apiRoutes from "@/routes/api";
import type { Request, Response, NextFunction } from "express";

// Validate environment
validateEnv();

// Initialize crypto
initializeCrypto();

const app = express();

// Middleware
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser(env.SESSION_SECRET));

// Request logging
app.use((req: Request, res: Response, next: NextFunction) => {
  const start = Date.now();
  res.on("finish", () => {
    const duration = Date.now() - start;
    console.log(`${req.method} ${req.path} ${res.statusCode} ${duration}ms`);
  });
  next();
});

// Error handling middleware
app.use((err: any, req: Request, res: Response, next: NextFunction) => {
  console.error("Error:", err);

  if (err.name === "ZodError") {
    return res.status(400).json({
      error: "Validation error",
      details: err.errors,
    });
  }

  res.status(err.status || 500).json({
    error: err.message || "Internal server error",
  });
});

// Routes
app.use("/", oidcRoutes);
app.use("/", apiRoutes);

// Health check
app.get("/health", (req, res) => {
  res.json({ status: "ok", service: "quadritech-identity" });
});

// OpenAPI/Swagger
app.get("/api-docs", (req, res) => {
  res.json({
    openapi: "3.0.0",
    info: {
      title: "Quadritech Identity API",
      version: "1.0.0",
      description: "OIDC/OAuth2.0 provider and identity management API",
    },
    servers: [
      {
        url: env.IDENTITY_ISSUER,
        description: "Identity service",
      },
    ],
    paths: {
      "/.well-known/openid-configuration": {
        get: {
          summary: "OIDC Discovery",
          responses: {
            "200": {
              description: "Discovery document",
            },
          },
        },
      },
      "/oidc/authorize": {
        get: {
          summary: "Authorization endpoint",
          parameters: [
            { name: "client_id", in: "query", required: true },
            { name: "redirect_uri", in: "query", required: true },
            { name: "response_type", in: "query", required: true },
            { name: "scope", in: "query" },
            { name: "state", in: "query" },
            { name: "nonce", in: "query" },
          ],
          responses: {
            "302": {
              description: "Redirect to login or back to client",
            },
          },
        },
      },
      "/oidc/token": {
        post: {
          summary: "Token endpoint",
          requestBody: {
            content: {
              "application/x-www-form-urlencoded": {
                schema: {
                  type: "object",
                  properties: {
                    grant_type: {
                      type: "string",
                      enum: [
                        "authorization_code",
                        "refresh_token",
                        "password",
                      ],
                    },
                    code: { type: "string" },
                    client_id: { type: "string" },
                    client_secret: { type: "string" },
                    refresh_token: { type: "string" },
                  },
                  required: ["grant_type", "client_id", "client_secret"],
                },
              },
            },
          },
          responses: {
            "200": {
              description: "Token response",
            },
          },
        },
      },
      "/oidc/userinfo": {
        get: {
          summary: "User info endpoint",
          security: [{ bearerAuth: [] }],
          responses: {
            "200": {
              description: "User profile",
            },
          },
        },
      },
      "/api/auth/login": {
        post: {
          summary: "Login with credentials",
          requestBody: {
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  properties: {
                    username: { type: "string" },
                    password: { type: "string" },
                  },
                  required: ["username", "password"],
                },
              },
            },
          },
          responses: {
            "200": {
              description: "Login successful",
            },
          },
        },
      },
      "/api/users/me": {
        get: {
          summary: "Get current user",
          security: [{ sessionAuth: [] }],
          responses: {
            "200": {
              description: "Current user profile",
            },
          },
        },
      },
    },
    components: {
      securitySchemes: {
        bearerAuth: {
          type: "http",
          scheme: "bearer",
        },
        sessionAuth: {
          type: "apiKey",
          in: "cookie",
          name: "session_id",
        },
      },
    },
  });
});

// Start server
async function start() {
  try {
    // Test database connection
    const db = getDb();
    console.log("✓ Database connected");

    app.listen(env.PORT, env.HOSTNAME, () => {
      console.log(`✓ Identity service running at ${env.IDENTITY_ISSUER}`);
      console.log(`✓ API listening on http://${env.HOSTNAME}:${env.PORT}`);
      console.log(
        `✓ OpenAPI docs available at http://${env.HOSTNAME}:${env.PORT}/api-docs`
      );
    });
  } catch (error) {
    console.error("Failed to start server:", error);
    process.exit(1);
  }
}

start();
