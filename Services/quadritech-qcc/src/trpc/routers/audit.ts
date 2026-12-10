import { protectedProcedure, adminProcedure, router } from "../init";
import { z } from "zod";
import { getDB } from "../../db/client";
import { audit_logs } from "../../db/schema";
import { eq, and, gte, lte, like } from "drizzle-orm";
import { errors } from "../../utils/errors";

/**
 * Audit Log Router
 * 
 * All mutations in QCC are logged here with:
 * - Actor (who made the change)
 * - Action (what operation)
 * - Resource (what was changed)
 * - Before/After state (for change tracking)
 * - Signature (for integrity verification)
 * 
 * Logs are immutable - this router provides read-only access
 */
export const auditRouter = router({
  // List audit logs (admin only)
  list: adminProcedure
    .input(
      z.object({
        actor_id: z.string().optional(),
        action: z.string().optional(),
        resource_type: z.string().optional(),
        resource_id: z.string().optional(),
        from_date: z.date().optional(),
        to_date: z.date().optional(),
        limit: z.number().int().min(1).max(1000).default(100),
        offset: z.number().int().min(0).default(0),
      })
    )
    .query(async ({ input }) => {
      const db = await getDB();

      let query = db.select().from(audit_logs);

      if (input.actor_id) {
        query = query.where(eq(audit_logs.actor_id, input.actor_id));
      }

      if (input.action) {
        query = query.where(eq(audit_logs.action, input.action));
      }

      if (input.resource_type) {
        query = query.where(
          eq(audit_logs.resource_type, input.resource_type)
        );
      }

      if (input.resource_id) {
        query = query.where(
          eq(audit_logs.resource_id, input.resource_id)
        );
      }

      if (input.from_date) {
        query = query.where(gte(audit_logs.created_at, input.from_date));
      }

      if (input.to_date) {
        query = query.where(lte(audit_logs.created_at, input.to_date));
      }

      const data = await query
        .orderBy((t) => ({ desc: t.created_at }))
        .limit(input.limit)
        .offset(input.offset);

      return {
        logs: data,
        limit: input.limit,
        offset: input.offset,
        count: data.length,
      };
    }),

  // Get audit log by ID (admin only)
  get: adminProcedure
    .input(z.object({ id: z.string() }))
    .query(async ({ input }) => {
      const db = await getDB();

      const log = await db
        .select()
        .from(audit_logs)
        .where(eq(audit_logs.id, input.id))
        .limit(1);

      if (!log.length) {
        throw new Error("Audit log not found");
      }

      return log[0];
    }),

  // Get audit trail for a resource (admin only)
  getResourceTrail: adminProcedure
    .input(
      z.object({
        resource_type: z.string(),
        resource_id: z.string(),
        limit: z.number().int().min(1).max(1000).default(100),
      })
    )
    .query(async ({ input }) => {
      const db = await getDB();

      const logs = await db
        .select()
        .from(audit_logs)
        .where(
          and(
            eq(audit_logs.resource_type, input.resource_type),
            eq(audit_logs.resource_id, input.resource_id)
          )
        )
        .orderBy((t) => ({ desc: t.created_at }))
        .limit(input.limit);

      return logs;
    }),

  // Get audit logs by actor (admin only)
  getByActor: adminProcedure
    .input(
      z.object({
        actor_id: z.string(),
        limit: z.number().int().min(1).max(1000).default(100),
      })
    )
    .query(async ({ input }) => {
      const db = await getDB();

      const logs = await db
        .select()
        .from(audit_logs)
        .where(eq(audit_logs.actor_id, input.actor_id))
        .orderBy((t) => ({ desc: t.created_at }))
        .limit(input.limit);

      return logs;
    }),

  // Get audit logs by action (admin only)
  getByAction: adminProcedure
    .input(
      z.object({
        action: z.string(),
        limit: z.number().int().min(1).max(1000).default(100),
      })
    )
    .query(async ({ input }) => {
      const db = await getDB();

      const logs = await db
        .select()
        .from(audit_logs)
        .where(eq(audit_logs.action, input.action))
        .orderBy((t) => ({ desc: t.created_at }))
        .limit(input.limit);

      return logs;
    }),

  // Statistics: Audit activity summary (admin only)
  stats: adminProcedure
    .input(
      z.object({
        from_date: z.date().optional(),
        to_date: z.date().optional(),
      })
    )
    .query(async ({ input }) => {
      const db = await getDB();

      let query = db
        .select({ action: audit_logs.action })
        .from(audit_logs);

      if (input.from_date) {
        query = query.where(gte(audit_logs.created_at, input.from_date));
      }

      if (input.to_date) {
        query = query.where(lte(audit_logs.created_at, input.to_date));
      }

      const logs = await query;

      // Group by action
      const stats = logs.reduce(
        (acc, log) => {
          acc[log.action] = (acc[log.action] || 0) + 1;
          return acc;
        },
        {} as Record<string, number>
      );

      return {
        total: logs.length,
        by_action: stats,
        from_date: input.from_date,
        to_date: input.to_date,
      };
    }),

  // Export audit logs (admin only)
  export: adminProcedure
    .input(
      z.object({
        from_date: z.date().optional(),
        to_date: z.date().optional(),
        format: z.enum(["json", "csv"]).default("json"),
      })
    )
    .query(async ({ input }) => {
      const db = await getDB();

      let query = db.select().from(audit_logs);

      if (input.from_date) {
        query = query.where(gte(audit_logs.created_at, input.from_date));
      }

      if (input.to_date) {
        query = query.where(lte(audit_logs.created_at, input.to_date));
      }

      const logs = await query.orderBy((t) => ({ desc: t.created_at }));

      if (input.format === "csv") {
        // Simple CSV conversion
        const headers = [
          "id",
          "actor_id",
          "actor_email",
          "action",
          "resource_type",
          "resource_id",
          "reason",
          "created_at",
        ];

        const rows = logs.map((log) => [
          log.id,
          log.actor_id,
          log.actor_email,
          log.action,
          log.resource_type,
          log.resource_id,
          log.reason || "",
          log.created_at?.toISOString() || "",
        ]);

        return {
          format: "csv",
          data: [headers, ...rows],
        };
      }

      return {
        format: "json",
        data: logs,
      };
    }),
});
