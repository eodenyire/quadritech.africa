/**
 * QCC Admin Router
 * 
 * Manages QCC users, roles, and permissions.
 * Requires "can:manage:users" permission.
 */

import { TRPCError } from "@trpc/server";
import { z } from "zod";
import { eq } from "drizzle-orm";
import { getDb } from "../db";
import { qccRoles, qccUserRoles, users } from "../../drizzle/schema";
import { router, publicProcedure } from "../_core/trpc";

export const adminRouter = router({
  /**
   * List all QCC roles
   * TODO: Require "can:manage:users" permission when QCC auth ready
   */
  roles: publicProcedure.query(async ({ ctx }) => {
    // TODO: When QCC auth ready, check "can:manage:users" permission
    if (!ctx.user || ctx.user.role !== "admin") {
      throw new TRPCError({
        code: "FORBIDDEN",
        message: "Only admins can list QCC roles",
      });
    }

    const db = await getDb();
    if (!db) {
      throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "Database unavailable" });
    }

    try {
      const roles = await db.select().from(qccRoles);
      return roles;
    } catch (error) {
      throw new TRPCError({
        code: "INTERNAL_SERVER_ERROR",
        message: error instanceof Error ? error.message : "Failed to list roles",
      });
    }
  }),

  /**
   * Get user's QCC roles and permissions
   */
  userRoles: publicProcedure
    .input(z.object({ userId: z.number() }))
    .query(async ({ input, ctx }) => {
      if (!ctx.user || ctx.user.role !== "admin") {
        throw new TRPCError({
          code: "FORBIDDEN",
          message: "Only admins can view user roles",
        });
      }

      const db = await getDb();
      if (!db) {
        throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "Database unavailable" });
      }

      try {
        // Get user's roles
        const userRoles = await db
          .select({
            id: qccRoles.id,
            name: qccRoles.name,
            description: qccRoles.description,
            permissions: qccRoles.permissions,
            grantedAt: qccUserRoles.grantedAt,
            grantedBy: qccUserRoles.grantedBy,
          })
          .from(qccUserRoles)
          .innerJoin(qccRoles, eq(qccUserRoles.roleId, qccRoles.id))
          .where(eq(qccUserRoles.userId, input.userId));

        // Flatten permissions
        const allPermissions = new Set<string>();
        userRoles.forEach((ur) => {
          ur.permissions.forEach((perm) => allPermissions.add(perm));
        });

        return {
          userId: input.userId,
          roles: userRoles,
          permissions: Array.from(allPermissions),
        };
      } catch (error) {
        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message: error instanceof Error ? error.message : "Failed to fetch user roles",
        });
      }
    }),

  /**
   * Grant role to user
   */
  grantRole: publicProcedure
    .input(
      z.object({
        userId: z.number(),
        roleId: z.number(),
      })
    )
    .mutation(async ({ input, ctx }) => {
      if (!ctx.user || ctx.user.role !== "admin") {
        throw new TRPCError({
          code: "FORBIDDEN",
          message: "Only admins can grant roles",
        });
      }

      const db = await getDb();
      if (!db) {
        throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "Database unavailable" });
      }

      try {
        // Verify user exists
        const user = await db
          .select()
          .from(users)
          .where(eq(users.id, input.userId))
          .limit(1);

        if (!user || user.length === 0) {
          throw new TRPCError({ code: "NOT_FOUND", message: "User not found" });
        }

        // Verify role exists
        const role = await db
          .select()
          .from(qccRoles)
          .where(eq(qccRoles.id, input.roleId))
          .limit(1);

        if (!role || role.length === 0) {
          throw new TRPCError({ code: "NOT_FOUND", message: "Role not found" });
        }

        // Check if already assigned
        const existing = await db
          .select()
          .from(qccUserRoles)
          .where(eq(qccUserRoles.userId, input.userId));

        const alreadyAssigned = existing.some((ur) => ur.roleId === input.roleId);
        if (alreadyAssigned) {
          throw new TRPCError({
            code: "CONFLICT",
            message: "User already has this role",
          });
        }

        // Grant role
        await db.insert(qccUserRoles).values({
          userId: input.userId,
          roleId: input.roleId,
          grantedBy: ctx.user.id,
          grantedAt: new Date(),
        });

        return { success: true };
      } catch (error) {
        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message: error instanceof Error ? error.message : "Failed to grant role",
        });
      }
    }),

  /**
   * Revoke role from user
   */
  revokeRole: publicProcedure
    .input(
      z.object({
        userId: z.number(),
        roleId: z.number(),
      })
    )
    .mutation(async ({ input, ctx }) => {
      if (!ctx.user || ctx.user.role !== "admin") {
        throw new TRPCError({
          code: "FORBIDDEN",
          message: "Only admins can revoke roles",
        });
      }

      const db = await getDb();
      if (!db) {
        throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "Database unavailable" });
      }

      try {
        // Delete the role assignment
        const result = await db
          .delete(qccUserRoles)
          .where(
            eq(qccUserRoles.userId, input.userId) &&
              eq(qccUserRoles.roleId, input.roleId)
          );

        if (!result || result.affectedRows === 0) {
          throw new TRPCError({
            code: "NOT_FOUND",
            message: "Role assignment not found",
          });
        }

        return { success: true };
      } catch (error) {
        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message: error instanceof Error ? error.message : "Failed to revoke role",
        });
      }
    }),
});
