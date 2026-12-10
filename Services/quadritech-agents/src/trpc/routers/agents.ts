import { z } from 'zod';
import { router, procedure } from '../init';
import { db } from '@/db';
import { agents } from '@/db/schema';
import { eq, and, like, desc } from 'drizzle-orm';
import { 
  createAgentSchema, 
  updateAgentSchema, 
  paginationSchema,
  agentResponseSchema 
} from '@/schemas/validation';
import { logAudit } from '@/utils/audit';

export const agentsRouter = router({
  // Create agent
  create: procedure
    .input(createAgentSchema)
    .output(agentResponseSchema)
    .mutation(async ({ input, ctx }) => {
      const agent = {
        id: crypto.randomUUID(),
        ...input,
        capabilities: JSON.stringify(input.capabilities),
        metadata: JSON.stringify(input.metadata || {}),
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      await db.insert(agents).values(agent as any);
      
      await logAudit({
        entityType: 'agent',
        entityId: agent.id,
        action: 'create',
        actorId: ctx.userId,
        status: 'success',
        details: { name: input.name },
        ipAddress: ctx.ip,
        userAgent: ctx.userAgent,
      });

      return agent as any;
    }),

  // Get agent by ID
  getById: procedure
    .input(z.object({ id: z.string().uuid() }))
    .output(agentResponseSchema)
    .query(async ({ input, ctx }) => {
      const agent = await db.query.agents.findFirst({
        where: eq(agents.id, input.id),
      });

      if (!agent) {
        throw new Error('Agent not found');
      }

      await logAudit({
        entityType: 'agent',
        entityId: agent.id,
        action: 'read',
        actorId: ctx.userId,
        status: 'success',
        ipAddress: ctx.ip,
        userAgent: ctx.userAgent,
      });

      return agent as any;
    }),

  // List agents with pagination and filtering
  list: procedure
    .input(
      paginationSchema.extend({
        status: z.enum(['active', 'inactive', 'error', 'maintenance']).optional(),
        agentType: z.enum(['autonomous', 'supervised', 'hybrid']).optional(),
        search: z.string().optional(),
      })
    )
    .output(z.object({
      agents: z.array(agentResponseSchema),
      total: z.number().int(),
      limit: z.number().int(),
      offset: z.number().int(),
    }))
    .query(async ({ input, ctx }) => {
      const whereConditions = [];

      if (input.status) {
        whereConditions.push(eq(agents.status, input.status));
      }

      if (input.agentType) {
        whereConditions.push(eq(agents.agentType, input.agentType));
      }

      if (input.search) {
        whereConditions.push(
          like(agents.name, `%${input.search}%`)
        );
      }

      const where = whereConditions.length > 0 ? and(...whereConditions) : undefined;

      const result = await db.query.agents.findMany({
        where,
        limit: input.limit,
        offset: input.offset,
        orderBy: desc(agents.createdAt),
      });

      const countResult = await db.query.agents.findMany({
        where,
        columns: { id: true },
      });

      await logAudit({
        entityType: 'agent',
        entityId: 'list',
        action: 'read',
        actorId: ctx.userId,
        status: 'success',
        details: { count: result.length },
        ipAddress: ctx.ip,
        userAgent: ctx.userAgent,
      });

      return {
        agents: result as any,
        total: countResult.length,
        limit: input.limit,
        offset: input.offset,
      };
    }),

  // Update agent
  update: procedure
    .input(z.object({ id: z.string().uuid(), data: updateAgentSchema }))
    .output(agentResponseSchema)
    .mutation(async ({ input, ctx }) => {
      const agent = await db.query.agents.findFirst({
        where: eq(agents.id, input.id),
      });

      if (!agent) {
        throw new Error('Agent not found');
      }

      const updateData = {
        ...input.data,
        capabilities: input.data.capabilities ? JSON.stringify(input.data.capabilities) : agent.capabilities,
        metadata: input.data.metadata ? JSON.stringify(input.data.metadata) : agent.metadata,
        updatedAt: new Date(),
      };

      await db.update(agents).set(updateData as any).where(eq(agents.id, input.id));

      await logAudit({
        entityType: 'agent',
        entityId: input.id,
        action: 'update',
        actorId: ctx.userId,
        status: 'success',
        details: input.data,
        ipAddress: ctx.ip,
        userAgent: ctx.userAgent,
      });

      const updated = await db.query.agents.findFirst({
        where: eq(agents.id, input.id),
      });

      return updated as any;
    }),

  // Delete agent
  delete: procedure
    .input(z.object({ id: z.string().uuid() }))
    .output(z.object({ success: z.boolean() }))
    .mutation(async ({ input, ctx }) => {
      const agent = await db.query.agents.findFirst({
        where: eq(agents.id, input.id),
      });

      if (!agent) {
        throw new Error('Agent not found');
      }

      await db.delete(agents).where(eq(agents.id, input.id));

      await logAudit({
        entityType: 'agent',
        entityId: input.id,
        action: 'delete',
        actorId: ctx.userId,
        status: 'success',
        ipAddress: ctx.ip,
        userAgent: ctx.userAgent,
      });

      return { success: true };
    }),

  // Update agent status
  updateStatus: procedure
    .input(z.object({
      id: z.string().uuid(),
      status: z.enum(['active', 'inactive', 'error', 'maintenance']),
    }))
    .output(agentResponseSchema)
    .mutation(async ({ input, ctx }) => {
      await db.update(agents)
        .set({ status: input.status, updatedAt: new Date() })
        .where(eq(agents.id, input.id));

      await logAudit({
        entityType: 'agent',
        entityId: input.id,
        action: 'update',
        actorId: ctx.userId,
        status: 'success',
        details: { status: input.status },
        ipAddress: ctx.ip,
        userAgent: ctx.userAgent,
      });

      const agent = await db.query.agents.findFirst({
        where: eq(agents.id, input.id),
      });

      return agent as any;
    }),

  // Get agent statistics
  getStats: procedure
    .input(z.object({ id: z.string().uuid() }))
    .output(z.object({
      id: z.string().uuid(),
      totalTasks: z.number().int(),
      completedTasks: z.number().int(),
      failedTasks: z.number().int(),
      averageExecutionTime: z.number(),
      successRate: z.number(),
    }))
    .query(async ({ input, ctx }) => {
      const agent = await db.query.agents.findFirst({
        where: eq(agents.id, input.id),
      });

      if (!agent) {
        throw new Error('Agent not found');
      }

      // This is a simplified version - real implementation would aggregate from task results
      return {
        id: agent.id,
        totalTasks: 0,
        completedTasks: 0,
        failedTasks: 0,
        averageExecutionTime: 0,
        successRate: 0,
      };
    }),
});
