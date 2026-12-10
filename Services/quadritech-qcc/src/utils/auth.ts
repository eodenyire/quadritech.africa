import { jwtVerify } from "jose";
import { errors } from "./errors";

const JWT_SECRET = new TextEncoder().encode(
  process.env.JWT_SECRET || "dev-secret-key-change-in-production"
);

export interface QCCUser {
  id: string;
  email: string;
  name: string;
  roles: string[];
  tenant_id?: string;
  iat?: number;
  exp?: number;
}

/**
 * Verify a JWT token from QI service
 * QCC relies on QI for staff authentication
 */
export async function verifyToken(token: string): Promise<QCCUser> {
  try {
    if (!token) {
      throw errors.AUTH_REQUIRED();
    }

    const { payload } = await jwtVerify(token, JWT_SECRET);

    const user: QCCUser = {
      id: payload.sub as string,
      email: payload.email as string,
      name: payload.name as string,
      roles: (payload.roles as string[]) || [],
      tenant_id: payload.tenant_id as string | undefined,
      iat: payload.iat,
      exp: payload.exp,
    };

    if (!user.id || !user.email) {
      throw errors.INVALID_TOKEN("Missing required claims");
    }

    return user;
  } catch (error) {
    if (error instanceof Error && error.message.includes("signature")) {
      throw errors.INVALID_TOKEN("Token signature invalid");
    }
    if (error instanceof Error && error.message.includes("expired")) {
      throw errors.INVALID_TOKEN("Token expired");
    }
    if (
      error &&
      typeof error === "object" &&
      "code" in error &&
      error.code === "AUTH_REQUIRED"
    ) {
      throw error;
    }
    throw errors.INVALID_TOKEN();
  }
}

/**
 * Extract token from Authorization header
 */
export function extractToken(authHeader?: string): string {
  if (!authHeader) {
    throw errors.AUTH_REQUIRED();
  }

  const parts = authHeader.split(" ");
  if (parts.length !== 2 || parts[0].toLowerCase() !== "bearer") {
    throw errors.INVALID_TOKEN("Invalid authorization header format");
  }

  return parts[1];
}

/**
 * Check if user has required role
 */
export function hasRole(user: QCCUser, requiredRole: string): boolean {
  return user.roles.includes(requiredRole) || user.roles.includes("admin");
}

/**
 * Check if user has any of required roles
 */
export function hasAnyRole(user: QCCUser, requiredRoles: string[]): boolean {
  if (user.roles.includes("admin")) return true;
  return requiredRoles.some((role) => user.roles.includes(role));
}

/**
 * Require specific role, throw if missing
 */
export function requireRole(user: QCCUser, requiredRole: string): void {
  if (!hasRole(user, requiredRole)) {
    throw errors.PERMISSION_DENIED(`role: ${requiredRole}`);
  }
}

/**
 * Require any of specified roles
 */
export function requireAnyRole(user: QCCUser, requiredRoles: string[]): void {
  if (!hasAnyRole(user, requiredRoles)) {
    throw errors.PERMISSION_DENIED(`roles: ${requiredRoles.join(" or ")}`);
  }
}
