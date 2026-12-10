import { z } from 'zod';
import { router, publicProcedure } from '../trpc';
import { db } from '../../db';
import { deployments } from '../../db/schema';
import {
  deploymentCreateSchema,
  deploymentUpdateSchema,
} from '../../schemas/validation';
import { eq } from 'drizzle-orm';
import { v4 as uuidv4 } from 'uuid';
import { auditLog } from '../../utils/audit';
import { TRPCError } from '@trpc/server';

export const deploymentsRouter = router({
  // Create a new deployment
  create: publicProcedure
    .input(deploymentCreateSchema)
    .mutation(async ({ input, ctx }) => {
      try {
        const deployment = await db
          .insert(deployments)
          .values({
            ...input,
            status: 'pending',
            startedAt: new Date(),
          })
          .returning();

        await auditLog({
          auditId: uuidv4(),
          action: 'CREATE_DEPLOYMENT',
          resourceType: 'Deployment',
          resourceId: input.deploymentId,
          actor: (ctx as any)?.userId || 'system',
          actorType: (ctx as any)?.userId ? 'user' : 'system',
          status: 'success',
          details: input,
        });

        return deployment[0];
      } catch (error) {
        await auditLog({
          auditId: uuidv4(),
          action: 'CREATE_DEPLOYMENT',
          resourceType: 'Deployment',
          resourceId: input.deploymentId,
          actor: (ctx as any)?.userId || 'system',
          actorType: (ctx as any)?.userId ? 'user' : 'system',
          status: 'failure',
          errorMessage: error instanceof Error ? error.message : 'Unknown error',
        });
        throw new TRPCError({
          code: 'INTERNAL_SERVER_ERROR',
          message: 'Failed to create deployment',
        });
      }
    }),

  // Get all deployments
  listAll: publicProcedure.query(async () => {
    try {
      return await db.query.deployments.findMany({
        with: { account: true, template: true },
      });
    } catch (error) {
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: 'Failed to fetch deployments',
      });
    }
  }),

  // Get deployments by account
  listByAccount: publicProcedure
    .input(z.number())
    .query(async ({ input: accountId }) => {
      try {
        return await db.query.deployments.findMany({
          where: (fields, { eq }) => eq(fields.accountId, accountId),
          with: { account: true, template: true },
        });
      } catch (error) {
        throw new TRPCError({
          code: 'INTERNAL_SERVER_ERROR',
          message: 'Failed to fetch deployments by account',
        });
      }
    }),

  // Get deployments by status
  listByStatus: publicProcedure
    .input(
      z.enum([
        'pending',
        'in_progress',
        'completed',
        'failed',
        'rolled_back',
      ])
    )
    .query(async ({ input: status }) => {
      try {
        return await db.query.deployments.findMany({
          where: (fields, { eq }) => eq(fields.status, status),
          with: { account: true, template: true },
        });
      } catch (error) {
        throw new TRPCError({
          code: 'INTERNAL_SERVER_ERROR',
          message: 'Failed to fetch deployments by status',
        });
      }
    }),

  // Get deployment by ID
  getById: publicProcedure.input(z.number()).query(async ({ input: id }) => {
    try {
      const deployment = await db.query.deployments.findFirst({
        where: (fields, { eq }) => eq(fields.id, id),
        with: { account: true, template: true },
      });

      if (!deployment) {
        throw new TRPCError({
          code: 'NOT_FOUND',
          message: 'Deployment not found',
        });
      }

      return deployment;
    } catch (error) {
      if (error instanceof TRPCError) throw error;
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: 'Failed to fetch deployment',
      });
    }
  }),

  // Get deployment by deployment ID
  getByDeploymentId: publicProcedure
    .input(z.string())
    .query(async ({ input: deploymentId }) => {
      try {
        const deployment = await db.query.deployments.findFirst({
          where: (fields, { eq }) => eq(fields.deploymentId, deploymentId),
          with: { account: true, template: true },
        });

        if (!deployment) {
          throw new TRPCError({
            code: 'NOT_FOUND',
            message: 'Deployment not found',
          });
        }

        return deployment;
      } catch (error) {
        if (error instanceof TRPCError) throw error;
        throw new TRPCError({
          code: 'INTERNAL_SERVER_ERROR',
          message: 'Failed to fetch deployment',
        });
      }
    }),

  // Update deployment
  update: publicProcedure
    .input(
      z.object({
        id: z.number(),
        data: deploymentUpdateSchema,
      })
    )
    .mutation(async ({ input: { id, data }, ctx }) => {
      try {
        const updated = await db
          .update(deployments)
          .set({
            ...data,
            updatedAt: new Date(),
          })
          .where(eq(deployments.id, id))
          .returning();

        await auditLog({
          auditId: uuidv4(),
          action: 'UPDATE_DEPLOYMENT',
          resourceType: 'Deployment',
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
          action: 'UPDATE_DEPLOYMENT',
          resourceType: 'Deployment',
          resourceId: String(id),
          actor: (ctx as any)?.userId || 'system',
          actorType: (ctx as any)?.userId ? 'user' : 'system',
          status: 'failure',
          errorMessage: error instanceof Error ? error.message : 'Unknown error',
        });
        throw new TRPCError({
          code: 'INTERNAL_SERVER_ERROR',
          message: 'Failed to update deployment',
        });
      }
    }),

  // Update deployment status
  updateStatus: publicProcedure
    .input(
      z.object({
        id: z.number(),
        status: z.enum([
          'pending',
          'in_progress',
          'completed',
          'failed',
          'rolled_back',
        ]),
        errorMessage: z.string().optional(),
      })
    )
    .mutation(async ({ input: { id, status, errorMessage }, ctx }) => {
      try {
        const updated = await db
          .update(deployments)
          .set({
            status,
            errorMessage,
            completedAt: status === 'completed' ? new Date() : undefined,
            updatedAt: new Date(),
          })
          .where(eq(deployments.id, id))
          .returning();

        await auditLog({
          auditId: uuidv4(),
          action: 'UPDATE_DEPLOYMENT_STATUS',
          resourceType: 'Deployment',
          resourceId: String(id),
          actor: (ctx as any)?.userId || 'system',
          actorType: (ctx as any)?.userId ? 'user' : 'system',
          status: 'success',
          changes: { status },
        });

        return updated[0];
      } catch (error) {
        throw new TRPCError({
          code: 'INTERNAL_SERVER_ERROR',
          message: 'Failed to update deployment status',
        });
      }
    }),

  // Delete deployment
  delete: publicProcedure.input(z.number()).mutation(async ({ input: id, ctx }) => {
    try {
      const deleted = await db
        .delete(deployments)
        .where(eq(deployments.id, id))
        .returning();

      await auditLog({
        auditId: uuidv4(),
        action: 'DELETE_DEPLOYMENT',
        resourceType: 'Deployment',
        resourceId: String(id),
        actor: (ctx as any)?.userId || 'system',
        actorType: (ctx as any)?.userId ? 'user' : 'system',
        status: 'success',
      });

      return deleted[0];
    } catch (error) {
      await auditLog({
        auditId: uuidv4(),
        action: 'DELETE_DEPLOYMENT',
        resourceType: 'Deployment',
        resourceId: String(id),
        actor: (ctx as any)?.userId || 'system',
        actorType: (ctx as any)?.userId ? 'user' : 'system',
        status: 'failure',
        errorMessage: error instanceof Error ? error.message : 'Unknown error',
      });
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: 'Failed to delete deployment',
      });
    }
  }),

  // Get deployment statistics
  getStats: publicProcedure
    .input(z.object({ accountId: z.number().optional() }))
    .query(async ({ input: { accountId } }) => {
      try {
        const allDeployments = accountId
          ? await db.query.deployments.findMany({
              where: (fields, { eq }) => eq(fields.accountId, accountId),
            })
          : await db.query.deployments.findMany();

        const statsByStatus: Record<string, number> = {};
        let totalEstimatedCost = 0;
        let totalActualCost = 0;

        allDeployments.forEach((deployment) => {
          statsByStatus[deployment.status] = (statsByStatus[deployment.status] || 0) + 1;
          totalEstimatedCost += parseFloat(deployment.estimatedCost?.toString() || '0');
          totalActualCost += parseFloat(deployment.actualCost?.toString() || '0');
        });

        return {
          totalDeployments: allDeployments.length,
          statsByStatus,
          totalEstimatedCost: parseFloat(totalEstimatedCost.toFixed(2)),
          totalActualCost: parseFloat(totalActualCost.toFixed(2)),
          successRate: allDeployments.length > 0
            ? ((statsByStatus['completed'] || 0) / allDeployments.length * 100).toFixed(2)
            : '0',
        };
      } catch (error) {
        throw new TRPCError({
          code: 'INTERNAL_SERVER_ERROR',
          message: 'Failed to fetch deployment statistics',
        });
      }
    }),

  // Rollback deployment
  rollback: publicProcedure
    .input(z.number())
    .mutation(async ({ input: id, ctx }) => {
      try {
        const updated = await db
          .update(deployments)
          .set({
            status: 'rolled_back',
            updatedAt: new Date(),
          })
          .where(eq(deployments.id, id))
          .returning();

        await auditLog({
          auditId: uuidv4(),
          action: 'ROLLBACK_DEPLOYMENT',
          resourceType: 'Deployment',
          resourceId: String(id),
          actor: (ctx as any)?.userId || 'system',
          actorType: (ctx as any)?.userId ? 'user' : 'system',
          status: 'success',
          details: { rolledBackAt: new Date() },
        });

        return updated[0];
      } catch (error) {
        throw new TRPCError({
          code: 'INTERNAL_SERVER_ERROR',
          message: 'Failed to rollback deployment',
        });
      }
    }),
});
