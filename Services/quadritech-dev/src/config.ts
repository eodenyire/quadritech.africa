import dotenv from 'dotenv';

dotenv.config();

export const config = {
  nodeEnv: (process.env.NODE_ENV || 'development') as 'development' | 'production' | 'test',
  isDevelopment: (process.env.NODE_ENV || 'development') === 'development',
  port: parseInt(process.env.PORT || '3010', 10),
  apiBaseUrl: process.env.API_BASE_URL || 'http://localhost:3010',
  
  server: {
    port: parseInt(process.env.PORT || '3010', 10),
    apiBaseUrl: process.env.API_BASE_URL || 'http://localhost:3010',
  },
  
  database: {
    url: process.env.DATABASE_URL || 'postgresql://localhost/quadritech_dev',
  },
  
  auth: {
    jwtSecret: process.env.JWT_SECRET || 'dev-secret-key',
    jwtExpiry: process.env.JWT_EXPIRY || '24h',
    apiKeyLength: parseInt(process.env.API_KEY_LENGTH || '32', 10),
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
  
  sdk: {
    storageUrl: process.env.SDK_STORAGE_URL || 'https://cdn.quadritech.dev/sdks',
    maxVersionLimit: parseInt(process.env.SDK_MAX_VERSION_LIMIT || '10', 10),
  },
  
  docs: {
    maxMarkdownSize: parseInt(process.env.DOCS_MAX_MARKDOWN_SIZE || '1000000', 10),
  },
} as const;

export type Config = typeof config;
