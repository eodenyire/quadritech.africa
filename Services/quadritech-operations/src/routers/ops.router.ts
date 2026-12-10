import { TRPCError } from "@trpc/server";
import { eq, and, desc, gte } from "drizzle-orm";
import { z } from "zod";
import { publicProcedure, router } from "@server/_core/trpc";
import { getDb, schema } from "@/db";
import {
  CreateIncidentSchema,
  UpdateIncidentSchema,
  CreateWorkflowSchema,
  CreateAutomationSchema,
  CreateCheckSchema,
  CreateMetricSchema,
  CreateAlertSchema,
  AcknowledgeAlertSchema,
} from "@/schemas";

async function logAuditEvent(
  workspaceId: number,
  actorId: number,
  action: string,
  resourceType: string,
  resourceId?: string,
  changes?: Record<string, { before: unknown; after: unknown }>,
  metadata?: Record<string, unknown>,
  req?: any
) {
  const db = await getDb();
  if (!db) return;

  try {
    await db.insert(schema.operationsAuditLog).values({
      workspaceId,
      actorId,
      action,
      resourceType,
      resourceId,
      changes,
      metadata,
      ipAddress: req?.ip,
      userAgent: req?.get?.("user-agent"),
    });
  } catch (error) {
    console.error("Failed to log audit event:", error);
  }
}

export const operationsRouter = router({
  /**
   * Workflows Router
   */
  workflows: router({
    list: publicProcedure
      .input(
        z.object({
          workspaceId: z.number().int().positive(),
          limit: z.number().int().min(1).max(100).default(20),
          offset: z.number().int().min(0).default(0),
        })
      )
      .query(async ({ input, ctx }) => {
        const userId = ctx.user?.id;
        if (!userId) throw new TRPCError({ code: "UNAUTHORIZED" });

        const db = await getDb();
        if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });

        const workflows = await db
          .select()
          .from(schema.operationsWorkflows)
          .where(
            and(
              eq(schema.operationsWorkflows.workspaceId, input.workspaceId),
              eq(schema.operationsWorkflows.archived, false)
            )
          )
          .limit(input.limit)
          .offset(input.offset);

        return workflows;
      }),

    create: publicProcedure.input(CreateWorkflowSchema).mutation(async ({ input, ctx }) => {
      const userId = ctx.user?.id;
      if (!userId) throw new TRPCError({ code: "UNAUTHORIZED" });

      const db = await getDb();
      if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });

      try {
        const result = await db.insert(schema.operationsWorkflows).values({
          ...input,
          createdBy: userId,
        });

        await logAuditEvent(input.workspaceId, userId, "create_workflow", "workflow", String(result.insertId));

        return { id: result.insertId };
      } catch (error) {
        throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });
      }
    }),

    getHistory: publicProcedure
      .input(z.object({ workflowId: z.number().int().positive(), limit: z.number().int().default(20) }))
      .query(async ({ input, ctx }) => {
        const db = await getDb();
        if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });

        const runs = await db
          .select()
          .from(schema.workflowRuns)
          .where(eq(schema.workflowRuns.workflowId, input.workflowId))
          .orderBy(desc(schema.workflowRuns.startedAt))
          .limit(input.limit);

        return runs;
      }),

    execute: publicProcedure
      .input(z.object({ id: z.number().int().positive(), workspaceId: z.number().int().positive() }))
      .mutation(async ({ input, ctx }) => {
        const userId = ctx.user?.id;
        if (!userId) throw new TRPCError({ code: "UNAUTHORIZED" });

        const db = await getDb();
        if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });

        try {
          const result = await db.insert(schema.workflowRuns).values({
            workflowId: input.id,
            status: "running",
          });

          await logAuditEvent(input.workspaceId, userId, "execute_workflow", "workflow_run", String(result.insertId));

          return { id: result.insertId, status: "running" };
        } catch (error) {
          throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });
        }
      }),
  }),

  /**
   * Incidents Router
   */
  incidents: router({
    list: publicProcedure
      .input(
        z.object({
          workspaceId: z.number().int().positive(),
          severity: z.enum(["critical", "high", "medium", "low"]).optional(),
          status: z.enum(["open", "investigating", "identified", "resolved", "closed"]).optional(),
          limit: z.number().int().min(1).max(100).default(20),
          offset: z.number().int().min(0).default(0),
        })
      )
      .query(async ({ input, ctx }) => {
        const userId = ctx.user?.id;
        if (!userId) throw new TRPCError({ code: "UNAUTHORIZED" });

        const db = await getDb();
        if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });

        let query = db
          .select()
          .from(schema.incidents)
          .where(eq(schema.incidents.workspaceId, input.workspaceId));

        if (input.severity) {
          query = query.where(eq(schema.incidents.severity, input.severity));
        }
        if (input.status) {
          query = query.where(eq(schema.incidents.status, input.status));
        }

        const incidents = await query
          .orderBy(desc(schema.incidents.createdAt))
          .limit(input.limit)
          .offset(input.offset);

        return incidents;
      }),

    create: publicProcedure.input(CreateIncidentSchema).mutation(async ({ input, ctx }) => {
      const userId = ctx.user?.id;
      if (!userId) throw new TRPCError({ code: "UNAUTHORIZED" });

      const db = await getDb();
      if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });

      try {
        const result = await db.insert(schema.incidents).values({
          ...input,
          createdBy: userId,
        });

        const incidentId = result.insertId as number;

        // Add timeline entry
        await db.insert(schema.incidentTimeline).values({
          incidentId,
          eventType: "created",
          description: `Incident created with severity ${input.severity}`,
          actorId: userId,
        });

        await logAuditEvent(input.workspaceId, userId, "create_incident", "incident", String(incidentId), undefined, {
          title: input.title,
          severity: input.severity,
        });

        return { id: incidentId };
      } catch (error) {
        throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });
      }
    }),

    update: publicProcedure.input(UpdateIncidentSchema).mutation(async ({ input, ctx }) => {
      const userId = ctx.user?.id;
      if (!userId) throw new TRPCError({ code: "UNAUTHORIZED" });

      const db = await getDb();
      if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });

      try {
        const existing = await db
          .select()
          .from(schema.incidents)
          .where(eq(schema.incidents.id, input.id))
          .limit(1);

        if (!existing || existing.length === 0) {
          throw new TRPCError({ code: "NOT_FOUND" });
        }

        await db
          .update(schema.incidents)
          .set({
            title: input.title ?? existing[0].title,
            description: input.description ?? existing[0].description,
            severity: input.severity ?? existing[0].severity,
            status: input.status ?? existing[0].status,
            assignedTo: input.assignedTo ?? existing[0].assignedTo,
            updatedAt: new Date(),
          })
          .where(eq(schema.incidents.id, input.id));

        // Add timeline entry if status changed
        if (input.status && input.status !== existing[0].status) {
          await db.insert(schema.incidentTimeline).values({
            incidentId: input.id,
            eventType: "status_changed",
            description: `Status changed from ${existing[0].status} to ${input.status}`,
            actorId: userId,
          });
        }

        await logAuditEvent(
          existing[0].workspaceId,
          userId,
          "update_incident",
          "incident",
          String(input.id)
        );

        return { success: true };
      } catch (error) {
        if (error instanceof TRPCError) throw error;
        throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });
      }
    }),

    getTimeline: publicProcedure
      .input(z.object({ incidentId: z.number().int().positive() }))
      .query(async ({ input, ctx }) => {
        const db = await getDb();
        if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });

        const timeline = await db
          .select()
          .from(schema.incidentTimeline)
          .where(eq(schema.incidentTimeline.incidentId, input.incidentId))
          .orderBy(desc(schema.incidentTimeline.timestamp));

        return timeline;
      }),
  }),

  /**
   * Automations Router
   */
  automations: router({
    list: publicProcedure
      .input(z.object({ workspaceId: z.number().int().positive() }))
      .query(async ({ input, ctx }) => {
        const db = await getDb();
        if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });

        const automations = await db
          .select()
          .from(schema.automations)
          .where(eq(schema.automations.workspaceId, input.workspaceId));

        return automations;
      }),

    create: publicProcedure.input(CreateAutomationSchema).mutation(async ({ input, ctx }) => {
      const userId = ctx.user?.id;
      if (!userId) throw new TRPCError({ code: "UNAUTHORIZED" });

      const db = await getDb();
      if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });

      try {
        const result = await db.insert(schema.automations).values({
          ...input,
          createdBy: userId,
        });

        await logAuditEvent(input.workspaceId, userId, "create_automation", "automation", String(result.insertId));

        return { id: result.insertId };
      } catch (error) {
        throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });
      }
    }),

    toggle: publicProcedure
      .input(z.object({ id: z.number().int().positive(), workspaceId: z.number().int().positive() }))
      .mutation(async ({ input, ctx }) => {
        const userId = ctx.user?.id;
        if (!userId) throw new TRPCError({ code: "UNAUTHORIZED" });

        const db = await getDb();
        if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });

        try {
          const existing = await db
            .select()
            .from(schema.automations)
            .where(eq(schema.automations.id, input.id))
            .limit(1);

          if (!existing || existing.length === 0) throw new TRPCError({ code: "NOT_FOUND" });

          await db
            .update(schema.automations)
            .set({ enabled: !existing[0].enabled })
            .where(eq(schema.automations.id, input.id));

          await logAuditEvent(input.workspaceId, userId, "toggle_automation", "automation", String(input.id));

          return { enabled: !existing[0].enabled };
        } catch (error) {
          if (error instanceof TRPCError) throw error;
          throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });
        }
      }),

    getHistory: publicProcedure
      .input(z.object({ automationId: z.number().int().positive(), limit: z.number().int().default(20) }))
      .query(async ({ input, ctx }) => {
        const db = await getDb();
        if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });

        const history = await db
          .select()
          .from(schema.automationExecutions)
          .where(eq(schema.automationExecutions.automationId, input.automationId))
          .orderBy(desc(schema.automationExecutions.triggeredAt))
          .limit(input.limit);

        return history;
      }),
  }),

  /**
   * Checks Router
   */
  checks: router({
    list: publicProcedure
      .input(z.object({ workspaceId: z.number().int().positive() }))
      .query(async ({ input, ctx }) => {
        const db = await getDb();
        if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });

        const checks = await db
          .select()
          .from(schema.infrastructureChecks)
          .where(eq(schema.infrastructureChecks.workspaceId, input.workspaceId));

        return checks;
      }),

    create: publicProcedure.input(CreateCheckSchema).mutation(async ({ input, ctx }) => {
      const userId = ctx.user?.id;
      if (!userId) throw new TRPCError({ code: "UNAUTHORIZED" });

      const db = await getDb();
      if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });

      try {
        const result = await db.insert(schema.infrastructureChecks).values({
          ...input,
        });

        await logAuditEvent(input.workspaceId, userId, "create_check", "check", String(result.insertId));

        return { id: result.insertId };
      } catch (error) {
        throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });
      }
    }),

    getResults: publicProcedure
      .input(z.object({ checkId: z.number().int().positive(), limit: z.number().int().default(50) }))
      .query(async ({ input, ctx }) => {
        const db = await getDb();
        if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });

        const results = await db
          .select()
          .from(schema.checkResults)
          .where(eq(schema.checkResults.checkId, input.checkId))
          .orderBy(desc(schema.checkResults.timestamp))
          .limit(input.limit);

        return results;
      }),
  }),

  /**
   * Metrics Router
   */
  metrics: router({
    query: publicProcedure
      .input(
        z.object({
          workspaceId: z.number().int().positive(),
          metricName: z.string(),
          hoursBack: z.number().int().default(24),
        })
      )
      .query(async ({ input, ctx }) => {
        const db = await getDb();
        if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });

        const sinceTime = new Date(Date.now() - input.hoursBack * 60 * 60 * 1000);

        const metrics = await db
          .select()
          .from(schema.operationalMetrics)
          .where(
            and(
              eq(schema.operationalMetrics.workspaceId, input.workspaceId),
              eq(schema.operationalMetrics.metricName, input.metricName),
              gte(schema.operationalMetrics.timestamp, sinceTime)
            )
          )
          .orderBy(desc(schema.operationalMetrics.timestamp));

        return metrics;
      }),

    record: publicProcedure.input(CreateMetricSchema).mutation(async ({ input, ctx }) => {
      const db = await getDb();
      if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });

      try {
        const result = await db.insert(schema.operationalMetrics).values(input);
        return { id: result.insertId };
      } catch (error) {
        throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });
      }
    }),
  }),

  /**
   * Alerts Router
   */
  alerts: router({
    list: publicProcedure
      .input(
        z.object({
          workspaceId: z.number().int().positive(),
          severity: z.enum(["critical", "high", "medium", "low", "info"]).optional(),
          limit: z.number().int().default(50),
        })
      )
      .query(async ({ input, ctx }) => {
        const db = await getDb();
        if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });

        let query = db
          .select()
          .from(schema.alerts)
          .where(eq(schema.alerts.workspaceId, input.workspaceId));

        if (input.severity) {
          query = query.where(eq(schema.alerts.severity, input.severity));
        }

        const alerts = await query
          .orderBy(desc(schema.alerts.createdAt))
          .limit(input.limit);

        return alerts;
      }),

    create: publicProcedure.input(CreateAlertSchema).mutation(async ({ input, ctx }) => {
      const db = await getDb();
      if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });

      try {
        const result = await db.insert(schema.alerts).values(input);
        return { id: result.insertId };
      } catch (error) {
        throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });
      }
    }),

    acknowledge: publicProcedure.input(AcknowledgeAlertSchema).mutation(async ({ input, ctx }) => {
      const db = await getDb();
      if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });

      try {
        await db
          .update(schema.alerts)
          .set({ status: "acknowledged" })
          .where(eq(schema.alerts.id, input.id));

        return { success: true };
      } catch (error) {
        throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });
      }
    }),
  }),

  /**
   * Audit Log Router
   */
  audit: router({
    list: publicProcedure
      .input(
        z.object({
          workspaceId: z.number().int().positive(),
          limit: z.number().int().default(50),
          offset: z.number().int().default(0),
        })
      )
      .query(async ({ input, ctx }) => {
        const db = await getDb();
        if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });

        const logs = await db
          .select()
          .from(schema.operationsAuditLog)
          .where(eq(schema.operationsAuditLog.workspaceId, input.workspaceId))
          .orderBy(desc(schema.operationsAuditLog.timestamp))
          .limit(input.limit)
          .offset(input.offset);

        return logs;
      }),
  }),
});
