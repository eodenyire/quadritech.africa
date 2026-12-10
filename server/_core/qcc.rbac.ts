/**
 * QCC RBAC Middleware
 * 
 * Provides permission checking utilities for tRPC procedures.
 * Integrates with QCC identity and audit logging.
 */

import { TRPCError } from "@trpc/server";
import type { QccIdentity } from "./qcc.context";
import { auditFailure } from "./qcc.audit";

/**
 * Permission strings follow a pattern: "can:{action}:{resource}"
 * Examples:
 *   - can:manage:all (superuser)
 *   - can:manage:products
 *   - can:view:audit
 *   - can:manage:users
 *   - can:manage:tenants
 *   - can:manage:subscriptions
 */

/**
 * Require specific permission, throw if missing
 */
export function requirePermission(
  identity: QccIdentity | null,
  permission: string,
  resourceId?: string,
  action?: string
): void {
  if (!identity) {
    throw new TRPCError({
      code: "UNAUTHORIZED",
      message: "Authentication required for QCC access",
    });
  }

  if (!hasPermission(identity, permission)) {
    // Audit the unauthorized attempt
    auditFailure(
      identity,
      permission.split(":")[2] || "unknown",
      resourceId || "unknown",
      action || "access",
      new Error("Insufficient permissions")
    ).catch(() => {}); // Silently fail audit

    throw new TRPCError({
      code: "FORBIDDEN",
      message: `Insufficient permissions. Required: ${permission}`,
    });
  }
}

/**
 * Check if identity has permission
 */
export function hasPermission(identity: QccIdentity, permission: string): boolean {
  if (!identity) return false;
  
  // Superuser permission
  if (identity.permissions.has("can:manage:all")) return true;
  
  // Exact permission match
  if (identity.permissions.has(permission)) return true;
  
  // Wildcard check: can:manage:* grants can:view:*
  const [action, resource] = permission.split(":").slice(1);
  if (action === "view" && identity.permissions.has(`can:manage:${resource}`)) {
    return true;
  }
  
  return false;
}

/**
 * Create a permission guard for tRPC procedures
 */
export function createPermissionGuard(permission: string, action?: string) {
  return (identity: QccIdentity | null, resourceId?: string) => {
    requirePermission(identity, permission, resourceId, action);
  };
}

/**
 * Middleware to inject permission guards into tRPC context
 */
export type RbacContext = {
  require: (permission: string, resourceId?: string, action?: string) => void;
  can: (permission: string) => boolean;
};

export function createRbacContext(identity: QccIdentity | null): RbacContext {
  return {
    require: (permission: string, resourceId?: string, action?: string) => {
      requirePermission(identity, permission, resourceId, action);
    },
    can: (permission: string) => {
      return hasPermission(identity, permission);
    },
  };
}
