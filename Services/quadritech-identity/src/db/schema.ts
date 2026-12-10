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
  unique,
} from "drizzle-orm/mysql-core";

/**
 * Identity Users - Core user directory (staff, customers, AI agents)
 */
export const identityUsers = mysqlTable("identity_users", {
  id: int("id").autoincrement().primaryKey(),
  externalId: varchar("externalId", { length: 255 }).unique(), // For federation/federation
  username: varchar("username", { length: 128 }).notNull().unique(),
  email: varchar("email", { length: 320 }).notNull().unique(),
  emailVerified: boolean("emailVerified").default(false).notNull(),
  phoneNumber: varchar("phoneNumber", { length: 20 }),
  phoneNumberVerified: boolean("phoneNumberVerified").default(false).notNull(),
  givenName: varchar("givenName", { length: 255 }),
  familyName: varchar("familyName", { length: 255 }),
  displayName: varchar("displayName", { length: 255 }),
  picture: varchar("picture", { length: 2048 }),
  locale: varchar("locale", { length: 10 }).default("en-US"),
  timezone: varchar("timezone", { length: 50 }).default("UTC"),
  userType: mysqlEnum("userType", ["staff", "customer", "ai_agent", "service"]).default("customer").notNull(),
  status: mysqlEnum("status", ["active", "inactive", "suspended", "deleted"]).default("active").notNull(),
  passwordHash: varchar("passwordHash", { length: 255 }), // bcrypt hash, null for passwordless
  passwordChangedAt: timestamp("passwordChangedAt"),
  passwordExpiresAt: timestamp("passwordExpiresAt"),
  lastLoginAt: timestamp("lastLoginAt"),
  lastLoginIp: varchar("lastLoginIp", { length: 45 }),
  loginAttempts: int("loginAttempts").default(0).notNull(),
  lockedUntil: timestamp("lockedUntil"),
  metadata: json("metadata").$type<Record<string, unknown>>().default({}).notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
}, (table) => ({
  usernameIdx: index("identity_users_username_idx").on(table.username),
  emailIdx: index("identity_users_email_idx").on(table.email),
  statusIdx: index("identity_users_status_idx").on(table.status),
}));

export type IdentityUser = typeof identityUsers.$inferSelect;
export type InsertIdentityUser = typeof identityUsers.$inferInsert;

/**
 * MFA Devices - TOTP, push, FIDO2/WebAuthn, etc.
 */
export const mfaDevices = mysqlTable("mfa_devices", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("userId").notNull().references(() => identityUsers.id, { onDelete: "cascade" }),
  deviceType: mysqlEnum("deviceType", ["totp", "push", "fido2", "sms", "email"]).notNull(),
  nickname: varchar("nickname", { length: 255 }),
  secret: text("secret"), // Encrypted
  credentialId: varchar("credentialId", { length: 1024 }), // For WebAuthn
  publicKey: text("publicKey"), // For WebAuthn (JWK)
  counter: int("counter").default(0), // For WebAuthn counter validation
  isBackupCode: boolean("isBackupCode").default(false),
  verified: boolean("verified").default(false).notNull(),
  verifiedAt: timestamp("verifiedAt"),
  backupCodes: json("backupCodes").$type<string[]>(), // Encrypted backup codes
  lastUsedAt: timestamp("lastUsedAt"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
}, (table) => ({
  userIdIdx: index("mfa_devices_user_idx").on(table.userId),
}));

export type MfaDevice = typeof mfaDevices.$inferSelect;
export type InsertMfaDevice = typeof mfaDevices.$inferInsert;

/**
 * Roles - RBAC role definitions
 */
export const roles = mysqlTable("roles", {
  id: int("id").autoincrement().primaryKey(),
  name: varchar("name", { length: 255 }).notNull().unique(),
  description: text("description"),
  permissions: json("permissions").$type<string[]>().notNull(), // e.g., ["identity:user:read", "identity:user:write"]
  isSystemRole: boolean("isSystemRole").default(false).notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type Role = typeof roles.$inferSelect;
export type InsertRole = typeof roles.$inferInsert;

/**
 * User Roles - M:N assignment of roles to users
 */
export const userRoles = mysqlTable("user_roles", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("userId").notNull().references(() => identityUsers.id, { onDelete: "cascade" }),
  roleId: int("roleId").notNull().references(() => roles.id, { onDelete: "cascade" }),
  grantedBy: int("grantedBy").references(() => identityUsers.id),
  grantedAt: timestamp("grantedAt").defaultNow().notNull(),
  expiresAt: timestamp("expiresAt"), // Temporary role assignment
  createdAt: timestamp("createdAt").defaultNow().notNull(),
}, (table) => ({
  userRoleIdx: unique("user_role_unique").on(table.userId, table.roleId),
  userIdIdx: index("user_roles_user_idx").on(table.userId),
}));

export type UserRole = typeof userRoles.$inferSelect;
export type InsertUserRole = typeof userRoles.$inferInsert;

/**
 * Groups - User group membership for entitlements
 */
export const groups = mysqlTable("groups", {
  id: int("id").autoincrement().primaryKey(),
  name: varchar("name", { length: 255 }).notNull().unique(),
  description: text("description"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type Group = typeof groups.$inferSelect;
export type InsertGroup = typeof groups.$inferInsert;

/**
 * Group Members - M:N assignment of users to groups
 */
export const groupMembers = mysqlTable("group_members", {
  id: int("id").autoincrement().primaryKey(),
  groupId: int("groupId").notNull().references(() => groups.id, { onDelete: "cascade" }),
  userId: int("userId").notNull().references(() => identityUsers.id, { onDelete: "cascade" }),
  addedBy: int("addedBy").references(() => identityUsers.id),
  addedAt: timestamp("addedAt").defaultNow().notNull(),
}, (table) => ({
  groupMemberIdx: unique("group_member_unique").on(table.groupId, table.userId),
  groupIdIdx: index("group_members_group_idx").on(table.groupId),
  userIdIdx: index("group_members_user_idx").on(table.userId),
}));

export type GroupMember = typeof groupMembers.$inferSelect;
export type InsertGroupMember = typeof groupMembers.$inferInsert;

/**
 * Sessions - User session management with absolute/idle timeouts
 */
export const sessions = mysqlTable("sessions", {
  id: varchar("id", { length: 255 }).primaryKey(),
  userId: int("userId").notNull().references(() => identityUsers.id, { onDelete: "cascade" }),
  clientId: varchar("clientId", { length: 255 }),
  ipAddress: varchar("ipAddress", { length: 45 }).notNull(),
  userAgent: text("userAgent"),
  deviceName: varchar("deviceName", { length: 255 }),
  isActive: boolean("isActive").default(true).notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
  expiresAt: timestamp("expiresAt").notNull(), // Absolute timeout
  lastActivityAt: timestamp("lastActivityAt").notNull(), // For idle timeout
}, (table) => ({
  userIdIdx: index("sessions_user_idx").on(table.userId),
  expiresAtIdx: index("sessions_expires_idx").on(table.expiresAt),
}));

export type Session = typeof sessions.$inferSelect;
export type InsertSession = typeof sessions.$inferInsert;

/**
 * Tokens - OAuth2/OIDC tokens (access, refresh, id tokens)
 */
export const tokens = mysqlTable("tokens", {
  id: varchar("id", { length: 255 }).primaryKey(),
  userId: int("userId").notNull().references(() => identityUsers.id, { onDelete: "cascade" }),
  clientId: varchar("clientId", { length: 255 }).notNull(),
  tokenType: mysqlEnum("tokenType", ["access", "refresh", "id", "code"]).notNull(),
  scope: text("scope").notNull(),
  tokenHash: varchar("tokenHash", { length: 255 }).notNull(), // SHA256 hash of token
  revokedAt: timestamp("revokedAt"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  expiresAt: timestamp("expiresAt").notNull(),
}, (table) => ({
  userIdIdx: index("tokens_user_idx").on(table.userId),
  clientIdIdx: index("tokens_client_idx").on(table.clientId),
  expiresAtIdx: index("tokens_expires_idx").on(table.expiresAt),
  revokedIdx: index("tokens_revoked_idx").on(table.revokedAt),
}));

export type Token = typeof tokens.$inferSelect;
export type InsertToken = typeof tokens.$inferInsert;

/**
 * OAuth Clients - Registered OIDC/OAuth2 clients
 */
export const oauthClients = mysqlTable("oauth_clients", {
  id: varchar("id", { length: 255 }).primaryKey(),
  clientName: varchar("clientName", { length: 255 }).notNull(),
  clientDescription: text("clientDescription"),
  clientSecret: varchar("clientSecret", { length: 255 }).notNull(), // Hashed
  redirectUris: json("redirectUris").$type<string[]>().notNull(),
  allowedScopes: json("allowedScopes").$type<string[]>().notNull(),
  clientType: mysqlEnum("clientType", ["public", "confidential"]).default("confidential").notNull(),
  grantTypes: json("grantTypes").$type<string[]>().notNull(), // e.g., ["authorization_code", "refresh_token"]
  responseTypes: json("responseTypes").$type<string[]>().notNull(), // e.g., ["code", "id_token", "token"]
  authenticationMethod: mysqlEnum("authenticationMethod", ["client_secret_basic", "client_secret_post", "none"]).default("client_secret_basic").notNull(),
  createdBy: int("createdBy").references(() => identityUsers.id),
  isActive: boolean("isActive").default(true).notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
}, (table) => ({
  clientIdIdx: index("oauth_clients_id_idx").on(table.id),
}));

export type OauthClient = typeof oauthClients.$inferSelect;
export type InsertOauthClient = typeof oauthClients.$inferInsert;

/**
 * Authorization Codes - OIDC/OAuth2 authorization codes
 */
export const authorizationCodes = mysqlTable("authorization_codes", {
  id: varchar("id", { length: 255 }).primaryKey(),
  userId: int("userId").notNull().references(() => identityUsers.id, { onDelete: "cascade" }),
  clientId: varchar("clientId", { length: 255 }).notNull().references(() => oauthClients.id),
  codeHash: varchar("codeHash", { length: 255 }).notNull(),
  redirectUri: varchar("redirectUri", { length: 2048 }).notNull(),
  scope: text("scope").notNull(),
  nonce: varchar("nonce", { length: 255 }),
  codeChallenge: varchar("codeChallenge", { length: 255 }), // For PKCE
  codeChallengeMethod: mysqlEnum("codeChallengeMethod", ["S256", "plain"]), // PKCE method
  usedAt: timestamp("usedAt"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  expiresAt: timestamp("expiresAt").notNull(),
}, (table) => ({
  userIdIdx: index("auth_codes_user_idx").on(table.userId),
  clientIdIdx: index("auth_codes_client_idx").on(table.clientId),
}));

export type AuthorizationCode = typeof authorizationCodes.$inferSelect;
export type InsertAuthorizationCode = typeof authorizationCodes.$inferInsert;

/**
 * Identity Providers - Federation (SAML, OIDC)
 */
export const identityProviders = mysqlTable("identity_providers", {
  id: int("id").autoincrement().primaryKey(),
  name: varchar("name", { length: 255 }).notNull().unique(),
  providerType: mysqlEnum("providerType", ["saml", "oidc"]).notNull(),
  clientId: varchar("clientId", { length: 255 }),
  clientSecret: varchar("clientSecret", { length: 255 }), // Encrypted
  discoveryUrl: varchar("discoveryUrl", { length: 2048 }), // For OIDC
  authorizationUrl: varchar("authorizationUrl", { length: 2048 }),
  tokenUrl: varchar("tokenUrl", { length: 2048 }),
  userinfoUrl: varchar("userinfoUrl", { length: 2048 }),
  logoutUrl: varchar("logoutUrl", { length: 2048 }),
  x509Certificate: text("x509Certificate"), // For SAML
  entityId: varchar("entityId", { length: 2048 }), // For SAML
  nameIdFormat: varchar("nameIdFormat", { length: 255 }), // For SAML
  mappings: json("mappings").$type<Record<string, string>>().notNull(), // Map IdP claims to our fields
  isActive: boolean("isActive").default(true).notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type IdentityProvider = typeof identityProviders.$inferSelect;
export type InsertIdentityProvider = typeof identityProviders.$inferInsert;

/**
 * Audit Log - Tamper-proof immutable log of all identity events
 */
export const auditLog = mysqlTable("audit_log", {
  id: bigint("id", { mode: "bigint" }).autoincrement().primaryKey(),
  actorId: int("actorId").references(() => identityUsers.id),
  actorType: mysqlEnum("actorType", ["user", "system", "automation"]).default("system").notNull(),
  eventType: varchar("eventType", { length: 255 }).notNull(), // e.g., "user.created", "mfa.verified", "token.issued"
  resourceType: varchar("resourceType", { length: 255 }).notNull(), // "user", "session", "token", "device"
  resourceId: varchar("resourceId", { length: 255 }).notNull(),
  status: mysqlEnum("status", ["success", "failed", "denied"]).default("success").notNull(),
  statusReason: text("statusReason"),
  details: json("details").$type<Record<string, unknown>>().notNull(),
  ipAddress: varchar("ipAddress", { length: 45 }),
  userAgent: text("userAgent"),
  correlationId: varchar("correlationId", { length: 255 }),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
}, (table) => ({
  actorIdIdx: index("audit_log_actor_idx").on(table.actorId),
  eventTypeIdx: index("audit_log_event_idx").on(table.eventType),
  resourceIdx: index("audit_log_resource_idx").on(table.resourceType, table.resourceId),
  createdAtIdx: index("audit_log_created_idx").on(table.createdAt),
  correlationIdx: index("audit_log_correlation_idx").on(table.correlationId),
}));

export type AuditLogEntry = typeof auditLog.$inferSelect;
export type InsertAuditLogEntry = typeof auditLog.$inferInsert;

/**
 * Password Reset Tokens - Temporary tokens for password reset/account recovery
 */
export const passwordResetTokens = mysqlTable("password_reset_tokens", {
  id: varchar("id", { length: 255 }).primaryKey(),
  userId: int("userId").notNull().references(() => identityUsers.id, { onDelete: "cascade" }),
  tokenHash: varchar("tokenHash", { length: 255 }).notNull(),
  usedAt: timestamp("usedAt"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  expiresAt: timestamp("expiresAt").notNull(),
});

export type PasswordResetToken = typeof passwordResetTokens.$inferSelect;
export type InsertPasswordResetToken = typeof passwordResetTokens.$inferInsert;

/**
 * Email Verification Tokens - Temporary tokens for email verification
 */
export const emailVerificationTokens = mysqlTable("email_verification_tokens", {
  id: varchar("id", { length: 255 }).primaryKey(),
  userId: int("userId").notNull().references(() => identityUsers.id, { onDelete: "cascade" }),
  email: varchar("email", { length: 320 }).notNull(),
  tokenHash: varchar("tokenHash", { length: 255 }).notNull(),
  verifiedAt: timestamp("verifiedAt"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  expiresAt: timestamp("expiresAt").notNull(),
});

export type EmailVerificationToken = typeof emailVerificationTokens.$inferSelect;
export type InsertEmailVerificationToken = typeof emailVerificationTokens.$inferInsert;

/**
 * Identity Settings - Configuration for identity service
 */
export const identitySettings = mysqlTable("identity_settings", {
  id: int("id").autoincrement().primaryKey(),
  key: varchar("key", { length: 255 }).notNull().unique(),
  value: text("value").notNull(),
  valueType: mysqlEnum("valueType", ["string", "number", "boolean", "json"]).default("string").notNull(),
  description: text("description"),
  updatedBy: int("updatedBy").references(() => identityUsers.id),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type IdentitySetting = typeof identitySettings.$inferSelect;
export type InsertIdentitySetting = typeof identitySettings.$inferInsert;
