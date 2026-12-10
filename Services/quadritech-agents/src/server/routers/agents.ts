import { router, publicProcedure } from '../trpc';
import { z } from 'zod';
import { query, transaction } from '../../db/client';
import { logAudit, auditedOperation } from '../../utils/audit';
import {
  AgentInputSchema,
  AgentSchema,
  ActionType,
  PaginationSchema,
  FilterSchema,
} from '../../types';
import { v4 as uuidv4 } from 'uuid';
import pino from 'pino';

const logger = pino();

export const agentsRouter = router({
  /**
   * Register a new agent
   */
  register: publicProcedure.input(AgentInputSchema).mutation(async ({ input, ctx }) => {
    const id = uuidv4();

    return auditedOperation(
      async () => {
        const result = await query(
          `INSERT INTO agents (
            id, name, description, type, model_provider_id, model_name,
            temperature, max_tokens, system_prompt, capabilities, config, metadata, created_by, created_at, updated_at
          ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, NOW(), NOW())
          RETURNING *`,
          [
            id,
            input.name,
            input.description,
            input.type,
            input.model_provider_id,
            input.model_name,
            input.temperature,
            input.max_tokens,
            input.system_prompt,
            input.capabilities ? JSON.stringify(input.capabilities) : null,
            input.config ? JSON.stringify(input.config) : null,
            input.metadata ? JSON.stringify(input.metadata) : null,
            ctx?.userId,
          ]
        );

        logger.info({ agent_id: id, name: input.name }, 'Agent registered');
        return result.rows[0];
      },
      {
        event_type: 'agent.register',
        entity_type: 'agent',
        entity_id: id,
        actor_id: ctx?.userId,
        action: ActionType.CREATE,
        changes: input,
      }
    );
  }),

  /**
   * List all agents with filtering and pagination
   */
  list: publicProcedure
    .input(
      z.object({
        pagination: PaginationSchema.optional(),
        filters: FilterSchema.optional(),
      })
    )
    .query(async ({ input, ctx }) => {
      const { limit = 10, offset = 0 } = input.pagination || {};
      const { search, status, type } = input.filters || {};

      let sql = 'SELECT * FROM agents WHERE deleted_at IS NULL';
      const values: any[] = [];
      let paramIndex = 1;

      if (search) {
        sql += ` AND (name ILIKE $${paramIndex} OR description ILIKE $${paramIndex})`;
        values.push(`%${search}%`);
        paramIndex++;
      }

      if (status) {
        sql += ` AND status = $${paramIndex}`;
        values.push(status);
        paramIndex++;
      }

      if (type) {
        sql += ` AND type = $${paramIndex}`;
        values.push(type);
        paramIndex++;
      }

      sql += ` ORDER BY created_at DESC LIMIT $${paramIndex} OFFSET $${paramIndex + 1}`;
      values.push(limit, offset);

      try {
        const result = await query(sql, values);
        const countResult = await query(
          `SELECT COUNT(*) FROM agents WHERE deleted_at IS NULL ${
            search ? `AND (name ILIKE $1 OR description ILIKE $1)` : ''
          } ${status ? `AND status = $${search ? 2 : 1}` : ''} ${type ? `AND type = $${search ? 3 : status ? 2 : 1}` : ''}`,
          values.slice(0, -2)
        );

        return {
          data: result.rows,
          total: parseInt(countResult.rows[0].count),
          limit,
          offset,
        };
      } catch (error) {
        logger.error({ input, error }, 'Failed to list agents');
        throw error;
      }
    }),

  /**
   * Get agent by ID
   */
  getById: publicProcedure.input(z.object({ id: z.string().uuid() })).query(async ({ input }) => {
    try {
      const result = await query('SELECT * FROM agents WHERE id = $1 AND deleted_at IS NULL', [
        input.id,
      ]);
      return result.rows[0] || null;
    } catch (error) {
      logger.error({ id: input.id, error }, 'Failed to get agent');
      throw error;
    }
  }),

  /**
   * Update agent
   */
  update: publicProcedure
    .input(
      z.object({
        id: z.string().uuid(),
        updates: AgentInputSchema.partial(),
      })
    )
    .mutation(async ({ input, ctx }) => {
      const { id, updates } = input;
      const updateFields: string[] = [];
      const values: any[] = [];
      let paramIndex = 1;

      // Build dynamic update query
      if (updates.name !== undefined) {
        updateFields.push(`name = $${paramIndex}`);
        values.push(updates.name);
        paramIndex++;
      }
      if (updates.description !== undefined) {
        updateFields.push(`description = $${paramIndex}`);
        values.push(updates.description);
        paramIndex++;
      }
      if (updates.status !== undefined) {
        updateFields.push(`status = $${paramIndex}`);
        values.push(updates.status);
        paramIndex++;
      }
      if (updates.temperature !== undefined) {
        updateFields.push(`temperature = $${paramIndex}`);
        values.push(updates.temperature);
        paramIndex++;
      }
      if (updates.max_tokens !== undefined) {
        updateFields.push(`max_tokens = $${paramIndex}`);
        values.push(updates.max_tokens);
        paramIndex++;
      }
      if (updates.system_prompt !== undefined) {
        updateFields.push(`system_prompt = $${paramIndex}`);
        values.push(updates.system_prompt);
        paramIndex++;
      }
      if (updates.config !== undefined) {
        updateFields.push(`config = $${paramIndex}`);
        values.push(JSON.stringify(updates.config));
        paramIndex++;
      }

      updateFields.push(`updated_at = NOW()`);
      values.push(id);

      try {
        const result = await query(
          `UPDATE agents SET ${updateFields.join(', ')} WHERE id = $${paramIndex} RETURNING *`,
          values
        );

        await logAudit({
          event_type: 'agent.update',
          entity_type: 'agent',
          entity_id: id,
          actor_id: ctx?.userId,
          action: ActionType.UPDATE,
          changes: updates,
          status: 'success',
        });

        logger.info({ agent_id: id }, 'Agent updated');
        return result.rows[0];
      } catch (error) {
        logger.error({ id, updates, error }, 'Failed to update agent');
        throw error;
      }
    }),

  /**
   * Delete agent (soft delete)
   */
  delete: publicProcedure.input(z.object({ id: z.string().uuid() })).mutation(async ({ input, ctx }) => {
    const { id } = input;

    return auditedOperation(
      async () => {
        const result = await query(
          'UPDATE agents SET deleted_at = NOW() WHERE id = $1 RETURNING *',
          [id]
        );
        logger.info({ agent_id: id }, 'Agent deleted');
        return result.rows[0];
      },
      {
        event_type: 'agent.delete',
        entity_type: 'agent',
        entity_id: id,
        actor_id: ctx?.userId,
        action: ActionType.DELETE,
      }
    );
  }),

  /**
   * Update agent status
   */
  updateStatus: publicProcedure
    .input(
      z.object({
        id: z.string().uuid(),
        status: z.enum(['idle', 'active', 'busy', 'error', 'paused']),
      })
    )
    .mutation(async ({ input, ctx }) => {
      const { id, status } = input;

      try {
        const result = await query(
          'UPDATE agents SET status = $1, updated_at = NOW() WHERE id = $2 RETURNING *',
          [status, id]
        );

        await logAudit({
          event_type: 'agent.status_updated',
          entity_type: 'agent',
          entity_id: id,
          actor_id: ctx?.userId,
          action: ActionType.UPDATE,
          changes: { status },
          status: 'success',
        });

        logger.info({ agent_id: id, status }, 'Agent status updated');
        return result.rows[0];
      } catch (error) {
        logger.error({ id, status, error }, 'Failed to update agent status');
        throw error;
      }
    }),

  /**
   * Update agent health status
   */
  updateHealth: publicProcedure
    .input(
      z.object({
        id: z.string().uuid(),
        health_status: z.enum(['healthy', 'degraded', 'unhealthy']),
      })
    )
    .mutation(async ({ input, ctx }) => {
      const { id, health_status } = input;

      try {
        const result = await query(
          'UPDATE agents SET health_status = $1, last_heartbeat = NOW(), updated_at = NOW() WHERE id = $2 RETURNING *',
          [health_status, id]
        );

        logger.info({ agent_id: id, health_status }, 'Agent health updated');
        return result.rows[0];
      } catch (error) {
        logger.error({ id, health_status, error }, 'Failed to update agent health');
        throw error;
      }
    }),

  /**
   * Register agent definition
   */
  registerDefinition: publicProcedure
    .input(
      z.object({
        agent_id: z.string().uuid(),
        definition: z.record(z.any()),
        instructions: z.string().optional(),
        tools: z.array(z.any()).optional(),
        permissions: z.record(z.any()).optional(),
      })
    )
    .mutation(async ({ input, ctx }) => {
      const id = uuidv4();

      return auditedOperation(
        async () => {
          const result = await query(
            `INSERT INTO agent_definitions (
              id, agent_id, definition, instructions, tools, permissions, created_by, created_at
            ) VALUES ($1, $2, $3, $4, $5, $6, $7, NOW())
            RETURNING *`,
            [
              id,
              input.agent_id,
              JSON.stringify(input.definition),
              input.instructions,
              input.tools ? JSON.stringify(input.tools) : null,
              input.permissions ? JSON.stringify(input.permissions) : null,
              ctx?.userId,
            ]
          );

          logger.info({ agent_id: input.agent_id }, 'Agent definition registered');
          return result.rows[0];
        },
        {
          event_type: 'agent.definition_registered',
          entity_type: 'agent_definition',
          entity_id: id,
          actor_id: ctx?.userId,
          action: ActionType.CREATE,
          changes: input,
        }
      );
    }),

  /**
   * Get agent definition versions
   */
  getDefinitionVersions: publicProcedure
    .input(z.object({ agent_id: z.string().uuid() }))
    .query(async ({ input }) => {
      try {
        const result = await query(
          'SELECT * FROM agent_definitions WHERE agent_id = $1 ORDER BY version DESC',
          [input.agent_id]
        );
        return result.rows;
      } catch (error) {
        logger.error({ agent_id: input.agent_id, error }, 'Failed to get agent definitions');
        throw error;
      }
    }),

  /**
   * Get agent capabilities
   */
  getCapabilities: publicProcedure.input(z.object({ id: z.string().uuid() })).query(async ({ input }) => {
    try {
      const result = await query(
        'SELECT capabilities FROM agents WHERE id = $1 AND deleted_at IS NULL',
        [input.id]
      );
      return result.rows[0]?.capabilities || [];
    } catch (error) {
      logger.error({ id: input.id, error }, 'Failed to get agent capabilities');
      throw error;
    }
  }),

  /**
   * Update agent capabilities
   */
  updateCapabilities: publicProcedure
    .input(
      z.object({
        id: z.string().uuid(),
        capabilities: z.array(z.string()),
      })
    )
    .mutation(async ({ input, ctx }) => {
      const { id, capabilities } = input;

      try {
        const result = await query(
          'UPDATE agents SET capabilities = $1, updated_at = NOW() WHERE id = $2 RETURNING *',
          [JSON.stringify(capabilities), id]
        );

        await logAudit({
          event_type: 'agent.capabilities_updated',
          entity_type: 'agent',
          entity_id: id,
          actor_id: ctx?.userId,
          action: ActionType.UPDATE,
          changes: { capabilities },
          status: 'success',
        });

        logger.info({ agent_id: id, capabilities }, 'Agent capabilities updated');
        return result.rows[0];
      } catch (error) {
        logger.error({ id, capabilities, error }, 'Failed to update agent capabilities');
        throw error;
      }
    }),

  /**
   * Bulk update agent statuses
   */
  bulkUpdateStatus: publicProcedure
    .input(
      z.object({
        agent_ids: z.array(z.string().uuid()),
        status: z.enum(['idle', 'active', 'busy', 'error', 'paused']),
      })
    )
    .mutation(async ({ input, ctx }) => {
      const { agent_ids, status } = input;

      try {
        const result = await query(
          'UPDATE agents SET status = $1, updated_at = NOW() WHERE id = ANY($2) RETURNING *',
          [status, agent_ids]
        );

        await logAudit({
          event_type: 'agents.bulk_status_update',
          entity_type: 'agents',
          actor_id: ctx?.userId,
          action: ActionType.UPDATE,
          changes: { count: agent_ids.length, status },
          status: 'success',
        });

        logger.info({ count: agent_ids.length, status }, 'Bulk agent status update');
        return result.rows;
      } catch (error) {
        logger.error({ agent_ids, status, error }, 'Failed to bulk update agent statuses');
        throw error;
      }
    }),

  /**
   * Get agents by capability
   */
  getByCapability: publicProcedure
    .input(
      z.object({
        capability: z.string(),
        status: z.enum(['idle', 'active', 'busy', 'error', 'paused']).optional(),
      })
    )
    .query(async ({ input }) => {
      const { capability, status } = input;

      try {
        let sql = `SELECT * FROM agents WHERE capabilities @> $1 AND deleted_at IS NULL`;
        const values: any[] = [JSON.stringify([capability])];

        if (status) {
          sql += ` AND status = $2`;
          values.push(status);
        }

        const result = await query(sql, values);
        return result.rows;
      } catch (error) {
        logger.error({ capability, status, error }, 'Failed to get agents by capability');
        throw error;
      }
    }),
});
