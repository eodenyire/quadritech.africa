import { router, publicProcedure } from '../trpc';
import { z } from 'zod';
import { query, transaction } from '../../db/client';
import { logAudit, auditedOperation } from '../../utils/audit';
import {
  TaskInputSchema,
  TaskAssignmentInputSchema,
  TaskResultInputSchema,
  ActionType,
  PaginationSchema,
  FilterSchema,
} from '../../types';
import { v4 as uuidv4 } from 'uuid';
import pino from 'pino';

const logger = pino();

export const tasksRouter = router({
  /**
   * Create a new task
   */
  create: publicProcedure.input(TaskInputSchema).mutation(async ({ input, ctx }) => {
    const id = uuidv4();

    return auditedOperation(
      async () => {
        const result = await query(
          `INSERT INTO tasks (
            id, name, description, priority, type, input, expected_output, 
            deadline, max_retries, created_by, created_at, updated_at
          ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, NOW(), NOW())
          RETURNING *`,
          [
            id,
            input.name,
            input.description,
            input.priority,
            input.type,
            input.input ? JSON.stringify(input.input) : null,
            input.expected_output ? JSON.stringify(input.expected_output) : null,
            input.deadline,
            input.max_retries,
            ctx?.userId,
          ]
        );

        logger.info({ task_id: id, name: input.name }, 'Task created');
        return result.rows[0];
      },
      {
        event_type: 'task.create',
        entity_type: 'task',
        entity_id: id,
        actor_id: ctx?.userId,
        action: ActionType.CREATE,
        changes: input,
      }
    );
  }),

  /**
   * List tasks with filtering and pagination
   */
  list: publicProcedure
    .input(
      z.object({
        pagination: PaginationSchema.optional(),
        filters: FilterSchema.optional(),
      })
    )
    .query(async ({ input }) => {
      const { limit = 10, offset = 0 } = input.pagination || {};
      const { search, status, type, date_from, date_to } = input.filters || {};

      let sql = 'SELECT * FROM tasks WHERE deleted_at IS NULL';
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

      if (date_from) {
        sql += ` AND created_at >= $${paramIndex}`;
        values.push(date_from);
        paramIndex++;
      }

      if (date_to) {
        sql += ` AND created_at <= $${paramIndex}`;
        values.push(date_to);
        paramIndex++;
      }

      sql += ` ORDER BY priority DESC, created_at DESC LIMIT $${paramIndex} OFFSET $${paramIndex + 1}`;
      values.push(limit, offset);

      try {
        const result = await query(sql, values);
        const countResult = await query(
          'SELECT COUNT(*) FROM tasks WHERE deleted_at IS NULL' +
            (search ? ' AND (name ILIKE $1 OR description ILIKE $1)' : '') +
            (status ? ` AND status = $${search ? 2 : 1}` : '') +
            (type ? ` AND type = $${search ? 3 : status ? 2 : 1}` : ''),
          values.slice(0, -2)
        );

        return {
          data: result.rows,
          total: parseInt(countResult.rows[0].count),
          limit,
          offset,
        };
      } catch (error) {
        logger.error({ input, error }, 'Failed to list tasks');
        throw error;
      }
    }),

  /**
   * Get task by ID
   */
  getById: publicProcedure.input(z.object({ id: z.string().uuid() })).query(async ({ input }) => {
    try {
      const result = await query('SELECT * FROM tasks WHERE id = $1 AND deleted_at IS NULL', [
        input.id,
      ]);
      return result.rows[0] || null;
    } catch (error) {
      logger.error({ id: input.id, error }, 'Failed to get task');
      throw error;
    }
  }),

  /**
   * Update task
   */
  update: publicProcedure
    .input(
      z.object({
        id: z.string().uuid(),
        updates: TaskInputSchema.partial(),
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
      if (updates.description !== undefined) {
        updateFields.push(`description = $${paramIndex}`);
        values.push(updates.description);
        paramIndex++;
      }
      if (updates.priority !== undefined) {
        updateFields.push(`priority = $${paramIndex}`);
        values.push(updates.priority);
        paramIndex++;
      }
      if (updates.status !== undefined) {
        updateFields.push(`status = $${paramIndex}`);
        values.push(updates.status);
        paramIndex++;
      }

      updateFields.push(`updated_at = NOW()`);
      values.push(id);

      try {
        const result = await query(
          `UPDATE tasks SET ${updateFields.join(', ')} WHERE id = $${paramIndex} RETURNING *`,
          values
        );

        await logAudit({
          event_type: 'task.update',
          entity_type: 'task',
          entity_id: id,
          actor_id: ctx?.userId,
          action: ActionType.UPDATE,
          changes: updates,
          status: 'success',
        });

        logger.info({ task_id: id }, 'Task updated');
        return result.rows[0];
      } catch (error) {
        logger.error({ id, updates, error }, 'Failed to update task');
        throw error;
      }
    }),

  /**
   * Delete task (soft delete)
   */
  delete: publicProcedure.input(z.object({ id: z.string().uuid() })).mutation(async ({ input, ctx }) => {
    const { id } = input;

    return auditedOperation(
      async () => {
        const result = await query('UPDATE tasks SET deleted_at = NOW() WHERE id = $1 RETURNING *', [
          id,
        ]);
        logger.info({ task_id: id }, 'Task deleted');
        return result.rows[0];
      },
      {
        event_type: 'task.delete',
        entity_type: 'task',
        entity_id: id,
        actor_id: ctx?.userId,
        action: ActionType.DELETE,
      }
    );
  }),

  /**
   * Assign task to agent
   */
  assign: publicProcedure.input(TaskAssignmentInputSchema).mutation(async ({ input, ctx }) => {
    const id = uuidv4();

    return auditedOperation(
      async () => {
        const result = await transaction(async (client) => {
          // Create assignment
          const assignmentResult = await client.query(
            `INSERT INTO task_assignments (
              id, task_id, agent_id, estimated_duration, notes, created_at
            ) VALUES ($1, $2, $3, $4, $5, NOW())
            RETURNING *`,
            [id, input.task_id, input.agent_id, input.estimated_duration, input.notes]
          );

          // Update task status
          await client.query(
            'UPDATE tasks SET status = $1 WHERE id = $2',
            ['assigned', input.task_id]
          );

          return assignmentResult.rows[0];
        });

        logger.info({ task_id: input.task_id, agent_id: input.agent_id }, 'Task assigned');
        return result;
      },
      {
        event_type: 'task.assign',
        entity_type: 'task_assignment',
        entity_id: id,
        actor_id: ctx?.userId,
        action: ActionType.CREATE,
        changes: input,
      }
    );
  }),

  /**
   * Update assignment status
   */
  updateAssignmentStatus: publicProcedure
    .input(
      z.object({
        assignment_id: z.string().uuid(),
        status: z.enum(['pending', 'accepted', 'in_progress', 'completed', 'failed']),
      })
    )
    .mutation(async ({ input, ctx }) => {
      const { assignment_id, status } = input;

      try {
        const result = await query(
          `UPDATE task_assignments SET status = $1, 
           started_at = CASE WHEN $1 = 'in_progress' THEN NOW() ELSE started_at END,
           completed_at = CASE WHEN $1 IN ('completed', 'failed') THEN NOW() ELSE completed_at END,
           actual_duration = CASE WHEN $1 IN ('completed', 'failed') THEN 
             EXTRACT(EPOCH FROM (NOW() - started_at))::int ELSE NULL END
           WHERE id = $2 RETURNING *`,
          [status, assignment_id]
        );

        logger.info({ assignment_id, status }, 'Assignment status updated');
        return result.rows[0];
      } catch (error) {
        logger.error({ assignment_id, status, error }, 'Failed to update assignment status');
        throw error;
      }
    }),

  /**
   * Record task result
   */
  recordResult: publicProcedure
    .input(TaskResultInputSchema)
    .mutation(async ({ input, ctx }) => {
      const id = uuidv4();

      return auditedOperation(
        async () => {
          const result = await transaction(async (client) => {
            // Insert result
            const resultRes = await client.query(
              `INSERT INTO task_results (
                id, task_id, assignment_id, agent_id, status, result, error_message,
                execution_time_ms, tokens_used, confidence_score, metadata, created_at
              ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, NOW())
              RETURNING *`,
              [
                id,
                input.task_id,
                input.task_id, // assignment_id - we'll update this if assignment_id is provided
                input.agent_id,
                input.status,
                input.result ? JSON.stringify(input.result) : null,
                input.error_message,
                input.execution_time_ms,
                input.tokens_used,
                input.confidence_score,
                input.metadata ? JSON.stringify(input.metadata) : null,
              ]
            );

            // Update task status
            const taskStatus = input.status === 'success' ? 'completed' : 'failed';
            await client.query('UPDATE tasks SET status = $1 WHERE id = $2', [taskStatus, input.task_id]);

            return resultRes.rows[0];
          });

          logger.info({ task_id: input.task_id, status: input.status }, 'Task result recorded');
          return result;
        },
        {
          event_type: 'task.result_recorded',
          entity_type: 'task_result',
          entity_id: id,
          actor_id: ctx?.userId,
          action: ActionType.CREATE,
          changes: input,
        }
      );
    }),

  /**
   * Get task results
   */
  getResults: publicProcedure.input(z.object({ task_id: z.string().uuid() })).query(async ({ input }) => {
    try {
      const result = await query(
        'SELECT * FROM task_results WHERE task_id = $1 ORDER BY created_at DESC',
        [input.task_id]
      );
      return result.rows;
    } catch (error) {
      logger.error({ task_id: input.task_id, error }, 'Failed to get task results');
      throw error;
    }
  }),

  /**
   * Get task assignments
   */
  getAssignments: publicProcedure
    .input(
      z.object({
        task_id: z.string().uuid().optional(),
        agent_id: z.string().uuid().optional(),
        status: z.string().optional(),
      })
    )
    .query(async ({ input }) => {
      let sql = 'SELECT * FROM task_assignments WHERE 1=1';
      const values: any[] = [];
      let paramIndex = 1;

      if (input.task_id) {
        sql += ` AND task_id = $${paramIndex}`;
        values.push(input.task_id);
        paramIndex++;
      }

      if (input.agent_id) {
        sql += ` AND agent_id = $${paramIndex}`;
        values.push(input.agent_id);
        paramIndex++;
      }

      if (input.status) {
        sql += ` AND status = $${paramIndex}`;
        values.push(input.status);
        paramIndex++;
      }

      sql += ' ORDER BY assigned_at DESC';

      try {
        const result = await query(sql, values);
        return result.rows;
      } catch (error) {
        logger.error({ input, error }, 'Failed to get assignments');
        throw error;
      }
    }),

  /**
   * Get pending tasks
   */
  getPending: publicProcedure.query(async () => {
    try {
      const result = await query(
        `SELECT * FROM tasks 
         WHERE status IN ('pending', 'assigned') AND deleted_at IS NULL
         ORDER BY priority DESC, deadline ASC`
      );
      return result.rows;
    } catch (error) {
      logger.error({ error }, 'Failed to get pending tasks');
      throw error;
    }
  }),

  /**
   * Get task monitoring data
   */
  getMonitoringData: publicProcedure
    .input(z.object({ task_id: z.string().uuid() }))
    .query(async ({ input }) => {
      try {
        const task = await query('SELECT * FROM tasks WHERE id = $1', [input.task_id]);
        const assignments = await query(
          'SELECT * FROM task_assignments WHERE task_id = $1 ORDER BY assigned_at DESC',
          [input.task_id]
        );
        const results = await query(
          'SELECT * FROM task_results WHERE task_id = $1 ORDER BY created_at DESC',
          [input.task_id]
        );

        return {
          task: task.rows[0],
          assignments: assignments.rows,
          results: results.rows,
        };
      } catch (error) {
        logger.error({ task_id: input.task_id, error }, 'Failed to get monitoring data');
        throw error;
      }
    }),

  /**
   * Retry failed task
   */
  retry: publicProcedure
    .input(
      z.object({
        task_id: z.string().uuid(),
      })
    )
    .mutation(async ({ input, ctx }) => {
      const { task_id } = input;

      try {
        const result = await query(
          `UPDATE tasks 
           SET status = 'pending', retry_count = retry_count + 1, updated_at = NOW()
           WHERE id = $1 AND retry_count < max_retries
           RETURNING *`,
          [task_id]
        );

        if (result.rows.length === 0) {
          throw new Error('Task not found or max retries exceeded');
        }

        await logAudit({
          event_type: 'task.retry',
          entity_type: 'task',
          entity_id: task_id,
          actor_id: ctx?.userId,
          action: ActionType.UPDATE,
          status: 'success',
        });

        logger.info({ task_id }, 'Task retry initiated');
        return result.rows[0];
      } catch (error) {
        logger.error({ task_id, error }, 'Failed to retry task');
        throw error;
      }
    }),

  /**
   * Cancel task
   */
  cancel: publicProcedure
    .input(z.object({ task_id: z.string().uuid() }))
    .mutation(async ({ input, ctx }) => {
      const { task_id } = input;

      return auditedOperation(
        async () => {
          const result = await query(
            'UPDATE tasks SET status = $1, updated_at = NOW() WHERE id = $2 RETURNING *',
            ['cancelled', task_id]
          );

          logger.info({ task_id }, 'Task cancelled');
          return result.rows[0];
        },
        {
          event_type: 'task.cancel',
          entity_type: 'task',
          entity_id: task_id,
          actor_id: ctx?.userId,
          action: ActionType.UPDATE,
        }
      );
    }),
});
