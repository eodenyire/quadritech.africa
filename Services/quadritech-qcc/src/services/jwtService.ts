/**
 * JWT Token Service
 * Handles token generation and validation for QCC authentication
 */

import { SignJWT, jwtVerify } from "jose";

export interface TokenPayload {
  sub: string; // User ID
  email: string;
  firstName: string;
  lastName: string;
  role: string;
  permissions: string[];
  iat?: number;
  exp?: number;
}

export interface QCCToken {
  token: string;
  expiresIn: number; // seconds
}

const JWT_SECRET = new TextEncoder().encode(
  process.env.JWT_SECRET || "dev-secret-key-change-in-production"
);

const JWT_EXPIRY = "8h"; // 8 hours for demo accounts

/**
 * Generate JWT token for QCC authentication
 */
export async function generateToken(payload: TokenPayload): Promise<QCCToken> {
  try {
    const token = await new SignJWT(payload)
      .setProtectedHeader({ alg: "HS256" })
      .setIssuedAt()
      .setExpirationTime(JWT_EXPIRY)
      .setIssuer("quadritech-command-center")
      .setAudience("quadritech-services")
      .sign(JWT_SECRET);

    // Calculate expiry in seconds (8 hours = 28800 seconds)
    const expiresIn = 8 * 60 * 60;

    return {
      token,
      expiresIn,
    };
  } catch (error) {
    throw new Error(
      `Failed to generate token: ${error instanceof Error ? error.message : "Unknown error"}`
    );
  }
}

/**
 * Verify and decode JWT token
 */
export async function verifyJWTToken(
  token: string
): Promise<TokenPayload | null> {
  try {
    if (!token) {
      return null;
    }

    const { payload } = await jwtVerify(token, JWT_SECRET);

    return {
      sub: payload.sub as string,
      email: payload.email as string,
      firstName: payload.firstName as string,
      lastName: payload.lastName as string,
      role: payload.role as string,
      permissions: payload.permissions as string[],
      iat: payload.iat as number | undefined,
      exp: payload.exp as number | undefined,
    };
  } catch (error) {
    console.error("Token verification failed:", error);
    return null;
  }
}

/**
 * Decode token without verification (for debugging/inspection only)
 * Never use this for security-critical operations
 */
export function decodeToken(token: string): TokenPayload | null {
  try {
    const parts = token.split(".");
    if (parts.length !== 3) {
      return null;
    }

    const payload = Buffer.from(parts[1], "base64").toString("utf-8");
    return JSON.parse(payload);
  } catch (error) {
    return null;
  }
}

/**
 * Check if token is expired
 */
export function isTokenExpired(payload: TokenPayload): boolean {
  if (!payload.exp) {
    return false;
  }

  const now = Math.floor(Date.now() / 1000);
  return payload.exp <= now;
}

/**
 * Get time until token expiry in seconds
 */
export function getTokenTimeToLive(payload: TokenPayload): number {
  if (!payload.exp) {
    return 0;
  }

  const now = Math.floor(Date.now() / 1000);
  return Math.max(0, payload.exp - now);
}
