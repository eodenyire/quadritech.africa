/**
 * QCC Audit Logging Middleware
 * 
 * Records all administrative actions to immutable audit log for:
 * - Compliance and regulatory requirements
 * - Incident investigation and forensics
 * - Security monitoring and alerting
 * - Export to SIEM systems
 */

import { getDb } from "../db";
import { auditEvents } from "../../drizzle/schema";
import type { InsertAuditEvent } from "../../drizzle/schema";
import type { QccIdentity } from "./qcc.context";

export type AuditLogInput = {
  identity: QccIdentity;
  resourceType: string;
  resourceId: string;
  action: string;
  status: "success" | "failed";
  beforeState?: Record<string, unknown>;
  afterState?: Record<string, unknown>;
  reason?: string;
};

/**
 * Log an audit event (fire-and-forget)
 */
export async function logAuditEvent(input: AuditLogInput): Promise<void> {
  try {
    const db = await getDb();
    if (!db) {
      console.warn("[Audit] Database not available");
      return;
    }

    const event: InsertAuditEvent = {
      actorId: input.identity.userId,
      resourceType: input.resourceType,
      resourceId: input.resourceId,
      action: input.action,
      status: input.status,
      beforeState: input.beforeState || null,
      afterState: input.afterState || null,
      reason: input.reason || null,
      sourceIp: input.identity.sourceIp,
      userAgent: input.identity.userAgent,
      correlationId: input.identity.correlationId,
    };

    await db.insert(auditEvents).values(event);
  } catch (error) {
    console.error("[Audit] Failed to log event:", error);
  }
}

/**
 * Audit log helper for successful operations
 */
export async function auditSuccess(
  identity: QccIdentity,
  resourceType: string,
  resourceId: string,
  action: string,
  beforeState?: Record<string, unknown>,
  afterState?: Record<string, unknown>,
  reason?: string
): Promise<void> {
  return logAuditEvent({
    identity,
    resourceType,
    resourceId,
    action,
    status: "success",
    beforeState,
    afterState,
    reason,
  });
}

/**
 * Audit log helper for failed operations
 */
export async function auditFailure(
  identity: QccIdentity,
  resourceType: string,
  resourceId: string,
  action: string,
  error: unknown,
  reason?: string
): Promise<void> {
  return logAuditEvent({
    identity,
    resourceType,
    resourceId,
    action,
    status: "failed",
    afterState: {
      error: error instanceof Error ? error.message : String(error),
    },
    reason,
  });
}
