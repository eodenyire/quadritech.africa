import { z } from 'zod';
import { router, publicProcedure } from '../trpc';
import { db } from '../../db';
import { resourceCosts, costOptimizationRules } from '../../db/schema';
import {
  resourceCostCreateSchema,
  costOptimizationRuleCreateSchema,
  costOptimizationRuleUpdateSchema,
} from '../../schemas/validation';
import { eq, and, gte, lte } from 'drizzle-orm';
import { v4 as uuidv4 } from 'uuid';
import { auditLog } from '../../utils/audit';
import { TRPCError } from '@trpc/server';

export const costRouter = router({
  // Record resource cost
  recordCost: publicProcedure
    .input(resourceCostCreateSchema)
    .mutation(async ({ input, ctx }) => {
      try {
        const cost = await db
          .insert(resourceCosts)
          .values(input)
          .returning();

        await auditLog({
          auditId: uuidv4(),
          action: 'RECORD_RESOURCE_COST',
          resourceType: 'ResourceCost',
          resourceId: String(input.resourceId),
          actor: (ctx as any)?.userId || 'system',
          actorType: (ctx as any)?.userId ? 'user' : 'system',
          status: 'success',
          details: input,
        });

        return cost[0];
      } catch (error) {
        await auditLog({
          auditId: uuidv4(),
          action: 'RECORD_RESOURCE_COST',
          resourceType: 'ResourceCost',
          resourceId: String(input.resourceId),
          actor: (ctx as any)?.userId || 'system',
          actorType: (ctx as any)?.userId ? 'user' : 'system',
          status: 'failure',
          errorMessage: error instanceof Error ? error.message : 'Unknown error',
        });
        throw new TRPCError({
          code: 'INTERNAL_SERVER_ERROR',
          message: 'Failed to record resource cost',
        });
      }
    }),

  // Get costs by account
  listByAccount: publicProcedure
    .input(
      z.object({
        accountId: z.number(),
        startDate: z.date().optional(),
        endDate: z.date().optional(),
      })
    )
    .query(async ({ input: { accountId, startDate, endDate } }) => {
      try {
        const conditions = [eq(resourceCosts.accountId, accountId)];
        if (startDate) conditions.push(gte(resourceCosts.date, startDate));
        if (endDate) conditions.push(lte(resourceCosts.date, endDate));

        return await db.query.resourceCosts.findMany({
          where: and(...conditions),
          with: { resource: true, account: true },
        });
      } catch (error) {
        throw new TRPCError({
          code: 'INTERNAL_SERVER_ERROR',
          message: 'Failed to fetch costs by account',
        });
      }
    }),

  // Get costs by resource
  listByResource: publicProcedure
    .input(
      z.object({
        resourceId: z.number(),
        startDate: z.date().optional(),
        endDate: z.date().optional(),
      })
    )
    .query(async ({ input: { resourceId, startDate, endDate } }) => {
      try {
        const conditions = [eq(resourceCosts.resourceId, resourceId)];
        if (startDate) conditions.push(gte(resourceCosts.date, startDate));
        if (endDate) conditions.push(lte(resourceCosts.date, endDate));

        return await db.query.resourceCosts.findMany({
          where: and(...conditions),
          with: { resource: true, account: true },
        });
      } catch (error) {
        throw new TRPCError({
          code: 'INTERNAL_SERVER_ERROR',
          message: 'Failed to fetch costs by resource',
        });
      }
    }),

  // Get cost summary for account
  getSummary: publicProcedure
    .input(
      z.object({
        accountId: z.number(),
        startDate: z.date().optional(),
        endDate: z.date().optional(),
      })
    )
    .query(async ({ input: { accountId, startDate, endDate } }) => {
      try {
        const conditions = [eq(resourceCosts.accountId, accountId)];
        if (startDate) conditions.push(gte(resourceCosts.date, startDate));
        if (endDate) conditions.push(lte(resourceCosts.date, endDate));

        const costs = await db.query.resourceCosts.findMany({
          where: and(...conditions),
        });

        let totalHourly = 0;
        let totalDaily = 0;
        let totalMonthly = 0;

        costs.forEach((cost) => {
          totalHourly += parseFloat(cost.hourly?.toString() || '0');
          totalDaily += parseFloat(cost.daily?.toString() || '0');
          totalMonthly += parseFloat(cost.monthly?.toString() || '0');
        });

        return {
          totalHourly: parseFloat(totalHourly.toFixed(4)),
          totalDaily: parseFloat(totalDaily.toFixed(4)),
          totalMonthly: parseFloat(totalMonthly.toFixed(2)),
          recordCount: costs.length,
          currency: costs[0]?.currency || 'USD',
        };
      } catch (error) {
        throw new TRPCError({
          code: 'INTERNAL_SERVER_ERROR',
          message: 'Failed to fetch cost summary',
        });
      }
    }),

  // Create cost optimization rule
  createRule: publicProcedure
    .input(costOptimizationRuleCreateSchema)
    .mutation(async ({ input, ctx }) => {
      try {
        const rule = await db
          .insert(costOptimizationRules)
          .values({
            ...input,
            isEnabled: true,
          })
          .returning();

        await auditLog({
          auditId: uuidv4(),
          action: 'CREATE_COST_OPTIMIZATION_RULE',
          resourceType: 'CostOptimizationRule',
          resourceId: input.ruleId,
          actor: (ctx as any)?.userId || 'system',
          actorType: (ctx as any)?.userId ? 'user' : 'system',
          status: 'success',
          details: { ruleName: input.ruleName, ruleType: input.ruleType },
        });

        return rule[0];
      } catch (error) {
        await auditLog({
          auditId: uuidv4(),
          action: 'CREATE_COST_OPTIMIZATION_RULE',
          resourceType: 'CostOptimizationRule',
          resourceId: input.ruleId,
          actor: (ctx as any)?.userId || 'system',
          actorType: (ctx as any)?.userId ? 'user' : 'system',
          status: 'failure',
          errorMessage: error instanceof Error ? error.message : 'Unknown error',
        });
        throw new TRPCError({
          code: 'INTERNAL_SERVER_ERROR',
          message: 'Failed to create cost optimization rule',
        });
      }
    }),

  // Get optimization rules by account
  listRulesByAccount: publicProcedure
    .input(z.number())
    .query(async ({ input: accountId }) => {
      try {
        return await db.query.costOptimizationRules.findMany({
          where: (fields, { eq }) => eq(fields.accountId, accountId),
          with: { account: true },
        });
      } catch (error) {
        throw new TRPCError({
          code: 'INTERNAL_SERVER_ERROR',
          message: 'Failed to fetch optimization rules',
        });
      }
    }),

  // Get active optimization rules
  listActiveRules: publicProcedure.query(async () => {
    try {
      return await db.query.costOptimizationRules.findMany({
        where: (fields, { eq }) => eq(fields.isEnabled, true),
        with: { account: true },
      });
    } catch (error) {
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: 'Failed to fetch active optimization rules',
      });
    }
  }),

  // Update optimization rule
  updateRule: publicProcedure
    .input(
      z.object({
        id: z.number(),
        data: costOptimizationRuleUpdateSchema,
      })
    )
    .mutation(async ({ input: { id, data }, ctx }) => {
      try {
        const updated = await db
          .update(costOptimizationRules)
          .set({
            ...data,
            updatedAt: new Date(),
          })
          .where(eq(costOptimizationRules.id, id))
          .returning();

        await auditLog({
          auditId: uuidv4(),
          action: 'UPDATE_COST_OPTIMIZATION_RULE',
          resourceType: 'CostOptimizationRule',
          resourceId: String(id),
          actor: (ctx as any)?.userId || 'system',
          actorType: (ctx as any)?.userId ? 'user' : 'system',
          status: 'success',
          changes: data,
        });

        return updated[0];
      } catch (error) {
        throw new TRPCError({
          code: 'INTERNAL_SERVER_ERROR',
          message: 'Failed to update cost optimization rule',
        });
      }
    }),

  // Delete optimization rule
  deleteRule: publicProcedure
    .input(z.number())
    .mutation(async ({ input: id, ctx }) => {
      try {
        const deleted = await db
          .delete(costOptimizationRules)
          .where(eq(costOptimizationRules.id, id))
          .returning();

        await auditLog({
          auditId: uuidv4(),
          action: 'DELETE_COST_OPTIMIZATION_RULE',
          resourceType: 'CostOptimizationRule',
          resourceId: String(id),
          actor: (ctx as any)?.userId || 'system',
          actorType: (ctx as any)?.userId ? 'user' : 'system',
          status: 'success',
        });

        return deleted[0];
      } catch (error) {
        throw new TRPCError({
          code: 'INTERNAL_SERVER_ERROR',
          message: 'Failed to delete cost optimization rule',
        });
      }
    }),

  // Get optimization recommendations
  getRecommendations: publicProcedure
    .input(z.number())
    .query(async ({ input: accountId }) => {
      try {
        const rules = await db.query.costOptimizationRules.findMany({
          where: (fields, { eq }) => eq(fields.accountId, accountId),
        });

        const recommendations = rules
          .filter((r) => parseFloat(r.potentialMonthlySavings?.toString() || '0') > 0)
          .sort(
            (a, b) =>
              parseFloat(b.potentialMonthlySavings?.toString() || '0') -
              parseFloat(a.potentialMonthlySavings?.toString() || '0')
          )
          .slice(0, 10);

        return recommendations;
      } catch (error) {
        throw new TRPCError({
          code: 'INTERNAL_SERVER_ERROR',
          message: 'Failed to fetch optimization recommendations',
        });
      }
    }),

  // Get total potential savings
  getTotalSavings: publicProcedure
    .input(z.number())
    .query(async ({ input: accountId }) => {
      try {
        const rules = await db.query.costOptimizationRules.findMany({
          where: (fields, { eq }) => eq(fields.accountId, accountId),
        });

        let totalPotentialSavings = 0;
        let totalEstimatedSavings = 0;

        rules.forEach((rule) => {
          totalPotentialSavings += parseFloat(rule.potentialMonthlySavings?.toString() || '0');
          totalEstimatedSavings += parseFloat(rule.estimatedMonthlySavings?.toString() || '0');
        });

        return {
          totalPotentialMonthlySavings: parseFloat(totalPotentialSavings.toFixed(2)),
          totalEstimatedMonthlySavings: parseFloat(totalEstimatedSavings.toFixed(2)),
          totalAnnualPotentialSavings: parseFloat((totalPotentialSavings * 12).toFixed(2)),
          ruleCount: rules.length,
        };
      } catch (error) {
        throw new TRPCError({
          code: 'INTERNAL_SERVER_ERROR',
          message: 'Failed to fetch total savings',
        });
      }
    }),
});
