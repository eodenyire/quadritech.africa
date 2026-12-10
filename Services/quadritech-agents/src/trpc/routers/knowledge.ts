import { z } from 'zod';
import { router, procedure } from '../init';
import { db } from '@/db';
import { knowledgeBase } from '@/db/schema';
import { eq, and, desc, like } from 'drizzle-orm';
import {
  createKnowledgeSchema,
  updateKnowledgeSchema,
  paginationSchema,
  knowledgeResponseSchema,
} from '@/schemas/validation';
import { logAudit } from '@/utils/audit';

export const knowledgeRouter = router({
  // Create knowledge entry
  create: procedure
    .input(createKnowledgeSchema)
    .output(knowledgeResponseSchema)
    .mutation(async ({ input, ctx }) => {
      const entry = {
        id: crypto.randomUUID(),
        ...input,
        tags: JSON.stringify(input.tags),
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      await db.insert(knowledgeBase).values(entry as any);

      await logAudit({
        entityType: 'knowledge',
        entityId: entry.id,
        action: 'create',
        actorId: ctx.userId,
        status: 'success',
        details: { category: input.category, title: input.title },
        ipAddress: ctx.ip,
        userAgent: ctx.userAgent,
      });

      return entry as any;
    }),

  // Get knowledge entry by ID
  getById: procedure
    .input(z.object({ id: z.string().uuid() }))
    .output(knowledgeResponseSchema)
    .query(async ({ input, ctx }) => {
      const entry = await db.query.knowledgeBase.findFirst({
        where: eq(knowledgeBase.id, input.id),
      });

      if (!entry) {
        throw new Error('Knowledge entry not found');
      }

      return entry as any;
    }),

  // List knowledge entries
  list: procedure
    .input(
      paginationSchema.extend({
        agentId: z.string().uuid().optional(),
        category: z.string().optional(),
        search: z.string().optional(),
        tags: z.array(z.string()).optional(),
      })
    )
    .output(z.object({
      entries: z.array(knowledgeResponseSchema),
      total: z.number().int(),
      limit: z.number().int(),
      offset: z.number().int(),
    }))
    .query(async ({ input, ctx }) => {
      const whereConditions = [];

      if (input.agentId) {
        whereConditions.push(eq(knowledgeBase.agentId, input.agentId));
      }

      if (input.category) {
        whereConditions.push(eq(knowledgeBase.category, input.category));
      }

      if (input.search) {
        whereConditions.push(
          like(knowledgeBase.title, `%${input.search}%`)
        );
      }

      const where = whereConditions.length > 0 ? and(...whereConditions) : undefined;

      const entries = await db.query.knowledgeBase.findMany({
        where,
        limit: input.limit,
        offset: input.offset,
        orderBy: desc(knowledgeBase.updatedAt),
      });

      const countResult = await db.query.knowledgeBase.findMany({
        where,
        columns: { id: true },
      });

      return {
        entries: entries as any,
        total: countResult.length,
        limit: input.limit,
        offset: input.offset,
      };
    }),

  // Update knowledge entry
  update: procedure
    .input(z.object({ id: z.string().uuid(), data: updateKnowledgeSchema }))
    .output(knowledgeResponseSchema)
    .mutation(async ({ input, ctx }) => {
      const entry = await db.query.knowledgeBase.findFirst({
        where: eq(knowledgeBase.id, input.id),
      });

      if (!entry) {
        throw new Error('Knowledge entry not found');
      }

      const updateData: any = {
        updatedAt: new Date(),
        ...input.data,
      };

      if (input.data.tags) {
        updateData.tags = JSON.stringify(input.data.tags);
      }

      await db.update(knowledgeBase).set(updateData).where(eq(knowledgeBase.id, input.id));

      await logAudit({
        entityType: 'knowledge',
        entityId: input.id,
        action: 'update',
        actorId: ctx.userId,
        status: 'success',
        details: input.data,
        ipAddress: ctx.ip,
        userAgent: ctx.userAgent,
      });

      const updated = await db.query.knowledgeBase.findFirst({
        where: eq(knowledgeBase.id, input.id),
      });

      return updated as any;
    }),

  // Delete knowledge entry
  delete: procedure
    .input(z.object({ id: z.string().uuid() }))
    .output(z.object({ success: z.boolean() }))
    .mutation(async ({ input, ctx }) => {
      await db.delete(knowledgeBase).where(eq(knowledgeBase.id, input.id));

      await logAudit({
        entityType: 'knowledge',
        entityId: input.id,
        action: 'delete',
        actorId: ctx.userId,
        status: 'success',
        ipAddress: ctx.ip,
        userAgent: ctx.userAgent,
      });

      return { success: true };
    }),

  // Search knowledge
  search: procedure
    .input(z.object({
      agentId: z.string().uuid(),
      query: z.string().min(1),
      limit: z.number().int().min(1).max(100).default(10),
    }))
    .output(z.array(knowledgeResponseSchema))
    .query(async ({ input, ctx }) => {
      const entries = await db.query.knowledgeBase.findMany({
        where: and(
          eq(knowledgeBase.agentId, input.agentId),
          like(knowledgeBase.content, `%${input.query}%`)
        ),
        limit: input.limit,
        orderBy: desc(knowledgeBase.relevanceScore),
      });

      return entries as any;
    }),

  // Get categories for agent
  getCategories: procedure
    .input(z.object({ agentId: z.string().uuid() }))
    .output(z.array(z.string()))
    .query(async ({ input, ctx }) => {
      const entries = await db.query.knowledgeBase.findMany({
        where: eq(knowledgeBase.agentId, input.agentId),
        columns: { category: true },
      });

      const categories = new Set(entries.map(e => e.category));
      return Array.from(categories);
    }),

  // Get tags for agent
  getTags: procedure
    .input(z.object({ agentId: z.string().uuid() }))
    .output(z.array(z.string()))
    .query(async ({ input, ctx }) => {
      const entries = await db.query.knowledgeBase.findMany({
        where: eq(knowledgeBase.agentId, input.agentId),
        columns: { tags: true },
      });

      const allTags = new Set<string>();
      entries.forEach(e => {
        try {
          const tags = JSON.parse(e.tags || '[]');
          if (Array.isArray(tags)) {
            tags.forEach(tag => allTags.add(tag));
          }
        } catch (e) {
          // skip parsing errors
        }
      });

      return Array.from(allTags);
    }),
});
