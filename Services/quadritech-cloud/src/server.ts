import express, { Express } from 'express';
import cors from 'cors';
import { createExpressMiddleware } from '@trpc/server/adapters/express';
import { appRouter } from './trpc/router';
import { createContext } from './trpc/trpc';
import logger from './utils/logger';
import dotenv from 'dotenv';

dotenv.config();

const app: Express = express();
const PORT = process.env.PORT || 3013;

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Request logging middleware
app.use((req, res, next) => {
  logger.info('Incoming request', {
    method: req.method,
    path: req.path,
    ip: req.ip,
  });
  next();
});

// Health check endpoint
app.get('/health', (req, res) => {
  res.json({
    status: 'ok',
    service: 'Cloud Management Service',
    timestamp: new Date().toISOString(),
  });
});

// tRPC endpoint
app.use(
  '/trpc',
  createExpressMiddleware({
    router: appRouter,
    createContext,
  })
);

// API info endpoint
app.get('/api/info', (req, res) => {
  res.json({
    service: 'Cloud Management Service (CLD)',
    version: '1.0.0',
    port: PORT,
    endpoints: {
      health: '/health',
      trpc: '/trpc',
      providers: '/trpc/providers',
      accounts: '/trpc/accounts',
      resources: '/trpc/resources',
      templates: '/trpc/templates',
      deployments: '/trpc/deployments',
      cost: '/trpc/cost',
      dr: '/trpc/dr',
      monitoring: '/trpc/monitoring',
    },
  });
});

// Error handling middleware
app.use((err: any, req: express.Request, res: express.Response, next: express.NextFunction) => {
  logger.error('Unhandled error', {
    error: err.message,
    stack: err.stack,
    path: req.path,
  });

  res.status(err.status || 500).json({
    error: err.message || 'Internal server error',
    timestamp: new Date().toISOString(),
  });
});

// 404 handler
app.use((req, res) => {
  res.status(404).json({
    error: 'Not found',
    path: req.path,
  });
});

// Start server
const server = app.listen(PORT, () => {
  logger.info(`Cloud Management Service (CLD) running on port ${PORT}`);
  console.log(`
╔════════════════════════════════════════════════════════════╗
║  Cloud Management Service (CLD) - Service #9              ║
║  Running on http://localhost:${PORT}                       ║
║  tRPC endpoint: http://localhost:${PORT}/trpc              ║
║  Health check: http://localhost:${PORT}/health             ║
╚════════════════════════════════════════════════════════════╝
  `);
});

// Graceful shutdown
process.on('SIGTERM', () => {
  logger.info('SIGTERM received, shutting down gracefully');
  server.close(() => {
    logger.info('Server closed');
    process.exit(0);
  });
});

process.on('SIGINT', () => {
  logger.info('SIGINT received, shutting down gracefully');
  server.close(() => {
    logger.info('Server closed');
    process.exit(0);
  });
});

export default app;
