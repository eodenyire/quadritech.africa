import { router, publicProcedure } from '../trpc';
import { z } from 'zod';
import { query } from '../../db/client';
import { logAudit, auditedOperation } from '../../utils/audit';
import {
  AgentCommunicationInputSchema,
  ActionType,
  PaginationSchema,
} from '../../types';
import { v4 as uuidv4 } from 'uuid';
import pino from 'pino';

const logger = pino();

export const communicationsRouter = router({
  /**
   * Send message between agents
   */
  send: publicProcedure
    .input(AgentCommunicationInputSchema)
    .mutation(async ({ input, ctx }) => {
      const id = uuidv4();

      return auditedOperation(
        async () => {
          const result = await query(
            `INSERT INTO agent_communications (
              id, sender_id, recipient_id, message_type, subject, content,
              protocol, priority, metadata, created_at
            ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, NOW())
            RETURNING *`,
            [
              id,
              input.sender_id,
              input.recipient_id,
              input.message_type,
              input.subject,
              input.content,
              input.protocol,
              input.priority,
              input.metadata ? JSON.stringify(input.metadata) : null,
            ]
          );

          logger.info(
            {
              message_id: id,
              from: input.sender_id,
              to: input.recipient_id,
              type: input.message_type,
            },
            'Message sent'
          );

          return result.rows[0];
        },
        {
          event_type: 'communication.send',
          entity_type: 'agent_communication',
          entity_id: id,
          actor_id: ctx?.userId,
          action: ActionType.CREATE,
          changes: input,
        }
      );
    }),

  /**
   * List communications with filtering
   */
  list: publicProcedure
    .input(
      z.object({
        sender_id: z.string().uuid().optional(),
        recipient_id: z.string().uuid().optional(),
        message_type: z.string().optional(),
        status: z.string().optional(),
        pagination: PaginationSchema.optional(),
      })
    )
    .query(async ({ input }) => {
      const { limit = 20, offset = 0 } = input.pagination || {};
      const { sender_id, recipient_id, message_type, status } = input;

      let sql = 'SELECT * FROM agent_communications WHERE 1=1';
      const values: any[] = [];
      let paramIndex = 1;

      if (sender_id) {
        sql += ` AND sender_id = $${paramIndex}`;
        values.push(sender_id);
        paramIndex++;
      }

      if (recipient_id) {
        sql += ` AND recipient_id = $${paramIndex}`;
        values.push(recipient_id);
        paramIndex++;
      }

      if (message_type) {
        sql += ` AND message_type = $${paramIndex}`;
        values.push(message_type);
        paramIndex++;
      }

      if (status) {
        sql += ` AND status = $${paramIndex}`;
        values.push(status);
        paramIndex++;
      }

      sql += ` ORDER BY sent_at DESC LIMIT $${paramIndex} OFFSET $${paramIndex + 1}`;
      values.push(limit, offset);

      try {
        const result = await query(sql, values);
        const countResult = await query(
          'SELECT COUNT(*) FROM agent_communications WHERE 1=1' +
            (sender_id ? ' AND sender_id = $1' : '') +
            (recipient_id ? ` AND recipient_id = $${sender_id ? 2 : 1}` : '') +
            (message_type ? ` AND message_type = $${sender_id || recipient_id ? 3 : 1}` : '') +
            (status ? ` AND status = $${sender_id || recipient_id || message_type ? 4 : 1}` : ''),
          values.slice(0, -2)
        );

        return {
          data: result.rows,
          total: parseInt(countResult.rows[0].count),
          limit,
          offset,
        };
      } catch (error) {
        logger.error({ input, error }, 'Failed to list communications');
        throw error;
      }
    }),

  /**
   * Get communication by ID
   */
  getById: publicProcedure
    .input(z.object({ id: z.string().uuid() }))
    .query(async ({ input }) => {
      try {
        const result = await query('SELECT * FROM agent_communications WHERE id = $1', [input.id]);
        return result.rows[0] || null;
      } catch (error) {
        logger.error({ id: input.id, error }, 'Failed to get communication');
        throw error;
      }
    }),

  /**
   * Update message status
   */
  updateStatus: publicProcedure
    .input(
      z.object({
        id: z.string().uuid(),
        status: z.enum(['pending', 'sent', 'received', 'acknowledged', 'failed']),
      })
    )
    .mutation(async ({ input, ctx }) => {
      const { id, status } = input;

      try {
        let sql =
          'UPDATE agent_communications SET status = $1, updated_at = NOW() WHERE id = $2';
        const values: any[] = [status, id];
        let paramIndex = 3;

        if (status === 'sent') {
          sql = sql.replace('updated_at = NOW()', 'sent_at = NOW(), updated_at = NOW()');
        } else if (status === 'received') {
          sql = sql.replace(
            'updated_at = NOW()',
            'received_at = NOW(), updated_at = NOW()'
          );
        } else if (status === 'acknowledged') {
          sql = sql.replace(
            'updated_at = NOW()',
            'acknowledged_at = NOW(), updated_at = NOW()'
          );
        }

        const result = await query(sql + ' RETURNING *', values);

        await logAudit({
          event_type: 'communication.status_updated',
          entity_type: 'agent_communication',
          entity_id: id,
          actor_id: ctx?.userId,
          action: ActionType.UPDATE,
          changes: { status },
          status: 'success',
        });

        logger.info({ message_id: id, status }, 'Communication status updated');
        return result.rows[0];
      } catch (error) {
        logger.error({ id, status, error }, 'Failed to update communication status');
        throw error;
      }
    }),

  /**
   * Get inbox for agent
   */
  getInbox: publicProcedure
    .input(
      z.object({
        agent_id: z.string().uuid(),
        unread_only: z.boolean().optional(),
        pagination: PaginationSchema.optional(),
      })
    )
    .query(async ({ input }) => {
      const { agent_id, unread_only = false, pagination } = input;
      const { limit = 20, offset = 0 } = pagination || {};

      try {
        let sql =
          'SELECT * FROM agent_communications WHERE recipient_id = $1' +
          (unread_only ? ' AND status IN ($2)' : '') +
          ' ORDER BY priority DESC, sent_at DESC LIMIT $' +
          (unread_only ? '3' : '2') +
          ' OFFSET $' +
          (unread_only ? '4' : '3');

        const values: any[] = [agent_id];
        if (unread_only) {
          values.push('pending', 'sent');
        }
        values.push(limit, offset);

        const result = await query(sql, values);
        return result.rows;
      } catch (error) {
        logger.error({ agent_id, error }, 'Failed to get inbox');
        throw error;
      }
    }),

  /**
   * Get conversation between two agents
   */
  getConversation: publicProcedure
    .input(
      z.object({
        agent1_id: z.string().uuid(),
        agent2_id: z.string().uuid(),
      })
    )
    .query(async ({ input }) => {
      const { agent1_id, agent2_id } = input;

      try {
        const result = await query(
          `SELECT * FROM agent_communications
           WHERE (sender_id = $1 AND recipient_id = $2)
              OR (sender_id = $2 AND recipient_id = $1)
           ORDER BY sent_at ASC`,
          [agent1_id, agent2_id]
        );

        return result.rows;
      } catch (error) {
        logger.error({ agent1_id, agent2_id, error }, 'Failed to get conversation');
        throw error;
      }
    }),

  /**
   * Broadcast message to multiple agents
   */
  broadcast: publicProcedure
    .input(
      z.object({
        sender_id: z.string().uuid(),
        recipient_ids: z.array(z.string().uuid()),
        message_type: z.string(),
        subject: z.string().optional(),
        content: z.string(),
        priority: z.number().int().optional(),
        metadata: z.record(z.any()).optional(),
      })
    )
    .mutation(async ({ input, ctx }) => {
      const {
        sender_id,
        recipient_ids,
        message_type,
        subject,
        content,
        priority = 0,
        metadata,
      } = input;

      try {
        const messageIds = await Promise.all(
          recipient_ids.map(async (recipient_id) => {
            const id = uuidv4();
            await query(
              `INSERT INTO agent_communications (
                id, sender_id, recipient_id, message_type, subject, content,
                protocol, priority, metadata, created_at
              ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, NOW())`,
              [
                id,
                sender_id,
                recipient_id,
                message_type,
                subject,
                content,
                'pubsub',
                priority,
                metadata ? JSON.stringify(metadata) : null,
              ]
            );
            return id;
          })
        );

        await logAudit({
          event_type: 'communication.broadcast',
          entity_type: 'agent_communication',
          actor_id: ctx?.userId,
          action: ActionType.CREATE,
          changes: { recipient_count: recipient_ids.length, message_type },
          status: 'success',
        });

        logger.info(
          { sender_id, recipient_count: recipient_ids.length, type: message_type },
          'Broadcast sent'
        );

        return { message_ids, count: recipient_ids.length };
      } catch (error) {
        logger.error({ input, error }, 'Failed to broadcast');
        throw error;
      }
    }),

  /**
   * Query agent response
   */
  query: publicProcedure
    .input(
      z.object({
        sender_id: z.string().uuid(),
        recipient_id: z.string().uuid(),
        query: z.string(),
        metadata: z.record(z.any()).optional(),
      })
    )
    .mutation(async ({ input, ctx }) => {
      const id = uuidv4();
      const { sender_id, recipient_id, query: queryText, metadata } = input;

      return auditedOperation(
        async () => {
          const result = await query(
            `INSERT INTO agent_communications (
              id, sender_id, recipient_id, message_type, content, protocol, metadata, created_at
            ) VALUES ($1, $2, $3, $4, $5, $6, $7, NOW())
            RETURNING *`,
            [
              id,
              sender_id,
              recipient_id,
              'query',
              queryText,
              'rpc',
              metadata ? JSON.stringify(metadata) : null,
            ]
          );

          logger.info({ query_id: id, to: recipient_id }, 'Agent query sent');
          return result.rows[0];
        },
        {
          event_type: 'communication.query',
          entity_type: 'agent_communication',
          entity_id: id,
          actor_id: ctx?.userId,
          action: ActionType.CREATE,
          changes: input,
        }
      );
    }),

  /**
   * Send response to query
   */
  respondToQuery: publicProcedure
    .input(
      z.object({
        original_message_id: z.string().uuid(),
        sender_id: z.string().uuid(),
        response: z.string(),
        metadata: z.record(z.any()).optional(),
      })
    )
    .mutation(async ({ input, ctx }) => {
      const id = uuidv4();
      const { original_message_id, sender_id, response, metadata } = input;

      try {
        // Get original message
        const originalMsg = await query(
          'SELECT * FROM agent_communications WHERE id = $1',
          [original_message_id]
        );

        if (originalMsg.rows.length === 0) {
          throw new Error('Original message not found');
        }

        const originalMessage = originalMsg.rows[0];

        // Send response
        const result = await query(
          `INSERT INTO agent_communications (
            id, sender_id, recipient_id, message_type, content, protocol, metadata, created_at
          ) VALUES ($1, $2, $3, $4, $5, $6, $7, NOW())
          RETURNING *`,
          [
            id,
            sender_id,
            originalMessage.sender_id,
            'response',
            response,
            'rpc',
            metadata ? JSON.stringify(metadata) : null,
          ]
        );

        await logAudit({
          event_type: 'communication.respond',
          entity_type: 'agent_communication',
          entity_id: id,
          actor_id: ctx?.userId,
          action: ActionType.CREATE,
          changes: input,
          status: 'success',
        });

        logger.info({ response_id: id, to: originalMessage.sender_id }, 'Response sent');
        return result.rows[0];
      } catch (error) {
        logger.error({ input, error }, 'Failed to send response');
        throw error;
      }
    }),

  /**
   * Get communication statistics
   */
  getStatistics: publicProcedure.query(async () => {
    try {
      const result = await query(`
        SELECT 
          message_type,
          status,
          COUNT(*) as count,
          AVG(EXTRACT(EPOCH FROM (received_at - sent_at))) as avg_delivery_time_seconds
        FROM agent_communications
        WHERE sent_at > NOW() - INTERVAL '7 days'
        GROUP BY message_type, status
        ORDER BY count DESC
      `);

      return result.rows;
    } catch (error) {
      logger.error({ error }, 'Failed to get communication statistics');
      throw error;
    }
  }),
});
