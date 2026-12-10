import { z } from 'zod';
import { router, publicProcedure } from '../trpc';
import { db } from '../../db';
import {
  cloudAuditLog,
  cloudAccounts,
  resources,
  deployments,
} from '../../db/schema';
import { auditLogCreateSchema, auditLogQuerySchema } from '../../schemas/validation';
import { eq, and, gte, lte, desc } from 'drizzle-orm';
import { v4 as uuidv4 } from 'uuid';
import { TRPCError } from '@trpc/server';

export const monitoringRouter = router({
  // Create audit log entry
  createAuditLog: publicProcedure
    .input(auditLogCreateSchema)
    .mutation(async ({ input }) => {
      try {
        const log = await db
          .insert(cloudAuditLog)
          .values(input)
          .returning();
        return log[0];
      } catch (error) {
        throw new TRPCError({
          code: 'INTERNAL_SERVER_ERROR',
          message: 'Failed to create audit log',
        });
      }
    }),

  // Query audit logs
  queryLogs: publicProcedure
    .input(auditLogQuerySchema)
    .query(async ({ input: { accountId, action, actor, status, startDate, endDate, limit, offset } }) => {
      try {
        const conditions = [];

        if (accountId) conditions.push(eq(cloudAuditLog.accountId, accountId));
        if (action) conditions.push(eq(cloudAuditLog.action, action));
        if (actor) conditions.push(eq(cloudAuditLog.actor, actor));
        if (status) conditions.push(eq(cloudAuditLog.status, status));
        if (startDate) conditions.push(gte(cloudAuditLog.timestamp, startDate));
        if (endDate) conditions.push(lte(cloudAuditLog.timestamp, endDate));

        const whereClause = conditions.length > 0 ? and(...conditions) : undefined;

        const logs = await db.query.cloudAuditLog.findMany({
          where: whereClause,
          orderBy: [desc(cloudAuditLog.timestamp)],
          limit,
          offset,
        });

        return logs;
      } catch (error) {
        throw new TRPCError({
          code: 'INTERNAL_SERVER_ERROR',
          message: 'Failed to query audit logs',
        });
      }
    }),

  // Get logs by account
  logsByAccount: publicProcedure
    .input(z.object({ accountId: z.number(), limit: z.number().default(50) }))
    .query(async ({ input: { accountId, limit } }) => {
      try {
        return await db.query.cloudAuditLog.findMany({
          where: (fields, { eq }) => eq(fields.accountId, accountId),
          orderBy: [desc(cloudAuditLog.timestamp)],
          limit,
          with: { account: true },
        });
      } catch (error) {
        throw new TRPCError({
          code: 'INTERNAL_SERVER_ERROR',
          message: 'Failed to fetch logs by account',
        });
      }
    }),

  // Get logs by action
  logsByAction: publicProcedure
    .input(z.object({ action: z.string(), limit: z.number().default(50) }))
    .query(async ({ input: { action, limit } }) => {
      try {
        return await db.query.cloudAuditLog.findMany({
          where: (fields, { eq }) => eq(fields.action, action),
          orderBy: [desc(cloudAuditLog.timestamp)],
          limit,
        });
      } catch (error) {
        throw new TRPCError({
          code: 'INTERNAL_SERVER_ERROR',
          message: 'Failed to fetch logs by action',
        });
      }
    }),

  // Get logs by actor
  logsByActor: publicProcedure
    .input(z.object({ actor: z.string(), limit: z.number().default(50) }))
    .query(async ({ input: { actor, limit } }) => {
      try {
        return await db.query.cloudAuditLog.findMany({
          where: (fields, { eq }) => eq(fields.actor, actor),
          orderBy: [desc(cloudAuditLog.timestamp)],
          limit,
        });
      } catch (error) {
        throw new TRPCError({
          code: 'INTERNAL_SERVER_ERROR',
          message: 'Failed to fetch logs by actor',
        });
      }
    }),

  // Get failed operations
  getFailedOperations: publicProcedure
    .input(z.object({ limit: z.number().default(50) }))
    .query(async ({ input: { limit } }) => {
      try {
        return await db.query.cloudAuditLog.findMany({
          where: (fields, { eq }) => eq(fields.status, 'failure'),
          orderBy: [desc(cloudAuditLog.timestamp)],
          limit,
        });
      } catch (error) {
        throw new TRPCError({
          code: 'INTERNAL_SERVER_ERROR',
          message: 'Failed to fetch failed operations',
        });
      }
    }),

  // Get system health
  getHealth: publicProcedure.query(async () => {
    try {
      const accountCount = await db.query.cloudAccounts.findMany();
      const resourceCount = await db.query.resources.findMany();
      const deploymentCount = await db.query.deployments.findMany();

      const recentLogs = await db.query.cloudAuditLog.findMany({
        orderBy: [desc(cloudAuditLog.timestamp)],
        limit: 100,
      });

      const failureCount = recentLogs.filter((l) => l.status === 'failure').length;
      const successRate =
        recentLogs.length > 0
          ? ((recentLogs.length - failureCount) / recentLogs.length * 100).toFixed(2)
          : '100';

      return {
        status: 'healthy',
        timestamp: new Date(),
        accounts: accountCount.length,
        resources: resourceCount.length,
        deployments: deploymentCount.length,
        successRate: parseFloat(successRate),
        recentFailures: failureCount,
      };
    } catch (error) {
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: 'Failed to fetch system health',
      });
    }
  }),

  // Get audit statistics
  getStats: publicProcedure
    .input(
      z.object({
        startDate: z.date().optional(),
        endDate: z.date().optional(),
      })
    )
    .query(async ({ input: { startDate, endDate } }) => {
      try {
        const conditions = [];
        if (startDate) conditions.push(gte(cloudAuditLog.timestamp, startDate));
        if (endDate) conditions.push(lte(cloudAuditLog.timestamp, endDate));

        const whereClause = conditions.length > 0 ? and(...conditions) : undefined;

        const logs = await db.query.cloudAuditLog.findMany({
          where: whereClause,
        });

        const statsByStatus: Record<string, number> = {};
        const statsByAction: Record<string, number> = {};
        const statsByActor: Record<string, number> = {};

        logs.forEach((log) => {
          statsByStatus[log.status] = (statsByStatus[log.status] || 0) + 1;
          statsByAction[log.action] = (statsByAction[log.action] || 0) + 1;
          statsByActor[log.actor] = (statsByActor[log.actor] || 0) + 1;
        });

        return {
          totalEvents: logs.length,
          statsByStatus,
          statsByAction,
          statsByActor,
          period: { startDate, endDate },
        };
      } catch (error) {
        throw new TRPCError({
          code: 'INTERNAL_SERVER_ERROR',
          message: 'Failed to fetch audit statistics',
        });
      }
    }),

  // Export audit logs
  exportLogs: publicProcedure
    .input(
      z.object({
        format: z.enum(['csv', 'json']),
        startDate: z.date().optional(),
        endDate: z.date().optional(),
      })
    )
    .query(async ({ input: { format, startDate, endDate } }) => {
      try {
        const conditions = [];
        if (startDate) conditions.push(gte(cloudAuditLog.timestamp, startDate));
        if (endDate) conditions.push(lte(cloudAuditLog.timestamp, endDate));

        const whereClause = conditions.length > 0 ? and(...conditions) : undefined;

        const logs = await db.query.cloudAuditLog.findMany({
          where: whereClause,
          orderBy: [desc(cloudAuditLog.timestamp)],
        });

        if (format === 'json') {
          return {
            format: 'json',
            data: logs,
            count: logs.length,
            exportedAt: new Date(),
          };
        } else {
          // CSV format
          const headers = [
            'auditId',
            'action',
            'resourceType',
            'actor',
            'status',
            'timestamp',
          ];
          const rows = logs.map((log) => [
            log.auditId,
            log.action,
            log.resourceType || '',
            log.actor,
            log.status,
            log.timestamp?.toISOString() || '',
          ]);

          return {
            format: 'csv',
            headers,
            rows,
            count: logs.length,
            exportedAt: new Date(),
          };
        }
      } catch (error) {
        throw new TRPCError({
          code: 'INTERNAL_SERVER_ERROR',
          message: 'Failed to export logs',
        });
      }
    }),

  // Get resource lifecycle events
  getResourceEvents: publicProcedure
    .input(z.object({ resourceId: z.string(), limit: z.number().default(50) }))
    .query(async ({ input: { resourceId, limit } }) => {
      try {
        return await db.query.cloudAuditLog.findMany({
          where: (fields, { eq }) => eq(fields.resourceId, resourceId),
          orderBy: [desc(cloudAuditLog.timestamp)],
          limit,
        });
      } catch (error) {
        throw new TRPCError({
          code: 'INTERNAL_SERVER_ERROR',
          message: 'Failed to fetch resource events',
        });
      }
    }),

  // Alert summary
  getAlerts: publicProcedure
    .input(z.object({ accountId: z.number().optional() }))
    .query(async ({ input: { accountId } }) => {
      try {
        const conditions = [eq(cloudAuditLog.status, 'failure')];
        if (accountId) conditions.push(eq(cloudAuditLog.accountId, accountId));

        const failedLogs = await db.query.cloudAuditLog.findMany({
          where: and(...conditions),
          orderBy: [desc(cloudAuditLog.timestamp)],
          limit: 20,
        });

        return {
          alertCount: failedLogs.length,
          alerts: failedLogs,
          severity: failedLogs.length > 10 ? 'high' : failedLogs.length > 5 ? 'medium' : 'low',
          lastAlert: failedLogs[0]?.timestamp || null,
        };
      } catch (error) {
        throw new TRPCError({
          code: 'INTERNAL_SERVER_ERROR',
          message: 'Failed to fetch alerts',
        });
      }
    }),
});
