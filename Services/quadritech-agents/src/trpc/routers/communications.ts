import { z } from 'zod';
import { router, procedure } from '../init';
import { db } from '@/db';
import { agentCommunications } from '@/db/schema';
import { eq, and, desc, or } from 'drizzle-orm';
import {
  createCommunicationSchema,
  updateCommunicationSchema,
  paginationSchema,
  communicationResponseSchema,
} from '@/schemas/validation';
import { logAudit } from '@/utils/audit';

export const communicationsRouter = router({
  // Send message
  send: procedure
    .input(createCommunicationSchema)
    .output(communicationResponseSchema)
    .mutation(async ({ input, ctx }) => {
      const message = {
        id: crypto.randomUUID(),
        ...input,
        metadata: JSON.stringify(input.metadata || {}),
        read: false,
        createdAt: new Date(),
      };

      await db.insert(agentCommunications).values(message as any);

      await logAudit({
        entityType: 'communication',
        entityId: message.id,
        action: 'create',
        actorId: ctx.userId,
        status: 'success',
        details: { messageType: input.messageType },
        ipAddress: ctx.ip,
        userAgent: ctx.userAgent,
      });

      return message as any;
    }),

  // Get message by ID
  getById: procedure
    .input(z.object({ id: z.string().uuid() }))
    .output(communicationResponseSchema)
    .query(async ({ input, ctx }) => {
      const message = await db.query.agentCommunications.findFirst({
        where: eq(agentCommunications.id, input.id),
      });

      if (!message) {
        throw new Error('Message not found');
      }

      // Mark as read
      if (!message.read) {
        await db.update(agentCommunications)
          .set({ read: true, readAt: new Date() })
          .where(eq(agentCommunications.id, input.id));
      }

      return message as any;
    }),

  // Get inbox for agent
  getInbox: procedure
    .input(
      paginationSchema.extend({
        agentId: z.string().uuid(),
        unreadOnly: z.boolean().default(false),
        messageType: z.enum(['request', 'response', 'coordination', 'broadcast']).optional(),
      })
    )
    .output(z.object({
      messages: z.array(communicationResponseSchema),
      total: z.number().int(),
      unreadCount: z.number().int(),
      limit: z.number().int(),
      offset: z.number().int(),
    }))
    .query(async ({ input, ctx }) => {
      const whereConditions: any[] = [eq(agentCommunications.toAgentId, input.agentId)];

      if (input.unreadOnly) {
        whereConditions.push(eq(agentCommunications.read, false));
      }

      if (input.messageType) {
        whereConditions.push(eq(agentCommunications.messageType, input.messageType));
      }

      const messages = await db.query.agentCommunications.findMany({
        where: and(...whereConditions),
        limit: input.limit,
        offset: input.offset,
        orderBy: desc(agentCommunications.createdAt),
      });

      const countResult = await db.query.agentCommunications.findMany({
        where: and(...whereConditions),
        columns: { id: true },
      });

      const unreadResult = await db.query.agentCommunications.findMany({
        where: and(
          eq(agentCommunications.toAgentId, input.agentId),
          eq(agentCommunications.read, false)
        ),
        columns: { id: true },
      });

      return {
        messages: messages as any,
        total: countResult.length,
        unreadCount: unreadResult.length,
        limit: input.limit,
        offset: input.offset,
      };
    }),

  // Get sent messages
  getSent: procedure
    .input(
      paginationSchema.extend({
        agentId: z.string().uuid(),
        messageType: z.enum(['request', 'response', 'coordination', 'broadcast']).optional(),
      })
    )
    .output(z.object({
      messages: z.array(communicationResponseSchema),
      total: z.number().int(),
      limit: z.number().int(),
      offset: z.number().int(),
    }))
    .query(async ({ input, ctx }) => {
      const whereConditions: any[] = [eq(agentCommunications.fromAgentId, input.agentId)];

      if (input.messageType) {
        whereConditions.push(eq(agentCommunications.messageType, input.messageType));
      }

      const messages = await db.query.agentCommunications.findMany({
        where: and(...whereConditions),
        limit: input.limit,
        offset: input.offset,
        orderBy: desc(agentCommunications.createdAt),
      });

      const countResult = await db.query.agentCommunications.findMany({
        where: and(...whereConditions),
        columns: { id: true },
      });

      return {
        messages: messages as any,
        total: countResult.length,
        limit: input.limit,
        offset: input.offset,
      };
    }),

  // Mark message as read
  markAsRead: procedure
    .input(z.object({ id: z.string().uuid() }))
    .output(communicationResponseSchema)
    .mutation(async ({ input, ctx }) => {
      await db.update(agentCommunications)
        .set({ read: true, readAt: new Date() })
        .where(eq(agentCommunications.id, input.id));

      const message = await db.query.agentCommunications.findFirst({
        where: eq(agentCommunications.id, input.id),
      });

      await logAudit({
        entityType: 'communication',
        entityId: input.id,
        action: 'update',
        actorId: ctx.userId,
        status: 'success',
        details: { read: true },
        ipAddress: ctx.ip,
        userAgent: ctx.userAgent,
      });

      return message as any;
    }),

  // Mark all messages as read
  markAllAsRead: procedure
    .input(z.object({ agentId: z.string().uuid() }))
    .output(z.object({ count: z.number().int() }))
    .mutation(async ({ input, ctx }) => {
      // Get unread count first
      const unread = await db.query.agentCommunications.findMany({
        where: and(
          eq(agentCommunications.toAgentId, input.agentId),
          eq(agentCommunications.read, false)
        ),
        columns: { id: true },
      });

      const count = unread.length;

      if (count > 0) {
        await db.update(agentCommunications)
          .set({ read: true, readAt: new Date() })
          .where(and(
            eq(agentCommunications.toAgentId, input.agentId),
            eq(agentCommunications.read, false)
          ));
      }

      await logAudit({
        entityType: 'communication',
        entityId: input.agentId,
        action: 'update',
        actorId: ctx.userId,
        status: 'success',
        details: { count },
        ipAddress: ctx.ip,
        userAgent: ctx.userAgent,
      });

      return { count };
    }),

  // Get conversation between two agents
  getConversation: procedure
    .input(
      paginationSchema.extend({
        agentId1: z.string().uuid(),
        agentId2: z.string().uuid(),
      })
    )
    .output(z.object({
      messages: z.array(communicationResponseSchema),
      total: z.number().int(),
    }))
    .query(async ({ input, ctx }) => {
      const messages = await db.query.agentCommunications.findMany({
        where: or(
          and(
            eq(agentCommunications.fromAgentId, input.agentId1),
            eq(agentCommunications.toAgentId, input.agentId2)
          ),
          and(
            eq(agentCommunications.fromAgentId, input.agentId2),
            eq(agentCommunications.toAgentId, input.agentId1)
          )
        ),
        limit: input.limit,
        offset: input.offset,
        orderBy: desc(agentCommunications.createdAt),
      });

      const countResult = await db.query.agentCommunications.findMany({
        where: or(
          and(
            eq(agentCommunications.fromAgentId, input.agentId1),
            eq(agentCommunications.toAgentId, input.agentId2)
          ),
          and(
            eq(agentCommunications.fromAgentId, input.agentId2),
            eq(agentCommunications.toAgentId, input.agentId1)
          )
        ),
        columns: { id: true },
      });

      return {
        messages: messages as any,
        total: countResult.length,
      };
    }),

  // Delete message
  delete: procedure
    .input(z.object({ id: z.string().uuid() }))
    .output(z.object({ success: z.boolean() }))
    .mutation(async ({ input, ctx }) => {
      await db.delete(agentCommunications).where(eq(agentCommunications.id, input.id));

      await logAudit({
        entityType: 'communication',
        entityId: input.id,
        action: 'delete',
        actorId: ctx.userId,
        status: 'success',
        ipAddress: ctx.ip,
        userAgent: ctx.userAgent,
      });

      return { success: true };
    }),
});
