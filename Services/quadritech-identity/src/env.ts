import dotenv from "dotenv";

dotenv.config();

export const env = {
  // Server
  NODE_ENV: process.env.NODE_ENV || "development",
  PORT: parseInt(process.env.PORT || "3001"),
  HOSTNAME: process.env.HOSTNAME || "localhost",

  // Database
  DATABASE_URL: process.env.DATABASE_URL || "",

  // Identity
  IDENTITY_ISSUER:
    process.env.IDENTITY_ISSUER || "https://identity.quadritech.dev",
  IDENTITY_AUDIENCE: process.env.IDENTITY_AUDIENCE || "quadritech",

  // Security
  JWT_SECRET: process.env.JWT_SECRET || "dev-secret-change-in-production",
  MASTER_ENCRYPTION_KEY:
    process.env.MASTER_ENCRYPTION_KEY ||
    "0".repeat(64), // Dev-only fallback
  SESSION_SECRET: process.env.SESSION_SECRET || "session-secret",

  // Email (for password reset, verification)
  SMTP_HOST: process.env.SMTP_HOST || "localhost",
  SMTP_PORT: parseInt(process.env.SMTP_PORT || "587"),
  SMTP_USER: process.env.SMTP_USER || "",
  SMTP_PASSWORD: process.env.SMTP_PASSWORD || "",
  SMTP_FROM: process.env.SMTP_FROM || "noreply@quadritech.dev",

  // OAuth clients (comma-separated for development)
  OAUTH_CLIENTS: process.env.OAUTH_CLIENTS || "",

  // OpenTelemetry
  OTEL_ENABLED: process.env.OTEL_ENABLED === "true",
  OTEL_EXPORTER_OTLP_ENDPOINT: process.env.OTEL_EXPORTER_OTLP_ENDPOINT || "",

  // Frontend
  FRONTEND_URL: process.env.FRONTEND_URL || "http://localhost:3000",
};

export function validateEnv() {
  if (!env.DATABASE_URL) {
    throw new Error("DATABASE_URL environment variable is required");
  }

  if (
    env.NODE_ENV === "production" &&
    env.JWT_SECRET === "dev-secret-change-in-production"
  ) {
    throw new Error("JWT_SECRET must be changed in production");
  }

  if (
    env.NODE_ENV === "production" &&
    env.MASTER_ENCRYPTION_KEY === "0".repeat(64)
  ) {
    throw new Error("MASTER_ENCRYPTION_KEY must be set in production");
  }
}
