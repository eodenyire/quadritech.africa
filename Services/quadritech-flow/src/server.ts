import express, { Express } from 'express';
import cors from 'cors';
import { createHTTPHandler } from '@trpc/server/adapters/standalone';
import { appRouter } from './routers/flow.router';
import { config } from './config';

const app: Express = express();

// ==================== MIDDLEWARE ====================
app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ limit: '50mb', extended: true }));
app.use(cors());

// Health check
app.get('/health', (req, res) => {
  res.json({
    status: 'ok',
    service: 'Flow (Workflow Orchestration)',
    timestamp: new Date().toISOString(),
  });
});

// ==================== tRPC ROUTER ====================
const handler = createHTTPHandler({
  router: appRouter,
  createContext: () => ({}),
  onError: ({ error, path }) => {
    console.error(`Error in tRPC path: ${path}:`, error);
  },
});

app.use('/trpc', (req, res) => {
  handler(req, res);
});

// ==================== ERROR HANDLING ====================
app.use((err: any, req: express.Request, res: express.Response, next: Function) => {
  console.error('Unhandled error:', err);
  res.status(500).json({
    error: 'Internal Server Error',
    message: config.isDevelopment ? err.message : undefined,
  });
});

// 404 Handler
app.use((req, res) => {
  res.status(404).json({ error: 'Not Found' });
});

// ==================== SERVER START ====================
const PORT = config.port;
app.listen(PORT, () => {
  console.log(`✓ Flow service running on http://localhost:${PORT}`);
  console.log(`  - tRPC routes: http://localhost:${PORT}/trpc`);
  console.log(`  - Health check: http://localhost:${PORT}/health`);
});

export default app;
