import { z } from 'zod';
import { router, publicProcedure } from '../trpc';
import { db } from '../../db';
import { resources } from '../../db/schema';
import {
  resourceCreateSchema,
  resourceUpdateSchema,
} from '../../schemas/validation';
import { eq, and } from 'drizzle-orm';
import { v4 as uuidv4 } from 'uuid';
import { auditLog } from '../../utils/audit';
import { TRPCError } from '@trpc/server';

export const resourcesRouter = router({
  // Create a new resource
  create: publicProcedure
    .input(resourceCreateSchema)
    .mutation(async ({ input, ctx }) => {
      try {
        const resource = await db
          .insert(resources)
          .values(input)
          .returning();

        await auditLog({
          auditId: uuidv4(),
          action: 'CREATE_RESOURCE',
          resourceType: input.resourceType,
          resourceId: input.resourceId,
          actor: (ctx as any)?.userId || 'system',
          actorType: (ctx as any)?.userId ? 'user' : 'system',
          status: 'success',
          details: input,
        });

        return resource[0];
      } catch (error) {
        await auditLog({
          auditId: uuidv4(),
          action: 'CREATE_RESOURCE',
          resourceType: input.resourceType,
          resourceId: input.resourceId,
          actor: (ctx as any)?.userId || 'system',
          actorType: (ctx as any)?.userId ? 'user' : 'system',
          status: 'failure',
          errorMessage: error instanceof Error ? error.message : 'Unknown error',
        });
        throw new TRPCError({
          code: 'INTERNAL_SERVER_ERROR',
          message: 'Failed to create resource',
        });
      }
    }),

  // Get all resources
  listAll: publicProcedure.query(async () => {
    try {
      return await db.query.resources.findMany({
        with: { account: true, group: true, costs: true },
      });
    } catch (error) {
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: 'Failed to fetch resources',
      });
    }
  }),

  // Get resources by account
  listByAccount: publicProcedure
    .input(z.number())
    .query(async ({ input: accountId }) => {
      try {
        return await db.query.resources.findMany({
          where: (fields, { eq }) => eq(fields.accountId, accountId),
          with: { account: true, group: true, costs: true },
        });
      } catch (error) {
        throw new TRPCError({
          code: 'INTERNAL_SERVER_ERROR',
          message: 'Failed to fetch resources by account',
        });
      }
    }),

  // Get resources by type
  listByType: publicProcedure
    .input(z.string())
    .query(async ({ input: resourceType }) => {
      try {
        return await db.query.resources.findMany({
          where: (fields, { eq }) => eq(fields.resourceType, resourceType),
          with: { account: true, group: true },
        });
      } catch (error) {
        throw new TRPCError({
          code: 'INTERNAL_SERVER_ERROR',
          message: 'Failed to fetch resources by type',
        });
      }
    }),

  // Get resource by ID
  getById: publicProcedure.input(z.number()).query(async ({ input: id }) => {
    try {
      const resource = await db.query.resources.findFirst({
        where: (fields, { eq }) => eq(fields.id, id),
        with: { account: true, group: true, costs: true },
      });

      if (!resource) {
        throw new TRPCError({
          code: 'NOT_FOUND',
          message: 'Resource not found',
        });
      }

      return resource;
    } catch (error) {
      if (error instanceof TRPCError) throw error;
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: 'Failed to fetch resource',
      });
    }
  }),

  // Get resource by resource ID
  getByResourceId: publicProcedure
    .input(z.string())
    .query(async ({ input: resourceId }) => {
      try {
        const resource = await db.query.resources.findFirst({
          where: (fields, { eq }) => eq(fields.resourceId, resourceId),
          with: { account: true, group: true, costs: true },
        });

        if (!resource) {
          throw new TRPCError({
            code: 'NOT_FOUND',
            message: 'Resource not found',
          });
        }

        return resource;
      } catch (error) {
        if (error instanceof TRPCError) throw error;
        throw new TRPCError({
          code: 'INTERNAL_SERVER_ERROR',
          message: 'Failed to fetch resource',
        });
      }
    }),

  // Update resource
  update: publicProcedure
    .input(
      z.object({
        id: z.number(),
        data: resourceUpdateSchema,
      })
    )
    .mutation(async ({ input: { id, data }, ctx }) => {
      try {
        const updated = await db
          .update(resources)
          .set({
            ...data,
            updatedAt: new Date(),
          })
          .where(eq(resources.id, id))
          .returning();

        await auditLog({
          auditId: uuidv4(),
          action: 'UPDATE_RESOURCE',
          resourceType: 'Resource',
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
          action: 'UPDATE_RESOURCE',
          resourceType: 'Resource',
          resourceId: String(id),
          actor: (ctx as any)?.userId || 'system',
          actorType: (ctx as any)?.userId ? 'user' : 'system',
          status: 'failure',
          errorMessage: error instanceof Error ? error.message : 'Unknown error',
        });
        throw new TRPCError({
          code: 'INTERNAL_SERVER_ERROR',
          message: 'Failed to update resource',
        });
      }
    }),

  // Delete resource
  delete: publicProcedure.input(z.number()).mutation(async ({ input: id, ctx }) => {
    try {
      const deleted = await db
        .delete(resources)
        .where(eq(resources.id, id))
        .returning();

      await auditLog({
        auditId: uuidv4(),
        action: 'DELETE_RESOURCE',
        resourceType: 'Resource',
        resourceId: String(id),
        actor: (ctx as any)?.userId || 'system',
        actorType: (ctx as any)?.userId ? 'user' : 'system',
        status: 'success',
      });

      return deleted[0];
    } catch (error) {
      await auditLog({
        auditId: uuidv4(),
        action: 'DELETE_RESOURCE',
        resourceType: 'Resource',
        resourceId: String(id),
        actor: (ctx as any)?.userId || 'system',
        actorType: (ctx as any)?.userId ? 'user' : 'system',
        status: 'failure',
        errorMessage: error instanceof Error ? error.message : 'Unknown error',
      });
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: 'Failed to delete resource',
      });
    }
  }),

  // Get resources by group
  listByGroup: publicProcedure
    .input(z.number())
    .query(async ({ input: groupId }) => {
      try {
        return await db.query.resources.findMany({
          where: (fields, { eq }) => eq(fields.groupId, groupId),
          with: { account: true, group: true, costs: true },
        });
      } catch (error) {
        throw new TRPCError({
          code: 'INTERNAL_SERVER_ERROR',
          message: 'Failed to fetch resources by group',
        });
      }
    }),

  // Get resource statistics
  getStats: publicProcedure
    .input(z.object({ accountId: z.number().optional() }))
    .query(async ({ input: { accountId } }) => {
      try {
        const allResources = accountId
          ? await db.query.resources.findMany({
              where: (fields, { eq }) => eq(fields.accountId, accountId),
            })
          : await db.query.resources.findMany();

        const statsByType: Record<string, number> = {};
        const statsByState: Record<string, number> = {};
        let totalMonthlyCost = 0;

        allResources.forEach((resource) => {
          statsByType[resource.resourceType] =
            (statsByType[resource.resourceType] || 0) + 1;
          statsByState[resource.state] = (statsByState[resource.state] || 0) + 1;
          totalMonthlyCost += parseFloat(resource.costPerMonth?.toString() || '0');
        });

        return {
          totalResources: allResources.length,
          statsByType,
          statsByState,
          totalMonthlyCost: parseFloat(totalMonthlyCost.toFixed(2)),
        };
      } catch (error) {
        throw new TRPCError({
          code: 'INTERNAL_SERVER_ERROR',
          message: 'Failed to fetch resource statistics',
        });
      }
    }),

  // Update resource state
  updateState: publicProcedure
    .input(
      z.object({
        id: z.number(),
        state: z.enum(['running', 'stopped', 'terminated']),
      })
    )
    .mutation(async ({ input: { id, state }, ctx }) => {
      try {
        const updated = await db
          .update(resources)
          .set({
            state,
            updatedAt: new Date(),
          })
          .where(eq(resources.id, id))
          .returning();

        await auditLog({
          auditId: uuidv4(),
          action: 'UPDATE_RESOURCE_STATE',
          resourceType: 'Resource',
          resourceId: String(id),
          actor: (ctx as any)?.userId || 'system',
          actorType: (ctx as any)?.userId ? 'user' : 'system',
          status: 'success',
          changes: { state },
        });

        return updated[0];
      } catch (error) {
        throw new TRPCError({
          code: 'INTERNAL_SERVER_ERROR',
          message: 'Failed to update resource state',
        });
      }
    }),
});
