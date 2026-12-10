import { initTRPC, TRPCError } from "@trpc/server";
import * as trpcExpress from "@trpc/server/adapters/express";
import { ZodError } from "zod";
import { QCCUser } from "../utils/auth";
import { toTRPCError } from "../utils/errors";

/**
 * Context type passed to all tRPC procedures
 */
export interface Context {
  user?: QCCUser;
  correlationId?: string;
  req?: trpcExpress.CreateExpressContextOptions["req"];
  res?: trpcExpress.CreateExpressContextOptions["res"];
}

/**
 * Create tRPC context from Express request
 */
export const createContext = async ({
  req,
  res,
}: trpcExpress.CreateExpressContextOptions): Promise<Context> => {
  return {
    user: (req as any).user,
    correlationId: (req as any).correlationId,
    req,
    res,
  };
};

/**
 * Initialize tRPC with context
 */
const t = initTRPC.context<Context>().create({
  errorFormatter({ shape, error }) {
    return {
      ...shape,
      data: {
        ...shape.data,
        zodError:
          error.cause instanceof ZodError ? error.cause.flatten() : null,
      },
    };
  },
});

/**
 * Base middleware that logs procedure calls
 */
const loggerMiddleware = t.middleware(async ({ path, type, next }) => {
  const start = Date.now();
  const result = await next();
  const duration = Date.now() - start;

  console.log({
    level: "debug",
    type,
    path,
    duration: `${duration}ms`,
    success: result.ok,
  });

  return result;
});

/**
 * Public procedure - accessible to anyone
 */
export const publicProcedure = t.procedure.use(loggerMiddleware);

/**
 * Protected procedure - requires authentication
 */
export const protectedProcedure = t.procedure
  .use(loggerMiddleware)
  .use(async ({ ctx, next }) => {
    if (!ctx.user) {
      throw new TRPCError({
        code: "UNAUTHORIZED",
        message: "Authentication required",
      });
    }
    return next({
      ctx: {
        ...ctx,
        user: ctx.user,
      },
    });
  });

/**
 * Admin procedure - requires admin role
 */
export const adminProcedure = protectedProcedure.use(async ({ ctx, next }) => {
  if (!ctx.user?.roles.includes("admin")) {
    throw new TRPCError({
      code: "FORBIDDEN",
      message: "Admin role required",
    });
  }
  return next();
});

/**
 * Router type
 */
export const router = t.router;

/**
 * Middleware to audit mutations
 */
export const auditMiddleware = t.middleware(async ({ path, type, next, ctx }) => {
  const result = await next();

  // Log mutations to audit log
  if (type === "mutation" && result.ok && ctx.user) {
    console.log({
      level: "audit",
      action: path,
      userId: ctx.user.id,
      correlationId: ctx.correlationId,
    });
  }

  return result;
});

/**
 * Mutation procedure with audit logging
 */
export const mutationProcedure = protectedProcedure.use(auditMiddleware);

export type { Context };
export default t;
