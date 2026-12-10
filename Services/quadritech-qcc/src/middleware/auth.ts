import { Request, Response, NextFunction } from "express";
import { extractToken, verifyToken, QCCUser } from "../utils/auth";
import { errors } from "../utils/errors";

declare global {
  namespace Express {
    interface Request {
      user?: QCCUser;
      correlationId?: string;
    }
  }
}

/**
 * Middleware to extract and verify JWT token
 */
export function authMiddleware(
  req: Request,
  res: Response,
  next: NextFunction
) {
  // Generate correlation ID for tracing
  req.correlationId =
    (req.headers["x-correlation-id"] as string) || generateCorrelationId();

  // Skip auth for health checks and public endpoints
  if (req.path === "/health" || req.path === "/api/public") {
    return next();
  }

  try {
    const token = extractToken(req.headers.authorization);
    const user = verifyToken(token);
    req.user = user;
    next();
  } catch (error) {
    const qccError =
      error instanceof Error && "code" in error
        ? error
        : errors.AUTH_REQUIRED();

    res.status(401).json({
      error: (qccError as any).code || "UNAUTHORIZED",
      message: qccError.message,
      correlationId: req.correlationId,
    });
  }
}

/**
 * Middleware to require authentication
 */
export function requireAuth(
  req: Request,
  res: Response,
  next: NextFunction
) {
  if (!req.user) {
    return res.status(401).json({
      error: "UNAUTHORIZED",
      message: "Authentication required",
      correlationId: req.correlationId,
    });
  }
  next();
}

/**
 * Middleware to require specific role
 */
export function requireRole(role: string) {
  return (req: Request, res: Response, next: NextFunction) => {
    if (!req.user) {
      return res.status(401).json({
        error: "UNAUTHORIZED",
        message: "Authentication required",
        correlationId: req.correlationId,
      });
    }

    if (!req.user.roles.includes(role) && !req.user.roles.includes("admin")) {
      return res.status(403).json({
        error: "FORBIDDEN",
        message: `Required role: ${role}`,
        correlationId: req.correlationId,
      });
    }

    next();
  };
}

/**
 * Middleware for CORS
 */
export function corsMiddleware(
  req: Request,
  res: Response,
  next: NextFunction
) {
  const allowedOrigins = (
    process.env.ALLOWED_ORIGINS || "http://localhost:3000"
  ).split(",");

  const origin = req.headers.origin;
  if (origin && allowedOrigins.includes(origin)) {
    res.header("Access-Control-Allow-Origin", origin);
  }

  res.header("Access-Control-Allow-Methods", "GET,PUT,POST,DELETE,OPTIONS");
  res.header("Access-Control-Allow-Headers", "Content-Type,Authorization");
  res.header("Access-Control-Allow-Credentials", "true");

  if (req.method === "OPTIONS") {
    return res.sendStatus(200);
  }

  next();
}

/**
 * Error handling middleware
 */
export function errorMiddleware(
  err: any,
  req: Request,
  res: Response,
  next: NextFunction
) {
  console.error("[Error]", {
    message: err.message,
    code: err.code,
    path: req.path,
    method: req.method,
    correlationId: req.correlationId,
    stack: err.stack,
  });

  const statusCode = err.statusCode || 500;
  const errorCode = err.code || "INTERNAL_SERVER_ERROR";

  res.status(statusCode).json({
    error: errorCode,
    message: err.message || "An unexpected error occurred",
    correlationId: req.correlationId,
  });
}

/**
 * Request logging middleware
 */
export function loggingMiddleware(
  req: Request,
  res: Response,
  next: NextFunction
) {
  const start = Date.now();

  res.on("finish", () => {
    const duration = Date.now() - start;
    console.log({
      level: "info",
      method: req.method,
      path: req.path,
      status: res.statusCode,
      duration: `${duration}ms`,
      correlationId: req.correlationId,
      userId: req.user?.id,
    });
  });

  next();
}

function generateCorrelationId(): string {
  return Math.random().toString(36).substring(2, 11);
}
