import { randomBytes } from "crypto";
import jwt from "jsonwebtoken";
import { v4 as uuidv4 } from "uuid";
import { config } from "@/config";

/**
 * Generate a secure API key
 */
export function generateApiKey(): string {
  return randomBytes(config.auth.apiKeyLength).toString("hex");
}

/**
 * Generate OAuth client ID
 */
export function generateClientId(): string {
  return `client_${uuidv4()}`;
}

/**
 * Generate OAuth client secret
 */
export function generateClientSecret(): string {
  return randomBytes(32).toString("hex");
}

/**
 * Generate webhook secret
 */
export function generateWebhookSecret(): string {
  return randomBytes(32).toString("hex");
}

/**
 * Create JWT token
 */
export function createJWTToken(
  payload: Record<string, unknown>,
  expiresIn: string = config.auth.jwtExpiry
): string {
  return jwt.sign(payload, config.auth.jwtSecret, { expiresIn });
}

/**
 * Create OAuth token
 */
export function createOAuthToken(
  payload: Record<string, unknown>,
  expiresIn: number = config.oauth.tokenExpiry
): { accessToken: string; expiresAt: Date } {
  const token = jwt.sign(payload, config.oauth.jwtSecret, { expiresIn: `${expiresIn}s` });
  const expiresAt = new Date(Date.now() + expiresIn * 1000);

  return { accessToken: token, expiresAt };
}

/**
 * Verify JWT token
 */
export function verifyJWTToken(token: string): Record<string, unknown> | null {
  try {
    return jwt.verify(token, config.auth.jwtSecret) as Record<string, unknown>;
  } catch (error) {
    return null;
  }
}

/**
 * Verify OAuth token
 */
export function verifyOAuthToken(token: string): Record<string, unknown> | null {
  try {
    return jwt.verify(token, config.oauth.jwtSecret) as Record<string, unknown>;
  } catch (error) {
    return null;
  }
}

/**
 * Calculate HMAC signature for webhook
 */
export function calculateWebhookSignature(payload: string, secret: string): string {
  const crypto = require("crypto");
  return crypto.createHmac("sha256", secret).update(payload).digest("hex");
}

/**
 * Format response with metadata
 */
export function formatResponse<T>(
  data: T,
  meta?: { count?: number; limit?: number; offset?: number; total?: number }
): {
  data: T;
  meta?: typeof meta;
  timestamp: string;
} {
  return {
    data,
    ...(meta && { meta }),
    timestamp: new Date().toISOString(),
  };
}

/**
 * Format error response
 */
export function formatErrorResponse(
  code: string,
  message: string,
  details?: Record<string, unknown>
): {
  error: { code: string; message: string; details?: Record<string, unknown> };
  timestamp: string;
} {
  return {
    error: {
      code,
      message,
      ...(details && { details }),
    },
    timestamp: new Date().toISOString(),
  };
}

/**
 * Calculate rate limit window
 */
export function calculateRateLimitWindow(
  now: Date,
  windowSize: number
): { start: Date; end: Date; remainingMs: number } {
  const start = new Date(Math.floor(now.getTime() / windowSize) * windowSize);
  const end = new Date(start.getTime() + windowSize);
  const remainingMs = end.getTime() - now.getTime();

  return { start, end, remainingMs };
}

/**
 * Parse pagination parameters
 */
export function parsePagination(limit?: number, offset?: number): { limit: number; offset: number } {
  const DEFAULT_LIMIT = 50;
  const MAX_LIMIT = 1000;

  const finalLimit = Math.min(limit ? Math.abs(limit) : DEFAULT_LIMIT, MAX_LIMIT);
  const finalOffset = offset ? Math.max(offset, 0) : 0;

  return { limit: finalLimit, offset: finalOffset };
}

/**
 * Extract IP address from request
 */
export function extractIpAddress(req: any): string | undefined {
  return (
    req.headers["x-forwarded-for"]?.split(",")[0] ||
    req.socket?.remoteAddress ||
    req.connection?.remoteAddress
  );
}

/**
 * Extract user agent from request
 */
export function extractUserAgent(req: any): string | undefined {
  return req.headers["user-agent"];
}

/**
 * Wait for specified milliseconds
 */
export function delay(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/**
 * Retry function with exponential backoff
 */
export async function retryWithBackoff<T>(
  fn: () => Promise<T>,
  maxAttempts: number = 3,
  baseDelay: number = 1000
): Promise<T> {
  let lastError: Error | undefined;

  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      return await fn();
    } catch (error) {
      lastError = error instanceof Error ? error : new Error(String(error));

      if (attempt < maxAttempts) {
        const delayMs = baseDelay * Math.pow(2, attempt - 1);
        await delay(delayMs);
      }
    }
  }

  throw lastError || new Error("Max retries exceeded");
}

/**
 * Mask sensitive data
 */
export function maskSensitiveData(obj: Record<string, unknown>): Record<string, unknown> {
  const sensitiveKeys = ["password", "secret", "token", "apiKey", "apiSecret", "clientSecret", "credential"];
  const result = { ...obj };

  for (const key of Object.keys(result)) {
    if (sensitiveKeys.some((sensitive) => key.toLowerCase().includes(sensitive.toLowerCase()))) {
      result[key] = "***MASKED***";
    }
  }

  return result;
}

/**
 * Validate URL
 */
export function isValidUrl(url: string): boolean {
  try {
    new URL(url);
    return true;
  } catch {
    return false;
  }
}

/**
 * Generate pagination metadata
 */
export function generatePaginationMeta(limit: number, offset: number, total: number) {
  return {
    limit,
    offset,
    total,
    hasMore: offset + limit < total,
    pageCount: Math.ceil(total / limit),
    currentPage: Math.floor(offset / limit) + 1,
  };
}
