import { z } from "zod";
import { TRPCError } from "@trpc/server";
import { eq, and, desc, limit, offset } from "drizzle-orm";
import { getDatabase, schema } from "@/db/client";
import { router, workspaceProcedure, publicProcedure } from "../trpc";
import {
  ListAlertsSchema,
  AcknowledgeAlertSchema,
  ResolveAlertSchema,
  CreateAlertSchema,
} from "@/schemas/alerts";
import { logAudit } from "@/utils/audit";
import { logger } from "@/utils/logger";
import { v4 as uuidv4 } from "uuid";

export const alertsRouter = router({
  list: workspaceProcedure
    .input(ListAlertsSchema)
    .query(async ({ ctx, input }) => {
      const db = getDatabase();
      const { user } = ctx;

      if (!user?.workspaceId) {
        throw new TRPCError({ code: "UNAUTHORIZED" });
      }

      const filters = [eq(schema.alerts.workspaceId, user.workspaceId)];

      if (input.severity) {
        filters.push(eq(schema.alerts.severity, input.severity));
      }

      if (input.status) {
        filters.push(eq(schema.alerts.status, input.status));
      }

      const alerts = await db
        .select()
        .from(schema.alerts)
        .where(and(...filters))
        .orderBy(desc(schema.alerts.createdAt))
        .limit(input.limit)
        .offset(input.offset);

      return alerts;
    }),

  create: publicProcedure
    .input(
      CreateAlertSchema.extend({
        workspaceId: z.string().uuid(),
      })
    )
    .mutation(async ({ input }) => {
      const db = getDatabase();

      const id = uuidv4();

      await db.insert(schema.alerts).values({
        id,
        workspaceId: input.workspaceId,
        severity: input.severity,
        message: input.message,
        source: input.source,
        status: "active",
        metadata: input.metadata,
      });

      logger.info(
        {
          alertId: id,
          severity: input.severity,
          source: input.source,
        },
        "Alert created"
      );

      return { id };
    }),

  get: workspaceProcedure
    .input(z.object({ id: z.string().uuid() }))
    .query(async ({ ctx, input }) => {
      const db = getDatabase();
      const { user } = ctx;

      if (!user?.workspaceId) {
        throw new TRPCError({ code: "UNAUTHORIZED" });
      }

      const alert = await db
        .select()
        .from(schema.alerts)
        .where(
          and(
            eq(schema.alerts.id, input.id),
            eq(schema.alerts.workspaceId, user.workspaceId)
          )
        )
        .limit(1);

      if (!alert.length) {
        throw new TRPCError({
          code: "NOT_FOUND",
          message: "Alert not found",
        });
      }

      return alert[0];
    }),

  acknowledge: workspaceProcedure
    .input(
      z.object({
        id: z.string().uuid(),
        note: z.string().optional(),
      })
    )
    .mutation(async ({ ctx, input }) => {
      const db = getDatabase();
      const { user } = ctx;

      if (!user?.workspaceId) {
        throw new TRPCError({ code: "UNAUTHORIZED" });
      }

      const existing = await db
        .select()
        .from(schema.alerts)
        .where(
          and(
            eq(schema.alerts.id, input.id),
            eq(schema.alerts.workspaceId, user.workspaceId)
          )
        )
        .limit(1);

      if (!existing.length) {
        throw new TRPCError({
          code: "NOT_FOUND",
          message: "Alert not found",
        });
      }

      const now = new Date();

      await db
        .update(schema.alerts)
        .set({
          status: "acknowledged",
          acknowledgedBy: user.id,
          acknowledgedAt: now,
        })
        .where(eq(schema.alerts.id, input.id));

      await logAudit({
        workspaceId: user.workspaceId,
        actorId: user.id,
        action: "acknowledge",
        resourceType: "alert",
        resourceId: input.id,
        description: input.note || "Alert acknowledged",
      });

      logger.info(
        { alertId: input.id },
        "Alert acknowledged"
      );

      return { success: true };
    }),

  resolve: workspaceProcedure
    .input(
      z.object({
        id: z.string().uuid(),
        note: z.string().optional(),
      })
    )
    .mutation(async ({ ctx, input }) => {
      const db = getDatabase();
      const { user } = ctx;

      if (!user?.workspaceId) {
        throw new TRPCError({ code: "UNAUTHORIZED" });
      }

      const existing = await db
        .select()
        .from(schema.alerts)
        .where(
          and(
            eq(schema.alerts.id, input.id),
            eq(schema.alerts.workspaceId, user.workspaceId)
          )
        )
        .limit(1);

      if (!existing.length) {
        throw new TRPCError({
          code: "NOT_FOUND",
          message: "Alert not found",
        });
      }

      const now = new Date();

      await db
        .update(schema.alerts)
        .set({
          status: "resolved",
          resolvedAt: now,
        })
        .where(eq(schema.alerts.id, input.id));

      await logAudit({
        workspaceId: user.workspaceId,
        actorId: user.id,
        action: "update",
        resourceType: "alert",
        resourceId: input.id,
        changes: {
          status: { old: existing[0].status, new: "resolved" },
        },
        description: input.note || "Alert resolved",
      });

      logger.info(
        { alertId: input.id },
        "Alert resolved"
      );

      return { success: true };
    }),

  countByStatus: workspaceProcedure.query(async ({ ctx }) => {
    const db = getDatabase();
    const { user } = ctx;

    if (!user?.workspaceId) {
      throw new TRPCError({ code: "UNAUTHORIZED" });
    }

    const alerts = await db
      .select()
      .from(schema.alerts)
      .where(eq(schema.alerts.workspaceId, user.workspaceId));

    const counts = {
      active: 0,
      acknowledged: 0,
      resolved: 0,
    };

    alerts.forEach((alert) => {
      if (alert.status === "active") counts.active++;
      else if (alert.status === "acknowledged") counts.acknowledged++;
      else if (alert.status === "resolved") counts.resolved++;
    });

    return counts;
  }),

  countBySeverity: workspaceProcedure.query(async ({ ctx }) => {
    const db = getDatabase();
    const { user } = ctx;

    if (!user?.workspaceId) {
      throw new TRPCError({ code: "UNAUTHORIZED" });
    }

    const alerts = await db
      .select()
      .from(schema.alerts)
      .where(
        and(
          eq(schema.alerts.workspaceId, user.workspaceId),
          eq(schema.alerts.status, "active")
        )
      );

    const counts = {
      critical: 0,
      high: 0,
      medium: 0,
      low: 0,
      info: 0,
    };

    alerts.forEach((alert) => {
      counts[alert.severity as keyof typeof counts]++;
    });

    return counts;
  }),
});
