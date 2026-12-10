import { z } from 'zod';
import { router, procedure } from '../init';
import { db } from '@/db';
import { agentMetrics } from '@/db/schema';
import { eq, and, desc, gte, lte } from 'drizzle-orm';
import {
  createMetricsSchema,
  metricsResponseSchema,
  dateRangeSchema,
  paginationSchema,
} from '@/schemas/validation';
import { logAudit } from '@/utils/audit';

export const metricsRouter = router({
  // Create or update metrics
  record: procedure
    .input(createMetricsSchema)
    .output(metricsResponseSchema)
    .mutation(async ({ input, ctx }) => {
      const metrics = {
        id: crypto.randomUUID(),
        ...input,
        metadata: JSON.stringify(input.metadata || {}),
      };

      await db.insert(agentMetrics).values(metrics as any);

      await logAudit({
        entityType: 'metrics',
        entityId: metrics.id,
        action: 'create',
        actorId: ctx.userId,
        status: 'success',
        details: { agentId: input.agentId },
        ipAddress: ctx.ip,
        userAgent: ctx.userAgent,
      });

      return metrics as any;
    }),

  // Get metrics by ID
  getById: procedure
    .input(z.object({ id: z.string().uuid() }))
    .output(metricsResponseSchema)
    .query(async ({ input, ctx }) => {
      const metrics = await db.query.agentMetrics.findFirst({
        where: eq(agentMetrics.id, input.id),
      });

      if (!metrics) {
        throw new Error('Metrics not found');
      }

      return metrics as any;
    }),

  // Get metrics for agent in date range
  getForAgent: procedure
    .input(
      z.object({
        agentId: z.string().uuid(),
        startDate: z.date().optional(),
        endDate: z.date().optional(),
        limit: z.number().int().default(30),
        offset: z.number().int().default(0),
      })
    )
    .output(z.object({
      metrics: z.array(metricsResponseSchema),
      total: z.number().int(),
    }))
    .query(async ({ input, ctx }) => {
      const whereConditions = [eq(agentMetrics.agentId, input.agentId)];

      if (input.startDate) {
        whereConditions.push(gte(agentMetrics.date, input.startDate));
      }

      if (input.endDate) {
        whereConditions.push(lte(agentMetrics.date, input.endDate));
      }

      const metrics = await db.query.agentMetrics.findMany({
        where: and(...whereConditions),
        limit: input.limit,
        offset: input.offset,
        orderBy: desc(agentMetrics.date),
      });

      const countResult = await db.query.agentMetrics.findMany({
        where: and(...whereConditions),
        columns: { id: true },
      });

      return {
        metrics: metrics as any,
        total: countResult.length,
      };
    }),

  // Get aggregated metrics for agent
  getAggregated: procedure
    .input(
      z.object({
        agentId: z.string().uuid(),
        startDate: z.date().optional(),
        endDate: z.date().optional(),
      })
    )
    .output(z.object({
      agentId: z.string().uuid(),
      periodStart: z.date().optional(),
      periodEnd: z.date().optional(),
      totalTasksCompleted: z.number().int(),
      totalTasksFailed: z.number().int(),
      averageExecutionTime: z.number(),
      averageSuccessRate: z.number(),
      totalTokensUsed: z.number().int(),
      totalCost: z.number(),
      averageUptime: z.number(),
      totalCommunications: z.number().int(),
    }))
    .query(async ({ input, ctx }) => {
      const whereConditions = [eq(agentMetrics.agentId, input.agentId)];

      if (input.startDate) {
        whereConditions.push(gte(agentMetrics.date, input.startDate));
      }

      if (input.endDate) {
        whereConditions.push(lte(agentMetrics.date, input.endDate));
      }

      const metrics = await db.query.agentMetrics.findMany({
        where: and(...whereConditions),
      });

      let totalTasksCompleted = 0;
      let totalTasksFailed = 0;
      let totalExecutionTime = 0;
      let totalSuccessRate = 0;
      let totalTokensUsed = 0;
      let totalCost = 0;
      let totalUptime = 0;
      let totalCommunications = 0;

      metrics.forEach(m => {
        totalTasksCompleted += m.tasksCompleted;
        totalTasksFailed += m.tasksFailed;
        totalExecutionTime += m.averageExecutionTimeMs;
        totalSuccessRate += m.successRate;
        totalTokensUsed += m.totalTokensUsed;
        totalCost += m.totalCost;
        totalUptime += m.uptime;
        totalCommunications += m.communicationCount;
      });

      const count = metrics.length || 1;

      return {
        agentId: input.agentId,
        periodStart: input.startDate,
        periodEnd: input.endDate,
        totalTasksCompleted,
        totalTasksFailed,
        averageExecutionTime: totalExecutionTime / count,
        averageSuccessRate: totalSuccessRate / count,
        totalTokensUsed,
        totalCost,
        averageUptime: totalUptime / count,
        totalCommunications,
      };
    }),

  // Compare agents
  compare: procedure
    .input(
      z.object({
        agentIds: z.array(z.string().uuid()).min(2).max(10),
        startDate: z.date().optional(),
        endDate: z.date().optional(),
      })
    )
    .output(z.array(z.object({
      agentId: z.string().uuid(),
      totalTasks: z.number().int(),
      successRate: z.number(),
      averageExecutionTime: z.number(),
      totalCost: z.number(),
    })))
    .query(async ({ input, ctx }) => {
      const results = [];

      for (const agentId of input.agentIds) {
        const whereConditions = [eq(agentMetrics.agentId, agentId)];

        if (input.startDate) {
          whereConditions.push(gte(agentMetrics.date, input.startDate));
        }

        if (input.endDate) {
          whereConditions.push(lte(agentMetrics.date, input.endDate));
        }

        const metrics = await db.query.agentMetrics.findMany({
          where: and(...whereConditions),
        });

        let totalTasks = 0;
        let totalSuccessRate = 0;
        let totalExecutionTime = 0;
        let totalCost = 0;

        metrics.forEach(m => {
          totalTasks += m.tasksCompleted + m.tasksFailed;
          totalSuccessRate += m.successRate;
          totalExecutionTime += m.averageExecutionTimeMs;
          totalCost += m.totalCost;
        });

        const count = metrics.length || 1;

        results.push({
          agentId,
          totalTasks,
          successRate: totalSuccessRate / count,
          averageExecutionTime: totalExecutionTime / count,
          totalCost,
        });
      }

      return results;
    }),

  // Get top performers
  getTopPerformers: procedure
    .input(
      z.object({
        metric: z.enum(['successRate', 'executionTime', 'cost', 'tasks']),
        limit: z.number().int().min(1).max(50).default(10),
        days: z.number().int().min(1).default(30),
      })
    )
    .output(z.array(z.object({
      agentId: z.string().uuid(),
      value: z.number(),
    })))
    .query(async ({ input, ctx }) => {
      const startDate = new Date();
      startDate.setDate(startDate.getDate() - input.days);

      const metrics = await db.query.agentMetrics.findMany({
        where: gte(agentMetrics.date, startDate),
      });

      const aggregated: Record<string, any> = {};

      metrics.forEach(m => {
        if (!aggregated[m.agentId]) {
          aggregated[m.agentId] = {
            successRate: 0,
            executionTime: 0,
            cost: 0,
            tasks: 0,
            count: 0,
          };
        }

        aggregated[m.agentId].successRate += m.successRate;
        aggregated[m.agentId].executionTime += m.averageExecutionTimeMs;
        aggregated[m.agentId].cost += m.totalCost;
        aggregated[m.agentId].tasks += m.tasksCompleted;
        aggregated[m.agentId].count++;
      });

      const results = Object.entries(aggregated).map(([agentId, data]) => {
        let value = 0;

        switch (input.metric) {
          case 'successRate':
            value = data.successRate / data.count;
            break;
          case 'executionTime':
            value = data.executionTime / data.count;
            break;
          case 'cost':
            value = data.cost;
            break;
          case 'tasks':
            value = data.tasks;
            break;
        }

        return { agentId, value };
      });

      // Sort based on metric
      if (input.metric === 'executionTime') {
        results.sort((a, b) => a.value - b.value);
      } else if (input.metric === 'cost') {
        results.sort((a, b) => a.value - b.value);
      } else {
        results.sort((a, b) => b.value - a.value);
      }

      return results.slice(0, input.limit);
    }),
});
