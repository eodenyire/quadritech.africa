import { z } from "zod";
import { TRPCError } from "@trpc/server";
import { eq, and, desc, limit, offset } from "drizzle-orm";
import { getDatabase, schema } from "@/db/client";
import { router, workspaceProcedure } from "../trpc";
import {
  CreateAutomationSchema,
  UpdateAutomationSchema,
  ToggleAutomationSchema,
} from "@/schemas/automations";
import { logAudit } from "@/utils/audit";
import { logger } from "@/utils/logger";
import { v4 as uuidv4 } from "uuid";

export const automationsRouter = router({
  list: workspaceProcedure
    .input(
      z.object({
        enabled: z.boolean().optional(),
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

      const filters = [eq(schema.automations.workspaceId, user.workspaceId)];

      if (input.enabled !== undefined) {
        filters.push(eq(schema.automations.enabled, input.enabled));
      }

      const automations = await db
        .select()
        .from(schema.automations)
        .where(and(...filters))
        .orderBy(desc(schema.automations.createdAt))
        .limit(input.limit)
        .offset(input.offset);

      return automations;
    }),

  create: workspaceProcedure
    .input(CreateAutomationSchema)
    .mutation(async ({ ctx, input }) => {
      const db = getDatabase();
      const { user } = ctx;

      if (!user?.workspaceId) {
        throw new TRPCError({ code: "UNAUTHORIZED" });
      }

      const id = uuidv4();

      await db.insert(schema.automations).values({
        id,
        workspaceId: user.workspaceId,
        name: input.name,
        description: input.description,
        ruleConfig: input.ruleConfig,
        actionConfig: input.actionConfig,
        enabled: true,
        createdBy: user.id,
      });

      await logAudit({
        workspaceId: user.workspaceId,
        actorId: user.id,
        action: "create",
        resourceType: "automation",
        resourceId: id,
        description: `Created automation: ${input.name}`,
      });

      logger.info(
        { automationId: id, workspaceId: user.workspaceId },
        "Automation created"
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

      const automation = await db
        .select()
        .from(schema.automations)
        .where(
          and(
            eq(schema.automations.id, input.id),
            eq(schema.automations.workspaceId, user.workspaceId)
          )
        )
        .limit(1);

      if (!automation.length) {
        throw new TRPCError({
          code: "NOT_FOUND",
          message: "Automation not found",
        });
      }

      return automation[0];
    }),

  update: workspaceProcedure
    .input(
      z.object({
        id: z.string().uuid(),
        data: UpdateAutomationSchema,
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
        .from(schema.automations)
        .where(
          and(
            eq(schema.automations.id, input.id),
            eq(schema.automations.workspaceId, user.workspaceId)
          )
        )
        .limit(1);

      if (!existing.length) {
        throw new TRPCError({
          code: "NOT_FOUND",
          message: "Automation not found",
        });
      }

      const changes: Record<string, { old: unknown; new: unknown }> = {};
      const updateData: any = { updatedAt: new Date() };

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

      if (input.data.ruleConfig) {
        changes.ruleConfig = {
          old: existing[0].ruleConfig,
          new: input.data.ruleConfig,
        };
        updateData.ruleConfig = input.data.ruleConfig;
      }

      if (input.data.actionConfig) {
        changes.actionConfig = {
          old: existing[0].actionConfig,
          new: input.data.actionConfig,
        };
        updateData.actionConfig = input.data.actionConfig;
      }

      await db
        .update(schema.automations)
        .set(updateData)
        .where(eq(schema.automations.id, input.id));

      await logAudit({
        workspaceId: user.workspaceId,
        actorId: user.id,
        action: "update",
        resourceType: "automation",
        resourceId: input.id,
        changes,
      });

      logger.info(
        { automationId: input.id, changes },
        "Automation updated"
      );

      return { success: true };
    }),

  toggle: workspaceProcedure
    .input(
      z.object({
        id: z.string().uuid(),
        enabled: z.boolean(),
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
        .from(schema.automations)
        .where(
          and(
            eq(schema.automations.id, input.id),
            eq(schema.automations.workspaceId, user.workspaceId)
          )
        )
        .limit(1);

      if (!existing.length) {
        throw new TRPCError({
          code: "NOT_FOUND",
          message: "Automation not found",
        });
      }

      await db
        .update(schema.automations)
        .set({
          enabled: input.enabled,
          updatedAt: new Date(),
        })
        .where(eq(schema.automations.id, input.id));

      await logAudit({
        workspaceId: user.workspaceId,
        actorId: user.id,
        action: "update",
        resourceType: "automation",
        resourceId: input.id,
        changes: {
          enabled: { old: existing[0].enabled, new: input.enabled },
        },
      });

      logger.info(
        { automationId: input.id, enabled: input.enabled },
        "Automation toggled"
      );

      return { success: true };
    }),

  executions: workspaceProcedure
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

      // Verify automation belongs to workspace
      const automation = await db
        .select()
        .from(schema.automations)
        .where(
          and(
            eq(schema.automations.id, input.id),
            eq(schema.automations.workspaceId, user.workspaceId)
          )
        )
        .limit(1);

      if (!automation.length) {
        throw new TRPCError({
          code: "NOT_FOUND",
          message: "Automation not found",
        });
      }

      const executions = await db
        .select()
        .from(schema.automationExecutions)
        .where(eq(schema.automationExecutions.automationId, input.id))
        .orderBy(desc(schema.automationExecutions.triggeredAt))
        .limit(input.limit)
        .offset(input.offset);

      return executions;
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
        .from(schema.automations)
        .where(
          and(
            eq(schema.automations.id, input.id),
            eq(schema.automations.workspaceId, user.workspaceId)
          )
        )
        .limit(1);

      if (!existing.length) {
        throw new TRPCError({
          code: "NOT_FOUND",
          message: "Automation not found",
        });
      }

      await db
        .delete(schema.automations)
        .where(eq(schema.automations.id, input.id));

      await logAudit({
        workspaceId: user.workspaceId,
        actorId: user.id,
        action: "delete",
        resourceType: "automation",
        resourceId: input.id,
      });

      logger.info({ automationId: input.id }, "Automation deleted");

      return { success: true };
    }),
});
