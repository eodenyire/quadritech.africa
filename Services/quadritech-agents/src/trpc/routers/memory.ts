import { z } from 'zod';
import { router, procedure } from '../init';
import { db } from '@/db';
import { agentMemory } from '@/db/schema';
import { eq, and, desc, lte } from 'drizzle-orm';
import {
  createMemorySchema,
  updateMemorySchema,
  paginationSchema,
  memoryResponseSchema,
} from '@/schemas/validation';
import { logAudit } from '@/utils/audit';

export const memoryRouter = router({
  // Create memory entry
  create: procedure
    .input(createMemorySchema)
    .output(memoryResponseSchema)
    .mutation(async ({ input, ctx }) => {
      const entry = {
        id: crypto.randomUUID(),
        ...input,
        value: JSON.stringify(input.value),
        accessCount: 0,
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      await db.insert(agentMemory).values(entry as any);

      await logAudit({
        entityType: 'memory',
        entityId: entry.id,
        action: 'create',
        actorId: ctx.userId,
        status: 'success',
        details: { memoryType: input.memoryType, key: input.key },
        ipAddress: ctx.ip,
        userAgent: ctx.userAgent,
      });

      return entry as any;
    }),

  // Get memory entry by ID
  getById: procedure
    .input(z.object({ id: z.string().uuid() }))
    .output(memoryResponseSchema)
    .mutation(async ({ input, ctx }) => {
      const entry = await db.query.agentMemory.findFirst({
        where: eq(agentMemory.id, input.id),
      });

      if (!entry) {
        throw new Error('Memory entry not found');
      }

      // Increment access count
      await db.update(agentMemory)
        .set({
          accessCount: (entry.accessCount || 0) + 1,
          lastAccessAt: new Date(),
        })
        .where(eq(agentMemory.id, input.id));

      return entry as any;
    }),

  // Get memory by key
  getByKey: procedure
    .input(z.object({
      agentId: z.string().uuid(),
      key: z.string(),
      memoryType: z.enum(['short_term', 'long_term', 'episodic', 'semantic']).optional(),
    }))
    .output(memoryResponseSchema.optional())
    .query(async ({ input, ctx }) => {
      const whereConditions = [
        eq(agentMemory.agentId, input.agentId),
        eq(agentMemory.key, input.key),
      ];

      if (input.memoryType) {
        whereConditions.push(eq(agentMemory.memoryType, input.memoryType));
      }

      const entry = await db.query.agentMemory.findFirst({
        where: and(...whereConditions),
      });

      if (entry) {
        // Increment access count
        await db.update(agentMemory)
          .set({
            accessCount: (entry.accessCount || 0) + 1,
            lastAccessAt: new Date(),
          })
          .where(eq(agentMemory.id, entry.id));
      }

      return entry as any;
    }),

  // List memory entries
  list: procedure
    .input(
      paginationSchema.extend({
        agentId: z.string().uuid(),
        memoryType: z.enum(['short_term', 'long_term', 'episodic', 'semantic']).optional(),
      })
    )
    .output(z.object({
      entries: z.array(memoryResponseSchema),
      total: z.number().int(),
      limit: z.number().int(),
      offset: z.number().int(),
    }))
    .query(async ({ input, ctx }) => {
      const whereConditions = [eq(agentMemory.agentId, input.agentId)];

      if (input.memoryType) {
        whereConditions.push(eq(agentMemory.memoryType, input.memoryType));
      }

      const entries = await db.query.agentMemory.findMany({
        where: and(...whereConditions),
        limit: input.limit,
        offset: input.offset,
        orderBy: desc(agentMemory.relevance),
      });

      const countResult = await db.query.agentMemory.findMany({
        where: and(...whereConditions),
        columns: { id: true },
      });

      return {
        entries: entries as any,
        total: countResult.length,
        limit: input.limit,
        offset: input.offset,
      };
    }),

  // Update memory entry
  update: procedure
    .input(z.object({ id: z.string().uuid(), data: updateMemorySchema }))
    .output(memoryResponseSchema)
    .mutation(async ({ input, ctx }) => {
      const entry = await db.query.agentMemory.findFirst({
        where: eq(agentMemory.id, input.id),
      });

      if (!entry) {
        throw new Error('Memory entry not found');
      }

      const updateData: any = {
        updatedAt: new Date(),
        ...input.data,
      };

      if (input.data.value) {
        updateData.value = JSON.stringify(input.data.value);
      }

      await db.update(agentMemory).set(updateData).where(eq(agentMemory.id, input.id));

      await logAudit({
        entityType: 'memory',
        entityId: input.id,
        action: 'update',
        actorId: ctx.userId,
        status: 'success',
        details: input.data,
        ipAddress: ctx.ip,
        userAgent: ctx.userAgent,
      });

      const updated = await db.query.agentMemory.findFirst({
        where: eq(agentMemory.id, input.id),
      });

      return updated as any;
    }),

  // Delete memory entry
  delete: procedure
    .input(z.object({ id: z.string().uuid() }))
    .output(z.object({ success: z.boolean() }))
    .mutation(async ({ input, ctx }) => {
      await db.delete(agentMemory).where(eq(agentMemory.id, input.id));

      await logAudit({
        entityType: 'memory',
        entityId: input.id,
        action: 'delete',
        actorId: ctx.userId,
        status: 'success',
        ipAddress: ctx.ip,
        userAgent: ctx.userAgent,
      });

      return { success: true };
    }),

  // Clear expired memories
  clearExpired: procedure
    .input(z.object({ agentId: z.string().uuid() }))
    .output(z.object({ count: z.number().int() }))
    .mutation(async ({ input, ctx }) => {
      const now = new Date();

      const expired = await db.query.agentMemory.findMany({
        where: and(
          eq(agentMemory.agentId, input.agentId),
          lte(agentMemory.expiresAt, now)
        ),
        columns: { id: true },
      });

      const count = expired.length;

      if (count > 0) {
        await db.delete(agentMemory).where(and(
          eq(agentMemory.agentId, input.agentId),
          lte(agentMemory.expiresAt, now)
        ));
      }

      await logAudit({
        entityType: 'memory',
        entityId: input.agentId,
        action: 'delete',
        actorId: ctx.userId,
        status: 'success',
        details: { expiredCount: count },
        ipAddress: ctx.ip,
        userAgent: ctx.userAgent,
      });

      return { count };
    }),

  // Get memory statistics
  getStats: procedure
    .input(z.object({ agentId: z.string().uuid() }))
    .output(z.object({
      total: z.number().int(),
      byType: z.record(z.number().int()),
      averageRelevance: z.number(),
      mostAccessed: z.array(memoryResponseSchema),
    }))
    .query(async ({ input, ctx }) => {
      const entries = await db.query.agentMemory.findMany({
        where: eq(agentMemory.agentId, input.agentId),
      });

      const byType = {
        short_term: 0,
        long_term: 0,
        episodic: 0,
        semantic: 0,
      };

      let totalRelevance = 0;
      entries.forEach(e => {
        byType[e.memoryType as keyof typeof byType]++;
        if (e.relevance) totalRelevance += e.relevance;
      });

      const mostAccessed = entries
        .sort((a, b) => (b.accessCount || 0) - (a.accessCount || 0))
        .slice(0, 5);

      return {
        total: entries.length,
        byType,
        averageRelevance: entries.length > 0 ? totalRelevance / entries.length : 0,
        mostAccessed: mostAccessed as any,
      };
    }),
});
