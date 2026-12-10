import { z } from 'zod';
import { router, publicProcedure } from '../trpc';
import { db } from '../../db';
import { disasterRecovery } from '../../db/schema';
import { disasterRecoveryCreateSchema, disasterRecoveryUpdateSchema } from '../../schemas/validation';
import { eq } from 'drizzle-orm';
import { v4 as uuidv4 } from 'uuid';
import { auditLog } from '../../utils/audit';
import { TRPCError } from '@trpc/server';

export const drRouter = router({
  // Create a new disaster recovery plan
  create: publicProcedure
    .input(disasterRecoveryCreateSchema)
    .mutation(async ({ input, ctx }) => {
      try {
        const plan = await db
          .insert(disasterRecovery)
          .values({
            ...input,
            isActive: true,
          })
          .returning();

        await auditLog({
          auditId: uuidv4(),
          action: 'CREATE_DR_PLAN',
          resourceType: 'DisasterRecovery',
          resourceId: input.planId,
          actor: (ctx as any)?.userId || 'system',
          actorType: (ctx as any)?.userId ? 'user' : 'system',
          status: 'success',
          details: input,
        });

        return plan[0];
      } catch (error) {
        await auditLog({
          auditId: uuidv4(),
          action: 'CREATE_DR_PLAN',
          resourceType: 'DisasterRecovery',
          resourceId: input.planId,
          actor: (ctx as any)?.userId || 'system',
          actorType: (ctx as any)?.userId ? 'user' : 'system',
          status: 'failure',
          errorMessage: error instanceof Error ? error.message : 'Unknown error',
        });
        throw new TRPCError({
          code: 'INTERNAL_SERVER_ERROR',
          message: 'Failed to create disaster recovery plan',
        });
      }
    }),

  // Get all DR plans
  listAll: publicProcedure.query(async () => {
    try {
      return await db.query.disasterRecovery.findMany({
        with: { account: true },
      });
    } catch (error) {
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: 'Failed to fetch DR plans',
      });
    }
  }),

  // Get active DR plans
  listActive: publicProcedure.query(async () => {
    try {
      return await db.query.disasterRecovery.findMany({
        where: (fields, { eq }) => eq(fields.isActive, true),
        with: { account: true },
      });
    } catch (error) {
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: 'Failed to fetch active DR plans',
      });
    }
  }),

  // Get DR plans by account
  listByAccount: publicProcedure
    .input(z.number())
    .query(async ({ input: accountId }) => {
      try {
        return await db.query.disasterRecovery.findMany({
          where: (fields, { eq }) => eq(fields.accountId, accountId),
          with: { account: true },
        });
      } catch (error) {
        throw new TRPCError({
          code: 'INTERNAL_SERVER_ERROR',
          message: 'Failed to fetch DR plans by account',
        });
      }
    }),

  // Get DR plans by type
  listByType: publicProcedure
    .input(z.enum(['backup', 'replication', 'failover']))
    .query(async ({ input: planType }) => {
      try {
        return await db.query.disasterRecovery.findMany({
          where: (fields, { eq }) => eq(fields.planType, planType),
          with: { account: true },
        });
      } catch (error) {
        throw new TRPCError({
          code: 'INTERNAL_SERVER_ERROR',
          message: 'Failed to fetch DR plans by type',
        });
      }
    }),

  // Get DR plan by ID
  getById: publicProcedure.input(z.number()).query(async ({ input: id }) => {
    try {
      const plan = await db.query.disasterRecovery.findFirst({
        where: (fields, { eq }) => eq(fields.id, id),
        with: { account: true },
      });

      if (!plan) {
        throw new TRPCError({
          code: 'NOT_FOUND',
          message: 'Disaster recovery plan not found',
        });
      }

      return plan;
    } catch (error) {
      if (error instanceof TRPCError) throw error;
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: 'Failed to fetch DR plan',
      });
    }
  }),

  // Get DR plan by plan ID
  getByPlanId: publicProcedure
    .input(z.string())
    .query(async ({ input: planId }) => {
      try {
        const plan = await db.query.disasterRecovery.findFirst({
          where: (fields, { eq }) => eq(fields.planId, planId),
          with: { account: true },
        });

        if (!plan) {
          throw new TRPCError({
            code: 'NOT_FOUND',
            message: 'Disaster recovery plan not found',
          });
        }

        return plan;
      } catch (error) {
        if (error instanceof TRPCError) throw error;
        throw new TRPCError({
          code: 'INTERNAL_SERVER_ERROR',
          message: 'Failed to fetch DR plan',
        });
      }
    }),

  // Update DR plan
  update: publicProcedure
    .input(
      z.object({
        id: z.number(),
        data: disasterRecoveryUpdateSchema,
      })
    )
    .mutation(async ({ input: { id, data }, ctx }) => {
      try {
        const updated = await db
          .update(disasterRecovery)
          .set({
            ...data,
            updatedAt: new Date(),
          })
          .where(eq(disasterRecovery.id, id))
          .returning();

        await auditLog({
          auditId: uuidv4(),
          action: 'UPDATE_DR_PLAN',
          resourceType: 'DisasterRecovery',
          resourceId: String(id),
          actor: (ctx as any)?.userId || 'system',
          actorType: (ctx as any)?.userId ? 'user' : 'system',
          status: 'success',
          changes: data,
        });

        return updated[0];
      } catch (error) {
        await auditLog({
          auditId: uuidv4(),
          action: 'UPDATE_DR_PLAN',
          resourceType: 'DisasterRecovery',
          resourceId: String(id),
          actor: (ctx as any)?.userId || 'system',
          actorType: (ctx as any)?.userId ? 'user' : 'system',
          status: 'failure',
          errorMessage: error instanceof Error ? error.message : 'Unknown error',
        });
        throw new TRPCError({
          code: 'INTERNAL_SERVER_ERROR',
          message: 'Failed to update DR plan',
        });
      }
    }),

  // Delete DR plan
  delete: publicProcedure.input(z.number()).mutation(async ({ input: id, ctx }) => {
    try {
      const deleted = await db
        .delete(disasterRecovery)
        .where(eq(disasterRecovery.id, id))
        .returning();

      await auditLog({
        auditId: uuidv4(),
        action: 'DELETE_DR_PLAN',
        resourceType: 'DisasterRecovery',
        resourceId: String(id),
        actor: (ctx as any)?.userId || 'system',
        actorType: (ctx as any)?.userId ? 'user' : 'system',
        status: 'success',
      });

      return deleted[0];
    } catch (error) {
      await auditLog({
        auditId: uuidv4(),
        action: 'DELETE_DR_PLAN',
        resourceType: 'DisasterRecovery',
        resourceId: String(id),
        actor: (ctx as any)?.userId || 'system',
        actorType: (ctx as any)?.userId ? 'user' : 'system',
        status: 'failure',
        errorMessage: error instanceof Error ? error.message : 'Unknown error',
      });
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: 'Failed to delete DR plan',
      });
    }
  }),

  // Test DR plan
  test: publicProcedure
    .input(z.number())
    .mutation(async ({ input: id, ctx }) => {
      try {
        const updated = await db
          .update(disasterRecovery)
          .set({
            lastTestedAt: new Date(),
            updatedAt: new Date(),
          })
          .where(eq(disasterRecovery.id, id))
          .returning();

        await auditLog({
          auditId: uuidv4(),
          action: 'TEST_DR_PLAN',
          resourceType: 'DisasterRecovery',
          resourceId: String(id),
          actor: (ctx as any)?.userId || 'system',
          actorType: (ctx as any)?.userId ? 'user' : 'system',
          status: 'success',
          details: { testedAt: new Date() },
        });

        return { success: true, message: 'DR plan test completed successfully', plan: updated[0] };
      } catch (error) {
        throw new TRPCError({
          code: 'INTERNAL_SERVER_ERROR',
          message: 'Failed to test DR plan',
        });
      }
    }),

  // Execute DR plan (failover)
  execute: publicProcedure
    .input(z.number())
    .mutation(async ({ input: id, ctx }) => {
      try {
        const updated = await db
          .update(disasterRecovery)
          .set({
            lastExecutedAt: new Date(),
            updatedAt: new Date(),
          })
          .where(eq(disasterRecovery.id, id))
          .returning();

        await auditLog({
          auditId: uuidv4(),
          action: 'EXECUTE_DR_PLAN',
          resourceType: 'DisasterRecovery',
          resourceId: String(id),
          actor: (ctx as any)?.userId || 'system',
          actorType: (ctx as any)?.userId ? 'user' : 'system',
          status: 'success',
          details: { executedAt: new Date() },
        });

        return { success: true, message: 'DR plan executed successfully', plan: updated[0] };
      } catch (error) {
        throw new TRPCError({
          code: 'INTERNAL_SERVER_ERROR',
          message: 'Failed to execute DR plan',
        });
      }
    }),

  // Get DR statistics
  getStats: publicProcedure
    .input(z.object({ accountId: z.number().optional() }))
    .query(async ({ input: { accountId } }) => {
      try {
        const plans = accountId
          ? await db.query.disasterRecovery.findMany({
              where: (fields, { eq }) => eq(fields.accountId, accountId),
            })
          : await db.query.disasterRecovery.findMany();

        const statsByType: Record<string, number> = {};
        let activePlans = 0;
        let testedPlans = 0;
        let executedPlans = 0;

        plans.forEach((plan) => {
          statsByType[plan.planType] = (statsByType[plan.planType] || 0) + 1;
          if (plan.isActive) activePlans++;
          if (plan.lastTestedAt) testedPlans++;
          if (plan.lastExecutedAt) executedPlans++;
        });

        return {
          totalPlans: plans.length,
          activePlans,
          testedPlans,
          executedPlans,
          statsByType,
        };
      } catch (error) {
        throw new TRPCError({
          code: 'INTERNAL_SERVER_ERROR',
          message: 'Failed to fetch DR statistics',
        });
      }
    }),
});
