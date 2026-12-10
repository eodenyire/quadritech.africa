import { z } from "zod";
import { TRPCError } from "@trpc/server";
import { eq, and, desc, limit, offset, gte, lte } from "drizzle-orm";
import { getDatabase, schema } from "@/db/client";
import { router, workspaceProcedure } from "../trpc";
import { ListAuditLogSchema } from "@/schemas/audit";

export const auditRouter = router({
  list: workspaceProcedure
    .input(ListAuditLogSchema)
    .query(async ({ ctx, input }) => {
      const db = getDatabase();
      const { user } = ctx;

      if (!user?.workspaceId) {
        throw new TRPCError({ code: "UNAUTHORIZED" });
      }

      const filters = [eq(schema.operationsAuditLog.workspaceId, user.workspaceId)];

      if (input.action) {
        filters.push(eq(schema.operationsAuditLog.action, input.action));
      }

      if (input.resourceType) {
        filters.push(
          eq(schema.operationsAuditLog.resourceType, input.resourceType)
        );
      }

      if (input.resourceId) {
        filters.push(eq(schema.operationsAuditLog.resourceId, input.resourceId));
      }

      if (input.actorId) {
        filters.push(eq(schema.operationsAuditLog.actorId, input.actorId));
      }

      if (input.startTime) {
        filters.push(
          gte(
            schema.operationsAuditLog.timestamp,
            new Date(input.startTime)
          )
        );
      }

      if (input.endTime) {
        filters.push(
          lte(
            schema.operationsAuditLog.timestamp,
            new Date(input.endTime)
          )
        );
      }

      const entries = await db
        .select()
        .from(schema.operationsAuditLog)
        .where(and(...filters))
        .orderBy(desc(schema.operationsAuditLog.timestamp))
        .limit(input.limit)
        .offset(input.offset);

      return entries;
    }),

  getByResource: workspaceProcedure
    .input(
      z.object({
        resourceType: z.enum(["workflow", "incident", "automation", "check", "alert"]),
        resourceId: z.string().uuid(),
        limit: z.number().min(1).max(100).default(50),
      })
    )
    .query(async ({ ctx, input }) => {
      const db = getDatabase();
      const { user } = ctx;

      if (!user?.workspaceId) {
        throw new TRPCError({ code: "UNAUTHORIZED" });
      }

      const entries = await db
        .select()
        .from(schema.operationsAuditLog)
        .where(
          and(
            eq(schema.operationsAuditLog.workspaceId, user.workspaceId),
            eq(schema.operationsAuditLog.resourceType, input.resourceType),
            eq(schema.operationsAuditLog.resourceId, input.resourceId)
          )
        )
        .orderBy(desc(schema.operationsAuditLog.timestamp))
        .limit(input.limit);

      return entries;
    }),

  getByActor: workspaceProcedure
    .input(
      z.object({
        actorId: z.string().uuid(),
        limit: z.number().min(1).max(100).default(50),
        offset: z.number().min(0).default(0),
      })
    )
    .query(async ({ ctx, input }) => {
      const db = getDatabase();
      const { user } = ctx;

      if (!user?.workspaceId) {
        throw new TRPCError({ code: "UNAUTHORIZED" });
      }

      const entries = await db
        .select()
        .from(schema.operationsAuditLog)
        .where(
          and(
            eq(schema.operationsAuditLog.workspaceId, user.workspaceId),
            eq(schema.operationsAuditLog.actorId, input.actorId)
          )
        )
        .orderBy(desc(schema.operationsAuditLog.timestamp))
        .limit(input.limit)
        .offset(input.offset);

      return entries;
    }),

  activitySummary: workspaceProcedure
    .input(
      z.object({
        startTime: z.number().int(),
        endTime: z.number().int(),
      })
    )
    .query(async ({ ctx, input }) => {
      const db = getDatabase();
      const { user } = ctx;

      if (!user?.workspaceId) {
        throw new TRPCError({ code: "UNAUTHORIZED" });
      }

      const entries = await db
        .select()
        .from(schema.operationsAuditLog)
        .where(
          and(
            eq(schema.operationsAuditLog.workspaceId, user.workspaceId),
            gte(
              schema.operationsAuditLog.timestamp,
              new Date(input.startTime)
            ),
            lte(
              schema.operationsAuditLog.timestamp,
              new Date(input.endTime)
            )
          )
        );

      const summary = {
        totalActions: entries.length,
        byAction: {} as Record<string, number>,
        byResourceType: {} as Record<string, number>,
        byActor: {} as Record<string, number>,
      };

      entries.forEach((entry) => {
        summary.byAction[entry.action] =
          (summary.byAction[entry.action] || 0) + 1;
        summary.byResourceType[entry.resourceType] =
          (summary.byResourceType[entry.resourceType] || 0) + 1;
        summary.byActor[entry.actorId] =
          (summary.byActor[entry.actorId] || 0) + 1;
      });

      return summary;
    }),
});
