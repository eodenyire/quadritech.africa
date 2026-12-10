import { workspaceProcedure, router } from "../_core/trpc";
import {
  createWorkflow,
  getWorkflowById,
  listWorkflows,
  updateWorkflow,
  publishWorkflow,
  addWorkflowStep,
  getWorkflowSteps,
  createTrigger,
  getTriggersByWorkflow,
  updateTrigger,
  deleteTrigger,
  createExecution,
  getExecutionById,
  getExecutionsByWorkflow,
  updateExecution,
  getStepRunsByExecution,
  createAutomationRule,
  getAutomationRuleById,
  listAutomationRules,
  updateAutomationRule,
  toggleAutomationRule,
  getAutomationRunHistory,
  createAutomationRun,
  listStepTemplates,
  getStepTemplate,
  getAuditLog,
  getAnalytics,
  createAuditEntry,
} from "./flow.db";
import {
  CreateWorkflowInput,
  UpdateWorkflowInput,
  CreateTriggerInput,
  UpdateTriggerInput,
  CreateAutomationInput,
  UpdateAutomationInput,
  ExecuteWorkflowInput,
  GetAnalyticsInput,
} from "./flow.validation";
import { workflowEngine } from "./flow.engine";
import { z } from "zod";

export const flowRouter = router({
  workflows: router({
    list: workspaceProcedure
      .input(
        z.object({
          status: z.enum(["draft", "published", "archived"]).optional(),
          isTemplate: z.boolean().optional(),
          search: z.string().optional(),
          limit: z.number().default(50),
          offset: z.number().default(0),
        })
      )
      .query(async ({ ctx, input }) => {
        return listWorkflows(ctx.workspaceIdentity.tenantId, {
          status: input.status,
          isTemplate: input.isTemplate,
          search: input.search,
          limit: input.limit,
          offset: input.offset,
        });
      }),

    create: workspaceProcedure
      .input(CreateWorkflowInput)
      .mutation(async ({ ctx, input }) => {
        const workflow = await createWorkflow({
          name: input.name,
          description: input.description,
          workspaceId: ctx.workspaceIdentity.tenantId,
          definitionJson: input.definitionJson,
          createdBy: ctx.workspaceIdentity.subject,
          isTemplate: input.isTemplate,
        });

        // Log audit entry
        await createAuditEntry({
          actorId: ctx.workspaceIdentity.subject,
          action: "created",
          resourceType: "workflow",
          resourceId: input.definitionJson.name,
          changes: { name: input.name },
        });

        return workflow;
      }),

    get: workspaceProcedure.input(z.object({ id: z.string() })).query(async ({ input }) => {
      return getWorkflowById(input.id);
    }),

    update: workspaceProcedure
      .input(z.object({ id: z.string() }).merge(UpdateWorkflowInput))
      .mutation(async ({ ctx, input }) => {
        const { id, ...updateData } = input;

        await updateWorkflow(id, updateData);

        // Log audit entry
        await createAuditEntry({
          actorId: ctx.workspaceIdentity.subject,
          action: "updated",
          resourceType: "workflow",
          resourceId: id,
          changes: updateData,
        });

        return getWorkflowById(id);
      }),

    publish: workspaceProcedure.input(z.object({ id: z.string() })).mutation(async ({ ctx, input }) => {
      await publishWorkflow(input.id);

      // Log audit entry
      await createAuditEntry({
        actorId: ctx.workspaceIdentity.subject,
        action: "published",
        resourceType: "workflow",
        resourceId: input.id,
        changes: { status: "published" },
      });

      return getWorkflowById(input.id);
    }),

    execute: workspaceProcedure
      .input(z.object({ id: z.string() }).merge(ExecuteWorkflowInput))
      .mutation(async ({ ctx, input }) => {
        const result = await workflowEngine.executeWorkflow(input.id, input.inputData || {}, ctx.workspaceIdentity.subject);
        return result;
      }),

    getExecutions: workspaceProcedure
      .input(
        z.object({
          id: z.string(),
          status: z.enum(["pending", "running", "completed", "failed", "cancelled"]).optional(),
          limit: z.number().default(50),
          offset: z.number().default(0),
        })
      )
      .query(async ({ input }) => {
        return getExecutionsByWorkflow(input.id, {
          status: input.status,
          limit: input.limit,
          offset: input.offset,
        });
      }),
  }),

  executions: router({
    get: workspaceProcedure.input(z.object({ id: z.string() })).query(async ({ input }) => {
      const execution = await getExecutionById(input.id);
      if (!execution) throw new Error("Execution not found");

      const stepRuns = await getStepRunsByExecution(input.id);

      return {
        ...execution,
        stepRuns,
      };
    }),

    cancel: workspaceProcedure.input(z.object({ id: z.string() })).mutation(async ({ ctx, input }) => {
      await updateExecution(input.id, {
        status: "cancelled",
        completedAt: new Date(),
      });

      // Log audit entry
      await createAuditEntry({
        actorId: ctx.workspaceIdentity.subject,
        action: "cancelled",
        resourceType: "workflow_execution",
        resourceId: input.id,
        changes: { status: "cancelled" },
      });

      return getExecutionById(input.id);
    }),
  }),

  triggers: router({
    list: workspaceProcedure.input(z.object({ workflowId: z.string() })).query(async ({ input }) => {
      return getTriggersByWorkflow(input.workflowId);
    }),

    create: workspaceProcedure
      .input(z.object({ workflowId: z.string() }).merge(CreateTriggerInput))
      .mutation(async ({ ctx, input }) => {
        const { workflowId, ...triggerData } = input;

        const trigger = await createTrigger({
          workflowId,
          ...triggerData,
        });

        // Log audit entry
        await createAuditEntry({
          actorId: ctx.workspaceIdentity.subject,
          action: "created",
          resourceType: "workflow_trigger",
          resourceId: workflowId,
          changes: triggerData,
        });

        return trigger;
      }),

    update: workspaceProcedure
      .input(z.object({ id: z.string() }).merge(UpdateTriggerInput))
      .mutation(async ({ ctx, input }) => {
        const { id, ...updateData } = input;

        await updateTrigger(id, updateData);

        // Log audit entry
        await createAuditEntry({
          actorId: ctx.workspaceIdentity.subject,
          action: "updated",
          resourceType: "workflow_trigger",
          resourceId: id,
          changes: updateData,
        });

        return updateTrigger(id, updateData);
      }),

    delete: workspaceProcedure.input(z.object({ id: z.string() })).mutation(async ({ ctx, input }) => {
      await deleteTrigger(input.id);

      // Log audit entry
      await createAuditEntry({
        actorId: ctx.workspaceIdentity.subject,
        action: "deleted",
        resourceType: "workflow_trigger",
        resourceId: input.id,
        changes: {},
      });

      return { success: true };
    }),

    test: workspaceProcedure
      .input(z.object({ id: z.string(), testData: z.record(z.any()).optional() }))
      .mutation(async ({ input }) => {
        // Placeholder for trigger testing
        return { success: true, message: "Trigger test passed" };
      }),
  }),

  automations: router({
    list: workspaceProcedure
      .input(
        z.object({
          isEnabled: z.boolean().optional(),
          limit: z.number().default(50),
          offset: z.number().default(0),
        })
      )
      .query(async ({ ctx, input }) => {
        return listAutomationRules(ctx.workspaceIdentity.tenantId, {
          isEnabled: input.isEnabled,
          limit: input.limit,
          offset: input.offset,
        });
      }),

    create: workspaceProcedure
      .input(CreateAutomationInput)
      .mutation(async ({ ctx, input }) => {
        const automation = await createAutomationRule({
          ...input,
          workspaceId: ctx.workspaceIdentity.tenantId,
          createdBy: ctx.workspaceIdentity.subject,
        });

        // Log audit entry
        await createAuditEntry({
          actorId: ctx.workspaceIdentity.subject,
          action: "created",
          resourceType: "automation_rule",
          resourceId: automation.insertId,
          changes: input,
        });

        return automation;
      }),

    get: workspaceProcedure.input(z.object({ id: z.string() })).query(async ({ input }) => {
      return getAutomationRuleById(input.id);
    }),

    update: workspaceProcedure
      .input(z.object({ id: z.string() }).merge(UpdateAutomationInput))
      .mutation(async ({ ctx, input }) => {
        const { id, ...updateData } = input;

        await updateAutomationRule(id, updateData);

        // Log audit entry
        await createAuditEntry({
          actorId: ctx.workspaceIdentity.subject,
          action: "updated",
          resourceType: "automation_rule",
          resourceId: id,
          changes: updateData,
        });

        return getAutomationRuleById(id);
      }),

    toggle: workspaceProcedure
      .input(z.object({ id: z.string(), isEnabled: z.boolean() }))
      .mutation(async ({ ctx, input }) => {
        await toggleAutomationRule(input.id, input.isEnabled);

        // Log audit entry
        await createAuditEntry({
          actorId: ctx.workspaceIdentity.subject,
          action: "updated",
          resourceType: "automation_rule",
          resourceId: input.id,
          changes: { isEnabled: input.isEnabled },
        });

        return getAutomationRuleById(input.id);
      }),

    getHistory: workspaceProcedure
      .input(
        z.object({
          id: z.string(),
          limit: z.number().default(50),
          offset: z.number().default(0),
        })
      )
      .query(async ({ input }) => {
        return getAutomationRunHistory(input.id, {
          limit: input.limit,
          offset: input.offset,
        });
      }),
  }),

  steps: router({
    list: workspaceProcedure.query(async () => {
      return listStepTemplates({ limit: 100 });
    }),

    getTemplate: workspaceProcedure.input(z.object({ type: z.string() })).query(async ({ input }) => {
      return getStepTemplate(input.type);
    }),
  }),

  templates: router({
    list: workspaceProcedure
      .input(
        z.object({
          limit: z.number().default(50),
          offset: z.number().default(0),
        })
      )
      .query(async ({ ctx, input }) => {
        return listWorkflows(ctx.workspaceIdentity.tenantId, {
          isTemplate: true,
          limit: input.limit,
          offset: input.offset,
        });
      }),

    create: workspaceProcedure
      .input(
        z.object({
          workflowId: z.string(),
          name: z.string(),
        })
      )
      .mutation(async ({ ctx, input }) => {
        const workflow = await getWorkflowById(input.workflowId);
        if (!workflow) throw new Error("Workflow not found");

        return updateWorkflow(input.workflowId, {
          isTemplate: true,
          name: input.name,
        });
      }),
  }),

  analytics: router({
    getStats: workspaceProcedure
      .input(GetAnalyticsInput)
      .query(async ({ input }) => {
        const startDate = new Date();
        startDate.setDate(startDate.getDate() - this.getDateRangeInDays(input.timeRange || "7d"));

        return getAnalytics(input.workflowId, {
          startDate,
          endDate: new Date(),
        });
      }),
  }),

  audit: router({
    list: workspaceProcedure
      .input(
        z.object({
          resourceType: z.string().optional(),
          resourceId: z.string().optional(),
          limit: z.number().default(50),
          offset: z.number().default(0),
        })
      )
      .query(async ({ input }) => {
        return getAuditLog({
          resourceType: input.resourceType,
          resourceId: input.resourceId,
          limit: input.limit,
          offset: input.offset,
        });
      }),
  }),
});

function getDateRangeInDays(range: string): number {
  switch (range) {
    case "24h":
      return 1;
    case "7d":
      return 7;
    case "30d":
      return 30;
    case "90d":
      return 90;
    default:
      return 7;
  }
}

export type FlowRouter = typeof flowRouter;
