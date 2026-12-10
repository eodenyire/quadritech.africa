import { db } from '../db';
import { cloudAuditLog } from '../db/schema';
import { v4 as uuidv4 } from 'uuid';
import logger from './logger';

export interface AuditLogEntry {
  auditId: string;
  accountId?: number;
  action: string;
  resourceType?: string;
  resourceId?: string;
  actor: string;
  actorType: 'user' | 'system' | 'api';
  status: 'success' | 'failure' | 'warning';
  details?: Record<string, any>;
  changes?: Record<string, any>;
  ipAddress?: string;
  userAgent?: string;
  errorMessage?: string;
  metadata?: Record<string, any>;
}

export async function auditLog(entry: AuditLogEntry): Promise<void> {
  try {
    await db.insert(cloudAuditLog).values({
      auditId: entry.auditId || uuidv4(),
      accountId: entry.accountId,
      action: entry.action,
      resourceType: entry.resourceType,
      resourceId: entry.resourceId,
      actor: entry.actor,
      actorType: entry.actorType,
      status: entry.status,
      details: entry.details,
      changes: entry.changes,
      ipAddress: entry.ipAddress,
      userAgent: entry.userAgent,
      errorMessage: entry.errorMessage,
      metadata: entry.metadata,
      timestamp: new Date(),
    });

    logger.info('Audit log created', {
      auditId: entry.auditId,
      action: entry.action,
      status: entry.status,
    });
  } catch (error) {
    logger.error('Failed to create audit log', {
      error: error instanceof Error ? error.message : 'Unknown error',
      entry,
    });
  }
}

export async function getAuditLogs(
  filters: {
    accountId?: number;
    action?: string;
    actor?: string;
    status?: 'success' | 'failure' | 'warning';
    startDate?: Date;
    endDate?: Date;
    limit?: number;
    offset?: number;
  } = {}
) {
  try {
    const { limit = 100, offset = 0, ...whereFilters } = filters;

    // Build where conditions
    const conditions = [];
    if (whereFilters.accountId) {
      conditions.push(`account_id = ${whereFilters.accountId}`);
    }
    if (whereFilters.action) {
      conditions.push(`action = '${whereFilters.action}'`);
    }
    if (whereFilters.actor) {
      conditions.push(`actor = '${whereFilters.actor}'`);
    }
    if (whereFilters.status) {
      conditions.push(`status = '${whereFilters.status}'`);
    }
    if (whereFilters.startDate) {
      conditions.push(`timestamp >= '${whereFilters.startDate.toISOString()}'`);
    }
    if (whereFilters.endDate) {
      conditions.push(`timestamp <= '${whereFilters.endDate.toISOString()}'`);
    }

    return await db.query.cloudAuditLog.findMany({
      limit,
      offset,
    });
  } catch (error) {
    logger.error('Failed to fetch audit logs', {
      error: error instanceof Error ? error.message : 'Unknown error',
      filters,
    });
    throw error;
  }
}
