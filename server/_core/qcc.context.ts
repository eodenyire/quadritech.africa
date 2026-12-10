/**
 * Quadritech Command Center (QCC) Authentication Context
 * 
 * QCC uses separate authentication from the website (Manus OAuth).
 * QCC auth is backed by Quadritech Identity (OIDC) and provides:
 * - QCC identity (separate from website identity)
 * - RBAC roles and permissions
 * - Audit context (IP, user agent, correlation ID)
 * 
 * Note: Quadritech Identity integration is pending QI service availability.
 * Until then, this module stubs out OIDC calls and validates against existing Manus user.
 */

import { Request } from "express";
import { jwtVerify } from "jose";
import { getDb } from "../db";
import { eq } from "drizzle-orm";
import { qccUserRoles, qccRoles, users } from "../../drizzle/schema";
import type { User, QccRole } from "../../drizzle/schema";

export type QccIdentity = {
  userId: number;
  user: User;
  roles: QccRole[];
  permissions: Set<string>;
  correlationId: string;
  sourceIp: string;
  userAgent: string;
};

/**
 * Extract Quadritech Identity OIDC token from Authorization header or cookies
 * TODO: Once Quadritech Identity service is available, implement real OIDC validation
 */
export async function extractQccIdentity(req: Request): Promise<QccIdentity | null> {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader?.startsWith("Bearer ")) {
      return null;
    }

    const token = authHeader.slice(7);
    
    // Placeholder: For now, extract OIDC claims when QI is available.
    // In production, this will validate token signature against Quadritech Identity JWKS.
    const claims = await decodeQccToken(token);
    if (!claims) {
      return null;
    }

    const db = await getDb();
    if (!db) {
      console.warn("[QCC Auth] Database not available");
      return null;
    }

    // Load user and their QCC roles
    const user = await db
      .select()
      .from(users)
      .where(eq(users.openId, claims.sub))
      .limit(1);

    if (!user || user.length === 0) {
      console.warn(`[QCC Auth] User not found for OIDC sub: ${claims.sub}`);
      return null;
    }

    const userRecord = user[0];

    // Load user's QCC roles
    const userRoleAssignments = await db
      .select({
        role: qccRoles,
      })
      .from(qccUserRoles)
      .innerJoin(qccRoles, eq(qccUserRoles.roleId, qccRoles.id))
      .where(eq(qccUserRoles.userId, userRecord.id));

    const roles = userRoleAssignments.map((r) => r.role);
    const permissions = new Set<string>();

    // Flatten permissions from all assigned roles
    roles.forEach((role) => {
      role.permissions.forEach((perm) => permissions.add(perm));
    });

    const correlationId = req.headers["x-correlation-id"] as string || generateCorrelationId();

    return {
      userId: userRecord.id,
      user: userRecord,
      roles,
      permissions,
      correlationId,
      sourceIp: extractSourceIp(req),
      userAgent: req.headers["user-agent"] || "",
    };
  } catch (error) {
    console.warn("[QCC Auth] Failed to extract QCC identity:", error);
    return null;
  }
}

/**
 * Decode QCC OIDC token (stub for now, real validation when QI ready)
 * TODO: Replace with real OIDC token validation against Quadritech Identity JWKS
 */
async function decodeQccToken(token: string): Promise<{ sub: string } | null> {
  try {
    // Placeholder: When Quadritech Identity is ready, implement real JWT verification:
    // const secret = new TextEncoder().encode(process.env.QI_JWT_SECRET!);
    // const verified = await jwtVerify(token, secret);
    // return verified.payload as { sub: string; ... };

    // For now, return null to indicate QI is not yet available
    console.warn("[QCC Auth] OIDC token validation not yet implemented (awaiting QI service)");
    return null;
  } catch (error) {
    console.warn("[QCC Auth] Failed to decode token:", error);
    return null;
  }
}

/**
 * Extract source IP from request, respecting X-Forwarded-For header
 */
function extractSourceIp(req: Request): string {
  const forwarded = req.headers["x-forwarded-for"];
  if (typeof forwarded === "string") {
    return forwarded.split(",")[0].trim();
  }
  return req.socket.remoteAddress || "unknown";
}

/**
 * Generate a unique correlation ID for request tracing
 */
function generateCorrelationId(): string {
  return `qcc-${Date.now()}-${Math.random().toString(36).slice(2, 11)}`;
}

/**
 * Check if identity has a specific permission
 */
export function hasPermission(identity: QccIdentity, permission: string): boolean {
  return identity.permissions.has(permission) || identity.permissions.has("can:manage:all");
}

/**
 * Require permission, throw error if missing
 */
export function requirePermission(
  identity: QccIdentity,
  permission: string,
  action?: string
): void {
  if (!hasPermission(identity, permission)) {
    throw new Error(
      `Insufficient permissions. Required: ${permission}${action ? ` to ${action}` : ""}`
    );
  }
}
