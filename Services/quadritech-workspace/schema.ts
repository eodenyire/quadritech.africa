import {
  int,
  json,
  mysqlEnum,
  mysqlTable,
  text,
  timestamp,
  varchar,
  bigint,
  boolean,
  index,
  decimal,
} from "drizzle-orm/mysql-core";

/**
 * Workspaces — Core entity for multi-tenant workspace management
 */
export const workspaces = mysqlTable(
  "wrk_workspaces",
  {
    id: int("id").autoincrement().primaryKey(),
    name: varchar("name", { length: 255 }).notNull(),
    slug: varchar("slug", { length: 255 }).notNull().unique(),
    description: text("description"),
    ownerId: int("ownerId").notNull(),
    settings: json("settings").$type<Record<string, unknown>>().default({}).notNull(),
    archived: boolean("archived").default(false).notNull(),
    createdAt: timestamp("createdAt").defaultNow().notNull(),
    updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
  },
  (table) => ({
    slugIdx: index("wrk_workspaces_slug_idx").on(table.slug),
    ownerIdx: index("wrk_workspaces_owner_idx").on(table.ownerId),
    archivedIdx: index("wrk_workspaces_archived_idx").on(table.archived),
  })
);

export type Workspace = typeof workspaces.$inferSelect;
export type InsertWorkspace = typeof workspaces.$inferInsert;

/**
 * Workspace Members — Users with roles in workspaces
 * Roles: owner, admin, member
 */
export const workspaceMembers = mysqlTable(
  "wrk_workspace_members",
  {
    id: int("id").autoincrement().primaryKey(),
    workspaceId: int("workspaceId").notNull().references(() => workspaces.id),
    userId: int("userId").notNull(),
    role: mysqlEnum("role", ["owner", "admin", "member"]).default("member").notNull(),
    permissions: json("permissions").$type<string[]>().default([]).notNull(), // Custom permissions
    joinedAt: timestamp("joinedAt").defaultNow().notNull(),
    invitedBy: int("invitedBy"),
    invitedAt: timestamp("invitedAt"),
    createdAt: timestamp("createdAt").defaultNow().notNull(),
    updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
  },
  (table) => ({
    workspaceUserIdx: index("wrk_workspace_members_workspace_user_idx").on(
      table.workspaceId,
      table.userId
    ),
    userIdx: index("wrk_workspace_members_user_idx").on(table.userId),
  })
);

export type WorkspaceMember = typeof workspaceMembers.$inferSelect;
export type InsertWorkspaceMember = typeof workspaceMembers.$inferInsert;

/**
 * Projects — Projects within workspaces
 */
export const projects = mysqlTable(
  "wrk_projects",
  {
    id: int("id").autoincrement().primaryKey(),
    workspaceId: int("workspaceId").notNull().references(() => workspaces.id),
    name: varchar("name", { length: 255 }).notNull(),
    description: text("description"),
    status: mysqlEnum("status", ["active", "on-hold", "completed", "archived"]).default("active").notNull(),
    archived: boolean("archived").default(false).notNull(),
    createdBy: int("createdBy").notNull(),
    createdAt: timestamp("createdAt").defaultNow().notNull(),
    updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
  },
  (table) => ({
    workspaceIdx: index("wrk_projects_workspace_idx").on(table.workspaceId),
    statusIdx: index("wrk_projects_status_idx").on(table.status),
  })
);

export type Project = typeof projects.$inferSelect;
export type InsertProject = typeof projects.$inferInsert;

/**
 * Teams — Teams within workspaces
 */
export const teams = mysqlTable(
  "wrk_teams",
  {
    id: int("id").autoincrement().primaryKey(),
    workspaceId: int("workspaceId").notNull().references(() => workspaces.id),
    name: varchar("name", { length: 255 }).notNull(),
    description: text("description"),
    membersCount: int("membersCount").default(0).notNull(),
    createdBy: int("createdBy").notNull(),
    createdAt: timestamp("createdAt").defaultNow().notNull(),
    updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
  },
  (table) => ({
    workspaceIdx: index("wrk_teams_workspace_idx").on(table.workspaceId),
  })
);

export type Team = typeof teams.$inferSelect;
export type InsertTeam = typeof teams.$inferInsert;

/**
 * Team Members — Members assigned to teams
 */
export const teamMembers = mysqlTable(
  "wrk_team_members",
  {
    id: int("id").autoincrement().primaryKey(),
    teamId: int("teamId").notNull().references(() => teams.id),
    userId: int("userId").notNull(),
    role: mysqlEnum("role", ["lead", "member"]).default("member").notNull(),
    joinedAt: timestamp("joinedAt").defaultNow().notNull(),
    createdAt: timestamp("createdAt").defaultNow().notNull(),
  },
  (table) => ({
    teamUserIdx: index("wrk_team_members_team_user_idx").on(table.teamId, table.userId),
    userIdx: index("wrk_team_members_user_idx").on(table.userId),
  })
);

export type TeamMember = typeof teamMembers.$inferSelect;
export type InsertTeamMember = typeof teamMembers.$inferInsert;

/**
 * Resource Allocations — Track resource usage per workspace
 */
export const resourceAllocations = mysqlTable(
  "wrk_resource_allocations",
  {
    id: int("id").autoincrement().primaryKey(),
    workspaceId: int("workspaceId").notNull().references(() => workspaces.id),
    resourceType: varchar("resourceType", { length: 100 }).notNull(), // e.g., "api_calls", "storage_gb", "seats"
    quantityAllocated: decimal("quantityAllocated", { precision: 15, scale: 2 }).notNull(),
    quantityUsed: decimal("quantityUsed", { precision: 15, scale: 2 }).default("0").notNull(),
    unit: varchar("unit", { length: 50 }).notNull(), // e.g., "calls/month", "gb", "seats"
    renewalDate: timestamp("renewalDate"),
    createdAt: timestamp("createdAt").defaultNow().notNull(),
    updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
  },
  (table) => ({
    workspaceResourceIdx: index("wrk_resource_allocations_workspace_resource_idx").on(
      table.workspaceId,
      table.resourceType
    ),
  })
);

export type ResourceAllocation = typeof resourceAllocations.$inferSelect;
export type InsertResourceAllocation = typeof resourceAllocations.$inferInsert;

/**
 * Workspace Audit Log — Complete audit trail of all workspace actions
 */
export const workspaceAuditLog = mysqlTable(
  "wrk_workspace_audit_log",
  {
    id: bigint("id", { mode: "bigint" }).autoincrement().primaryKey(),
    workspaceId: int("workspaceId").notNull().references(() => workspaces.id),
    actorId: int("actorId"),
    action: varchar("action", { length: 100 }).notNull(), // e.g., "create", "update", "delete", "invite"
    resourceType: varchar("resourceType", { length: 100 }).notNull(), // e.g., "workspace", "member", "project"
    resourceId: varchar("resourceId", { length: 255 }),
    changes: json("changes").$type<Record<string, { before: unknown; after: unknown }>>(),
    metadata: json("metadata").$type<Record<string, unknown>>(),
    ipAddress: varchar("ipAddress", { length: 45 }),
    userAgent: text("userAgent"),
    timestamp: timestamp("timestamp").defaultNow().notNull(),
  },
  (table) => ({
    workspaceIdx: index("wrk_workspace_audit_log_workspace_idx").on(table.workspaceId),
    actorIdx: index("wrk_workspace_audit_log_actor_idx").on(table.actorId),
    actionIdx: index("wrk_workspace_audit_log_action_idx").on(table.action),
    timestampIdx: index("wrk_workspace_audit_log_timestamp_idx").on(table.timestamp),
  })
);

export type WorkspaceAuditLog = typeof workspaceAuditLog.$inferSelect;
export type InsertWorkspaceAuditLog = typeof workspaceAuditLog.$inferInsert;

/**
 * Workspace Settings — Configuration and preferences per workspace
 */
export const workspaceSettings = mysqlTable(
  "wrk_workspace_settings",
  {
    id: int("id").autoincrement().primaryKey(),
    workspaceId: int("workspaceId").notNull().unique().references(() => workspaces.id),
    allowPublicAccess: boolean("allowPublicAccess").default(false).notNull(),
    requireTwoFactor: boolean("requireTwoFactor").default(false).notNull(),
    defaultRole: mysqlEnum("defaultRole", ["member", "viewer"]).default("member").notNull(),
    invitationExpiry: int("invitationExpiry").default(30).notNull(), // days
    maxMembers: int("maxMembers").default(-1).notNull(), // -1 = unlimited
    branding: json("branding").$type<{
      logo?: string;
      color?: string;
      companyName?: string;
    }>(),
    createdAt: timestamp("createdAt").defaultNow().notNull(),
    updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
  },
  (table) => ({
    workspaceIdx: index("wrk_workspace_settings_workspace_idx").on(table.workspaceId),
  })
);

export type WorkspaceSettings = typeof workspaceSettings.$inferSelect;
export type InsertWorkspaceSettings = typeof workspaceSettings.$inferInsert;

/**
 * Workspace Invitations — Pending invitations to workspaces
 */
export const workspaceInvitations = mysqlTable(
  "wrk_workspace_invitations",
  {
    id: int("id").autoincrement().primaryKey(),
    workspaceId: int("workspaceId").notNull().references(() => workspaces.id),
    email: varchar("email", { length: 320 }).notNull(),
    role: mysqlEnum("role", ["member", "admin"]).default("member").notNull(),
    token: varchar("token", { length: 255 }).notNull().unique(),
    invitedBy: int("invitedBy").notNull(),
    expiresAt: timestamp("expiresAt").notNull(),
    acceptedAt: timestamp("acceptedAt"),
    acceptedBy: int("acceptedBy"),
    createdAt: timestamp("createdAt").defaultNow().notNull(),
  },
  (table) => ({
    workspaceIdx: index("wrk_workspace_invitations_workspace_idx").on(table.workspaceId),
    emailIdx: index("wrk_workspace_invitations_email_idx").on(table.email),
    tokenIdx: index("wrk_workspace_invitations_token_idx").on(table.token),
  })
);

export type WorkspaceInvitation = typeof workspaceInvitations.$inferSelect;
export type InsertWorkspaceInvitation = typeof workspaceInvitations.$inferInsert;
