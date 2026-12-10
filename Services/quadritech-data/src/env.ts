import { z } from "zod";

const envSchema = z.object({
  NODE_ENV: z.enum(["development", "production"]).default("development"),
  PORT: z.string().transform(Number).default("3014"),
  DATABASE_URL: z.string(),
  LOG_LEVEL: z.enum(["debug", "info", "warn", "error"]).default("info"),
  SERVICE_NAME: z.string().default("quadritech-data"),
  OTEL_EXPORTER_OTLP_ENDPOINT: z.string().optional(),
  ENABLE_AUDIT_LOG: z.string().transform(v => v === "true").default("true"),
});

type Env = z.infer<typeof envSchema>;

let _env: Env | null = null;

export function getEnv(): Env {
  if (!_env) {
    const parsed = envSchema.safeParse(process.env);
    if (!parsed.success) {
      console.error("Invalid environment variables:", parsed.error.flatten());
      process.exit(1);
    }
    _env = parsed.data;
  }
  return _env;
}

export const env = getEnv();
