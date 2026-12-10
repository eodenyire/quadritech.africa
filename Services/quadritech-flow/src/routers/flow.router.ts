import { router, publicProcedure } from '../trpc';
import { db } from '../db';
import {
  workflows,
  workflowSteps,
  workflowExecutions,
  workflowExecutionLogs,
  workflowSchedules,
  workflowTriggers,
  workflowVariables,
  workflowTemplates,
  workflowApprovals,
  approvalResponses,
  flowAuditLog,
} from '../db/schema';
import {
  CreateWorkflowSchema,
  UpdateWorkflowSchema,
  ListWorkflowsSchema,
  CreateWorkflowStepSchema,
  ExecuteWorkflowSchema,
  CreateScheduleSchema,
  CreateTriggerSchema,
  CreateApprovalSchema,
  ApproveSchema,
  CreateTemplateSchema,
  ListTemplatesSchema,
} from '../schemas';
import { eq, and, desc, asc } from 'drizzle-orm';
import crypto from 'crypto';

// ==================== WORKFLOWS ====================

export const workflowsRouter = router({
  /**
   * List all workflows for a workspace
   */
  list: publicProcedure
    .input(ListWorkflowsSchema)
    .query(async ({ input }) => {
      const { workspaceId, status, limit = 50, offset = 0 } = input;
      const result = await db
        .select()
        .from(workflows)
        .where(
          and(
            eq(workflows.workspaceId, workspaceId),
            status ? eq(workflows.status, status) : undefined,
            eq(workflows.archived, false)
          )
        )
        .orderBy(desc(workflows.createdAt))
        .limit(limit)
        .offset(offset);
      return result;
    }),

  /**
   * Get a specific workflow
   */
  getById: publicProcedure
    .input(
      ({ object, string }) => object({ workspaceId: string(), workflowId: string() })
    )
    .query(async ({ input }) => {
      const { workspaceId, workflowId } = input;
      const result = await db
        .select()
        .from(workflows)
        .where(
          and(
            eq(workflows.id, workflowId),
            eq(workflows.workspaceId, workspaceId)
          )
        )
        .limit(1);
      return result[0];
    }),

  /**
   * Create a new workflow
   */
  create: publicProcedure
    .input(CreateWorkflowSchema)
    .mutation(async ({ input }) => {
      const { workspaceId, name, description, definition, triggerType } = input;
      const workflowId = crypto.randomUUID();
      const now = new Date();

      const workflow = {
        id: workflowId,
        workspaceId,
        name,
        description: description || '',
        definition,
        status: 'draft' as const,
        version: 1,
        triggerType: triggerType || 'manual',
        createdBy: 'system', // Will be set from context
        createdAt: now,
        updatedAt: now,
        archived: false,
      };

      await db.insert(workflows).values(workflow);
      return workflow;
    }),

  /**
   * Update a workflow
   */
  update: publicProcedure
    .input(UpdateWorkflowSchema)
    .mutation(async ({ input }) => {
      const { id, name, description, definition, status } = input;
      const updates: Record<string, any> = {};

      if (name) updates.name = name;
      if (description !== undefined) updates.description = description;
      if (definition) updates.definition = definition;
      if (status) updates.status = status;
      updates.updatedAt = new Date();

      const result = await db
        .update(workflows)
        .set(updates)
        .where(eq(workflows.id, id))
        .returning();

      return result[0];
    }),

  /**
   * Delete (archive) a workflow
   */
  delete: publicProcedure
    .input(({ object, string }) => object({ workspaceId: string(), workflowId: string() }))
    .mutation(async ({ input }) => {
      const { workflowId } = input;
      await db
        .update(workflows)
        .set({ archived: true, updatedAt: new Date() })
        .where(eq(workflows.id, workflowId));
      return { success: true };
    }),

  /**
   * Publish a workflow (draft → published)
   */
  publish: publicProcedure
    .input(({ object, string }) => object({ workspaceId: string(), workflowId: string() }))
    .mutation(async ({ input }) => {
      const { workflowId } = input;
      const result = await db
        .update(workflows)
        .set({ status: 'published', updatedAt: new Date() })
        .where(eq(workflows.id, workflowId))
        .returning();
      return result[0];
    }),

  /**
   * Clone a workflow
   */
  clone: publicProcedure
    .input(({ object, string }) => object({ workspaceId: string(), workflowId: string(), newName: string() }))
    .mutation(async ({ input }) => {
      const { workspaceId, workflowId, newName } = input;
      const source = await db
        .select()
        .from(workflows)
        .where(eq(workflows.id, workflowId))
        .limit(1);

      if (!source.length) throw new Error('Workflow not found');

      const clonedId = crypto.randomUUID();
      const cloned = {
        ...source[0],
        id: clonedId,
        name: newName,
        version: 1,
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      await db.insert(workflows).values(cloned);
      return cloned;
    }),
});

// ==================== WORKFLOW STEPS ====================

export const stepsRouter = router({
  /**
   * List steps for a workflow
   */
  listForWorkflow: publicProcedure
    .input(({ object, string }) => object({ workspaceId: string(), workflowId: string() }))
    .query(async ({ input }) => {
      const { workflowId } = input;
      return await db
        .select()
        .from(workflowSteps)
        .where(eq(workflowSteps.workflowId, workflowId))
        .orderBy(asc(workflowSteps.order));
    }),

  /**
   * Create a new workflow step
   */
  create: publicProcedure
    .input(CreateWorkflowStepSchema)
    .mutation(async ({ input }) => {
      const stepId = crypto.randomUUID();
      const step = {
        id: stepId,
        ...input,
        createdAt: new Date(),
        updatedAt: new Date(),
      };
      await db.insert(workflowSteps).values(step);
      return step;
    }),

  /**
   * Update a workflow step
   */
  update: publicProcedure
    .input(({ object, string, number }) =>
      object({
        id: string(),
        stepName: string().optional(),
        configuration: object({}).catchall(object({}).catchall).optional(),
        order: number().optional(),
      })
    )
    .mutation(async ({ input }) => {
      const { id, ...updates } = input;
      const result = await db
        .update(workflowSteps)
        .set({ ...updates, updatedAt: new Date() })
        .where(eq(workflowSteps.id, id))
        .returning();
      return result[0];
    }),

  /**
   * Delete a step
   */
  delete: publicProcedure
    .input(({ object, string }) => object({ stepId: string() }))
    .mutation(async ({ input }) => {
      const { stepId } = input;
      // Delete and reorder remaining steps
      await db.delete(workflowSteps).where(eq(workflowSteps.id, stepId));
      return { success: true };
    }),

  /**
   * Reorder workflow steps
   */
  reorder: publicProcedure
    .input(({ object, array, string, number }) =>
      object({
        workflowId: string(),
        steps: array(object({ id: string(), order: number() })),
      })
    )
    .mutation(async ({ input }) => {
      const { steps } = input;
      for (const step of steps) {
        await db
          .update(workflowSteps)
          .set({ order: step.order, updatedAt: new Date() })
          .where(eq(workflowSteps.id, step.id));
      }
      return { success: true };
    }),
});

// ==================== WORKFLOW EXECUTIONS ====================

export const executionsRouter = router({
  /**
   * Execute a workflow
   */
  execute: publicProcedure
    .input(ExecuteWorkflowSchema)
    .mutation(async ({ input }) => {
      const { workflowId, input: workflowInput, userId } = input;
      const executionId = crypto.randomUUID();
      const now = new Date();

      const execution = {
        id: executionId,
        workspaceId: input.workspaceId,
        workflowId,
        status: 'pending' as const,
        input: workflowInput || {},
        createdBy: userId,
        createdAt: now,
      };

      await db.insert(workflowExecutions).values(execution);
      return execution;
    }),

  /**
   * Get execution details
   */
  getById: publicProcedure
    .input(({ object, string }) => object({ executionId: string() }))
    .query(async ({ input }) => {
      const result = await db
        .select()
        .from(workflowExecutions)
        .where(eq(workflowExecutions.id, input.executionId))
        .limit(1);
      return result[0];
    }),

  /**
   * List executions for a workflow
   */
  list: publicProcedure
    .input(({ object, string, number, enum: enumType }) =>
      object({
        workflowId: string(),
        status: enumType(['pending', 'running', 'completed', 'failed', 'cancelled']).optional(),
        limit: number().optional(),
      })
    )
    .query(async ({ input }) => {
      const { workflowId, status, limit = 50 } = input;
      return await db
        .select()
        .from(workflowExecutions)
        .where(
          and(
            eq(workflowExecutions.workflowId, workflowId),
            status ? eq(workflowExecutions.status, status) : undefined
          )
        )
        .orderBy(desc(workflowExecutions.createdAt))
        .limit(limit);
    }),

  /**
   * Get execution logs/steps
   */
  getLogs: publicProcedure
    .input(({ object, string }) => object({ executionId: string() }))
    .query(async ({ input }) => {
      return await db
        .select()
        .from(workflowExecutionLogs)
        .where(eq(workflowExecutionLogs.executionId, input.executionId))
        .orderBy(asc(workflowExecutionLogs.timestamp));
    }),

  /**
   * Cancel an execution
   */
  cancel: publicProcedure
    .input(({ object, string }) => object({ executionId: string() }))
    .mutation(async ({ input }) => {
      const result = await db
        .update(workflowExecutions)
        .set({ status: 'cancelled', completedAt: new Date() })
        .where(eq(workflowExecutions.id, input.executionId))
        .returning();
      return result[0];
    }),

  /**
   * Retry a failed execution
   */
  retry: publicProcedure
    .input(({ object, string }) => object({ executionId: string() }))
    .mutation(async ({ input }) => {
      const original = await db
        .select()
        .from(workflowExecutions)
        .where(eq(workflowExecutions.id, input.executionId))
        .limit(1);

      if (!original.length) throw new Error('Execution not found');

      const newExecutionId = crypto.randomUUID();
      const retried = {
        ...original[0],
        id: newExecutionId,
        status: 'pending' as const,
        createdAt: new Date(),
        retryCount: (original[0].retryCount || 0) + 1,
      };

      await db.insert(workflowExecutions).values(retried);
      return retried;
    }),
});

// ==================== SCHEDULES ====================

export const schedulesRouter = router({
  /**
   * Create a schedule for a workflow
   */
  create: publicProcedure
    .input(CreateScheduleSchema)
    .mutation(async ({ input }) => {
      const scheduleId = crypto.randomUUID();
      const now = new Date();
      const schedule = {
        id: scheduleId,
        ...input,
        enabled: true,
        nextRunAt: now,
        createdAt: now,
        updatedAt: now,
      };
      await db.insert(workflowSchedules).values(schedule);
      return schedule;
    }),

  /**
   * List schedules for a workflow
   */
  listForWorkflow: publicProcedure
    .input(({ object, string }) => object({ workflowId: string() }))
    .query(async ({ input }) => {
      return await db
        .select()
        .from(workflowSchedules)
        .where(eq(workflowSchedules.workflowId, input.workflowId));
    }),

  /**
   * Update a schedule
   */
  update: publicProcedure
    .input(({ object, string, boolean }) =>
      object({
        id: string(),
        cronExpression: string().optional(),
        enabled: boolean().optional(),
      })
    )
    .mutation(async ({ input }) => {
      const { id, ...updates } = input;
      const result = await db
        .update(workflowSchedules)
        .set({ ...updates, updatedAt: new Date() })
        .where(eq(workflowSchedules.id, id))
        .returning();
      return result[0];
    }),

  /**
   * Delete a schedule
   */
  delete: publicProcedure
    .input(({ object, string }) => object({ scheduleId: string() }))
    .mutation(async ({ input }) => {
      await db
        .delete(workflowSchedules)
        .where(eq(workflowSchedules.id, input.scheduleId));
      return { success: true };
    }),
});

// ==================== TRIGGERS ====================

export const triggersRouter = router({
  /**
   * Create a trigger
   */
  create: publicProcedure
    .input(CreateTriggerSchema)
    .mutation(async ({ input }) => {
      const triggerId = crypto.randomUUID();
      const webhookSecret = `wh_${crypto.randomBytes(32).toString('hex')}`;
      const trigger = {
        id: triggerId,
        ...input,
        webhookSecret,
        enabled: true,
        createdAt: new Date(),
        updatedAt: new Date(),
      };
      await db.insert(workflowTriggers).values(trigger);
      return trigger;
    }),

  /**
   * List triggers for a workflow
   */
  listForWorkflow: publicProcedure
    .input(({ object, string }) => object({ workflowId: string() }))
    .query(async ({ input }) => {
      return await db
        .select()
        .from(workflowTriggers)
        .where(eq(workflowTriggers.workflowId, input.workflowId));
    }),

  /**
   * Delete a trigger
   */
  delete: publicProcedure
    .input(({ object, string }) => object({ triggerId: string() }))
    .mutation(async ({ input }) => {
      await db
        .delete(workflowTriggers)
        .where(eq(workflowTriggers.id, input.triggerId));
      return { success: true };
    }),
});

// ==================== APPROVALS ====================

export const approvalsRouter = router({
  /**
   * Create an approval step
   */
  create: publicProcedure
    .input(CreateApprovalSchema)
    .mutation(async ({ input }) => {
      const approvalId = crypto.randomUUID();
      const approval = {
        id: approvalId,
        ...input,
        status: 'pending' as const,
        currentApprovals: 0,
        rejections: 0,
        createdAt: new Date(),
      };
      await db.insert(workflowApprovals).values(approval);
      return approval;
    }),

  /**
   * Get pending approvals
   */
  getPending: publicProcedure
    .input(({ object, string }) => object({ workspaceId: string() }))
    .query(async ({ input }) => {
      return await db
        .select()
        .from(workflowApprovals)
        .where(
          and(
            eq(workflowApprovals.workspaceId, input.workspaceId),
            eq(workflowApprovals.status, 'pending')
          )
        );
    }),

  /**
   * Approve or reject an approval
   */
  respond: publicProcedure
    .input(ApproveSchema)
    .mutation(async ({ input }) => {
      const { approvalId, approverId, decision, comment } = input;

      // Record response
      await db.insert(approvalResponses).values({
        id: crypto.randomUUID(),
        workspaceId: input.workspaceId,
        approvalId,
        approverId,
        decision,
        comment: comment || '',
        respondedAt: new Date(),
      });

      // Update approval status
      const approval = await db
        .select()
        .from(workflowApprovals)
        .where(eq(workflowApprovals.id, approvalId))
        .limit(1);

      if (!approval.length) throw new Error('Approval not found');

      const updated = {
        ...approval[0],
        currentApprovals: approval[0].currentApprovals + (decision === 'approved' ? 1 : 0),
        rejections: approval[0].rejections + (decision === 'rejected' ? 1 : 0),
      };

      // Check if approval is complete
      if (
        updated.rejections > 0 ||
        updated.currentApprovals >= approval[0].requiredApprovals
      ) {
        updated.status = updated.rejections > 0 ? 'rejected' : 'approved';
      }

      const result = await db
        .update(workflowApprovals)
        .set(updated)
        .where(eq(workflowApprovals.id, approvalId))
        .returning();

      return result[0];
    }),
});

// ==================== TEMPLATES ====================

export const templatesRouter = router({
  /**
   * List workflow templates
   */
  list: publicProcedure
    .input(ListTemplatesSchema)
    .query(async ({ input }) => {
      const { workspaceId, category } = input;
      return await db
        .select()
        .from(workflowTemplates)
        .where(
          and(
            eq(workflowTemplates.workspaceId, workspaceId),
            category ? eq(workflowTemplates.category, category) : undefined,
            eq(workflowTemplates.status, 'active')
          )
        );
    }),

  /**
   * Create a template
   */
  create: publicProcedure
    .input(CreateTemplateSchema)
    .mutation(async ({ input }) => {
      const templateId = crypto.randomUUID();
      const template = {
        id: templateId,
        ...input,
        status: 'active' as const,
        createdAt: new Date(),
        updatedAt: new Date(),
      };
      await db.insert(workflowTemplates).values(template);
      return template;
    }),
});

// ==================== MAIN ROUTER ====================

export const appRouter = router({
  workflows: workflowsRouter,
  steps: stepsRouter,
  executions: executionsRouter,
  schedules: schedulesRouter,
  triggers: triggersRouter,
  approvals: approvalsRouter,
  templates: templatesRouter,
});

export type AppRouter = typeof appRouter;
