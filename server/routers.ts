import { COOKIE_NAME } from "@shared/const";
import { getSessionCookieOptions } from "./_core/cookies";
import { systemRouter } from "./_core/systemRouter";
import { publicProcedure, router, workspaceProcedure } from "./_core/trpc";
import { getWorkspaceReadiness } from "./workspace/access";

export const appRouter = router({
    // if you need to use socket.io, read and register route in server/_core/index.ts, all api should start with '/api/' so that the gateway can route correctly
  system: systemRouter,
  auth: router({
    me: publicProcedure.query(opts => opts.ctx.user),
    logout: publicProcedure.mutation(({ ctx }) => {
      const cookieOptions = getSessionCookieOptions(ctx.req);
      ctx.res.clearCookie(COOKIE_NAME, { ...cookieOptions, maxAge: -1 });
      return {
        success: true,
      } as const;
    }),
  }),

  workspace: router({
    // Public readiness contains no user, tenant, or customer data.
    readiness: publicProcedure.query(() => getWorkspaceReadiness()),
    // This is deliberately unusable until a validated Quadritech Identity adapter populates context.
    session: workspaceProcedure.query(({ ctx }) => ({
      subject: ctx.workspaceIdentity.subject,
      tenantId: ctx.workspaceIdentity.tenantId,
      roles: ctx.workspaceIdentity.roles,
    })),
  }),

  // TODO: add feature routers here, e.g.
  // todo: router({
  //   list: protectedProcedure.query(({ ctx }) =>
  //     db.getUserTodos(ctx.user.id)
  //   ),
  // }),
});

export type AppRouter = typeof appRouter;
