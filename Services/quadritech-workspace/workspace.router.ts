import { TRPCError } from "@trpc/server";
import { eq, and, or, desc } from "drizzle-orm";
import { publicProcedure, router } from "@server/_core/trpc";
import { getDb } from "@server/db";
import {
  workspaces,
  workspaceMembers,
  projects,
  teams,
  teamMembers,
  resourceAllocations,
  workspaceAuditLog,
  workspaceSettings,
  workspaceInvitations,
} from "./schema";
import {
  createWorkspaceSchema,
  updateWorkspaceSchema,
  listWorkspacesSchema,
  inviteMemberSchema,
  updateMemberRoleSchema,
  removeMemberSchema,
  listMembersSchema,
  createProjectSchema,
  updateProjectSchema,
  listProjectsSchema,
  createTeamSchema,
  listTeamsSchema,
  allocateResourceSchema,
  listAuditSchema,
  updateWorkspaceSettingsSchema,
  listResourcesSchema,
} from "./schemas";
import { generateSlug, generateToken } from "./utils";
import type { WorkspaceAuditLog as WorkspaceAuditLogType, AuditAction } from "./schemas";

/**
 * Log audit event to workspace_audit_log
 */
async function logAuditEvent(
  workspaceId: number,
  action: AuditAction,
  resourceType: string,
  resourceId: string | undefined,
  actorId: number | undefined,
  changes?: Record<string, { before: unknown; after: unknown }>,
  metadata?: Record<string, unknown>,
  req?: any
) {
  const db = await getDb();
  if (!db) return;

  try {
    await db.insert(workspaceAuditLog).values({
      workspaceId,
      action,
      resourceType,
      resourceId,
      actorId,
      changes,
      metadata,
      ipAddress: req?.ip,
      userAgent: req?.get?.("user-agent"),
      timestamp: new Date(),
    });
  } catch (error) {
    console.error("Failed to log audit event:", error);
  }
}

/**
 * Verify user is member of workspace with minimum role
 */
async function requireWorkspaceAccess(
  workspaceId: number,
  userId: number,
  minRole: "member" | "admin" | "owner" = "member",
  req?: any
) {
  const db = await getDb();
  if (!db) {
    throw new TRPCError({
      code: "INTERNAL_SERVER_ERROR",
      message: "Database unavailable",
    });
  }

  const member = await db
    .select()
    .from(workspaceMembers)
    .where(and(eq(workspaceMembers.workspaceId, workspaceId), eq(workspaceMembers.userId, userId)))
    .limit(1);

  if (!member || member.length === 0) {
    throw new TRPCError({
      code: "FORBIDDEN",
      message: "You do not have access to this workspace",
    });
  }

  const roleHierarchy = { member: 0, admin: 1, owner: 2 };
  if (roleHierarchy[member[0].role as keyof typeof roleHierarchy] < roleHierarchy[minRole]) {
    throw new TRPCError({
      code: "FORBIDDEN",
      message: `Insufficient permissions. Required: ${minRole}`,
    });
  }

  return member[0];
}

export const workspaceRouter = router({
  /**
   * List all workspaces for authenticated user
   */
  list: publicProcedure.input(listWorkspacesSchema).query(async ({ input, ctx }) => {
    const userId = ctx.user?.id;
    if (!userId) {
      throw new TRPCError({
        code: "UNAUTHORIZED",
        message: "User not authenticated",
      });
    }

    const db = await getDb();
    if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "Database unavailable" });

    const limit = input.limit ?? 20;
    const offset = input.offset ?? 0;

    const userWorkspaces = await db
      .select({
        id: workspaces.id,
        name: workspaces.name,
        slug: workspaces.slug,
        description: workspaces.description,
        archived: workspaces.archived,
        createdAt: workspaces.createdAt,
        updatedAt: workspaceMembers.role,
      })
      .from(workspaces)
      .innerJoin(workspaceMembers, eq(workspaces.id, workspaceMembers.workspaceId))
      .where(
        and(
          eq(workspaceMembers.userId, userId),
          input.archived !== undefined ? eq(workspaces.archived, input.archived) : undefined
        )
      )
      .limit(limit)
      .offset(offset);

    return userWorkspaces;
  }),

  /**
   * Get workspace by ID with full details
   */
  getById: publicProcedure
    .input(z.object({ id: z.number().int().positive() }))
    .query(async ({ input, ctx }) => {
      const userId = ctx.user?.id;
      if (!userId) throw new TRPCError({ code: "UNAUTHORIZED" });

      const db = await getDb();
      if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });

      await requireWorkspaceAccess(input.id, userId, "member");

      const workspace = await db.select().from(workspaces).where(eq(workspaces.id, input.id)).limit(1);

      if (!workspace || workspace.length === 0) {
        throw new TRPCError({ code: "NOT_FOUND", message: "Workspace not found" });
      }

      const memberCount = await db
        .select()
        .from(workspaceMembers)
        .where(eq(workspaceMembers.workspaceId, input.id));

      return { ...workspace[0], memberCount: memberCount.length };
    }),

  /**
   * Create new workspace
   */
  create: publicProcedure.input(createWorkspaceSchema).mutation(async ({ input, ctx }) => {
    const userId = ctx.user?.id;
    if (!userId) throw new TRPCError({ code: "UNAUTHORIZED" });

    const db = await getDb();
    if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });

    const slug = generateSlug(input.name);

    try {
      // Create workspace
      const result = await db.insert(workspaces).values({
        name: input.name,
        slug,
        description: input.description,
        ownerId: userId,
        settings: input.settings || {},
        archived: false,
      });

      const workspaceId = result.insertId as number;

      // Add owner as member
      await db.insert(workspaceMembers).values({
        workspaceId,
        userId,
        role: "owner",
      });

      // Create default settings
      await db.insert(workspaceSettings).values({
        workspaceId,
        allowPublicAccess: false,
        requireTwoFactor: false,
        defaultRole: "member",
      });

      // Log audit
      await logAuditEvent(workspaceId, "create", "workspace", String(workspaceId), userId, undefined, {
        name: input.name,
      });

      return { id: workspaceId, slug, name: input.name };
    } catch (error) {
      console.error("Failed to create workspace:", error);
      throw new TRPCError({
        code: "INTERNAL_SERVER_ERROR",
        message: "Failed to create workspace",
      });
    }
  }),

  /**
   * Update workspace
   */
  update: publicProcedure.input(updateWorkspaceSchema).mutation(async ({ input, ctx }) => {
    const userId = ctx.user?.id;
    if (!userId) throw new TRPCError({ code: "UNAUTHORIZED" });

    const db = await getDb();
    if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });

    await requireWorkspaceAccess(input.id, userId, "admin");

    try {
      const existing = await db.select().from(workspaces).where(eq(workspaces.id, input.id)).limit(1);
      if (!existing || existing.length === 0) {
        throw new TRPCError({ code: "NOT_FOUND" });
      }

      const changes: Record<string, { before: unknown; after: unknown }> = {};

      if (input.name && input.name !== existing[0].name) {
        changes.name = { before: existing[0].name, after: input.name };
      }
      if (input.description && input.description !== existing[0].description) {
        changes.description = { before: existing[0].description, after: input.description };
      }

      await db.update(workspaces).set({
        name: input.name ?? existing[0].name,
        description: input.description ?? existing[0].description,
        settings: input.settings ?? existing[0].settings,
        updatedAt: new Date(),
      });

      await logAuditEvent(input.id, "update", "workspace", String(input.id), userId, changes);

      return { success: true };
    } catch (error) {
      if (error instanceof TRPCError) throw error;
      throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });
    }
  }),

  /**
   * Archive workspace (soft delete)
   */
  archive: publicProcedure
    .input(z.object({ id: z.number().int().positive() }))
    .mutation(async ({ input, ctx }) => {
      const userId = ctx.user?.id;
      if (!userId) throw new TRPCError({ code: "UNAUTHORIZED" });

      const db = await getDb();
      if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });

      await requireWorkspaceAccess(input.id, userId, "owner");

      try {
        await db.update(workspaces).set({ archived: true }).where(eq(workspaces.id, input.id));

        await logAuditEvent(input.id, "archive", "workspace", String(input.id), userId);

        return { success: true };
      } catch (error) {
        throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });
      }
    }),

  /**
   * Workspace Members Router
   */
  members: router({
    /**
     * List workspace members
     */
    list: publicProcedure.input(listMembersSchema).query(async ({ input, ctx }) => {
      const userId = ctx.user?.id;
      if (!userId) throw new TRPCError({ code: "UNAUTHORIZED" });

      const db = await getDb();
      if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });

      await requireWorkspaceAccess(input.workspaceId, userId);

      const limit = input.limit ?? 20;
      const offset = input.offset ?? 0;

      const members = await db
        .select()
        .from(workspaceMembers)
        .where(eq(workspaceMembers.workspaceId, input.workspaceId))
        .limit(limit)
        .offset(offset);

      return members;
    }),

    /**
     * Invite member to workspace
     */
    invite: publicProcedure.input(inviteMemberSchema).mutation(async ({ input, ctx }) => {
      const userId = ctx.user?.id;
      if (!userId) throw new TRPCError({ code: "UNAUTHORIZED" });

      const db = await getDb();
      if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });

      await requireWorkspaceAccess(input.workspaceId, userId, "admin");

      try {
        const token = generateToken();
        const expiresAt = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000); // 30 days

        await db.insert(workspaceInvitations).values({
          workspaceId: input.workspaceId,
          email: input.email,
          role: input.role,
          token,
          invitedBy: userId,
          expiresAt,
        });

        await logAuditEvent(
          input.workspaceId,
          "invite_member",
          "workspace_member",
          input.email,
          userId,
          undefined,
          { email: input.email, role: input.role }
        );

        return { token, expiresAt };
      } catch (error) {
        throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });
      }
    }),

    /**
     * Update member role
     */
    updateRole: publicProcedure.input(updateMemberRoleSchema).mutation(async ({ input, ctx }) => {
      const userId = ctx.user?.id;
      if (!userId) throw new TRPCError({ code: "UNAUTHORIZED" });

      const db = await getDb();
      if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });

      await requireWorkspaceAccess(input.workspaceId, userId, "admin");

      if (input.userId === userId && input.role !== "owner") {
        throw new TRPCError({ code: "BAD_REQUEST", message: "Cannot reduce your own role" });
      }

      try {
        const existing = await db
          .select()
          .from(workspaceMembers)
          .where(
            and(
              eq(workspaceMembers.workspaceId, input.workspaceId),
              eq(workspaceMembers.userId, input.userId)
            )
          )
          .limit(1);

        if (!existing || existing.length === 0) {
          throw new TRPCError({ code: "NOT_FOUND" });
        }

        const oldRole = existing[0].role;

        await db
          .update(workspaceMembers)
          .set({ role: input.role, updatedAt: new Date() })
          .where(
            and(
              eq(workspaceMembers.workspaceId, input.workspaceId),
              eq(workspaceMembers.userId, input.userId)
            )
          );

        await logAuditEvent(
          input.workspaceId,
          "update_role",
          "workspace_member",
          String(input.userId),
          userId,
          { role: { before: oldRole, after: input.role } }
        );

        return { success: true };
      } catch (error) {
        if (error instanceof TRPCError) throw error;
        throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });
      }
    }),

    /**
     * Remove member from workspace
     */
    remove: publicProcedure.input(removeMemberSchema).mutation(async ({ input, ctx }) => {
      const userId = ctx.user?.id;
      if (!userId) throw new TRPCError({ code: "UNAUTHORIZED" });

      const db = await getDb();
      if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });

      await requireWorkspaceAccess(input.workspaceId, userId, "admin");

      if (input.userId === userId) {
        throw new TRPCError({ code: "BAD_REQUEST", message: "Cannot remove yourself from workspace" });
      }

      try {
        await db
          .delete(workspaceMembers)
          .where(
            and(
              eq(workspaceMembers.workspaceId, input.workspaceId),
              eq(workspaceMembers.userId, input.userId)
            )
          );

        await logAuditEvent(
          input.workspaceId,
          "remove_member",
          "workspace_member",
          String(input.userId),
          userId
        );

        return { success: true };
      } catch (error) {
        throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });
      }
    }),
  }),

  /**
   * Projects Router
   */
  projects: router({
    /**
     * List projects in workspace
     */
    list: publicProcedure.input(listProjectsSchema).query(async ({ input, ctx }) => {
      const userId = ctx.user?.id;
      if (!userId) throw new TRPCError({ code: "UNAUTHORIZED" });

      const db = await getDb();
      if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });

      await requireWorkspaceAccess(input.workspaceId, userId);

      const limit = input.limit ?? 20;
      const offset = input.offset ?? 0;

      const projectList = await db
        .select()
        .from(projects)
        .where(
          and(
            eq(projects.workspaceId, input.workspaceId),
            input.status ? eq(projects.status, input.status) : undefined
          )
        )
        .limit(limit)
        .offset(offset);

      return projectList;
    }),

    /**
     * Create project
     */
    create: publicProcedure.input(createProjectSchema).mutation(async ({ input, ctx }) => {
      const userId = ctx.user?.id;
      if (!userId) throw new TRPCError({ code: "UNAUTHORIZED" });

      const db = await getDb();
      if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });

      await requireWorkspaceAccess(input.workspaceId, userId, "member");

      try {
        const result = await db.insert(projects).values({
          workspaceId: input.workspaceId,
          name: input.name,
          description: input.description,
          createdBy: userId,
        });

        const projectId = result.insertId as number;

        await logAuditEvent(
          input.workspaceId,
          "create",
          "project",
          String(projectId),
          userId,
          undefined,
          { name: input.name }
        );

        return { id: projectId, name: input.name };
      } catch (error) {
        throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });
      }
    }),

    /**
     * Update project
     */
    update: publicProcedure.input(updateProjectSchema).mutation(async ({ input, ctx }) => {
      const userId = ctx.user?.id;
      if (!userId) throw new TRPCError({ code: "UNAUTHORIZED" });

      const db = await getDb();
      if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });

      await requireWorkspaceAccess(input.workspaceId, userId);

      try {
        await db
          .update(projects)
          .set({
            name: input.name,
            description: input.description,
            status: input.status,
            archived: input.archived,
            updatedAt: new Date(),
          })
          .where(eq(projects.id, input.id));

        await logAuditEvent(input.workspaceId, "update", "project", String(input.id), userId);

        return { success: true };
      } catch (error) {
        throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });
      }
    }),
  }),

  /**
   * Teams Router
   */
  teams: router({
    /**
     * List teams in workspace
     */
    list: publicProcedure.input(listTeamsSchema).query(async ({ input, ctx }) => {
      const userId = ctx.user?.id;
      if (!userId) throw new TRPCError({ code: "UNAUTHORIZED" });

      const db = await getDb();
      if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });

      await requireWorkspaceAccess(input.workspaceId, userId);

      const limit = input.limit ?? 20;
      const offset = input.offset ?? 0;

      const teamList = await db
        .select()
        .from(teams)
        .where(eq(teams.workspaceId, input.workspaceId))
        .limit(limit)
        .offset(offset);

      return teamList;
    }),

    /**
     * Create team
     */
    create: publicProcedure.input(createTeamSchema).mutation(async ({ input, ctx }) => {
      const userId = ctx.user?.id;
      if (!userId) throw new TRPCError({ code: "UNAUTHORIZED" });

      const db = await getDb();
      if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });

      await requireWorkspaceAccess(input.workspaceId, userId, "member");

      try {
        const result = await db.insert(teams).values({
          workspaceId: input.workspaceId,
          name: input.name,
          description: input.description,
          createdBy: userId,
        });

        const teamId = result.insertId as number;

        // Add creator as team lead
        await db.insert(teamMembers).values({
          teamId,
          userId,
          role: "lead",
        });

        await logAuditEvent(
          input.workspaceId,
          "create",
          "team",
          String(teamId),
          userId,
          undefined,
          { name: input.name }
        );

        return { id: teamId, name: input.name };
      } catch (error) {
        throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });
      }
    }),
  }),

  /**
   * Resource Allocation Router
   */
  resources: router({
    /**
     * List resources for workspace
     */
    list: publicProcedure.input(listResourcesSchema).query(async ({ input, ctx }) => {
      const userId = ctx.user?.id;
      if (!userId) throw new TRPCError({ code: "UNAUTHORIZED" });

      const db = await getDb();
      if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });

      await requireWorkspaceAccess(input.workspaceId, userId);

      const resources = await db
        .select()
        .from(resourceAllocations)
        .where(eq(resourceAllocations.workspaceId, input.workspaceId));

      return resources;
    }),

    /**
     * Allocate resource to workspace
     */
    allocate: publicProcedure.input(allocateResourceSchema).mutation(async ({ input, ctx }) => {
      const userId = ctx.user?.id;
      if (!userId) throw new TRPCError({ code: "UNAUTHORIZED" });

      const db = await getDb();
      if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });

      await requireWorkspaceAccess(input.workspaceId, userId, "admin");

      try {
        const existing = await db
          .select()
          .from(resourceAllocations)
          .where(
            and(
              eq(resourceAllocations.workspaceId, input.workspaceId),
              eq(resourceAllocations.resourceType, input.resourceType)
            )
          )
          .limit(1);

        if (existing && existing.length > 0) {
          await db
            .update(resourceAllocations)
            .set({ quantityAllocated: input.quantityAllocated, updatedAt: new Date() })
            .where(eq(resourceAllocations.id, existing[0].id));
        } else {
          await db.insert(resourceAllocations).values({
            workspaceId: input.workspaceId,
            resourceType: input.resourceType,
            quantityAllocated: input.quantityAllocated,
            unit: input.unit || "units",
          });
        }

        await logAuditEvent(
          input.workspaceId,
          "allocate_resource",
          "resource",
          input.resourceType,
          userId,
          undefined,
          { resourceType: input.resourceType, quantity: input.quantityAllocated }
        );

        return { success: true };
      } catch (error) {
        throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });
      }
    }),
  }),

  /**
   * Audit Log Router
   */
  audit: router({
    /**
     * List audit log entries
     */
    list: publicProcedure.input(listAuditSchema).query(async ({ input, ctx }) => {
      const userId = ctx.user?.id;
      if (!userId) throw new TRPCError({ code: "UNAUTHORIZED" });

      const db = await getDb();
      if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });

      await requireWorkspaceAccess(input.workspaceId, userId, "admin");

      const limit = input.limit ?? 50;
      const offset = input.offset ?? 0;

      let query = db.select().from(workspaceAuditLog).where(eq(workspaceAuditLog.workspaceId, input.workspaceId));

      if (input.action) {
        query = query.where(eq(workspaceAuditLog.action, input.action));
      }
      if (input.resourceType) {
        query = query.where(eq(workspaceAuditLog.resourceType, input.resourceType));
      }

      const logs = await query.orderBy(desc(workspaceAuditLog.timestamp)).limit(limit).offset(offset);

      return logs;
    }),
  }),

  /**
   * Settings Router
   */
  settings: router({
    /**
     * Get workspace settings
     */
    get: publicProcedure
      .input(z.object({ workspaceId: z.number().int().positive() }))
      .query(async ({ input, ctx }) => {
        const userId = ctx.user?.id;
        if (!userId) throw new TRPCError({ code: "UNAUTHORIZED" });

        const db = await getDb();
        if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });

        await requireWorkspaceAccess(input.workspaceId, userId, "admin");

        const settings = await db
          .select()
          .from(workspaceSettings)
          .where(eq(workspaceSettings.workspaceId, input.workspaceId))
          .limit(1);

        return settings[0] || null;
      }),

    /**
     * Update workspace settings
     */
    update: publicProcedure.input(updateWorkspaceSettingsSchema).mutation(async ({ input, ctx }) => {
      const userId = ctx.user?.id;
      if (!userId) throw new TRPCError({ code: "UNAUTHORIZED" });

      const db = await getDb();
      if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });

      await requireWorkspaceAccess(input.workspaceId, userId, "admin");

      try {
        await db
          .update(workspaceSettings)
          .set({
            allowPublicAccess: input.allowPublicAccess,
            requireTwoFactor: input.requireTwoFactor,
            defaultRole: input.defaultRole,
            invitationExpiry: input.invitationExpiry,
            maxMembers: input.maxMembers,
            branding: input.branding,
            updatedAt: new Date(),
          })
          .where(eq(workspaceSettings.workspaceId, input.workspaceId));

        await logAuditEvent(
          input.workspaceId,
          "update_settings",
          "workspace_settings",
          String(input.workspaceId),
          userId
        );

        return { success: true };
      } catch (error) {
        throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });
      }
    }),
  }),
});

// Add Zod import at the top
import { z } from "zod";
