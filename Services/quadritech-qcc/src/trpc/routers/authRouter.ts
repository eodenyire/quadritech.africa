/**
 * Auth Router
 * tRPC procedures for authentication (login, logout, get current user)
 */

import { z } from "zod";
import { TRPCError } from "@trpc/server";
import { publicProcedure, protectedProcedure, router } from "../init";
import {
  validateDemoCredentials,
  demoUserToAuthUser,
} from "../../services/demoAccounts";
import { generateToken, verifyJWTToken } from "../../services/jwtService";
import { logLogin, logLogout } from "../../services/auditService";

/**
 * Auth Router
 */
export const authRouter = router({
  /**
   * Login with email and password
   * Returns JWT token and user info
   */
  login: publicProcedure
    .input(
      z.object({
        email: z.string().email("Invalid email format"),
        password: z.string().min(1, "Password required"),
      })
    )
    .mutation(async ({ input, ctx }) => {
      try {
        // Validate demo account credentials
        const user = await validateDemoCredentials(input.email, input.password);

        if (!user) {
          // Log failed login attempt
          await logLogin(input.email, {
            status: "failure",
            error: "Invalid credentials",
            ip_address: ctx.req?.ip,
            user_agent: ctx.req?.get("user-agent"),
            correlation_id: ctx.correlationId,
          });

          throw new TRPCError({
            code: "UNAUTHORIZED",
            message: "Invalid email or password",
          });
        }

        // Generate JWT token
        const { token, expiresIn } = await generateToken({
          sub: user.id,
          email: user.email,
          firstName: user.firstName,
          lastName: user.lastName,
          role: user.role,
          permissions: user.permissions,
        });

        // Log successful login
        await logLogin(user.id, {
          status: "success",
          ip_address: ctx.req?.ip,
          user_agent: ctx.req?.get("user-agent"),
          correlation_id: ctx.correlationId,
        });

        return {
          token,
          user: {
            id: user.id,
            email: user.email,
            firstName: user.firstName,
            lastName: user.lastName,
            role: user.role,
            permissions: user.permissions,
          },
          expiresIn,
        };
      } catch (error) {
        if (error instanceof TRPCError) {
          throw error;
        }

        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message: "Login failed",
        });
      }
    }),

  /**
   * Get current authenticated user
   * Requires valid JWT token
   */
  me: protectedProcedure.query(async ({ ctx }) => {
    if (!ctx.user) {
      throw new TRPCError({
        code: "UNAUTHORIZED",
        message: "Not authenticated",
      });
    }

    return {
      id: ctx.user.id,
      email: ctx.user.email,
      name: ctx.user.name,
      roles: ctx.user.roles,
      tenant_id: ctx.user.tenant_id,
    };
  }),

  /**
   * Logout (invalidate session on client side)
   * Requires valid JWT token
   */
  logout: protectedProcedure.mutation(async ({ ctx }) => {
    if (!ctx.user) {
      throw new TRPCError({
        code: "UNAUTHORIZED",
        message: "Not authenticated",
      });
    }

    // Log logout event
    await logLogout(ctx.user.id, {
      ip_address: ctx.req?.ip,
      user_agent: ctx.req?.get("user-agent"),
      correlation_id: ctx.correlationId,
    });

    return {
      success: true,
      message: "Logged out successfully",
    };
  }),

  /**
   * Validate token and get user info
   * Public endpoint for client-side token validation
   */
  validateToken: publicProcedure
    .input(
      z.object({
        token: z.string(),
      })
    )
    .query(async ({ input }) => {
      const payload = await verifyJWTToken(input.token);

      if (!payload) {
        return {
          valid: false,
          user: null,
        };
      }

      return {
        valid: true,
        user: {
          id: payload.sub,
          email: payload.email,
          firstName: payload.firstName,
          lastName: payload.lastName,
          role: payload.role,
          permissions: payload.permissions,
        },
      };
    }),

  /**
   * Refresh token (placeholder for Phase 2)
   * Not implemented in Phase 1
   */
  refreshToken: publicProcedure
    .input(
      z.object({
        refreshToken: z.string(),
      })
    )
    .mutation(async () => {
      throw new TRPCError({
        code: "NOT_IMPLEMENTED",
        message: "Token refresh not available in Phase 1",
      });
    }),
});
