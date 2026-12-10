import { initTRPC } from '@trpc/server';
import { CreateExpressContextOptions } from '@trpc/server/adapters/express';
import { v4 as uuidv4 } from 'uuid';

export const createContext = (_opts: CreateExpressContextOptions) => {
  const requestId = uuidv4();
  const startTime = Date.now();

  return {
    requestId,
    startTime,
    userId: _opts.req.headers['x-user-id'] as string,
    userAgent: _opts.req.get('user-agent'),
    ip: _opts.req.ip,
  };
};

export type Context = Awaited<ReturnType<typeof createContext>>;

const t = initTRPC.context<Context>().create();

export const router = t.router;
export const procedure = t.procedure;
export const middleware = t.middleware;
