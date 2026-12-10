import { router, publicProcedure } from '../trpc';
import { z } from 'zod';
import { query } from '../../db/client';
import { logAudit, auditedOperation } from '../../utils/audit';
import { AgentMemoryInputSchema, ActionType, MemoryType } from '../../types';
import { v4 as uuidv4 } from 'uuid';
import pino from 'pino';

const logger = pino();

export const memoryRouter = router({
  /**
   * Store memory entry for agent
   */
  store: publicProcedure.input(AgentMemoryInputSchema).mutation(async ({ input, ctx }) => {
    const id = uuidv4();

    return auditedOperation(
      async () => {
        const result = await query(
          `INSERT INTO agent_memory (
            id, agent_id, memory_type, key, value, expiry, created_at, updated_at
          ) VALUES ($1, $2, $3, $4, $5, $6, NOW(), NOW())
          ON CONFLICT (agent_id, memory_type, key) DO UPDATE SET
            value = EXCLUDED.value,
            updated_at = NOW()
          RETURNING *`,
          [
            id,
            input.agent_id,
            input.memory_type,
            input.key,
            JSON.stringify(input.value),
            input.expiry,
          ]
        );

        logger.info(
          { agent_id: input.agent_id, memory_type: input.memory_type, key: input.key },
          'Memory stored'
        );

        return result.rows[0];
      },
      {
        event_type: 'memory.store',
        entity_type: 'agent_memory',
        entity_id: id,
        actor_id: ctx?.userId,
        action: ActionType.CREATE,
        changes: { agent_id: input.agent_id, key: input.key },
      }
    );
  }),

  /**
   * Retrieve memory entry
   */
  retrieve: publicProcedure
    .input(
      z.object({
        agent_id: z.string().uuid(),
        memory_type: z.nativeEnum(MemoryType),
        key: z.string(),
      })
    )
    .query(async ({ input }) => {
      try {
        const result = await query(
          `SELECT * FROM agent_memory 
           WHERE agent_id = $1 AND memory_type = $2 AND key = $3
           AND (expiry IS NULL OR expiry > NOW())`,
          [input.agent_id, input.memory_type, input.key]
        );

        return result.rows[0] || null;
      } catch (error) {
        logger.error({ input, error }, 'Failed to retrieve memory');
        throw error;
      }
    }),

  /**
   * Get all memory entries for agent
   */
  getAllForAgent: publicProcedure
    .input(
      z.object({
        agent_id: z.string().uuid(),
        memory_type: z.nativeEnum(MemoryType).optional(),
      })
    )
    .query(async ({ input }) => {
      try {
        let sql = `SELECT * FROM agent_memory 
                   WHERE agent_id = $1 AND (expiry IS NULL OR expiry > NOW())`;
        const values: any[] = [input.agent_id];

        if (input.memory_type) {
          sql += ' AND memory_type = $2';
          values.push(input.memory_type);
        }

        sql += ' ORDER BY updated_at DESC';

        const result = await query(sql, values);
        return result.rows;
      } catch (error) {
        logger.error({ input, error }, 'Failed to get agent memory');
        throw error;
      }
    }),

  /**
   * Delete memory entry
   */
  delete: publicProcedure
    .input(
      z.object({
        agent_id: z.string().uuid(),
        memory_type: z.nativeEnum(MemoryType),
        key: z.string(),
      })
    )
    .mutation(async ({ input, ctx }) => {
      return auditedOperation(
        async () => {
          const result = await query(
            `DELETE FROM agent_memory 
             WHERE agent_id = $1 AND memory_type = $2 AND key = $3
             RETURNING *`,
            [input.agent_id, input.memory_type, input.key]
          );

          logger.info(
            { agent_id: input.agent_id, memory_type: input.memory_type, key: input.key },
            'Memory deleted'
          );

          return result.rows[0];
        },
        {
          event_type: 'memory.delete',
          entity_type: 'agent_memory',
          actor_id: ctx?.userId,
          action: ActionType.DELETE,
          changes: input,
        }
      );
    }),

  /**
   * Clear all expired memory entries
   */
  clearExpired: publicProcedure.mutation(async ({ ctx }) => {
    return auditedOperation(
      async () => {
        const result = await query(
          'DELETE FROM agent_memory WHERE expiry IS NOT NULL AND expiry <= NOW() RETURNING id'
        );

        logger.info({ count: result.rows.length }, 'Expired memory cleared');
        return { cleared_count: result.rows.length };
      },
      {
        event_type: 'memory.clear_expired',
        entity_type: 'agent_memory',
        actor_id: ctx?.userId,
        action: ActionType.DELETE,
        status: 'success',
      }
    );
  }),

  /**
   * Update memory value
   */
  update: publicProcedure
    .input(
      z.object({
        agent_id: z.string().uuid(),
        memory_type: z.nativeEnum(MemoryType),
        key: z.string(),
        value: z.record(z.any()),
        expiry: z.date().optional(),
      })
    )
    .mutation(async ({ input, ctx }) => {
      const { agent_id, memory_type, key, value, expiry } = input;

      try {
        const result = await query(
          `UPDATE agent_memory 
           SET value = $1, expiry = $2, updated_at = NOW()
           WHERE agent_id = $3 AND memory_type = $4 AND key = $5
           RETURNING *`,
          [JSON.stringify(value), expiry, agent_id, memory_type, key]
        );

        await logAudit({
          event_type: 'memory.update',
          entity_type: 'agent_memory',
          actor_id: ctx?.userId,
          action: ActionType.UPDATE,
          changes: { key, memory_type },
          status: 'success',
        });

        logger.info(
          { agent_id, memory_type, key },
          'Memory updated'
        );

        return result.rows[0];
      } catch (error) {
        logger.error({ input, error }, 'Failed to update memory');
        throw error;
      }
    }),

  /**
   * Update memory relevance score
   */
  updateRelevance: publicProcedure
    .input(
      z.object({
        agent_id: z.string().uuid(),
        memory_type: z.nativeEnum(MemoryType),
        key: z.string(),
        relevance_score: z.number().min(0).max(1),
      })
    )
    .mutation(async ({ input, ctx }) => {
      const { agent_id, memory_type, key, relevance_score } = input;

      try {
        const result = await query(
          `UPDATE agent_memory 
           SET relevance_score = $1, updated_at = NOW()
           WHERE agent_id = $2 AND memory_type = $3 AND key = $4
           RETURNING *`,
          [relevance_score, agent_id, memory_type, key]
        );

        logger.info(
          { agent_id, memory_type, key, relevance_score },
          'Memory relevance updated'
        );

        return result.rows[0];
      } catch (error) {
        logger.error({ input, error }, 'Failed to update relevance');
        throw error;
      }
    }),

  /**
   * Get memory statistics for agent
   */
  getStatistics: publicProcedure
    .input(z.object({ agent_id: z.string().uuid() }))
    .query(async ({ input }) => {
      try {
        const result = await query(
          `SELECT 
             memory_type,
             COUNT(*) as count,
             AVG(relevance_score) as avg_relevance,
             MAX(updated_at) as last_updated
           FROM agent_memory
           WHERE agent_id = $1 AND (expiry IS NULL OR expiry > NOW())
           GROUP BY memory_type
           ORDER BY count DESC`,
          [input.agent_id]
        );

        return result.rows;
      } catch (error) {
        logger.error({ agent_id: input.agent_id, error }, 'Failed to get memory statistics');
        throw error;
      }
    }),

  /**
   * Clear all memory for agent
   */
  clearForAgent: publicProcedure
    .input(z.object({ agent_id: z.string().uuid() }))
    .mutation(async ({ input, ctx }) => {
      const { agent_id } = input;

      return auditedOperation(
        async () => {
          const result = await query('DELETE FROM agent_memory WHERE agent_id = $1 RETURNING id', [
            agent_id,
          ]);

          logger.info({ agent_id, count: result.rows.length }, 'Agent memory cleared');
          return { cleared_count: result.rows.length };
        },
        {
          event_type: 'memory.clear_agent',
          entity_type: 'agent_memory',
          actor_id: ctx?.userId,
          action: ActionType.DELETE,
          changes: { agent_id },
        }
      );
    }),

  /**
   * Get memory by pattern
   */
  getByPattern: publicProcedure
    .input(
      z.object({
        agent_id: z.string().uuid(),
        pattern: z.string(),
        memory_type: z.nativeEnum(MemoryType).optional(),
      })
    )
    .query(async ({ input }) => {
      try {
        let sql = `SELECT * FROM agent_memory 
                   WHERE agent_id = $1 AND key ILIKE $2
                   AND (expiry IS NULL OR expiry > NOW())`;
        const values: any[] = [input.agent_id, `%${input.pattern}%`];

        if (input.memory_type) {
          sql += ' AND memory_type = $3';
          values.push(input.memory_type);
        }

        sql += ' ORDER BY relevance_score DESC, updated_at DESC';

        const result = await query(sql, values);
        return result.rows;
      } catch (error) {
        logger.error({ input, error }, 'Failed to get memory by pattern');
        throw error;
      }
    }),
});
