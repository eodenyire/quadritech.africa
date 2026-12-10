import { router, publicProcedure } from '../trpc';
import { z } from 'zod';
import { query } from '../../db/client';
import { logAudit, auditedOperation } from '../../utils/audit';
import { KnowledgeBaseInputSchema, ActionType, PaginationSchema } from '../../types';
import { v4 as uuidv4 } from 'uuid';
import pino from 'pino';

const logger = pino();

export const knowledgeRouter = router({
  /**
   * Add knowledge entry
   */
  add: publicProcedure.input(KnowledgeBaseInputSchema).mutation(async ({ input, ctx }) => {
    const id = uuidv4();

    return auditedOperation(
      async () => {
        const result = await query(
          `INSERT INTO knowledge_base (
            id, title, content, category, tags, source, created_by, created_at, updated_at
          ) VALUES ($1, $2, $3, $4, $5, $6, $7, NOW(), NOW())
          RETURNING *`,
          [
            id,
            input.title,
            input.content,
            input.category,
            input.tags ? JSON.stringify(input.tags) : null,
            input.source,
            ctx?.userId,
          ]
        );

        logger.info({ knowledge_id: id, title: input.title }, 'Knowledge entry added');
        return result.rows[0];
      },
      {
        event_type: 'knowledge.add',
        entity_type: 'knowledge_base',
        entity_id: id,
        actor_id: ctx?.userId,
        action: ActionType.CREATE,
        changes: input,
      }
    );
  }),

  /**
   * Query knowledge base
   */
  query: publicProcedure
    .input(
      z.object({
        search: z.string().optional(),
        category: z.string().optional(),
        tags: z.array(z.string()).optional(),
        pagination: PaginationSchema.optional(),
      })
    )
    .query(async ({ input }) => {
      const { search, category, tags, pagination } = input;
      const { limit = 20, offset = 0 } = pagination || {};

      let sql = 'SELECT * FROM knowledge_base WHERE 1=1';
      const values: any[] = [];
      let paramIndex = 1;

      if (search) {
        sql += ` AND (title ILIKE $${paramIndex} OR content ILIKE $${paramIndex})`;
        values.push(`%${search}%`);
        paramIndex++;
      }

      if (category) {
        sql += ` AND category = $${paramIndex}`;
        values.push(category);
        paramIndex++;
      }

      if (tags && tags.length > 0) {
        sql += ` AND tags @> $${paramIndex}`;
        values.push(JSON.stringify(tags));
        paramIndex++;
      }

      sql += ` ORDER BY relevance_score DESC, created_at DESC LIMIT $${paramIndex} OFFSET $${paramIndex + 1}`;
      values.push(limit, offset);

      try {
        const result = await query(sql, values);
        const countResult = await query(
          'SELECT COUNT(*) FROM knowledge_base WHERE 1=1' +
            (search ? ' AND (title ILIKE $1 OR content ILIKE $1)' : '') +
            (category ? ` AND category = $${search ? 2 : 1}` : '') +
            (tags && tags.length > 0 ? ` AND tags @> $${search || category ? 2 : 1}` : ''),
          values.slice(0, -2)
        );

        return {
          data: result.rows,
          total: parseInt(countResult.rows[0].count),
          limit,
          offset,
        };
      } catch (error) {
        logger.error({ input, error }, 'Failed to query knowledge base');
        throw error;
      }
    }),

  /**
   * Get knowledge entry by ID
   */
  getById: publicProcedure.input(z.object({ id: z.string().uuid() })).query(async ({ input }) => {
    try {
      const result = await query('SELECT * FROM knowledge_base WHERE id = $1', [input.id]);
      return result.rows[0] || null;
    } catch (error) {
      logger.error({ id: input.id, error }, 'Failed to get knowledge entry');
      throw error;
    }
  }),

  /**
   * Update knowledge entry
   */
  update: publicProcedure
    .input(
      z.object({
        id: z.string().uuid(),
        updates: KnowledgeBaseInputSchema.partial(),
      })
    )
    .mutation(async ({ input, ctx }) => {
      const { id, updates } = input;
      const updateFields: string[] = [];
      const values: any[] = [];
      let paramIndex = 1;

      if (updates.title !== undefined) {
        updateFields.push(`title = $${paramIndex}`);
        values.push(updates.title);
        paramIndex++;
      }
      if (updates.content !== undefined) {
        updateFields.push(`content = $${paramIndex}`);
        values.push(updates.content);
        paramIndex++;
      }
      if (updates.category !== undefined) {
        updateFields.push(`category = $${paramIndex}`);
        values.push(updates.category);
        paramIndex++;
      }
      if (updates.tags !== undefined) {
        updateFields.push(`tags = $${paramIndex}`);
        values.push(JSON.stringify(updates.tags));
        paramIndex++;
      }

      updateFields.push(`updated_at = NOW()`);
      values.push(id);

      try {
        const result = await query(
          `UPDATE knowledge_base SET ${updateFields.join(', ')} WHERE id = $${paramIndex} RETURNING *`,
          values
        );

        await logAudit({
          event_type: 'knowledge.update',
          entity_type: 'knowledge_base',
          entity_id: id,
          actor_id: ctx?.userId,
          action: ActionType.UPDATE,
          changes: updates,
          status: 'success',
        });

        logger.info({ knowledge_id: id }, 'Knowledge entry updated');
        return result.rows[0];
      } catch (error) {
        logger.error({ id, updates, error }, 'Failed to update knowledge entry');
        throw error;
      }
    }),

  /**
   * Delete knowledge entry
   */
  delete: publicProcedure
    .input(z.object({ id: z.string().uuid() }))
    .mutation(async ({ input, ctx }) => {
      const { id } = input;

      return auditedOperation(
        async () => {
          const result = await query('DELETE FROM knowledge_base WHERE id = $1 RETURNING *', [
            id,
          ]);
          logger.info({ knowledge_id: id }, 'Knowledge entry deleted');
          return result.rows[0];
        },
        {
          event_type: 'knowledge.delete',
          entity_type: 'knowledge_base',
          entity_id: id,
          actor_id: ctx?.userId,
          action: ActionType.DELETE,
        }
      );
    }),

  /**
   * Get knowledge categories
   */
  getCategories: publicProcedure.query(async () => {
    try {
      const result = await query(
        'SELECT DISTINCT category FROM knowledge_base WHERE category IS NOT NULL ORDER BY category'
      );
      return result.rows.map((row) => row.category);
    } catch (error) {
      logger.error({ error }, 'Failed to get categories');
      throw error;
    }
  }),

  /**
   * Get knowledge statistics
   */
  getStatistics: publicProcedure.query(async () => {
    try {
      const result = await query(`
        SELECT 
          category,
          COUNT(*) as count,
          AVG(relevance_score) as avg_relevance
        FROM knowledge_base
        GROUP BY category
        ORDER BY count DESC
      `);

      return result.rows;
    } catch (error) {
      logger.error({ error }, 'Failed to get statistics');
      throw error;
    }
  }),

  /**
   * Update relevance score
   */
  updateRelevance: publicProcedure
    .input(
      z.object({
        id: z.string().uuid(),
        relevance_score: z.number().min(0).max(1),
      })
    )
    .mutation(async ({ input, ctx }) => {
      const { id, relevance_score } = input;

      try {
        const result = await query(
          'UPDATE knowledge_base SET relevance_score = $1, updated_at = NOW() WHERE id = $2 RETURNING *',
          [relevance_score, id]
        );

        logger.info({ knowledge_id: id, relevance_score }, 'Relevance score updated');
        return result.rows[0];
      } catch (error) {
        logger.error({ id, relevance_score, error }, 'Failed to update relevance score');
        throw error;
      }
    }),

  /**
   * Batch delete by category
   */
  deleteByCategory: publicProcedure
    .input(z.object({ category: z.string() }))
    .mutation(async ({ input, ctx }) => {
      const { category } = input;

      return auditedOperation(
        async () => {
          const result = await query('DELETE FROM knowledge_base WHERE category = $1 RETURNING id', [
            category,
          ]);
          logger.info({ category, count: result.rows.length }, 'Knowledge entries deleted by category');
          return { deleted_count: result.rows.length };
        },
        {
          event_type: 'knowledge.delete_by_category',
          entity_type: 'knowledge_base',
          actor_id: ctx?.userId,
          action: ActionType.DELETE,
          changes: { category },
        }
      );
    }),
});
