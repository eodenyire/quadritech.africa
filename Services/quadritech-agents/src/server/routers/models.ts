import { router, publicProcedure } from '../trpc';
import { z } from 'zod';
import { query } from '../../db/client';
import { logAudit, auditedOperation } from '../../utils/audit';
import { ModelProviderInputSchema, ActionType } from '../../types';
import { v4 as uuidv4 } from 'uuid';
import pino from 'pino';

const logger = pino();

export const modelsRouter = router({
  /**
   * Register model provider
   */
  registerProvider: publicProcedure
    .input(ModelProviderInputSchema)
    .mutation(async ({ input, ctx }) => {
      const id = uuidv4();

      return auditedOperation(
        async () => {
          const result = await query(
            `INSERT INTO model_providers (
              id, name, type, base_url, api_key_encrypted, rate_limit, rate_limit_window, metadata, created_at, updated_at
            ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, NOW(), NOW())
            RETURNING id, name, type, rate_limit, rate_limit_window, is_active, created_at`,
            [
              id,
              input.name,
              input.type,
              input.base_url,
              input.api_key_encrypted,
              input.rate_limit,
              input.rate_limit_window,
              input.metadata ? JSON.stringify(input.metadata) : null,
            ]
          );

          logger.info({ provider_id: id, name: input.name, type: input.type }, 'Model provider registered');
          return result.rows[0];
        },
        {
          event_type: 'model.register_provider',
          entity_type: 'model_provider',
          entity_id: id,
          actor_id: ctx?.userId,
          action: ActionType.CREATE,
          changes: { ...input, api_key_encrypted: '[REDACTED]' },
        }
      );
    }),

  /**
   * List model providers
   */
  listProviders: publicProcedure
    .input(z.object({ active_only: z.boolean().optional() }))
    .query(async ({ input }) => {
      try {
        let sql = 'SELECT id, name, type, rate_limit, rate_limit_window, is_active, created_at FROM model_providers';
        const values: any[] = [];

        if (input.active_only) {
          sql += ' WHERE is_active = true';
        }

        sql += ' ORDER BY created_at DESC';

        const result = await query(sql, values);
        return result.rows;
      } catch (error) {
        logger.error({ error }, 'Failed to list model providers');
        throw error;
      }
    }),

  /**
   * Get provider by ID
   */
  getProvider: publicProcedure
    .input(z.object({ id: z.string().uuid() }))
    .query(async ({ input }) => {
      try {
        const result = await query(
          'SELECT id, name, type, rate_limit, rate_limit_window, is_active, created_at FROM model_providers WHERE id = $1',
          [input.id]
        );
        return result.rows[0] || null;
      } catch (error) {
        logger.error({ id: input.id, error }, 'Failed to get provider');
        throw error;
      }
    }),

  /**
   * Update provider
   */
  updateProvider: publicProcedure
    .input(
      z.object({
        id: z.string().uuid(),
        updates: ModelProviderInputSchema.partial(),
      })
    )
    .mutation(async ({ input, ctx }) => {
      const { id, updates } = input;
      const updateFields: string[] = [];
      const values: any[] = [];
      let paramIndex = 1;

      if (updates.name !== undefined) {
        updateFields.push(`name = $${paramIndex}`);
        values.push(updates.name);
        paramIndex++;
      }
      if (updates.rate_limit !== undefined) {
        updateFields.push(`rate_limit = $${paramIndex}`);
        values.push(updates.rate_limit);
        paramIndex++;
      }
      if (updates.rate_limit_window !== undefined) {
        updateFields.push(`rate_limit_window = $${paramIndex}`);
        values.push(updates.rate_limit_window);
        paramIndex++;
      }
      if (updates.metadata !== undefined) {
        updateFields.push(`metadata = $${paramIndex}`);
        values.push(JSON.stringify(updates.metadata));
        paramIndex++;
      }

      updateFields.push(`updated_at = NOW()`);
      values.push(id);

      try {
        const result = await query(
          `UPDATE model_providers SET ${updateFields.join(', ')} WHERE id = $${paramIndex} RETURNING id, name, type, is_active, created_at`,
          values
        );

        await logAudit({
          event_type: 'model.update_provider',
          entity_type: 'model_provider',
          entity_id: id,
          actor_id: ctx?.userId,
          action: ActionType.UPDATE,
          changes: updates,
          status: 'success',
        });

        logger.info({ provider_id: id }, 'Model provider updated');
        return result.rows[0];
      } catch (error) {
        logger.error({ id, updates, error }, 'Failed to update provider');
        throw error;
      }
    }),

  /**
   * Toggle provider active status
   */
  toggleActive: publicProcedure
    .input(z.object({ id: z.string().uuid() }))
    .mutation(async ({ input, ctx }) => {
      const { id } = input;

      try {
        const result = await query(
          'UPDATE model_providers SET is_active = NOT is_active, updated_at = NOW() WHERE id = $1 RETURNING *',
          [id]
        );

        await logAudit({
          event_type: 'model.toggle_provider',
          entity_type: 'model_provider',
          entity_id: id,
          actor_id: ctx?.userId,
          action: ActionType.UPDATE,
          changes: { is_active: result.rows[0].is_active },
          status: 'success',
        });

        logger.info({ provider_id: id, is_active: result.rows[0].is_active }, 'Provider status toggled');
        return result.rows[0];
      } catch (error) {
        logger.error({ id, error }, 'Failed to toggle provider');
        throw error;
      }
    }),

  /**
   * Register model configuration
   */
  registerConfig: publicProcedure
    .input(
      z.object({
        model_provider_id: z.string().uuid().optional(),
        agent_id: z.string().uuid().optional(),
        model_name: z.string(),
        parameters: z.record(z.any()),
        is_default: z.boolean().optional(),
      })
    )
    .mutation(async ({ input, ctx }) => {
      const id = uuidv4();
      const { model_provider_id, agent_id, model_name, parameters, is_default } = input;

      return auditedOperation(
        async () => {
          const result = await query(
            `INSERT INTO model_configurations (
              id, model_provider_id, agent_id, model_name, parameters, is_default, created_at, updated_at
            ) VALUES ($1, $2, $3, $4, $5, $6, NOW(), NOW())
            RETURNING *`,
            [
              id,
              model_provider_id,
              agent_id,
              model_name,
              JSON.stringify(parameters),
              is_default || false,
            ]
          );

          logger.info({ config_id: id, model_name }, 'Model config registered');
          return result.rows[0];
        },
        {
          event_type: 'model.register_config',
          entity_type: 'model_configuration',
          entity_id: id,
          actor_id: ctx?.userId,
          action: ActionType.CREATE,
          changes: input,
        }
      );
    }),

  /**
   * Get model configurations
   */
  getConfigs: publicProcedure
    .input(
      z.object({
        agent_id: z.string().uuid().optional(),
        model_provider_id: z.string().uuid().optional(),
      })
    )
    .query(async ({ input }) => {
      let sql = 'SELECT * FROM model_configurations WHERE 1=1';
      const values: any[] = [];
      let paramIndex = 1;

      if (input.agent_id) {
        sql += ` AND agent_id = $${paramIndex}`;
        values.push(input.agent_id);
        paramIndex++;
      }

      if (input.model_provider_id) {
        sql += ` AND model_provider_id = $${paramIndex}`;
        values.push(input.model_provider_id);
        paramIndex++;
      }

      sql += ' ORDER BY is_default DESC, created_at DESC';

      try {
        const result = await query(sql, values);
        return result.rows;
      } catch (error) {
        logger.error({ input, error }, 'Failed to get model configs');
        throw error;
      }
    }),

  /**
   * Update model configuration
   */
  updateConfig: publicProcedure
    .input(
      z.object({
        id: z.string().uuid(),
        parameters: z.record(z.any()).optional(),
        is_default: z.boolean().optional(),
      })
    )
    .mutation(async ({ input, ctx }) => {
      const { id, parameters, is_default } = input;
      const updateFields: string[] = [];
      const values: any[] = [];
      let paramIndex = 1;

      if (parameters !== undefined) {
        updateFields.push(`parameters = $${paramIndex}`);
        values.push(JSON.stringify(parameters));
        paramIndex++;
      }

      if (is_default !== undefined) {
        updateFields.push(`is_default = $${paramIndex}`);
        values.push(is_default);
        paramIndex++;
      }

      updateFields.push(`updated_at = NOW()`);
      values.push(id);

      try {
        const result = await query(
          `UPDATE model_configurations SET ${updateFields.join(', ')} WHERE id = $${paramIndex} RETURNING *`,
          values
        );

        await logAudit({
          event_type: 'model.update_config',
          entity_type: 'model_configuration',
          entity_id: id,
          actor_id: ctx?.userId,
          action: ActionType.UPDATE,
          changes: input,
          status: 'success',
        });

        logger.info({ config_id: id }, 'Model config updated');
        return result.rows[0];
      } catch (error) {
        logger.error({ id, error }, 'Failed to update model config');
        throw error;
      }
    }),

  /**
   * List available models from provider
   */
  listAvailable: publicProcedure
    .input(z.object({ provider_id: z.string().uuid() }))
    .query(async ({ input }) => {
      try {
        const result = await query(
          'SELECT DISTINCT model_name FROM model_configurations WHERE model_provider_id = $1 ORDER BY model_name',
          [input.provider_id]
        );
        return result.rows.map((r) => r.model_name);
      } catch (error) {
        logger.error({ provider_id: input.provider_id, error }, 'Failed to list available models');
        throw error;
      }
    }),

  /**
   * Delete model configuration
   */
  deleteConfig: publicProcedure
    .input(z.object({ id: z.string().uuid() }))
    .mutation(async ({ input, ctx }) => {
      const { id } = input;

      return auditedOperation(
        async () => {
          const result = await query('DELETE FROM model_configurations WHERE id = $1 RETURNING *', [
            id,
          ]);
          logger.info({ config_id: id }, 'Model config deleted');
          return result.rows[0];
        },
        {
          event_type: 'model.delete_config',
          entity_type: 'model_configuration',
          entity_id: id,
          actor_id: ctx?.userId,
          action: ActionType.DELETE,
        }
      );
    }),
});
