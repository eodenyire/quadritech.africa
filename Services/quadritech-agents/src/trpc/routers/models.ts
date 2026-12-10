import { z } from 'zod';
import { router, procedure } from '../init';
import { db } from '@/db';
import { modelProviders } from '@/db/schema';
import { eq, desc } from 'drizzle-orm';
import {
  createModelProviderSchema,
  updateModelProviderSchema,
  paginationSchema,
  modelProviderResponseSchema,
} from '@/schemas/validation';
import { logAudit } from '@/utils/audit';

export const modelsRouter = router({
  // Create model provider
  create: procedure
    .input(createModelProviderSchema)
    .output(modelProviderResponseSchema)
    .mutation(async ({ input, ctx }) => {
      // Check if name already exists
      const existing = await db.query.modelProviders.findFirst({
        where: eq(modelProviders.name, input.name),
      });

      if (existing) {
        throw new Error('Model provider with this name already exists');
      }

      const provider = {
        id: crypto.randomUUID(),
        ...input,
        status: 'active' as const,
        metadata: JSON.stringify(input.metadata || {}),
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      await db.insert(modelProviders).values(provider as any);

      await logAudit({
        entityType: 'model_provider',
        entityId: provider.id,
        action: 'create',
        actorId: ctx.userId,
        status: 'success',
        details: { name: input.name, providerType: input.providerType },
        ipAddress: ctx.ip,
        userAgent: ctx.userAgent,
      });

      return provider as any;
    }),

  // Get model provider by ID
  getById: procedure
    .input(z.object({ id: z.string().uuid() }))
    .output(modelProviderResponseSchema)
    .query(async ({ input, ctx }) => {
      const provider = await db.query.modelProviders.findFirst({
        where: eq(modelProviders.id, input.id),
      });

      if (!provider) {
        throw new Error('Model provider not found');
      }

      return provider as any;
    }),

  // List model providers
  list: procedure
    .input(
      paginationSchema.extend({
        status: z.enum(['active', 'inactive', 'error']).optional(),
        providerType: z.enum(['openai', 'anthropic', 'local', 'custom']).optional(),
      })
    )
    .output(z.object({
      providers: z.array(modelProviderResponseSchema),
      total: z.number().int(),
      limit: z.number().int(),
      offset: z.number().int(),
    }))
    .query(async ({ input, ctx }) => {
      const whereConditions = [];

      if (input.status) {
        whereConditions.push(eq(modelProviders.status, input.status));
      }

      if (input.providerType) {
        whereConditions.push(eq(modelProviders.providerType, input.providerType));
      }

      const where = whereConditions.length > 0 ? and(...whereConditions) : undefined;

      const providers = await db.query.modelProviders.findMany({
        where,
        limit: input.limit,
        offset: input.offset,
        orderBy: desc(modelProviders.createdAt),
      });

      const countResult = await db.query.modelProviders.findMany({
        where,
        columns: { id: true },
      });

      return {
        providers: providers as any,
        total: countResult.length,
        limit: input.limit,
        offset: input.offset,
      };
    }),

  // Update model provider
  update: procedure
    .input(z.object({ id: z.string().uuid(), data: updateModelProviderSchema }))
    .output(modelProviderResponseSchema)
    .mutation(async ({ input, ctx }) => {
      const provider = await db.query.modelProviders.findFirst({
        where: eq(modelProviders.id, input.id),
      });

      if (!provider) {
        throw new Error('Model provider not found');
      }

      const updateData: any = {
        updatedAt: new Date(),
        ...input.data,
      };

      if (input.data.metadata) {
        updateData.metadata = JSON.stringify(input.data.metadata);
      }

      await db.update(modelProviders).set(updateData).where(eq(modelProviders.id, input.id));

      await logAudit({
        entityType: 'model_provider',
        entityId: input.id,
        action: 'update',
        actorId: ctx.userId,
        status: 'success',
        details: input.data,
        ipAddress: ctx.ip,
        userAgent: ctx.userAgent,
      });

      const updated = await db.query.modelProviders.findFirst({
        where: eq(modelProviders.id, input.id),
      });

      return updated as any;
    }),

  // Delete model provider
  delete: procedure
    .input(z.object({ id: z.string().uuid() }))
    .output(z.object({ success: z.boolean() }))
    .mutation(async ({ input, ctx }) => {
      await db.delete(modelProviders).where(eq(modelProviders.id, input.id));

      await logAudit({
        entityType: 'model_provider',
        entityId: input.id,
        action: 'delete',
        actorId: ctx.userId,
        status: 'success',
        ipAddress: ctx.ip,
        userAgent: ctx.userAgent,
      });

      return { success: true };
    }),

  // Update status
  updateStatus: procedure
    .input(z.object({
      id: z.string().uuid(),
      status: z.enum(['active', 'inactive', 'error']),
    }))
    .output(modelProviderResponseSchema)
    .mutation(async ({ input, ctx }) => {
      await db.update(modelProviders)
        .set({ status: input.status, updatedAt: new Date() })
        .where(eq(modelProviders.id, input.id));

      await logAudit({
        entityType: 'model_provider',
        entityId: input.id,
        action: 'update',
        actorId: ctx.userId,
        status: 'success',
        details: { status: input.status },
        ipAddress: ctx.ip,
        userAgent: ctx.userAgent,
      });

      const provider = await db.query.modelProviders.findFirst({
        where: eq(modelProviders.id, input.id),
      });

      return provider as any;
    }),

  // Get active providers
  getActive: procedure
    .output(z.array(modelProviderResponseSchema))
    .query(async ({ ctx }) => {
      const providers = await db.query.modelProviders.findMany({
        where: eq(modelProviders.status, 'active'),
      });

      return providers as any;
    }),
});

import { and } from 'drizzle-orm';
