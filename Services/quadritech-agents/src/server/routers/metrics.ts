import { router, publicProcedure } from '../trpc';
import { z } from 'zod';
import { query } from '../../db/client';
import { logAudit, auditedOperation } from '../../utils/audit';
import { AgentMetricsInputSchema, ActionType } from '../../types';
import { v4 as uuidv4 } from 'uuid';
import pino from 'pino';

const logger = pino();

export const metricsRouter = router({
  /**
   * Track agent metric
   */
  track: publicProcedure.input(AgentMetricsInputSchema).mutation(async ({ input, ctx }) => {
    const id = uuidv4();

    return auditedOperation(
      async () => {
        const result = await query(
          `INSERT INTO agent_metrics (
            id, agent_id, metric_name, metric_value, unit, dimension, timestamp
          ) VALUES ($1, $2, $3, $4, $5, $6, NOW())
          RETURNING *`,
          [
            id,
            input.agent_id,
            input.metric_name,
            input.metric_value,
            input.unit,
            input.dimension ? JSON.stringify(input.dimension) : null,
          ]
        );

        logger.info(
          {
            agent_id: input.agent_id,
            metric: input.metric_name,
            value: input.metric_value,
          },
          'Metric tracked'
        );

        return result.rows[0];
      },
      {
        event_type: 'metrics.track',
        entity_type: 'agent_metrics',
        entity_id: id,
        actor_id: ctx?.userId,
        action: ActionType.CREATE,
        changes: input,
      }
    );
  }),

  /**
   * Get agent metrics
   */
  getForAgent: publicProcedure
    .input(
      z.object({
        agent_id: z.string().uuid(),
        metric_name: z.string().optional(),
        date_from: z.date().optional(),
        date_to: z.date().optional(),
        limit: z.number().int().default(100),
      })
    )
    .query(async ({ input }) => {
      const { agent_id, metric_name, date_from, date_to, limit } = input;

      try {
        let sql = 'SELECT * FROM agent_metrics WHERE agent_id = $1';
        const values: any[] = [agent_id];
        let paramIndex = 2;

        if (metric_name) {
          sql += ` AND metric_name = $${paramIndex}`;
          values.push(metric_name);
          paramIndex++;
        }

        if (date_from) {
          sql += ` AND timestamp >= $${paramIndex}`;
          values.push(date_from);
          paramIndex++;
        }

        if (date_to) {
          sql += ` AND timestamp <= $${paramIndex}`;
          values.push(date_to);
          paramIndex++;
        }

        sql += ` ORDER BY timestamp DESC LIMIT $${paramIndex}`;
        values.push(limit);

        const result = await query(sql, values);
        return result.rows;
      } catch (error) {
        logger.error({ input, error }, 'Failed to get agent metrics');
        throw error;
      }
    }),

  /**
   * Get metric aggregation
   */
  getAggregation: publicProcedure
    .input(
      z.object({
        agent_id: z.string().uuid(),
        metric_name: z.string(),
        aggregation: z.enum(['avg', 'sum', 'min', 'max', 'count']),
        date_from: z.date().optional(),
        date_to: z.date().optional(),
      })
    )
    .query(async ({ input }) => {
      const { agent_id, metric_name, aggregation, date_from, date_to } = input;

      try {
        let sql = `SELECT ${aggregation.toUpperCase()}(metric_value) as result FROM agent_metrics
                   WHERE agent_id = $1 AND metric_name = $2`;
        const values: any[] = [agent_id, metric_name];
        let paramIndex = 3;

        if (date_from) {
          sql += ` AND timestamp >= $${paramIndex}`;
          values.push(date_from);
          paramIndex++;
        }

        if (date_to) {
          sql += ` AND timestamp <= $${paramIndex}`;
          values.push(date_to);
          paramIndex++;
        }

        const result = await query(sql, values);
        return result.rows[0]?.result || 0;
      } catch (error) {
        logger.error({ input, error }, 'Failed to get aggregation');
        throw error;
      }
    }),

  /**
   * Get dashboard metrics
   */
  getDashboard: publicProcedure.query(async () => {
    try {
      const result = await query(`
        SELECT 
          a.id,
          a.name,
          COUNT(DISTINCT tr.id) as total_tasks,
          AVG(CASE WHEN tr.status = 'success' THEN 1 ELSE 0 END) as success_rate,
          AVG(tr.execution_time_ms) as avg_execution_time,
          SUM(tr.tokens_used) as total_tokens_used,
          AVG(tr.confidence_score) as avg_confidence,
          a.status,
          a.health_status,
          MAX(a.last_heartbeat) as last_active
        FROM agents a
        LEFT JOIN task_results tr ON a.id = tr.agent_id
        WHERE a.deleted_at IS NULL
        GROUP BY a.id, a.name, a.status, a.health_status
        ORDER BY total_tasks DESC
      `);

      return result.rows;
    } catch (error) {
      logger.error({ error }, 'Failed to get dashboard metrics');
      throw error;
    }
  }),

  /**
   * Get system metrics
   */
  getSystemMetrics: publicProcedure.query(async () => {
    try {
      const result = await query(`
        SELECT
          (SELECT COUNT(*) FROM agents WHERE deleted_at IS NULL AND status = 'active') as active_agents,
          (SELECT COUNT(*) FROM tasks WHERE deleted_at IS NULL AND status IN ('pending', 'assigned', 'in_progress')) as active_tasks,
          (SELECT COUNT(*) FROM agent_communications WHERE sent_at > NOW() - INTERVAL '1 hour') as recent_communications,
          (SELECT AVG(EXTRACT(EPOCH FROM (completed_at - started_at)))::int FROM task_assignments WHERE completed_at IS NOT NULL AND completed_at > NOW() - INTERVAL '1 day') as avg_task_duration_seconds,
          (SELECT AVG(retry_count) FROM tasks WHERE deleted_at IS NULL AND retry_count > 0) as avg_retries
      `);

      return result.rows[0];
    } catch (error) {
      logger.error({ error }, 'Failed to get system metrics');
      throw error;
    }
  }),

  /**
   * Get time-series metrics
   */
  getTimeSeries: publicProcedure
    .input(
      z.object({
        agent_id: z.string().uuid(),
        metric_name: z.string(),
        interval: z.enum(['hour', 'day', 'week', 'month']),
        date_from: z.date(),
        date_to: z.date(),
      })
    )
    .query(async ({ input }) => {
      const { agent_id, metric_name, interval, date_from, date_to } = input;

      try {
        let dateFormat: string;
        switch (interval) {
          case 'hour':
            dateFormat = 'YYYY-MM-DD HH:00:00';
            break;
          case 'day':
            dateFormat = 'YYYY-MM-DD';
            break;
          case 'week':
            dateFormat = 'YYYY-WW';
            break;
          case 'month':
            dateFormat = 'YYYY-MM';
            break;
        }

        const result = await query(
          `SELECT 
             TO_CHAR(timestamp, $1) as period,
             AVG(metric_value) as avg_value,
             MIN(metric_value) as min_value,
             MAX(metric_value) as max_value,
             COUNT(*) as data_points
           FROM agent_metrics
           WHERE agent_id = $2 AND metric_name = $3 
             AND timestamp >= $4 AND timestamp <= $5
           GROUP BY period
           ORDER BY period`,
          [dateFormat, agent_id, metric_name, date_from, date_to]
        );

        return result.rows;
      } catch (error) {
        logger.error({ input, error }, 'Failed to get time-series metrics');
        throw error;
      }
    }),

  /**
   * Get top metrics
   */
  getTop: publicProcedure
    .input(
      z.object({
        metric_name: z.string(),
        limit: z.number().int().default(10),
      })
    )
    .query(async ({ input }) => {
      const { metric_name, limit } = input;

      try {
        const result = await query(
          `SELECT 
             a.id,
             a.name,
             AVG(am.metric_value) as avg_value,
             MAX(am.metric_value) as max_value
           FROM agents a
           JOIN agent_metrics am ON a.id = am.agent_id
           WHERE am.metric_name = $1
           GROUP BY a.id, a.name
           ORDER BY avg_value DESC
           LIMIT $2`,
          [metric_name, limit]
        );

        return result.rows;
      } catch (error) {
        logger.error({ input, error }, 'Failed to get top metrics');
        throw error;
      }
    }),

  /**
   * Delete old metrics (retention policy)
   */
  deleteOld: publicProcedure
    .input(z.object({ retention_days: z.number().int().default(30) }))
    .mutation(async ({ input, ctx }) => {
      return auditedOperation(
        async () => {
          const result = await query(
            `DELETE FROM agent_metrics 
             WHERE timestamp < NOW() - INTERVAL '1 day' * $1
             RETURNING id`,
            [input.retention_days]
          );

          logger.info({ deleted_count: result.rows.length }, 'Old metrics deleted');
          return { deleted_count: result.rows.length };
        },
        {
          event_type: 'metrics.cleanup',
          entity_type: 'agent_metrics',
          actor_id: ctx?.userId,
          action: ActionType.DELETE,
          changes: input,
        }
      );
    }),
});
