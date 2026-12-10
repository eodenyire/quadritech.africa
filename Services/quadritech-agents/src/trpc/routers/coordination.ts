import { z } from 'zod';
import { router, procedure } from '../init';
import { db } from '@/db';
import { taskAssignments, agentTasks, agents } from '@/db/schema';
import { eq, and, desc, in as dbIn } from 'drizzle-orm';
import {
  createTaskAssignmentSchema,
  updateTaskAssignmentSchema,
  paginationSchema,
  taskAssignmentResponseSchema,
} from '@/schemas/validation';
import { logAudit } from '@/utils/audit';

export const coordinationRouter = router({
  // Create task assignment
  assign: procedure
    .input(createTaskAssignmentSchema)
    .output(taskAssignmentResponseSchema)
    .mutation(async ({ input, ctx }) => {
      const assignment = {
        id: crypto.randomUUID(),
        ...input,
        status: 'assigned' as const,
        createdAt: new Date(),
        metadata: JSON.stringify(input.metadata || {}),
      };

      await db.insert(taskAssignments).values(assignment as any);

      await logAudit({
        entityType: 'task_assignment',
        entityId: assignment.id,
        action: 'create',
        actorId: ctx.userId,
        status: 'success',
        details: { 
          taskId: input.taskId,
          sourceAgentId: input.sourceAgentId,
          targetAgentId: input.targetAgentId,
        },
        ipAddress: ctx.ip,
        userAgent: ctx.userAgent,
      });

      return assignment as any;
    }),

  // Get assignment by ID
  getById: procedure
    .input(z.object({ id: z.string().uuid() }))
    .output(taskAssignmentResponseSchema)
    .query(async ({ input, ctx }) => {
      const assignment = await db.query.taskAssignments.findFirst({
        where: eq(taskAssignments.id, input.id),
      });

      if (!assignment) {
        throw new Error('Task assignment not found');
      }

      return assignment as any;
    }),

  // List assignments
  list: procedure
    .input(
      paginationSchema.extend({
        taskId: z.string().uuid().optional(),
        sourceAgentId: z.string().uuid().optional(),
        targetAgentId: z.string().uuid().optional(),
        status: z.enum(['assigned', 'accepted', 'rejected', 'completed']).optional(),
      })
    )
    .output(z.object({
      assignments: z.array(taskAssignmentResponseSchema),
      total: z.number().int(),
      limit: z.number().int(),
      offset: z.number().int(),
    }))
    .query(async ({ input, ctx }) => {
      const whereConditions = [];

      if (input.taskId) {
        whereConditions.push(eq(taskAssignments.taskId, input.taskId));
      }

      if (input.sourceAgentId) {
        whereConditions.push(eq(taskAssignments.sourceAgentId, input.sourceAgentId));
      }

      if (input.targetAgentId) {
        whereConditions.push(eq(taskAssignments.targetAgentId, input.targetAgentId));
      }

      if (input.status) {
        whereConditions.push(eq(taskAssignments.status, input.status));
      }

      const where = whereConditions.length > 0 ? and(...whereConditions) : undefined;

      const assignments = await db.query.taskAssignments.findMany({
        where,
        limit: input.limit,
        offset: input.offset,
        orderBy: desc(taskAssignments.createdAt),
      });

      const countResult = await db.query.taskAssignments.findMany({
        where,
        columns: { id: true },
      });

      return {
        assignments: assignments as any,
        total: countResult.length,
        limit: input.limit,
        offset: input.offset,
      };
    }),

  // Update assignment status
  updateStatus: procedure
    .input(z.object({
      id: z.string().uuid(),
      status: z.enum(['assigned', 'accepted', 'rejected', 'completed']),
    }))
    .output(taskAssignmentResponseSchema)
    .mutation(async ({ input, ctx }) => {
      const assignment = await db.query.taskAssignments.findFirst({
        where: eq(taskAssignments.id, input.id),
      });

      if (!assignment) {
        throw new Error('Task assignment not found');
      }

      const updateData: any = {
        status: input.status,
      };

      if (input.status === 'accepted' && !assignment.acceptanceTime) {
        updateData.acceptanceTime = new Date();
      }

      if (input.status === 'completed' && !assignment.completionTime) {
        updateData.completionTime = new Date();
      }

      await db.update(taskAssignments).set(updateData).where(eq(taskAssignments.id, input.id));

      await logAudit({
        entityType: 'task_assignment',
        entityId: input.id,
        action: 'update',
        actorId: ctx.userId,
        status: 'success',
        details: { status: input.status },
        ipAddress: ctx.ip,
        userAgent: ctx.userAgent,
      });

      const updated = await db.query.taskAssignments.findFirst({
        where: eq(taskAssignments.id, input.id),
      });

      return updated as any;
    }),

  // Get pending assignments for agent
  getPending: procedure
    .input(z.object({ agentId: z.string().uuid() }))
    .output(z.array(taskAssignmentResponseSchema))
    .query(async ({ input, ctx }) => {
      const assignments = await db.query.taskAssignments.findMany({
        where: and(
          eq(taskAssignments.targetAgentId, input.agentId),
          eq(taskAssignments.status, 'assigned')
        ),
      });

      return assignments as any;
    }),

  // Get completed assignments
  getCompleted: procedure
    .input(
      paginationSchema.extend({
        agentId: z.string().uuid(),
      })
    )
    .output(z.object({
      assignments: z.array(taskAssignmentResponseSchema),
      total: z.number().int(),
    }))
    .query(async ({ input, ctx }) => {
      const assignments = await db.query.taskAssignments.findMany({
        where: and(
          eq(taskAssignments.targetAgentId, input.agentId),
          eq(taskAssignments.status, 'completed')
        ),
        limit: input.limit,
        offset: input.offset,
        orderBy: desc(taskAssignments.completionTime),
      });

      const countResult = await db.query.taskAssignments.findMany({
        where: and(
          eq(taskAssignments.targetAgentId, input.agentId),
          eq(taskAssignments.status, 'completed')
        ),
        columns: { id: true },
      });

      return {
        assignments: assignments as any,
        total: countResult.length,
      };
    }),

  // Find best agent for task
  findBestAgent: procedure
    .input(z.object({
      taskType: z.string(),
      requiredCapabilities: z.array(z.string()).optional(),
      agentIds: z.array(z.string().uuid()).optional(), // restrict to specific agents
    }))
    .output(z.object({
      agentId: z.string().uuid(),
      score: z.number(),
      reason: z.string(),
    }).optional())
    .query(async ({ input, ctx }) => {
      let agentQuery = db.query.agents.findMany({
        where: eq(agents.status, 'active'),
      });

      let allAgents = await agentQuery;

      if (input.agentIds && input.agentIds.length > 0) {
        allAgents = allAgents.filter(a => input.agentIds!.includes(a.id));
      }

      let bestAgent = null;
      let bestScore = -1;
      let bestReason = '';

      for (const agent of allAgents) {
        let score = 0;
        let reasons = [];

        try {
          const caps = JSON.parse(agent.capabilities || '[]');
          if (input.requiredCapabilities) {
            const matchCount = input.requiredCapabilities.filter(c => 
              Array.isArray(caps) && caps.includes(c)
            ).length;
            score += matchCount * 10;
            if (matchCount > 0) {
              reasons.push(`Has ${matchCount} required capabilities`);
            }
          }
        } catch (e) {
          // skip parsing errors
        }

        // Could add more scoring criteria here (success rate, availability, etc.)
        score += Math.random() * 5; // small randomness

        if (score > bestScore) {
          bestScore = score;
          bestAgent = agent;
          bestReason = reasons.join(', ') || 'No specific match';
        }
      }

      if (!bestAgent) {
        return undefined;
      }

      return {
        agentId: bestAgent.id,
        score: bestScore,
        reason: bestReason,
      };
    }),

  // Get coordination statistics
  getStats: procedure
    .input(z.object({
      agentId: z.string().uuid().optional(),
      days: z.number().int().default(30),
    }))
    .output(z.object({
      totalAssignments: z.number().int(),
      accepted: z.number().int(),
      rejected: z.number().int(),
      completed: z.number().int(),
      pending: z.number().int(),
      acceptanceRate: z.number(),
      completionRate: z.number(),
    }))
    .query(async ({ input, ctx }) => {
      const startDate = new Date();
      startDate.setDate(startDate.getDate() - input.days);

      let query = db.query.taskAssignments.findMany();
      let all = await query;

      if (input.agentId) {
        all = all.filter(a => a.targetAgentId === input.agentId);
      }

      all = all.filter(a => new Date(a.createdAt) >= startDate);

      const total = all.length;
      const accepted = all.filter(a => a.status === 'accepted').length;
      const rejected = all.filter(a => a.status === 'rejected').length;
      const completed = all.filter(a => a.status === 'completed').length;
      const pending = all.filter(a => a.status === 'assigned').length;

      return {
        totalAssignments: total,
        accepted,
        rejected,
        completed,
        pending,
        acceptanceRate: total > 0 ? (accepted + completed) / total : 0,
        completionRate: (accepted + completed) > 0 ? completed / (accepted + completed) : 0,
      };
    }),

  // Delete assignment
  delete: procedure
    .input(z.object({ id: z.string().uuid() }))
    .output(z.object({ success: z.boolean() }))
    .mutation(async ({ input, ctx }) => {
      await db.delete(taskAssignments).where(eq(taskAssignments.id, input.id));

      await logAudit({
        entityType: 'task_assignment',
        entityId: input.id,
        action: 'delete',
        actorId: ctx.userId,
        status: 'success',
        ipAddress: ctx.ip,
        userAgent: ctx.userAgent,
      });

      return { success: true };
    }),
});
