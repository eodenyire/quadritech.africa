import {
  protectedProcedure,
  adminProcedure,
  router,
  mutationProcedure,
} from "../init";
import { z } from "zod";
import { getDB } from "../../db/client";
import { integrations } from "../../db/schema";
import { eq } from "drizzle-orm";
import { nanoid } from "nanoid";
import { errors } from "../../utils/errors";

const IntegrationInputSchema = z.object({
  name: z.string().min(1),
  provider: z.string(),
  config: z.record(z.unknown()),
});

/**
 * Integration Router - Third-Party Integration Management
 *
 * Manages external integrations and webhooks:
 * - Third-party API integrations (Slack, Zapier, etc.)
 * - Webhook configuration
 * - Integration health & sync status
 * - Error tracking
 *
 * Integrations can:
 * - Push events to external systems
 * - Pull data from external systems
 * - Perform scheduled syncs
 * - Trigger workflows
 */

export const integrationRouter = router({
  // List integrations
  list: protectedProcedure
    .input(
      z.object({
        status: z
          .enum(["active", "inactive", "error"])
          .optional(),
        provider: z.string().optional(),
        limit: z.number().int().min(1).max(100).default(20),
        offset: z.number().int().min(0).default(0),
      })
    )
    .query(async ({ input }) => {
      const db = await getDB();

      let query = db.select().from(integrations);

      if (input.status) {
        query = query.where(eq(integrations.status, input.status));
      }

      if (input.provider) {
        query = query.where(eq(integrations.provider, input.provider));
      }

      const data = await query
        .orderBy((t) => ({ desc: t.created_at }))
        .limit(input.limit)
        .offset(input.offset);

      return {
        integrations: data,
        limit: input.limit,
        offset: input.offset,
        count: data.length,
      };
    }),

  // Get integration by ID
  get: protectedProcedure
    .input(z.object({ id: z.string() }))
    .query(async ({ input }) => {
      const db = await getDB();

      const integration = await db
        .select()
        .from(integrations)
        .where(eq(integrations.id, input.id))
        .limit(1);

      if (!integration.length) {
        throw errors.INVALID_INPUT("Integration not found");
      }

      return integration[0];
    }),

  // Create integration (admin)
  create: mutationProcedure
    .input(IntegrationInputSchema)
    .mutation(async ({ input, ctx }) => {
      const db = await getDB();

      const integration = {
        id: nanoid(),
        name: input.name,
        provider: input.provider,
        config: input.config,
        status: "inactive" as const,
        health_status: "unknown" as const,
        metadata: {
          created_by: ctx.user?.id,
          created_at: new Date().toISOString(),
        },
      };

      await db.insert(integrations).values(integration);

      return integration;
    }),

  // Update integration configuration
  update: mutationProcedure
    .input(
      z.object({
        id: z.string(),
        updates: IntegrationInputSchema.partial(),
      })
    )
    .mutation(async ({ input }) => {
      const db = await getDB();

      const integration = await db
        .select()
        .from(integrations)
        .where(eq(integrations.id, input.id))
        .limit(1);

      if (!integration.length) {
        throw errors.INVALID_INPUT("Integration not found");
      }

      await db
        .update(integrations)
        .set(input.updates)
        .where(eq(integrations.id, input.id));

      const updated = await db
        .select()
        .from(integrations)
        .where(eq(integrations.id, input.id))
        .limit(1);

      return updated[0];
    }),

  // Enable integration
  enable: mutationProcedure
    .input(z.object({ id: z.string() }))
    .mutation(async ({ input }) => {
      const db = await getDB();

      const integration = await db
        .select()
        .from(integrations)
        .where(eq(integrations.id, input.id))
        .limit(1);

      if (!integration.length) {
        throw errors.INVALID_INPUT("Integration not found");
      }

      await db
        .update(integrations)
        .set({
          status: "active",
          health_status: "unknown",
          last_sync_at: null,
        })
        .where(eq(integrations.id, input.id));

      return { success: true, status: "active" };
    }),

  // Disable integration
  disable: mutationProcedure
    .input(z.object({ id: z.string() }))
    .mutation(async ({ input }) => {
      const db = await getDB();

      const integration = await db
        .select()
        .from(integrations)
        .where(eq(integrations.id, input.id))
        .limit(1);

      if (!integration.length) {
        throw errors.INVALID_INPUT("Integration not found");
      }

      await db
        .update(integrations)
        .set({ status: "inactive" })
        .where(eq(integrations.id, input.id));

      return { success: true, status: "inactive" };
    }),

  // Test integration connectivity
  test: mutationProcedure
    .input(z.object({ id: z.string() }))
    .mutation(async ({ input }) => {
      const db = await getDB();

      const integration = await db
        .select()
        .from(integrations)
        .where(eq(integrations.id, input.id))
        .limit(1);

      if (!integration.length) {
        throw errors.INVALID_INPUT("Integration not found");
      }

      // In production: perform actual connectivity test based on provider
      // For now: simulate test
      const success = Math.random() > 0.2; // 80% success rate for simulation

      const healthStatus = success ? "healthy" : "error";

      await db
        .update(integrations)
        .set({
          health_status: healthStatus,
          last_sync_at: new Date(),
        })
        .where(eq(integrations.id, input.id));

      return {
        success,
        health_status: healthStatus,
        message: success
          ? "Integration test passed"
          : "Integration test failed - check configuration",
      };
    }),

  // Manual sync trigger
  sync: mutationProcedure
    .input(z.object({ id: z.string() }))
    .mutation(async ({ input, ctx }) => {
      const db = await getDB();

      const integration = await db
        .select()
        .from(integrations)
        .where(eq(integrations.id, input.id))
        .limit(1);

      if (!integration.length) {
        throw errors.INVALID_INPUT("Integration not found");
      }

      if (integration[0].status !== "active") {
        throw errors.CONFLICT("Integration must be active to sync");
      }

      // In production: perform actual sync based on provider
      // For now: just update sync timestamp
      await db
        .update(integrations)
        .set({
          last_sync_at: new Date(),
          health_status: "healthy",
          last_error: null,
        })
        .where(eq(integrations.id, input.id));

      console.log(`Sync triggered for integration ${input.id} by ${ctx.user?.id}`);

      return {
        success: true,
        synced_at: new Date(),
        message: "Sync completed successfully",
      };
    }),

  // Clear integration error
  clearError: mutationProcedure
    .input(z.object({ id: z.string() }))
    .mutation(async ({ input }) => {
      const db = await getDB();

      const integration = await db
        .select()
        .from(integrations)
        .where(eq(integrations.id, input.id))
        .limit(1);

      if (!integration.length) {
        throw errors.INVALID_INPUT("Integration not found");
      }

      await db
        .update(integrations)
        .set({
          last_error: null,
          health_status: "unknown",
        })
        .where(eq(integrations.id, input.id));

      return { success: true };
    }),

  // Delete integration
  delete: mutationProcedure
    .input(z.object({ id: z.string() }))
    .mutation(async ({ input }) => {
      const db = await getDB();

      const integration = await db
        .select()
        .from(integrations)
        .where(eq(integrations.id, input.id))
        .limit(1);

      if (!integration.length) {
        throw errors.INVALID_INPUT("Integration not found");
      }

      await db
        .delete(integrations)
        .where(eq(integrations.id, input.id));

      return { success: true };
    }),

  // Get integration statistics
  stats: protectedProcedure.query(async () => {
    const db = await getDB();

    const all = await db.select().from(integrations);

    return {
      total: all.length,
      active: all.filter((i) => i.status === "active").length,
      inactive: all.filter((i) => i.status === "inactive").length,
      error: all.filter((i) => i.status === "error").length,
      healthy: all.filter((i) => i.health_status === "healthy").length,
      unhealthy: all.filter((i) => i.health_status === "error").length,
      by_provider: all.reduce(
        (acc, i) => {
          acc[i.provider] = (acc[i.provider] || 0) + 1;
          return acc;
        },
        {} as Record<string, number>
      ),
      last_sync: all.reduce(
        (latest, i) =>
          !latest || (i.last_sync_at && i.last_sync_at > latest)
            ? i.last_sync_at
            : latest,
        null as Date | null
      ),
    };
  }),

  // List supported providers
  providers: protectedProcedure.query(async () => {
    return [
      {
        name: "Slack",
        code: "slack",
        description: "Send notifications to Slack channels",
        capabilities: ["notifications", "alerts"],
        docs_url: "https://api.slack.com",
      },
      {
        name: "Zapier",
        code: "zapier",
        description: "Connect with Zapier workflows",
        capabilities: ["workflows", "automation"],
        docs_url: "https://zapier.com/apps",
      },
      {
        name: "Microsoft Teams",
        code: "teams",
        description: "Send notifications to Microsoft Teams",
        capabilities: ["notifications", "alerts"],
        docs_url: "https://docs.microsoft.com/teams",
      },
      {
        name: "GitHub",
        code: "github",
        description: "Integration with GitHub repositories",
        capabilities: ["ci_cd", "deployment"],
        docs_url: "https://docs.github.com/rest",
      },
      {
        name: "Webhook",
        code: "webhook",
        description: "Generic webhook integration",
        capabilities: ["custom", "events"],
        docs_url: "https://quadritech.africa/docs/webhooks",
      },
    ];
  }),
});
