import { getDb } from "@/db/client";
import {
  identityUsers,
  roles,
  userRoles,
  groups,
  groupMembers,
  mfaDevices,
  auditLog,
} from "@/db/schema";
import {
  hashPassword,
  verifyPassword,
  generateToken,
  hashToken,
  encryptData,
  decryptData,
} from "@/crypto";
import {
  eq,
  and,
  or,
  like,
  lt,
  gt,
  desc,
  asc,
  inArray,
} from "drizzle-orm";
import { nanoid } from "nanoid";
import type {
  IdentityUser,
  InsertIdentityUser,
  UserRole,
  GroupMember,
} from "@/db/schema";

/**
 * Create a new user
 */
export async function createUser(
  input: Omit<InsertIdentityUser, "id" | "createdAt" | "updatedAt">,
  actorId?: number
): Promise<IdentityUser> {
  const db = getDb();

  // Check if user already exists
  const existing = await db
    .select()
    .from(identityUsers)
    .where(
      or(
        eq(identityUsers.email, input.email),
        eq(identityUsers.username, input.username)
      )
    )
    .limit(1);

  if (existing.length > 0) {
    throw new Error("User already exists");
  }

  // Hash password if provided
  let passwordHash: string | undefined;
  if (input.passwordHash) {
    passwordHash = await hashPassword(input.passwordHash);
  }

  // Create user
  const [user] = await db
    .insert(identityUsers)
    .values({
      ...input,
      passwordHash,
      username: input.username.toLowerCase(),
      email: input.email.toLowerCase(),
    })
    .$returningData();

  // Log to audit
  await logAuditEvent({
    actorId,
    eventType: "user.created",
    resourceType: "user",
    resourceId: user.id.toString(),
    status: "success",
    details: { username: user.username, email: user.email, userType: user.userType },
  });

  return user;
}

/**
 * Get user by ID
 */
export async function getUserById(id: number): Promise<IdentityUser | null> {
  const db = getDb();
  const result = await db
    .select()
    .from(identityUsers)
    .where(eq(identityUsers.id, id))
    .limit(1);

  return result[0] || null;
}

/**
 * Get user by username or email
 */
export async function getUserByUsernameOrEmail(
  value: string
): Promise<IdentityUser | null> {
  const db = getDb();
  const lowerValue = value.toLowerCase();
  const result = await db
    .select()
    .from(identityUsers)
    .where(
      or(
        eq(identityUsers.username, lowerValue),
        eq(identityUsers.email, lowerValue)
      )
    )
    .limit(1);

  return result[0] || null;
}

/**
 * Update user profile
 */
export async function updateUser(
  id: number,
  updates: Partial<Omit<IdentityUser, "id" | "passwordHash" | "createdAt">>,
  actorId?: number
): Promise<IdentityUser> {
  const db = getDb();

  const user = await getUserById(id);
  if (!user) {
    throw new Error("User not found");
  }

  const [updated] = await db
    .update(identityUsers)
    .set(updates)
    .where(eq(identityUsers.id, id))
    .$returningData();

  await logAuditEvent({
    actorId,
    eventType: "user.updated",
    resourceType: "user",
    resourceId: id.toString(),
    status: "success",
    details: { changes: updates },
  });

  return updated;
}

/**
 * Change user password
 */
export async function changePassword(
  userId: number,
  oldPassword: string,
  newPassword: string,
  actorId?: number
): Promise<void> {
  const db = getDb();

  const user = await getUserById(userId);
  if (!user) {
    throw new Error("User not found");
  }

  if (!user.passwordHash) {
    throw new Error("User does not have a password set");
  }

  // Verify old password
  const isValid = await verifyPassword(oldPassword, user.passwordHash);
  if (!isValid) {
    await logAuditEvent({
      actorId: userId,
      eventType: "user.password_change_failed",
      resourceType: "user",
      resourceId: userId.toString(),
      status: "failed",
      statusReason: "Invalid old password",
    });
    throw new Error("Invalid password");
  }

  // Hash new password
  const passwordHash = await hashPassword(newPassword);

  await db
    .update(identityUsers)
    .set({
      passwordHash,
      passwordChangedAt: new Date(),
    })
    .where(eq(identityUsers.id, userId));

  await logAuditEvent({
    actorId: actorId || userId,
    eventType: "user.password_changed",
    resourceType: "user",
    resourceId: userId.toString(),
    status: "success",
  });
}

/**
 * Set password (for passwordless users or admin reset)
 */
export async function setPassword(
  userId: number,
  password: string,
  actorId?: number
): Promise<void> {
  const db = getDb();

  const passwordHash = await hashPassword(password);
  await db
    .update(identityUsers)
    .set({
      passwordHash,
      passwordChangedAt: new Date(),
    })
    .where(eq(identityUsers.id, userId));

  await logAuditEvent({
    actorId,
    eventType: "user.password_set",
    resourceType: "user",
    resourceId: userId.toString(),
    status: "success",
  });
}

/**
 * Get user roles
 */
export async function getUserRoles(userId: number): Promise<UserRole[]> {
  const db = getDb();
  const result = await db
    .select()
    .from(userRoles)
    .where(eq(userRoles.userId, userId));

  return result;
}

/**
 * Assign role to user
 */
export async function assignRoleToUser(
  userId: number,
  roleId: number,
  grantedBy?: number,
  expiresAt?: Date
): Promise<UserRole> {
  const db = getDb();

  // Check if already assigned
  const existing = await db
    .select()
    .from(userRoles)
    .where(and(eq(userRoles.userId, userId), eq(userRoles.roleId, roleId)))
    .limit(1);

  if (existing.length > 0) {
    throw new Error("User already has this role");
  }

  const [assigned] = await db
    .insert(userRoles)
    .values({
      userId,
      roleId,
      grantedBy,
      expiresAt,
    })
    .$returningData();

  await logAuditEvent({
    actorId: grantedBy,
    eventType: "role.assigned",
    resourceType: "user_role",
    resourceId: `${userId}:${roleId}`,
    status: "success",
    details: { userId, roleId },
  });

  return assigned;
}

/**
 * Revoke role from user
 */
export async function revokeRoleFromUser(
  userId: number,
  roleId: number,
  revokedBy?: number
): Promise<void> {
  const db = getDb();

  await db
    .delete(userRoles)
    .where(and(eq(userRoles.userId, userId), eq(userRoles.roleId, roleId)));

  await logAuditEvent({
    actorId: revokedBy,
    eventType: "role.revoked",
    resourceType: "user_role",
    resourceId: `${userId}:${roleId}`,
    status: "success",
  });
}

/**
 * Get user permissions (through roles)
 */
export async function getUserPermissions(userId: number): Promise<string[]> {
  const db = getDb();

  const userRoleRows = await db
    .select({ roleId: userRoles.roleId })
    .from(userRoles)
    .where(eq(userRoles.userId, userId));

  if (userRoleRows.length === 0) {
    return [];
  }

  const roleIds = userRoleRows.map((r) => r.roleId);
  const roleRecords = await db
    .select({ permissions: roles.permissions })
    .from(roles)
    .where(inArray(roles.id, roleIds));

  const permissions = new Set<string>();
  roleRecords.forEach((r) => {
    r.permissions.forEach((p) => permissions.add(p));
  });

  return Array.from(permissions);
}

/**
 * Check if user has permission
 */
export async function userHasPermission(
  userId: number,
  permission: string
): Promise<boolean> {
  const permissions = await getUserPermissions(userId);
  return permissions.includes(permission);
}

/**
 * Search users
 */
export async function searchUsers(
  query: string,
  limit: number = 20,
  offset: number = 0
): Promise<IdentityUser[]> {
  const db = getDb();
  const searchTerm = `%${query}%`;

  return db
    .select()
    .from(identityUsers)
    .where(
      or(
        like(identityUsers.username, searchTerm),
        like(identityUsers.email, searchTerm),
        like(identityUsers.displayName, searchTerm)
      )
    )
    .limit(limit)
    .offset(offset)
    .orderBy(asc(identityUsers.username));
}

/**
 * List users
 */
export async function listUsers(
  limit: number = 20,
  offset: number = 0,
  status?: string
): Promise<IdentityUser[]> {
  const db = getDb();

  const query = db.select().from(identityUsers);

  if (status) {
    query.where(eq(identityUsers.status, status as any));
  }

  return query.limit(limit).offset(offset).orderBy(desc(identityUsers.createdAt));
}

/**
 * Get user groups
 */
export async function getUserGroups(userId: number) {
  const db = getDb();
  return db
    .select({ groupId: groupMembers.groupId })
    .from(groupMembers)
    .where(eq(groupMembers.userId, userId));
}

/**
 * Add user to group
 */
export async function addUserToGroup(
  userId: number,
  groupId: number,
  addedBy?: number
): Promise<void> {
  const db = getDb();

  const existing = await db
    .select()
    .from(groupMembers)
    .where(
      and(eq(groupMembers.userId, userId), eq(groupMembers.groupId, groupId))
    )
    .limit(1);

  if (existing.length > 0) {
    throw new Error("User already in group");
  }

  await db.insert(groupMembers).values({
    userId,
    groupId,
    addedBy,
  });

  await logAuditEvent({
    actorId: addedBy,
    eventType: "group.member_added",
    resourceType: "group",
    resourceId: groupId.toString(),
    status: "success",
    details: { userId, groupId },
  });
}

/**
 * Remove user from group
 */
export async function removeUserFromGroup(
  userId: number,
  groupId: number,
  removedBy?: number
): Promise<void> {
  const db = getDb();

  await db
    .delete(groupMembers)
    .where(
      and(eq(groupMembers.userId, userId), eq(groupMembers.groupId, groupId))
    );

  await logAuditEvent({
    actorId: removedBy,
    eventType: "group.member_removed",
    resourceType: "group",
    resourceId: groupId.toString(),
    status: "success",
    details: { userId },
  });
}

/**
 * Lock user account (too many failed login attempts)
 */
export async function lockUserAccount(userId: number): Promise<void> {
  const db = getDb();

  await db
    .update(identityUsers)
    .set({
      lockedUntil: new Date(Date.now() + 15 * 60 * 1000), // 15 minutes
    })
    .where(eq(identityUsers.id, userId));

  await logAuditEvent({
    actorId: userId,
    eventType: "user.account_locked",
    resourceType: "user",
    resourceId: userId.toString(),
    status: "success",
    statusReason: "Too many failed login attempts",
  });
}

/**
 * Unlock user account
 */
export async function unlockUserAccount(
  userId: number,
  unlockedBy?: number
): Promise<void> {
  const db = getDb();

  await db
    .update(identityUsers)
    .set({
      lockedUntil: null,
      loginAttempts: 0,
    })
    .where(eq(identityUsers.id, userId));

  await logAuditEvent({
    actorId: unlockedBy,
    eventType: "user.account_unlocked",
    resourceType: "user",
    resourceId: userId.toString(),
    status: "success",
  });
}

/**
 * Log audit event
 */
async function logAuditEvent(input: {
  actorId?: number;
  eventType: string;
  resourceType: string;
  resourceId: string;
  status: "success" | "failed" | "denied";
  statusReason?: string;
  details?: Record<string, unknown>;
  ipAddress?: string;
  userAgent?: string;
}): Promise<void> {
  const db = getDb();

  await db.insert(auditLog).values({
    actorId: input.actorId,
    actorType: input.actorId ? "user" : "system",
    eventType: input.eventType,
    resourceType: input.resourceType,
    resourceId: input.resourceId,
    status: input.status,
    statusReason: input.statusReason,
    details: input.details || {},
    ipAddress: input.ipAddress,
    userAgent: input.userAgent,
    correlationId: generateToken(16),
  });
}
