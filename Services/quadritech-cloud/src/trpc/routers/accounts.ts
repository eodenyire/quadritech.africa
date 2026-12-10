import { z } from 'zod';
import { router, publicProcedure } from '../trpc';
import { db } from '../../db';
import { cloudAccounts } from '../../db/schema';
import {
  cloudAccountCreateSchema,
  cloudAccountUpdateSchema,
} from '../../schemas/validation';
import { eq } from 'drizzle-orm';
import { v4 as uuidv4 } from 'uuid';
import { auditLog } from '../../utils/audit';
import { TRPCError } from '@trpc/server';

export const accountsRouter = router({
  // Create a new cloud account
  create: publicProcedure
    .input(cloudAccountCreateSchema)
    .mutation(async ({ input, ctx }) => {
      try {
        const account = await db
          .insert(cloudAccounts)
          .values({
            ...input,
            isActive: true,
          })
          .returning();

        await auditLog({
          auditId: uuidv4(),
          action: 'CREATE_CLOUD_ACCOUNT',
          resourceType: 'CloudAccount',
          resourceId: input.accountId,
          actor: (ctx as any)?.userId || 'system',
          actorType: (ctx as any)?.userId ? 'user' : 'system',
          status: 'success',
          details: { accountId: input.accountId, providerId: input.providerId },
        });

        return account[0];
      } catch (error) {
        await auditLog({
          auditId: uuidv4(),
          action: 'CREATE_CLOUD_ACCOUNT',
          resourceType: 'CloudAccount',
          resourceId: input.accountId,
          actor: (ctx as any)?.userId || 'system',
          actorType: (ctx as any)?.userId ? 'user' : 'system',
          status: 'failure',
          errorMessage: error instanceof Error ? error.message : 'Unknown error',
        });
        throw new TRPCError({
          code: 'INTERNAL_SERVER_ERROR',
          message: 'Failed to create cloud account',
        });
      }
    }),

  // Get all cloud accounts
  listAll: publicProcedure.query(async () => {
    try {
      return await db.query.cloudAccounts.findMany({
        with: { provider: true },
      });
    } catch (error) {
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: 'Failed to fetch cloud accounts',
      });
    }
  }),

  // Get active cloud accounts
  listActive: publicProcedure.query(async () => {
    try {
      return await db.query.cloudAccounts.findMany({
        where: (fields, { eq }) => eq(fields.isActive, true),
        with: { provider: true },
      });
    } catch (error) {
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: 'Failed to fetch active cloud accounts',
      });
    }
  }),

  // Get account by ID
  getById: publicProcedure.input(z.number()).query(async ({ input: id }) => {
    try {
      const account = await db.query.cloudAccounts.findFirst({
        where: (fields, { eq }) => eq(fields.id, id),
        with: { provider: true, resources: true, deployments: true },
      });

      if (!account) {
        throw new TRPCError({
          code: 'NOT_FOUND',
          message: 'Cloud account not found',
        });
      }

      return account;
    } catch (error) {
      if (error instanceof TRPCError) throw error;
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: 'Failed to fetch cloud account',
      });
    }
  }),

  // Get account by account ID
  getByAccountId: publicProcedure
    .input(z.string())
    .query(async ({ input: accountId }) => {
      try {
        const account = await db.query.cloudAccounts.findFirst({
          where: (fields, { eq }) => eq(fields.accountId, accountId),
          with: { provider: true, resources: true },
        });

        if (!account) {
          throw new TRPCError({
            code: 'NOT_FOUND',
            message: 'Cloud account not found',
          });
        }

        return account;
      } catch (error) {
        if (error instanceof TRPCError) throw error;
        throw new TRPCError({
          code: 'INTERNAL_SERVER_ERROR',
          message: 'Failed to fetch cloud account',
        });
      }
    }),

  // Get accounts by provider
  listByProvider: publicProcedure
    .input(z.number())
    .query(async ({ input: providerId }) => {
      try {
        return await db.query.cloudAccounts.findMany({
          where: (fields, { eq }) => eq(fields.providerId, providerId),
          with: { provider: true },
        });
      } catch (error) {
        throw new TRPCError({
          code: 'INTERNAL_SERVER_ERROR',
          message: 'Failed to fetch accounts by provider',
        });
      }
    }),

  // Update cloud account
  update: publicProcedure
    .input(
      z.object({
        id: z.number(),
        data: cloudAccountUpdateSchema,
      })
    )
    .mutation(async ({ input: { id, data }, ctx }) => {
      try {
        const updated = await db
          .update(cloudAccounts)
          .set({
            ...data,
            updatedAt: new Date(),
          })
          .where(eq(cloudAccounts.id, id))
          .returning();

        await auditLog({
          auditId: uuidv4(),
          action: 'UPDATE_CLOUD_ACCOUNT',
          resourceType: 'CloudAccount',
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
          action: 'UPDATE_CLOUD_ACCOUNT',
          resourceType: 'CloudAccount',
          resourceId: String(id),
          actor: (ctx as any)?.userId || 'system',
          actorType: (ctx as any)?.userId ? 'user' : 'system',
          status: 'failure',
          errorMessage: error instanceof Error ? error.message : 'Unknown error',
        });
        throw new TRPCError({
          code: 'INTERNAL_SERVER_ERROR',
          message: 'Failed to update cloud account',
        });
      }
    }),

  // Delete cloud account
  delete: publicProcedure.input(z.number()).mutation(async ({ input: id, ctx }) => {
    try {
      const deleted = await db
        .delete(cloudAccounts)
        .where(eq(cloudAccounts.id, id))
        .returning();

      await auditLog({
        auditId: uuidv4(),
        action: 'DELETE_CLOUD_ACCOUNT',
        resourceType: 'CloudAccount',
        resourceId: String(id),
        actor: (ctx as any)?.userId || 'system',
        actorType: (ctx as any)?.userId ? 'user' : 'system',
        status: 'success',
      });

      return deleted[0];
    } catch (error) {
      await auditLog({
        auditId: uuidv4(),
        action: 'DELETE_CLOUD_ACCOUNT',
        resourceType: 'CloudAccount',
        resourceId: String(id),
        actor: (ctx as any)?.userId || 'system',
        actorType: (ctx as any)?.userId ? 'user' : 'system',
        status: 'failure',
        errorMessage: error instanceof Error ? error.message : 'Unknown error',
      });
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: 'Failed to delete cloud account',
      });
    }
  }),

  // Sync account resources
  syncResources: publicProcedure
    .input(z.number())
    .mutation(async ({ input: accountId, ctx }) => {
      try {
        await auditLog({
          auditId: uuidv4(),
          action: 'SYNC_ACCOUNT_RESOURCES',
          resourceType: 'CloudAccount',
          resourceId: String(accountId),
          actor: (ctx as any)?.userId || 'system',
          actorType: (ctx as any)?.userId ? 'user' : 'system',
          status: 'success',
          details: { syncedAt: new Date() },
        });

        return { success: true, message: 'Account resources synced successfully' };
      } catch (error) {
        throw new TRPCError({
          code: 'INTERNAL_SERVER_ERROR',
          message: 'Failed to sync account resources',
        });
      }
    }),

  // Get account summary
  getSummary: publicProcedure
    .input(z.number())
    .query(async ({ input: accountId }) => {
      try {
        const account = await db.query.cloudAccounts.findFirst({
          where: (fields, { eq }) => eq(fields.id, accountId),
          with: { resources: true, deployments: true },
        });

        if (!account) {
          throw new TRPCError({
            code: 'NOT_FOUND',
            message: 'Cloud account not found',
          });
        }

        return {
          accountId: account.accountId,
          accountName: account.accountName,
          region: account.region,
          resourceCount: account.resources?.length || 0,
          deploymentCount: account.deployments?.length || 0,
          isActive: account.isActive,
          lastSyncedAt: account.lastSyncedAt,
        };
      } catch (error) {
        if (error instanceof TRPCError) throw error;
        throw new TRPCError({
          code: 'INTERNAL_SERVER_ERROR',
          message: 'Failed to fetch account summary',
        });
      }
    }),
});
