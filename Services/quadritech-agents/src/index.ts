import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import { createExpressMiddleware } from '@trpc/server/adapters/express';
import { appRouter } from './trpc/router';
import { createContext } from './trpc/init';
import { initializeDatabase } from './db';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = process.env.PORT || 3015;

// Middleware
app.use(helmet());
app.use(cors({
  origin: process.env.CORS_ORIGIN || '*',
  credentials: true,
}));
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ limit: '10mb', extended: true }));

// Request logging middleware
app.use((req, res, next) => {
  const start = Date.now();
  res.on('finish', () => {
    const duration = Date.now() - start;
    console.log(`${req.method} ${req.path} - ${res.statusCode} (${duration}ms)`);
  });
  next();
});

// Health check endpoint
app.get('/health', (req, res) => {
  res.json({
    status: 'ok',
    service: 'AI Agent Platform Service (AGT)',
    version: '1.0.0',
    timestamp: new Date().toISOString(),
  });
});

// Status endpoint
app.get('/status', (req, res) => {
  res.json({
    service: 'AI Agent Platform Service',
    status: 'running',
    port: PORT,
    environment: process.env.NODE_ENV || 'development',
    uptime: process.uptime(),
  });
});

// API documentation endpoint
app.get('/api', (req, res) => {
  res.json({
    service: 'AI Agent Platform Service (AGT)',
    version: '1.0.0',
    description: 'Multi-agent coordination and management service',
    routers: [
      'agents - Agent management and lifecycle',
      'tasks - Task creation and execution',
      'communications - Inter-agent messaging',
      'knowledge - Knowledge base management',
      'memory - Agent memory management',
      'models - LLM provider configuration',
      'metrics - Performance and analytics',
      'coordination - Task assignment and coordination',
    ],
    trpcEndpoint: '/trpc',
  });
});

// tRPC middleware
app.use(
  '/trpc',
  createExpressMiddleware({
    router: appRouter,
    createContext,
    onError: ({ path, error }) => {
      console.error(`tRPC error on [${path}]:`, error);
    },
  })
);

// 404 handler
app.use((req, res) => {
  res.status(404).json({
    error: 'Not found',
    path: req.path,
    method: req.method,
  });
});

// Error handler
app.use((err: any, req: express.Request, res: express.Response, next: express.NextFunction) => {
  console.error('Error:', err);
  res.status(500).json({
    error: 'Internal server error',
    message: err.message || 'An unexpected error occurred',
  });
});

// Initialize database and start server
async function main() {
  try {
    console.log('Initializing database...');
    await initializeDatabase();
    console.log('Database initialized successfully');

    app.listen(PORT, () => {
      console.log(`
╔═══════════════════════════════════════════════════╗
║  AI Agent Platform Service (AGT)                  ║
║  Service #11 - Multi-agent Coordination           ║
╚═══════════════════════════════════════════════════╝

✓ Server running on port ${PORT}
✓ tRPC endpoint: http://localhost:${PORT}/trpc
✓ Health check: http://localhost:${PORT}/health
✓ API docs: http://localhost:${PORT}/api

Environment: ${process.env.NODE_ENV || 'development'}
Database: ${process.env.DATABASE_URL || 'local SQLite'}
      `);
    });
  } catch (error) {
    console.error('Failed to start server:', error);
    process.exit(1);
  }
}

main();

// Graceful shutdown
process.on('SIGINT', () => {
  console.log('\nShutting down gracefully...');
  process.exit(0);
});

process.on('SIGTERM', () => {
  console.log('\nShutting down gracefully...');
  process.exit(0);
});
