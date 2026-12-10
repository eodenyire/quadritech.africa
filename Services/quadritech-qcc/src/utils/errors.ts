import { TRPCError } from "@trpc/server";

export class QCCError extends Error {
  constructor(
    public code: string,
    message: string,
    public statusCode: number = 500
  ) {
    super(message);
    this.name = "QCCError";
  }
}

// Convert QCCError to TRPCError
export function toTRPCError(error: unknown): TRPCError {
  if (error instanceof QCCError) {
    const codeMap: Record<string, any> = {
      "AUTH_FAILED": "UNAUTHORIZED",
      "AUTH_REQUIRED": "UNAUTHORIZED",
      "INVALID_TOKEN": "UNAUTHORIZED",
      "TENANT_NOT_FOUND": "NOT_FOUND",
      "PRODUCT_NOT_FOUND": "NOT_FOUND",
      "SUBSCRIPTION_NOT_FOUND": "NOT_FOUND",
      "PERMISSION_DENIED": "FORBIDDEN",
      "INVALID_INPUT": "BAD_REQUEST",
      "CONFLICT": "CONFLICT",
      "INTERNAL_ERROR": "INTERNAL_SERVER_ERROR",
    };

    return new TRPCError({
      code: codeMap[error.code] || "INTERNAL_SERVER_ERROR",
      message: error.message,
      cause: error,
    });
  }

  if (error instanceof TRPCError) {
    return error;
  }

  return new TRPCError({
    code: "INTERNAL_SERVER_ERROR",
    message:
      error instanceof Error ? error.message : "An unexpected error occurred",
    cause: error,
  });
}

// Common errors
export const errors = {
  AUTH_REQUIRED: () =>
    new QCCError("AUTH_REQUIRED", "Authentication required", 401),
  AUTH_FAILED: (reason = "Invalid credentials") =>
    new QCCError("AUTH_FAILED", reason, 401),
  INVALID_TOKEN: (reason = "Invalid or expired token") =>
    new QCCError("INVALID_TOKEN", reason, 401),
  TENANT_NOT_FOUND: (id: string) =>
    new QCCError("TENANT_NOT_FOUND", `Tenant not found: ${id}`, 404),
  PRODUCT_NOT_FOUND: (id: string) =>
    new QCCError("PRODUCT_NOT_FOUND", `Product not found: ${id}`, 404),
  SUBSCRIPTION_NOT_FOUND: (id: string) =>
    new QCCError("SUBSCRIPTION_NOT_FOUND", `Subscription not found: ${id}`, 404),
  PERMISSION_DENIED: (resource: string) =>
    new QCCError(
      "PERMISSION_DENIED",
      `Permission denied for resource: ${resource}`,
      403
    ),
  INVALID_INPUT: (reason: string) =>
    new QCCError("INVALID_INPUT", reason, 400),
  CONFLICT: (reason: string) =>
    new QCCError("CONFLICT", reason, 409),
  INTERNAL_ERROR: (reason: string) =>
    new QCCError("INTERNAL_ERROR", reason, 500),
};
