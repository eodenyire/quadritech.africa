/**
 * QCC Audit Router
 * 
 * Query and export audit logs for compliance and security monitoring.
 * Requires "can:view:audit" permission.
 */

import { TRPCError } from "@trpc/server";
import { z } from "zod";
import { eq, desc, and, gte, lte } from "drizzle-orm";
import { getDb } from "../db";
import { auditEvents } from "../../drizzle/schema";
import { router, publicProcedure } from "../_core/trpc";

export const auditRouter = router({
  /**
   * Query audit events with optional filters
   * TODO: Require "can:view:audit" permission when QCC auth ready
   */
  list: publicProcedure
    .input(
      z.object({
        actorId: z.number().optional(),
        resourceType: z.string().optional(),
        resourceId: z.string().optional(),
        correlationId: z.string().optional(),
        limit: z.number().min(1).max(1000).default(100),
        offset: z.number().min(0).default(0),
      })
    )
    .query(async ({ input, ctx }) => {
      // TODO: When QCC auth ready, check "can:view:audit" permission
      if (!ctx.user || ctx.user.role !== "admin") {
        throw new TRPCError({
          code: "FORBIDDEN",
          message: "Only admins can view audit logs",
        });
      }

      const db = await getDb();
      if (!db) {
        throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "Database unavailable" });
      }

      try {
        const conditions = [];

        if (input.actorId) {
          conditions.push(eq(auditEvents.actorId, input.actorId));
        }
        if (input.resourceType) {
          conditions.push(eq(auditEvents.resourceType, input.resourceType));
        }
        if (input.resourceId) {
          conditions.push(eq(auditEvents.resourceId, input.resourceId));
        }
        if (input.correlationId) {
          conditions.push(eq(auditEvents.correlationId, input.correlationId));
        }

        // Build query
        let query = db.select().from(auditEvents);

        if (conditions.length > 0) {
          query = query.where(and(...conditions));
        }

        const events = await query
          .orderBy(desc(auditEvents.createdAt))
          .limit(input.limit)
          .offset(input.offset);

        return {
          events,
          limit: input.limit,
          offset: input.offset,
          total: events.length, // Note: This is not an accurate total; for real pagination, count separately
        };
      } catch (error) {
        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message: error instanceof Error ? error.message : "Failed to query audit events",
        });
      }
    }),

  /**
   * Get audit event by ID
   */
  byId: publicProcedure
    .input(z.object({ id: z.string() }))
    .query(async ({ input, ctx }) => {
      if (!ctx.user || ctx.user.role !== "admin") {
        throw new TRPCError({
          code: "FORBIDDEN",
          message: "Only admins can view audit logs",
        });
      }

      const db = await getDb();
      if (!db) {
        throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "Database unavailable" });
      }

      try {
        const event = await db
          .select()
          .from(auditEvents)
          .where(eq(auditEvents.id, BigInt(input.id)))
          .limit(1);

        if (!event || event.length === 0) {
          throw new TRPCError({ code: "NOT_FOUND", message: "Audit event not found" });
        }

        return event[0];
      } catch (error) {
        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message: error instanceof Error ? error.message : "Failed to fetch audit event",
        });
      }
    }),

  /**
   * Get audit trail for a specific resource
   */
  byResource: publicProcedure
    .input(
      z.object({
        resourceType: z.string(),
        resourceId: z.string(),
        limit: z.number().min(1).max(100).default(50),
      })
    )
    .query(async ({ input, ctx }) => {
      if (!ctx.user || ctx.user.role !== "admin") {
        throw new TRPCError({
          code: "FORBIDDEN",
          message: "Only admins can view audit logs",
        });
      }

      const db = await getDb();
      if (!db) {
        throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "Database unavailable" });
      }

      try {
        const events = await db
          .select()
          .from(auditEvents)
          .where(
            and(
              eq(auditEvents.resourceType, input.resourceType),
              eq(auditEvents.resourceId, input.resourceId)
            )
          )
          .orderBy(desc(auditEvents.createdAt))
          .limit(input.limit);

        return events;
      } catch (error) {
        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message: error instanceof Error ? error.message : "Failed to fetch resource audit trail",
        });
      }
    }),

  /**
   * Get correlation trace (all events with same correlation ID)
   */
  byCorrelationId: publicProcedure
    .input(z.object({ correlationId: z.string() }))
    .query(async ({ input, ctx }) => {
      if (!ctx.user || ctx.user.role !== "admin") {
        throw new TRPCError({
          code: "FORBIDDEN",
          message: "Only admins can view audit logs",
        });
      }

      const db = await getDb();
      if (!db) {
        throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "Database unavailable" });
      }

      try {
        const events = await db
          .select()
          .from(auditEvents)
          .where(eq(auditEvents.correlationId, input.correlationId))
          .orderBy(desc(auditEvents.createdAt));

        return events;
      } catch (error) {
        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message:
            error instanceof Error ? error.message : "Failed to fetch correlation trace",
        });
      }
    }),
});
