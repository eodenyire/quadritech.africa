import express, { Express } from 'express';
import cors from 'cors';
import { createHTTPHandler } from '@trpc/server/adapters/standalone';
import { appRouter } from './routers/api.router';
import { config } from './config';
import { getDb } from './db';
import { auditMiddleware } from './middleware/audit';

const app: Express = express();

// ==================== MIDDLEWARE ====================
app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ limit: '50mb', extended: true }));
app.use(cors({
  origin: config.cors.origin,
  credentials: true,
}));

// Audit logging middleware
app.use(auditMiddleware);

// ==================== HEALTH CHECK ====================
app.get('/health', (req, res) => {
  res.json({
    status: 'ok',
    service: 'API & Integration Gateway (API)',
    port: config.port,
    environment: config.nodeEnv,
    timestamp: new Date().toISOString(),
  });
});

// ==================== tRPC ROUTER ====================
// Mount tRPC at /trpc
const handler = createHTTPHandler({
  router: appRouter,
  createContext: () => ({
    user: undefined, // Would be populated from JWT
  }),
  onError: ({ error, path, type }) => {
    console.error(`[tRPC Error] ${type} at ${path}:`, error.message);
  },
});

app.use('/trpc', (req, res) => {
  handler(req, res);
});

// ==================== API INFO ====================
app.get('/info', (req, res) => {
  res.json({
    service: 'Quadritech API & Integration Gateway',
    version: '1.0.0',
    description: 'Complete API management and integration gateway with webhooks, OAuth, rate limiting, and analytics',
    endpoints: {
      trpc: '/trpc',
      health: '/health',
      info: '/info',
      docs: '/docs',
    },
    features: [
      'API Route Management',
      'Webhook Configuration & Delivery',
      'OAuth 2.0 Support',
      'Rate Limiting',
      'API Analytics',
      'Audit Logging',
      'Integration Management',
    ],
  });
});

// ==================== DOCUMENTATION ====================
app.get('/docs', (req, res) => {
  res.json({
    title: 'API & Integration Gateway Documentation',
    baseUrl: config.apiBaseUrl,
    version: '1.0.0',
    routers: {
      routes: {
        description: 'API route management',
        endpoints: ['list', 'create', 'update', 'delete', 'deprecate'],
      },
      versions: {
        description: 'API version management',
        endpoints: ['list', 'create', 'update', 'delete'],
      },
      webhooks: {
        description: 'Webhook configuration and management',
        endpoints: ['list', 'create', 'update', 'delete', 'test', 'getDeliveries'],
      },
      integrations: {
        description: 'Third-party integration management',
        endpoints: ['list', 'create', 'update', 'delete', 'healthCheck'],
      },
      oauth: {
        description: 'OAuth 2.0 authentication',
        endpoints: {
          clients: ['list', 'create', 'update', 'delete'],
          auth: ['authorize', 'token', 'revoke'],
        },
      },
      rateLimits: {
        description: 'Rate limiting configuration',
        endpoints: ['set', 'check'],
      },
      analytics: {
        description: 'API usage analytics',
        endpoints: ['list', 'summary'],
      },
      audit: {
        description: 'Audit trail and logging',
        endpoints: ['logs', 'details'],
      },
    },
  });
});

// ==================== ERROR HANDLING ====================
app.use((err: any, req: express.Request, res: express.Response, next: Function) => {
  console.error('[Error]', err);
  res.status(500).json({
    error: {
      code: 'INTERNAL_SERVER_ERROR',
      message: 'Internal Server Error',
      ...(config.isDevelopment && { details: err.message }),
    },
    timestamp: new Date().toISOString(),
  });
});

// 404 Handler
app.use((req, res) => {
  res.status(404).json({
    error: {
      code: 'NOT_FOUND',
      message: `Route ${req.path} not found`,
    },
    timestamp: new Date().toISOString(),
  });
});

// ==================== SERVER START ====================
const PORT = config.port;

async function startServer() {
  try {
    // Initialize database
    await getDb();
    console.log('✓ Database initialized');

    // Start server
    app.listen(PORT, () => {
      console.log(`
╔════════════════════════════════════════════════════════════╗
║  Quadritech API & Integration Gateway                      ║
╚════════════════════════════════════════════════════════════╝

✓ Service running on http://localhost:${PORT}

Endpoints:
  • tRPC API:      http://localhost:${PORT}/trpc
  • Health Check:  http://localhost:${PORT}/health
  • Info:          http://localhost:${PORT}/info
  • Documentation: http://localhost:${PORT}/docs

Features:
  • API Route Management
  • Webhook Configuration & Delivery
  • OAuth 2.0 Support
  • Rate Limiting
  • API Analytics
  • Integration Management
  • Full Audit Logging

Environment: ${config.nodeEnv}
Database: ${config.database.url.split('@')[1] || 'configured'}
      `);
    });
  } catch (error) {
    console.error('✗ Failed to start server:', error);
    process.exit(1);
  }
}

startServer();

export default app;
