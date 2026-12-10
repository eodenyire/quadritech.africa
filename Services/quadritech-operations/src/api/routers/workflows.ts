import { z } from "zod";
import { TRPCError } from "@trpc/server";
import { eq, and, desc, limit, offset } from "drizzle-orm";
import { getDatabase, schema } from "@/db/client";
import { router, workspaceProcedure } from "../trpc";
import {
  CreateWorkflowSchema,
  UpdateWorkflowSchema,
  ExecuteWorkflowSchema,
} from "@/schemas/workflows";
import { logAudit } from "@/utils/audit";
import { logger } from "@/utils/logger";
import { v4 as uuidv4 } from "uuid";

export const workflowsRouter = router({
  list: workspaceProcedure
    .input(
      z.object({
        status: z.enum(["draft", "active", "archived"]).optional(),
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

      const filters = [
        eq(schema.operationsWorkflows.workspaceId, user.workspaceId),
      ];

      if (input.status) {
        filters.push(eq(schema.operationsWorkflows.status, input.status));
      }

      const workflows = await db
        .select()
        .from(schema.operationsWorkflows)
        .where(and(...filters))
        .orderBy(desc(schema.operationsWorkflows.createdAt))
        .limit(input.limit)
        .offset(input.offset);

      return workflows;
    }),

  create: workspaceProcedure
    .input(CreateWorkflowSchema)
    .mutation(async ({ ctx, input }) => {
      const db = getDatabase();
      const { user } = ctx;

      if (!user?.workspaceId) {
        throw new TRPCError({ code: "UNAUTHORIZED" });
      }

      const id = uuidv4();
      const now = new Date();

      await db.insert(schema.operationsWorkflows).values({
        id,
        workspaceId: user.workspaceId,
        name: input.name,
        description: input.description,
        triggerConfig: input.triggerConfig,
        workflowDefinition: input.workflowDefinition,
        status: "draft",
        createdBy: user.id,
      });

      await logAudit({
        workspaceId: user.workspaceId,
        actorId: user.id,
        action: "create",
        resourceType: "workflow",
        resourceId: id,
        description: `Created workflow: ${input.name}`,
      });

      logger.info(
        { workflowId: id, workspaceId: user.workspaceId },
        "Workflow created"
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

      const workflow = await db
        .select()
        .from(schema.operationsWorkflows)
        .where(
          and(
            eq(schema.operationsWorkflows.id, input.id),
            eq(schema.operationsWorkflows.workspaceId, user.workspaceId)
          )
        )
        .limit(1);

      if (!workflow.length) {
        throw new TRPCError({
          code: "NOT_FOUND",
          message: "Workflow not found",
        });
      }

      return workflow[0];
    }),

  update: workspaceProcedure
    .input(
      z.object({
        id: z.string().uuid(),
        data: UpdateWorkflowSchema,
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
        .from(schema.operationsWorkflows)
        .where(
          and(
            eq(schema.operationsWorkflows.id, input.id),
            eq(schema.operationsWorkflows.workspaceId, user.workspaceId)
          )
        )
        .limit(1);

      if (!existing.length) {
        throw new TRPCError({
          code: "NOT_FOUND",
          message: "Workflow not found",
        });
      }

      const changes: Record<string, { old: unknown; new: unknown }> = {};
      const updateData: any = {};

      if (input.data.name && input.data.name !== existing[0].name) {
        changes.name = { old: existing[0].name, new: input.data.name };
        updateData.name = input.data.name;
      }

      if (
        input.data.description &&
        input.data.description !== existing[0].description
      ) {
        changes.description = {
          old: existing[0].description,
          new: input.data.description,
        };
        updateData.description = input.data.description;
      }

      if (input.data.triggerConfig) {
        changes.triggerConfig = {
          old: existing[0].triggerConfig,
          new: input.data.triggerConfig,
        };
        updateData.triggerConfig = input.data.triggerConfig;
      }

      if (input.data.workflowDefinition) {
        changes.workflowDefinition = {
          old: existing[0].workflowDefinition,
          new: input.data.workflowDefinition,
        };
        updateData.workflowDefinition = input.data.workflowDefinition;
      }

      updateData.updatedAt = new Date();

      await db
        .update(schema.operationsWorkflows)
        .set(updateData)
        .where(eq(schema.operationsWorkflows.id, input.id));

      await logAudit({
        workspaceId: user.workspaceId,
        actorId: user.id,
        action: "update",
        resourceType: "workflow",
        resourceId: input.id,
        changes,
      });

      logger.info(
        { workflowId: input.id, changes },
        "Workflow updated"
      );

      return { success: true };
    }),

  execute: workspaceProcedure
    .input(
      z.object({
        id: z.string().uuid(),
        variables: ExecuteWorkflowSchema.shape.variables.optional(),
      })
    )
    .mutation(async ({ ctx, input }) => {
      const db = getDatabase();
      const { user } = ctx;

      if (!user?.workspaceId) {
        throw new TRPCError({ code: "UNAUTHORIZED" });
      }

      const workflow = await db
        .select()
        .from(schema.operationsWorkflows)
        .where(
          and(
            eq(schema.operationsWorkflows.id, input.id),
            eq(schema.operationsWorkflows.workspaceId, user.workspaceId)
          )
        )
        .limit(1);

      if (!workflow.length) {
        throw new TRPCError({
          code: "NOT_FOUND",
          message: "Workflow not found",
        });
      }

      const runId = uuidv4();
      const now = new Date();

      await db.insert(schema.workflowRuns).values({
        id: runId,
        workflowId: input.id,
        status: "running",
        startedAt: now,
      });

      await logAudit({
        workspaceId: user.workspaceId,
        actorId: user.id,
        action: "execute",
        resourceType: "workflow",
        resourceId: input.id,
        description: `Executed workflow manually`,
      });

      logger.info(
        { workflowId: input.id, runId },
        "Workflow execution started"
      );

      // TODO: Implement actual workflow execution engine
      // For now, mark as completed
      setTimeout(async () => {
        await db
          .update(schema.workflowRuns)
          .set({
            status: "completed",
            completedAt: new Date(),
            resultData: { success: true },
          })
          .where(eq(schema.workflowRuns.id, runId));
      }, 100);

      return { runId };
    }),

  getHistory: workspaceProcedure
    .input(
      z.object({
        id: z.string().uuid(),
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

      // Verify workflow belongs to workspace
      const workflow = await db
        .select()
        .from(schema.operationsWorkflows)
        .where(
          and(
            eq(schema.operationsWorkflows.id, input.id),
            eq(schema.operationsWorkflows.workspaceId, user.workspaceId)
          )
        )
        .limit(1);

      if (!workflow.length) {
        throw new TRPCError({
          code: "NOT_FOUND",
          message: "Workflow not found",
        });
      }

      const runs = await db
        .select()
        .from(schema.workflowRuns)
        .where(eq(schema.workflowRuns.workflowId, input.id))
        .orderBy(desc(schema.workflowRuns.startedAt))
        .limit(input.limit)
        .offset(input.offset);

      return runs;
    }),

  archive: workspaceProcedure
    .input(z.object({ id: z.string().uuid() }))
    .mutation(async ({ ctx, input }) => {
      const db = getDatabase();
      const { user } = ctx;

      if (!user?.workspaceId) {
        throw new TRPCError({ code: "UNAUTHORIZED" });
      }

      const existing = await db
        .select()
        .from(schema.operationsWorkflows)
        .where(
          and(
            eq(schema.operationsWorkflows.id, input.id),
            eq(schema.operationsWorkflows.workspaceId, user.workspaceId)
          )
        )
        .limit(1);

      if (!existing.length) {
        throw new TRPCError({
          code: "NOT_FOUND",
          message: "Workflow not found",
        });
      }

      await db
        .update(schema.operationsWorkflows)
        .set({
          status: "archived",
          archivedAt: new Date(),
          updatedAt: new Date(),
        })
        .where(eq(schema.operationsWorkflows.id, input.id));

      await logAudit({
        workspaceId: user.workspaceId,
        actorId: user.id,
        action: "update",
        resourceType: "workflow",
        resourceId: input.id,
        changes: {
          status: { old: existing[0].status, new: "archived" },
        },
      });

      logger.info({ workflowId: input.id }, "Workflow archived");

      return { success: true };
    }),
});
