import { getDb, schema } from "@/db";
import { extractIpAddress, extractUserAgent, maskSensitiveData } from "@/utils";
import { config } from "@/config";

export interface AuditLogOptions {
  userId?: number;
  integrationId?: number;
  oauthClientId?: number;
  action: string;
  resourceType: string;
  resourceId: string;
  details?: Record<string, unknown>;
  changesBefore?: Record<string, unknown>;
  changesAfter?: Record<string, unknown>;
  ipAddress?: string;
  userAgent?: string;
  status?: "success" | "failure";
  errorMessage?: string;
}

/**
 * Log audit event to database
 */
export async function logAuditEvent(options: AuditLogOptions): Promise<void> {
  if (!config.audit.enabled) return;

  try {
    const db = await getDb();
    if (!db) return;

    await db.insert(schema.auditLog).values({
      userId: options.userId,
      integrationId: options.integrationId,
      oauthClientId: options.oauthClientId,
      action: options.action,
      resourceType: options.resourceType,
      resourceId: options.resourceId,
      details: options.details ? maskSensitiveData(options.details) : undefined,
      changesBefore: options.changesBefore ? maskSensitiveData(options.changesBefore) : undefined,
      changesAfter: options.changesAfter ? maskSensitiveData(options.changesAfter) : undefined,
      ipAddress: options.ipAddress,
      userAgent: options.userAgent,
      status: options.status || "success",
      errorMessage: options.errorMessage,
    });
  } catch (error) {
    console.error("Failed to log audit event:", error);
  }
}

/**
 * Express middleware for audit logging
 */
export function auditMiddleware(req: any, res: any, next: Function) {
  const startTime = Date.now();
  const ipAddress = extractIpAddress(req);
  const userAgent = extractUserAgent(req);

  // Attach to request for later use
  req.auditData = {
    ipAddress,
    userAgent,
    startTime,
  };

  res.on("finish", async () => {
    try {
      const duration = Date.now() - startTime;

      // Log certain routes automatically
      if (shouldLogRoute(req.path, req.method)) {
        await logAuditEvent({
          action: req.method,
          resourceType: extractResourceType(req.path),
          resourceId: extractResourceId(req.path),
          details: {
            path: req.path,
            method: req.method,
            statusCode: res.statusCode,
            duration,
          },
          ipAddress,
          userAgent,
          status: res.statusCode >= 400 ? "failure" : "success",
        });
      }
    } catch (error) {
      console.error("Error in audit middleware:", error);
    }
  });

  next();
}

/**
 * Determine if a route should be logged
 */
function shouldLogRoute(path: string, method: string): boolean {
  // Skip health checks and static files
  if (path === "/health" || path.startsWith("/.")) {
    return false;
  }

  // Log mutation operations
  return ["POST", "PUT", "DELETE", "PATCH"].includes(method);
}

/**
 * Extract resource type from path
 */
function extractResourceType(path: string): string {
  const parts = path.split("/").filter(Boolean);
  return parts[parts.length - 2] || "unknown";
}

/**
 * Extract resource ID from path
 */
function extractResourceId(path: string): string {
  const parts = path.split("/").filter(Boolean);
  return parts[parts.length - 1] || "unknown";
}

/**
 * Log gateway event
 */
export async function logGatewayEvent(
  level: "debug" | "info" | "warn" | "error",
  message: string,
  options?: {
    integrationId?: number;
    oauthClientId?: number;
    context?: Record<string, unknown>;
    stackTrace?: string;
  }
): Promise<void> {
  try {
    const db = await getDb();
    if (!db) return;

    await db.insert(schema.gatewayLogs).values({
      level,
      message,
      integrationId: options?.integrationId,
      oauthClientId: options?.oauthClientId,
      context: options?.context ? maskSensitiveData(options.context) : undefined,
      stackTrace: options?.stackTrace,
    });
  } catch (error) {
    console.error("Failed to log gateway event:", error);
  }
}

/**
 * Clean up old audit logs
 */
export async function cleanupOldAuditLogs(): Promise<void> {
  try {
    const db = await getDb();
    if (!db) return;

    const cutoffDate = new Date();
    cutoffDate.setDate(cutoffDate.getDate() - config.audit.retentionDays);

    // This would need raw SQL or drizzle delete with where clause
    // For now, we'll log that cleanup should happen
    console.log(`Audit log cleanup would delete entries older than ${cutoffDate.toISOString()}`);
  } catch (error) {
    console.error("Failed to cleanup audit logs:", error);
  }
}
