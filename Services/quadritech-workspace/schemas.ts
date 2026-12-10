import { z } from "zod";

/**
 * Workspace Schemas - Input validation for workspace operations
 */

export const workspaceRoleEnum = z.enum(["owner", "admin", "member"]);
export type WorkspaceRole = z.infer<typeof workspaceRoleEnum>;

export const resourceTypeEnum = z.enum(["api_calls", "storage_gb", "seats", "concurrent_connections"]);
export type ResourceType = z.infer<typeof resourceTypeEnum>;

export const auditActionEnum = z.enum([
  "create",
  "update",
  "delete",
  "archive",
  "invite_member",
  "remove_member",
  "update_role",
  "allocate_resource",
  "update_settings",
]);
export type AuditAction = z.infer<typeof auditActionEnum>;

export const createWorkspaceSchema = z.object({
  name: z.string().min(1).max(255),
  description: z.string().max(2000).optional(),
  settings: z.record(z.unknown()).optional(),
});
export type CreateWorkspaceInput = z.infer<typeof createWorkspaceSchema>;

export const updateWorkspaceSchema = z.object({
  id: z.number().int().positive(),
  name: z.string().min(1).max(255).optional(),
  description: z.string().max(2000).optional(),
  settings: z.record(z.unknown()).optional(),
});
export type UpdateWorkspaceInput = z.infer<typeof updateWorkspaceSchema>;

export const listWorkspacesSchema = z.object({
  limit: z.number().int().min(1).max(100).optional(),
  offset: z.number().int().min(0).optional(),
  archived: z.boolean().optional(),
});
export type ListWorkspacesInput = z.infer<typeof listWorkspacesSchema>;

export const inviteMemberSchema = z.object({
  workspaceId: z.number().int().positive(),
  email: z.string().email(),
  role: workspaceRoleEnum.default("member"),
});
export type InviteMemberInput = z.infer<typeof inviteMemberSchema>;

export const updateMemberRoleSchema = z.object({
  workspaceId: z.number().int().positive(),
  userId: z.number().int().positive(),
  role: workspaceRoleEnum,
});
export type UpdateMemberRoleInput = z.infer<typeof updateMemberRoleSchema>;

export const removeMemberSchema = z.object({
  workspaceId: z.number().int().positive(),
  userId: z.number().int().positive(),
});
export type RemoveMemberInput = z.infer<typeof removeMemberSchema>;

export const listMembersSchema = z.object({
  workspaceId: z.number().int().positive(),
  limit: z.number().int().min(1).max(100).optional(),
  offset: z.number().int().min(0).optional(),
});
export type ListMembersInput = z.infer<typeof listMembersSchema>;

export const createProjectSchema = z.object({
  workspaceId: z.number().int().positive(),
  name: z.string().min(1).max(255),
  description: z.string().max(2000).optional(),
});
export type CreateProjectInput = z.infer<typeof createProjectSchema>;

export const updateProjectSchema = z.object({
  id: z.number().int().positive(),
  workspaceId: z.number().int().positive(),
  name: z.string().min(1).max(255).optional(),
  description: z.string().max(2000).optional(),
  status: z.enum(["active", "on-hold", "completed", "archived"]).optional(),
  archived: z.boolean().optional(),
});
export type UpdateProjectInput = z.infer<typeof updateProjectSchema>;

export const listProjectsSchema = z.object({
  workspaceId: z.number().int().positive(),
  limit: z.number().int().min(1).max(100).optional(),
  offset: z.number().int().min(0).optional(),
  status: z.enum(["active", "on-hold", "completed", "archived"]).optional(),
});
export type ListProjectsInput = z.infer<typeof listProjectsSchema>;

export const createTeamSchema = z.object({
  workspaceId: z.number().int().positive(),
  name: z.string().min(1).max(255),
  description: z.string().max(2000).optional(),
});
export type CreateTeamInput = z.infer<typeof createTeamSchema>;

export const listTeamsSchema = z.object({
  workspaceId: z.number().int().positive(),
  limit: z.number().int().min(1).max(100).optional(),
  offset: z.number().int().min(0).optional(),
});
export type ListTeamsInput = z.infer<typeof listTeamsSchema>;

export const allocateResourceSchema = z.object({
  workspaceId: z.number().int().positive(),
  resourceType: resourceTypeEnum,
  quantityAllocated: z.number().positive(),
  unit: z.string().max(50).optional(),
});
export type AllocateResourceInput = z.infer<typeof allocateResourceSchema>;

export const listAuditSchema = z.object({
  workspaceId: z.number().int().positive(),
  action: auditActionEnum.optional(),
  resourceType: z.string().optional(),
  actorId: z.number().int().optional(),
  startDate: z.date().optional(),
  endDate: z.date().optional(),
  limit: z.number().int().min(1).max(100).optional(),
  offset: z.number().int().min(0).optional(),
});
export type ListAuditInput = z.infer<typeof listAuditSchema>;

export const updateWorkspaceSettingsSchema = z.object({
  workspaceId: z.number().int().positive(),
  allowPublicAccess: z.boolean().optional(),
  requireTwoFactor: z.boolean().optional(),
  defaultRole: z.enum(["member", "viewer"]).optional(),
  invitationExpiry: z.number().int().min(1).max(365).optional(),
  maxMembers: z.number().int().min(-1).optional(),
  branding: z
    .object({
      logo: z.string().optional(),
      color: z.string().optional(),
      companyName: z.string().optional(),
    })
    .optional(),
});
export type UpdateWorkspaceSettingsInput = z.infer<typeof updateWorkspaceSettingsSchema>;

export const paginationSchema = z.object({
  limit: z.number().int().min(1).max(100).default(20),
  offset: z.number().int().min(0).default(0),
});
export type PaginationInput = z.infer<typeof paginationSchema>;

export const listResourcesSchema = z.object({
  workspaceId: z.number().int().positive(),
});
export type ListResourcesInput = z.infer<typeof listResourcesSchema>;
