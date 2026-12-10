import { z } from 'zod';
import { router, procedure } from '../init';
import { db } from '@/db';
import { agentTasks, taskResults } from '@/db/schema';
import { eq, and, desc, gte, lte } from 'drizzle-orm';
import {
  createAgentTaskSchema,
  updateTaskSchema,
  createTaskResultSchema,
  paginationSchema,
  agentTaskResponseSchema,
  taskResultResponseSchema,
} from '@/schemas/validation';
import { logAudit } from '@/utils/audit';

export const tasksRouter = router({
  // Create task
  create: procedure
    .input(createAgentTaskSchema)
    .output(agentTaskResponseSchema)
    .mutation(async ({ input, ctx }) => {
      const task = {
        id: crypto.randomUUID(),
        ...input,
        status: 'pending' as const,
        retryCount: 0,
        inputs: JSON.stringify(input.inputs),
        outputs: JSON.stringify({}),
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      await db.insert(agentTasks).values(task as any);

      await logAudit({
        entityType: 'task',
        entityId: task.id,
        action: 'create',
        actorId: ctx.userId,
        status: 'success',
        details: { title: input.title },
        ipAddress: ctx.ip,
        userAgent: ctx.userAgent,
      });

      return task as any;
    }),

  // Get task by ID
  getById: procedure
    .input(z.object({ id: z.string().uuid() }))
    .output(agentTaskResponseSchema)
    .query(async ({ input, ctx }) => {
      const task = await db.query.agentTasks.findFirst({
        where: eq(agentTasks.id, input.id),
      });

      if (!task) {
        throw new Error('Task not found');
      }

      return task as any;
    }),

  // List tasks with filtering
  list: procedure
    .input(
      paginationSchema.extend({
        agentId: z.string().uuid().optional(),
        status: z.enum(['pending', 'running', 'completed', 'failed', 'cancelled']).optional(),
        priority: z.number().int().min(1).max(10).optional(),
        taskType: z.enum(['action', 'analysis', 'decision', 'communication']).optional(),
      })
    )
    .output(z.object({
      tasks: z.array(agentTaskResponseSchema),
      total: z.number().int(),
      limit: z.number().int(),
      offset: z.number().int(),
    }))
    .query(async ({ input, ctx }) => {
      const whereConditions = [];

      if (input.agentId) {
        whereConditions.push(eq(agentTasks.agentId, input.agentId));
      }

      if (input.status) {
        whereConditions.push(eq(agentTasks.status, input.status));
      }

      if (input.taskType) {
        whereConditions.push(eq(agentTasks.taskType, input.taskType));
      }

      const where = whereConditions.length > 0 ? and(...whereConditions) : undefined;

      const result = await db.query.agentTasks.findMany({
        where,
        limit: input.limit,
        offset: input.offset,
        orderBy: desc(agentTasks.priority),
      });

      const countResult = await db.query.agentTasks.findMany({
        where,
        columns: { id: true },
      });

      return {
        tasks: result as any,
        total: countResult.length,
        limit: input.limit,
        offset: input.offset,
      };
    }),

  // Update task
  update: procedure
    .input(z.object({ id: z.string().uuid(), data: updateTaskSchema }))
    .output(agentTaskResponseSchema)
    .mutation(async ({ input, ctx }) => {
      const task = await db.query.agentTasks.findFirst({
        where: eq(agentTasks.id, input.id),
      });

      if (!task) {
        throw new Error('Task not found');
      }

      const updateData: any = {
        updatedAt: new Date(),
        ...input.data,
      };

      if (input.data.outputs) {
        updateData.outputs = JSON.stringify(input.data.outputs);
      }

      if (input.data.status === 'running' && !task.startTime) {
        updateData.startTime = new Date();
      }

      if (['completed', 'failed', 'cancelled'].includes(input.data.status || '')) {
        updateData.endTime = new Date();
        if (task.startTime) {
          updateData.durationMs = new Date().getTime() - new Date(task.startTime).getTime();
        }
      }

      await db.update(agentTasks).set(updateData).where(eq(agentTasks.id, input.id));

      await logAudit({
        entityType: 'task',
        entityId: input.id,
        action: 'update',
        actorId: ctx.userId,
        status: 'success',
        details: input.data,
        ipAddress: ctx.ip,
        userAgent: ctx.userAgent,
      });

      const updated = await db.query.agentTasks.findFirst({
        where: eq(agentTasks.id, input.id),
      });

      return updated as any;
    }),

  // Create task result
  createResult: procedure
    .input(createTaskResultSchema)
    .output(taskResultResponseSchema)
    .mutation(async ({ input, ctx }) => {
      const taskId = input.taskId;
      
      // Update task status
      await db.update(agentTasks)
        .set({
          status: input.success ? 'completed' : 'failed',
          outputs: JSON.stringify(input.result),
          error: input.errorMessage,
          updatedAt: new Date(),
        })
        .where(eq(agentTasks.id, taskId));

      const result = {
        id: crypto.randomUUID(),
        ...input,
        result: JSON.stringify(input.result),
        tokens: JSON.stringify(input.tokens || {}),
        createdAt: new Date(),
      };

      await db.insert(taskResults).values(result as any);

      await logAudit({
        entityType: 'task_result',
        entityId: input.taskId,
        action: 'create',
        actorId: ctx.userId,
        status: input.success ? 'success' : 'failure',
        details: { success: input.success, confidence: input.confidence },
        ipAddress: ctx.ip,
        userAgent: ctx.userAgent,
      });

      return result as any;
    }),

  // Get task results
  getResults: procedure
    .input(z.object({
      taskId: z.string().uuid().optional(),
      agentId: z.string().uuid().optional(),
      limit: z.number().int().default(50),
      offset: z.number().int().default(0),
    }))
    .output(z.object({
      results: z.array(taskResultResponseSchema),
      total: z.number().int(),
    }))
    .query(async ({ input, ctx }) => {
      const whereConditions = [];

      if (input.taskId) {
        whereConditions.push(eq(taskResults.taskId, input.taskId));
      }

      if (input.agentId) {
        whereConditions.push(eq(taskResults.agentId, input.agentId));
      }

      const where = whereConditions.length > 0 ? and(...whereConditions) : undefined;

      const results = await db.query.taskResults.findMany({
        where,
        limit: input.limit,
        offset: input.offset,
        orderBy: desc(taskResults.createdAt),
      });

      const countResult = await db.query.taskResults.findMany({
        where,
        columns: { id: true },
      });

      return {
        results: results as any,
        total: countResult.length,
      };
    }),

  // Delete task
  delete: procedure
    .input(z.object({ id: z.string().uuid() }))
    .output(z.object({ success: z.boolean() }))
    .mutation(async ({ input, ctx }) => {
      await db.delete(agentTasks).where(eq(agentTasks.id, input.id));

      await logAudit({
        entityType: 'task',
        entityId: input.id,
        action: 'delete',
        actorId: ctx.userId,
        status: 'success',
        ipAddress: ctx.ip,
        userAgent: ctx.userAgent,
      });

      return { success: true };
    }),

  // Get pending tasks for an agent
  getPending: procedure
    .input(z.object({ agentId: z.string().uuid() }))
    .output(z.array(agentTaskResponseSchema))
    .query(async ({ input, ctx }) => {
      const tasks = await db.query.agentTasks.findMany({
        where: and(
          eq(agentTasks.agentId, input.agentId),
          eq(agentTasks.status, 'pending')
        ),
        orderBy: desc(agentTasks.priority),
      });

      return tasks as any;
    }),
});
