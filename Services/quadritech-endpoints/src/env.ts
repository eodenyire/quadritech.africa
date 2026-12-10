import { z } from "zod";

const envSchema = z.object({
  NODE_ENV: z.enum(["development", "production", "test"]).default("development"),
  PORT: z.coerce.number().default(3016),
  HOSTNAME: z.string().default("0.0.0.0"),
  
  // Database
  DB_HOST: z.string().default("localhost"),
  DB_PORT: z.coerce.number().default(3306),
  DB_USER: z.string().default("root"),
  DB_PASSWORD: z.string().default(""),
  DB_NAME: z.string().default("quadritech_endpoints"),
  
  // Service
  SERVICE_NAME: z.string().default("quadritech-endpoints"),
  SERVICE_VERSION: z.string().default("1.0.0"),
  
  // Telemetry
  OTEL_ENABLED: z.string().transform(v => v === "true").default("false"),
  OTEL_EXPORTER_OTLP_ENDPOINT: z.string().default("http://localhost:4318"),
  
  // Device Configuration
  DEVICE_HEARTBEAT_INTERVAL: z.coerce.number().default(60000), // 1 minute
  DEVICE_HEARTBEAT_TIMEOUT: z.coerce.number().default(300000), // 5 minutes
  TELEMETRY_BATCH_SIZE: z.coerce.number().default(100),
  TELEMETRY_BATCH_TIMEOUT: z.coerce.number().default(30000), // 30 seconds
  
  // Security
  API_KEY_REQUIRED: z.string().transform(v => v === "true").default("true"),
  CORS_ORIGIN: z.string().default("*"),
  
  // Logging
  LOG_LEVEL: z.enum(["debug", "info", "warn", "error"]).default("info"),
});

export type Env = z.infer<typeof envSchema>;

let env: Env | null = null;

export function validateEnv(): Env {
  if (env) return env;

  const parsed = envSchema.safeParse(process.env);

  if (!parsed.success) {
    console.error("Invalid environment variables:", parsed.error.errors);
    process.exit(1);
  }

  env = parsed.data;
  return env;
}

export function getEnv(): Env {
  if (!env) {
    throw new Error("Environment not validated. Call validateEnv() first.");
  }
  return env;
}
