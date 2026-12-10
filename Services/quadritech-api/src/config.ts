import dotenv from 'dotenv';

dotenv.config();

export const config = {
  nodeEnv: (process.env.NODE_ENV || 'development') as 'development' | 'production' | 'test',
  isDevelopment: (process.env.NODE_ENV || 'development') === 'development',
  port: parseInt(process.env.PORT || '3012', 10),
  apiBaseUrl: process.env.API_BASE_URL || 'http://localhost:3012',

  server: {
    port: parseInt(process.env.PORT || '3012', 10),
    apiBaseUrl: process.env.API_BASE_URL || 'http://localhost:3012',
  },

  database: {
    url: process.env.DATABASE_URL || 'mysql://root:password@localhost:3306/quadritech_api',
  },

  auth: {
    jwtSecret: process.env.JWT_SECRET || 'api-dev-secret-key',
    jwtExpiry: process.env.JWT_EXPIRY || '24h',
    apiKeyLength: parseInt(process.env.API_KEY_LENGTH || '32', 10),
  },

  oauth: {
    jwtSecret: process.env.OAUTH_JWT_SECRET || 'oauth-dev-secret',
    tokenExpiry: parseInt(process.env.OAUTH_TOKEN_EXPIRY || '3600', 10),
  },

  webhook: {
    timeout: parseInt(process.env.WEBHOOK_TIMEOUT || '30000', 10),
    retryAttempts: parseInt(process.env.WEBHOOK_RETRY_ATTEMPTS || '3', 10),
    retryBackoff: parseInt(process.env.WEBHOOK_RETRY_BACKOFF || '1000', 10),
  },

  rateLimit: {
    windowMs: parseInt(process.env.RATE_LIMIT_WINDOW_MS || '60000', 10),
    maxRequests: parseInt(process.env.RATE_LIMIT_MAX_REQUESTS || '1000', 10),
  },

  logging: {
    level: process.env.LOG_LEVEL || 'info',
  },

  cors: {
    origin: (process.env.CORS_ORIGIN || 'http://localhost:3000').split(','),
  },

  services: {
    identity: {
      url: process.env.IDENTITY_SERVICE_URL || 'http://localhost:3001',
    },
    flow: {
      url: process.env.FLOW_SERVICE_URL || 'http://localhost:3011',
    },
    dev: {
      url: process.env.DEV_SERVICE_URL || 'http://localhost:3010',
    },
  },

  analytics: {
    retentionDays: parseInt(process.env.ANALYTICS_RETENTION_DAYS || '90', 10),
    batchSize: parseInt(process.env.ANALYTICS_BATCH_SIZE || '100', 10),
  },

  audit: {
    retentionDays: parseInt(process.env.AUDIT_LOG_RETENTION_DAYS || '365', 10),
    enabled: process.env.AUDIT_LOG_ENABLED !== 'false',
  },
} as const;

export type Config = typeof config;
