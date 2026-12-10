import dotenv from 'dotenv';

dotenv.config();

export const config = {
  nodeEnv: (process.env.NODE_ENV || 'development') as 'development' | 'production' | 'test',
  isDevelopment: (process.env.NODE_ENV || 'development') === 'development',
  port: parseInt(process.env.PORT || '3011', 10),
  apiBaseUrl: process.env.API_BASE_URL || 'http://localhost:3011',
  
  database: {
    url: process.env.DATABASE_URL || 'mysql://quadritech_user:password@localhost:3306/quadritech_dev',
  },
  
  auth: {
    jwtSecret: process.env.JWT_SECRET || 'dev-secret-key',
    jwtExpiry: process.env.JWT_EXPIRY || '24h',
  },
  
  rateLimit: {
    windowMs: parseInt(process.env.RATE_LIMIT_WINDOW_MS || '60000', 10),
    maxRequests: parseInt(process.env.RATE_LIMIT_MAX_REQUESTS || '100', 10),
  },
  
  logging: {
    level: process.env.LOG_LEVEL || 'info',
  },
  
  cors: {
    origin: (process.env.CORS_ORIGIN || 'http://localhost:3000').split(','),
  },
  
  identity: {
    serviceUrl: process.env.IDENTITY_SERVICE_URL || 'http://localhost:3001',
    apiKey: process.env.IDENTITY_API_KEY || '',
  },
  
  workflow: {
    maxStepsPerWorkflow: parseInt(process.env.MAX_STEPS_PER_WORKFLOW || '100', 10),
    executionTimeout: parseInt(process.env.EXECUTION_TIMEOUT || '3600000', 10), // 1 hour
    maxRetries: parseInt(process.env.MAX_RETRIES || '3', 10),
    webhookTimeout: parseInt(process.env.WEBHOOK_TIMEOUT || '30000', 10), // 30 seconds
  },
} as const;

export type Config = typeof config;
