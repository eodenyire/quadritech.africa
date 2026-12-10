import { initTRPC, TRPCError } from "@trpc/server";
import { CreateNextContextOptions } from "@trpc/server/adapters/express";
import { logger } from "@/utils/logger";

interface User {
  id: string;
  workspaceId: string;
  email: string;
  role: string;
}

export interface Context {
  user?: User;
  req?: CreateNextContextOptions["req"];
}

function createContext(opts?: CreateNextContextOptions): Context {
  const user = (opts?.req as any)?.user as User | undefined;
  return { user, req: opts?.req };
}

const t = initTRPC.context<Context>().create({
  errorFormatter: ({ shape, error }) => {
    logger.error(
      {
        code: shape.code,
        message: shape.message,
        cause: error.cause,
      },
      "tRPC Error"
    );
    return shape;
  },
});

export const router = t.router;
export const publicProcedure = t.procedure;

export const protectedProcedure = t.procedure.use(async (opts) => {
  const { ctx } = opts;

  if (!ctx.user) {
    throw new TRPCError({
      code: "UNAUTHORIZED",
      message: "Authentication required",
    });
  }

  return opts.next({
    ctx: {
      ...ctx,
      user: ctx.user,
    },
  });
});

export const workspaceProcedure = protectedProcedure.use(async (opts) => {
  const { ctx } = opts;

  if (!ctx.user?.workspaceId) {
    throw new TRPCError({
      code: "FORBIDDEN",
      message: "Workspace context required",
    });
  }

  return opts.next({
    ctx: {
      ...ctx,
      user: ctx.user,
    },
  });
});

export { createContext };
