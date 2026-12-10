import { router, publicProcedure, protectedProcedure } from "./init";
import { authRouter } from "./routers/authRouter";
import { productsRouter } from "./routers/productsRouter";
import { tenantRouter } from "./routers/tenant";
import { subscriptionRouter } from "./routers/subscription";
import { productRouter } from "./routers/product";
import { auditRouter } from "./routers/audit";
import { contentRouter } from "./routers/content";
import { demoRouter } from "./routers/demo";
import { healthRouter } from "./routers/health";
import { integrationRouter } from "./routers/integration";
import { z } from "zod";

/**
 * Main tRPC router combining all domain routers
 * 
 * Router structure:
 * - auth: Authentication (login, logout, get current user)
 * - products: Product launcher (list, launch, health)
 * - tenant: Manage Quadritech tenants/organizations
 * - subscription: Manage tenant subscriptions and billing
 * - product: Product registry (all 12 services)
 * - content: Website CMS with editorial workflow
 * - demo: Demo environment management (Phase 4)
 * - health: Product health aggregation (Phase 5)
 * - integration: External integrations (Phase 5)
 * - audit: Immutable audit log
 */
export const appRouter = router({
  // Health endpoint - public
  health: publicProcedure.query(async () => {
    return {
      status: "ok",
      service: "qcc",
      timestamp: new Date().toISOString(),
    };
  }),

  // Status endpoint - requires auth
  status: protectedProcedure.query(async ({ ctx }) => {
    return {
      status: "authenticated",
      user: {
        id: ctx.user?.id,
        email: ctx.user?.email,
        roles: ctx.user?.roles,
      },
      timestamp: new Date().toISOString(),
    };
  }),

  // Echo for testing
  echo: protectedProcedure
    .input(z.object({ message: z.string() }))
    .query(({ input }) => {
      return {
        echo: input.message,
        timestamp: new Date().toISOString(),
      };
    }),

  // Phase 1 Core Routers
  auth: authRouter,
  products: productsRouter,

  // Domain routers (Phase 2+)
  tenant: tenantRouter,
  subscription: subscriptionRouter,
  product: productRouter,
  content: contentRouter,
  demo: demoRouter,
  health: healthRouter,
  integration: integrationRouter,
  audit: auditRouter,
});

export type AppRouter = typeof appRouter;
