import { z } from "zod";
import { TRPCError } from "@trpc/server";
import { eq, and, desc, limit, offset } from "drizzle-orm";
import { getDatabase, schema } from "@/db/client";
import { router, workspaceProcedure } from "../trpc";
import { CreateCheckSchema, UpdateCheckSchema, ListCheckResultsSchema } from "@/schemas/checks";
import { logAudit } from "@/utils/audit";
import { logger } from "@/utils/logger";
import { v4 as uuidv4 } from "uuid";

export const checksRouter = router({
  list: workspaceProcedure
    .input(
      z.object({
        status: z.enum(["healthy", "warning", "critical", "unknown"]).optional(),
        limit: z.number().min(1).max(100).default(20),
        offset: z.number().min(0).default(0),
      })
    )
    .query(async ({ ctx, input }) => {
      const db = getDatabase();
      const { user } = ctx;

      if (!user?.workspaceId) {
        throw new TRPCError({ code: "UNAUTHORIZED" });
      }

      const filters = [eq(schema.infrastructureChecks.workspaceId, user.workspaceId)];

      if (input.status) {
        filters.push(eq(schema.infrastructureChecks.status, input.status));
      }

      const checks = await db
        .select()
        .from(schema.infrastructureChecks)
        .where(and(...filters))
        .orderBy(desc(schema.infrastructureChecks.createdAt))
        .limit(input.limit)
        .offset(input.offset);

      return checks;
    }),

  create: workspaceProcedure
    .input(CreateCheckSchema)
    .mutation(async ({ ctx, input }) => {
      const db = getDatabase();
      const { user } = ctx;

      if (!user?.workspaceId) {
        throw new TRPCError({ code: "UNAUTHORIZED" });
      }

      const id = uuidv4();
      const nextRun = new Date(Date.now() + input.intervalSeconds * 1000);

      await db.insert(schema.infrastructureChecks).values({
        id,
        workspaceId: user.workspaceId,
        checkType: input.checkType,
        name: input.name,
        config: input.config,
        intervalSeconds: input.intervalSeconds,
        nextRun,
        status: "unknown",
      });

      await logAudit({
        workspaceId: user.workspaceId,
        actorId: user.id,
        action: "create",
        resourceType: "check",
        resourceId: id,
        description: `Created check: ${input.name} [${input.checkType}]`,
      });

      logger.info(
        { checkId: id, checkType: input.checkType },
        "Check created"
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

      const check = await db
        .select()
        .from(schema.infrastructureChecks)
        .where(
          and(
            eq(schema.infrastructureChecks.id, input.id),
            eq(schema.infrastructureChecks.workspaceId, user.workspaceId)
          )
        )
        .limit(1);

      if (!check.length) {
        throw new TRPCError({
          code: "NOT_FOUND",
          message: "Check not found",
        });
      }

      return check[0];
    }),

  update: workspaceProcedure
    .input(
      z.object({
        id: z.string().uuid(),
        data: UpdateCheckSchema,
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
        .from(schema.infrastructureChecks)
        .where(
          and(
            eq(schema.infrastructureChecks.id, input.id),
            eq(schema.infrastructureChecks.workspaceId, user.workspaceId)
          )
        )
        .limit(1);

      if (!existing.length) {
        throw new TRPCError({
          code: "NOT_FOUND",
          message: "Check not found",
        });
      }

      const changes: Record<string, { old: unknown; new: unknown }> = {};
      const updateData: any = { updatedAt: new Date() };

      if (input.data.name && input.data.name !== existing[0].name) {
        changes.name = { old: existing[0].name, new: input.data.name };
        updateData.name = input.data.name;
      }

      if (input.data.config) {
        changes.config = { old: existing[0].config, new: input.data.config };
        updateData.config = input.data.config;
      }

      if (
        input.data.intervalSeconds &&
        input.data.intervalSeconds !== existing[0].intervalSeconds
      ) {
        changes.intervalSeconds = {
          old: existing[0].intervalSeconds,
          new: input.data.intervalSeconds,
        };
        updateData.intervalSeconds = input.data.intervalSeconds;
      }

      await db
        .update(schema.infrastructureChecks)
        .set(updateData)
        .where(eq(schema.infrastructureChecks.id, input.id));

      await logAudit({
        workspaceId: user.workspaceId,
        actorId: user.id,
        action: "update",
        resourceType: "check",
        resourceId: input.id,
        changes,
      });

      logger.info(
        { checkId: input.id, changes },
        "Check updated"
      );

      return { success: true };
    }),

  results: workspaceProcedure
    .input(
      z.object({
        id: z.string().uuid(),
        input: ListCheckResultsSchema,
      })
    )
    .query(async ({ ctx, input }) => {
      const db = getDatabase();
      const { user } = ctx;

      if (!user?.workspaceId) {
        throw new TRPCError({ code: "UNAUTHORIZED" });
      }

      // Verify check belongs to workspace
      const check = await db
        .select()
        .from(schema.infrastructureChecks)
        .where(
          and(
            eq(schema.infrastructureChecks.id, input.id),
            eq(schema.infrastructureChecks.workspaceId, user.workspaceId)
          )
        )
        .limit(1);

      if (!check.length) {
        throw new TRPCError({
          code: "NOT_FOUND",
          message: "Check not found",
        });
      }

      const results = await db
        .select()
        .from(schema.checkResults)
        .where(eq(schema.checkResults.checkId, input.id))
        .orderBy(desc(schema.checkResults.timestamp))
        .limit(input.input.limit)
        .offset(input.input.offset);

      return results;
    }),

  delete: workspaceProcedure
    .input(z.object({ id: z.string().uuid() }))
    .mutation(async ({ ctx, input }) => {
      const db = getDatabase();
      const { user } = ctx;

      if (!user?.workspaceId) {
        throw new TRPCError({ code: "UNAUTHORIZED" });
      }

      const existing = await db
        .select()
        .from(schema.infrastructureChecks)
        .where(
          and(
            eq(schema.infrastructureChecks.id, input.id),
            eq(schema.infrastructureChecks.workspaceId, user.workspaceId)
          )
        )
        .limit(1);

      if (!existing.length) {
        throw new TRPCError({
          code: "NOT_FOUND",
          message: "Check not found",
        });
      }

      await db
        .delete(schema.infrastructureChecks)
        .where(eq(schema.infrastructureChecks.id, input.id));

      await logAudit({
        workspaceId: user.workspaceId,
        actorId: user.id,
        action: "delete",
        resourceType: "check",
        resourceId: input.id,
      });

      logger.info({ checkId: input.id }, "Check deleted");

      return { success: true };
    }),
});
