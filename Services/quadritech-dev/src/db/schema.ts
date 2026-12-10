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
  decimal,
  index,
} from "drizzle-orm/mysql-core";

/**
 * API Products — Available APIs
 */
export const apiProducts = mysqlTable(
  "dev_api_products",
  {
    id: int("id").autoincrement().primaryKey(),
    name: varchar("name", { length: 255 }).notNull().unique(),
    description: text("description"),
    baseUrl: varchar("baseUrl", { length: 2048 }).notNull(),
    version: varchar("version", { length: 50 }).default("1.0.0").notNull(),
    rateLimitTier: varchar("rateLimitTier", { length: 100 }).default("standard").notNull(),
    createdBy: int("createdBy").notNull(),
    createdAt: timestamp("createdAt").defaultNow().notNull(),
    updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
  },
  (table) => ({
    nameIdx: index("dev_api_products_name_idx").on(table.name),
  })
);

export type ApiProduct = typeof apiProducts.$inferSelect;
export type InsertApiProduct = typeof apiProducts.$inferInsert;

/**
 * API Endpoints — Individual API endpoints
 */
export const apiEndpoints = mysqlTable(
  "dev_api_endpoints",
  {
    id: int("id").autoincrement().primaryKey(),
    productId: int("productId").notNull().references(() => apiProducts.id),
    httpMethod: varchar("httpMethod", { length: 10 }).notNull(),
    path: varchar("path", { length: 500 }).notNull(),
    description: text("description"),
    requestSchema: json("requestSchema").$type<Record<string, unknown>>(),
    responseSchema: json("responseSchema").$type<Record<string, unknown>>(),
    rateLimitPerMin: int("rateLimitPerMin").default(60).notNull(),
    createdAt: timestamp("createdAt").defaultNow().notNull(),
  },
  (table) => ({
    productIdx: index("dev_api_endpoints_product_idx").on(table.productId),
    pathIdx: index("dev_api_endpoints_path_idx").on(table.path),
  })
);

export type ApiEndpoint = typeof apiEndpoints.$inferSelect;
export type InsertApiEndpoint = typeof apiEndpoints.$inferInsert;

/**
 * Developer Apps — Applications created by developers
 */
export const developerApps = mysqlTable(
  "dev_developer_apps",
  {
    id: int("id").autoincrement().primaryKey(),
    appName: varchar("appName", { length: 255 }).notNull(),
    description: text("description"),
    ownerId: int("ownerId").notNull(),
    apiKey: varchar("apiKey", { length: 255 }).notNull().unique(),
    apiSecret: varchar("apiSecret", { length: 255 }).notNull(),
    rateLimitTier: varchar("rateLimitTier", { length: 100 }).default("free").notNull(),
    isActive: boolean("isActive").default(true).notNull(),
    createdAt: timestamp("createdAt").defaultNow().notNull(),
    updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
  },
  (table) => ({
    ownerIdx: index("dev_developer_apps_owner_idx").on(table.ownerId),
    apiKeyIdx: index("dev_developer_apps_api_key_idx").on(table.apiKey),
    activeIdx: index("dev_developer_apps_active_idx").on(table.isActive),
  })
);

export type DeveloperApp = typeof developerApps.$inferSelect;
export type InsertDeveloperApp = typeof developerApps.$inferInsert;

/**
 * API Credentials — API keys and OAuth credentials
 */
export const apiCredentials = mysqlTable(
  "dev_api_credentials",
  {
    id: int("id").autoincrement().primaryKey(),
    appId: int("appId").notNull().references(() => developerApps.id),
    credentialType: varchar("credentialType", { length: 50 }).notNull(), // "api_key", "oauth_token"
    credentialValue: varchar("credentialValue", { length: 500 }).notNull(),
    createdAt: timestamp("createdAt").defaultNow().notNull(),
    expiresAt: timestamp("expiresAt"),
    lastUsed: timestamp("lastUsed"),
  },
  (table) => ({
    appIdx: index("dev_api_credentials_app_idx").on(table.appId),
  })
);

export type ApiCredential = typeof apiCredentials.$inferSelect;
export type InsertApiCredential = typeof apiCredentials.$inferInsert;

/**
 * API Usage Logs — Track API usage
 */
export const apiUsageLogs = mysqlTable(
  "dev_api_usage_logs",
  {
    id: bigint("id", { mode: "bigint" }).autoincrement().primaryKey(),
    appId: int("appId").notNull().references(() => developerApps.id),
    endpointId: int("endpointId").notNull().references(() => apiEndpoints.id),
    timestamp: timestamp("timestamp").defaultNow().notNull(),
    responseTime: int("responseTime"), // milliseconds
    statusCode: int("statusCode"),
    requestSize: int("requestSize"),
    responseSize: int("responseSize"),
  },
  (table) => ({
    appIdx: index("dev_api_usage_logs_app_idx").on(table.appId),
    endpointIdx: index("dev_api_usage_logs_endpoint_idx").on(table.endpointId),
    timestampIdx: index("dev_api_usage_logs_timestamp_idx").on(table.timestamp),
  })
);

export type ApiUsageLog = typeof apiUsageLogs.$inferSelect;
export type InsertApiUsageLog = typeof apiUsageLogs.$inferInsert;

/**
 * API Quotas — Rate limiting and quotas
 */
export const apiQuotas = mysqlTable(
  "dev_api_quotas",
  {
    id: int("id").autoincrement().primaryKey(),
    appId: int("appId").notNull().references(() => developerApps.id),
    quotaType: varchar("quotaType", { length: 100 }).notNull(), // e.g., "calls_per_month"
    limitValue: decimal("limitValue", { precision: 15, scale: 2 }).notNull(),
    usedValue: decimal("usedValue", { precision: 15, scale: 2 }).default("0").notNull(),
    resetDate: timestamp("resetDate").notNull(),
    tierId: varchar("tierId", { length: 100 }),
  },
  (table) => ({
    appIdx: index("dev_api_quotas_app_idx").on(table.appId),
  })
);

export type ApiQuota = typeof apiQuotas.$inferSelect;
export type InsertApiQuota = typeof apiQuotas.$inferInsert;

/**
 * Documentation — API documentation
 */
export const documentation = mysqlTable(
  "dev_documentation",
  {
    id: int("id").autoincrement().primaryKey(),
    productId: int("productId").notNull().references(() => apiProducts.id),
    title: varchar("title", { length: 500 }).notNull(),
    contentMarkdown: text("contentMarkdown").notNull(),
    version: varchar("version", { length: 50 }).default("1.0.0").notNull(),
    publishedBy: int("publishedBy").notNull(),
    publishedAt: timestamp("publishedAt"),
    createdAt: timestamp("createdAt").defaultNow().notNull(),
    updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
  },
  (table) => ({
    productIdx: index("dev_documentation_product_idx").on(table.productId),
  })
);

export type Documentation = typeof documentation.$inferSelect;
export type InsertDocumentation = typeof documentation.$inferInsert;

/**
 * SDK Packages — SDK distributions
 */
export const sdkPackages = mysqlTable(
  "dev_sdk_packages",
  {
    id: int("id").autoincrement().primaryKey(),
    language: varchar("language", { length: 50 }).notNull(), // "javascript", "python", "go", etc.
    productId: int("productId").notNull().references(() => apiProducts.id),
    version: varchar("version", { length: 50 }).notNull(),
    packageUrl: varchar("packageUrl", { length: 2048 }).notNull(),
    documentationUrl: varchar("documentationUrl", { length: 2048 }),
    downloadCount: int("downloadCount").default(0).notNull(),
    createdAt: timestamp("createdAt").defaultNow().notNull(),
  },
  (table) => ({
    productLanguageIdx: index("dev_sdk_packages_product_language_idx").on(
      table.productId,
      table.language
    ),
  })
);

export type SdkPackage = typeof sdkPackages.$inferSelect;
export type InsertSdkPackage = typeof sdkPackages.$inferInsert;

/**
 * API Versions — API versioning
 */
export const apiVersions = mysqlTable(
  "dev_api_versions",
  {
    id: int("id").autoincrement().primaryKey(),
    productId: int("productId").notNull().references(() => apiProducts.id),
    versionNumber: varchar("versionNumber", { length: 50 }).notNull(),
    releaseNotes: text("releaseNotes"),
    deprecationDate: timestamp("deprecationDate"),
    supportedUntil: timestamp("supportedUntil"),
    createdAt: timestamp("createdAt").defaultNow().notNull(),
  },
  (table) => ({
    productIdx: index("dev_api_versions_product_idx").on(table.productId),
  })
);

export type ApiVersion = typeof apiVersions.$inferSelect;
export type InsertApiVersion = typeof apiVersions.$inferInsert;

/**
 * Developer Portal Users — Developer account metadata
 */
export const developerPortalUsers = mysqlTable(
  "dev_developer_portal_users",
  {
    id: int("id").autoincrement().primaryKey(),
    userId: int("userId").notNull().unique(),
    appCount: int("appCount").default(0).notNull(),
    totalApiCallsLastMonth: bigint("totalApiCallsLastMonth", { mode: "bigint" }).default(0n).notNull(),
    tierStatus: varchar("tierStatus", { length: 50 }).default("free").notNull(),
    createdAt: timestamp("createdAt").defaultNow().notNull(),
  },
  (table) => ({
    userIdx: index("dev_developer_portal_users_user_idx").on(table.userId),
  })
);

export type DeveloperPortalUser = typeof developerPortalUsers.$inferSelect;
export type InsertDeveloperPortalUser = typeof developerPortalUsers.$inferInsert;

/**
 * OAuth Applications — OAuth app registrations
 */
export const oauthApplications = mysqlTable(
  "dev_oauth_applications",
  {
    id: int("id").autoincrement().primaryKey(),
    appName: varchar("appName", { length: 255 }).notNull(),
    redirectUris: json("redirectUris").$type<string[]>().notNull(),
    clientId: varchar("clientId", { length: 255 }).notNull().unique(),
    clientSecret: varchar("clientSecret", { length: 255 }).notNull(),
    scopes: json("scopes").$type<string[]>().notNull(),
    createdBy: int("createdBy").notNull(),
    createdAt: timestamp("createdAt").defaultNow().notNull(),
  },
  (table) => ({
    createdByIdx: index("dev_oauth_applications_created_by_idx").on(table.createdBy),
  })
);

export type OauthApplication = typeof oauthApplications.$inferSelect;
export type InsertOauthApplication = typeof oauthApplications.$inferInsert;

/**
 * Developer Audit Log — Audit trail
 */
export const developerAuditLog = mysqlTable(
  "dev_audit_log",
  {
    id: bigint("id", { mode: "bigint" }).autoincrement().primaryKey(),
    userId: int("userId").notNull(),
    action: varchar("action", { length: 100 }).notNull(),
    resourceType: varchar("resourceType", { length: 100 }).notNull(),
    resourceId: varchar("resourceId", { length: 255 }),
    changes: json("changes").$type<Record<string, { before: unknown; after: unknown }>>(),
    timestamp: timestamp("timestamp").defaultNow().notNull(),
  },
  (table) => ({
    userIdx: index("dev_audit_log_user_idx").on(table.userId),
    actionIdx: index("dev_audit_log_action_idx").on(table.action),
    timestampIdx: index("dev_audit_log_timestamp_idx").on(table.timestamp),
  })
);

export type DeveloperAuditLog = typeof developerAuditLog.$inferSelect;
export type InsertDeveloperAuditLog = typeof developerAuditLog.$inferInsert;
