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
  unique,
} from "drizzle-orm/mysql-core";

/**
 * API Routes — Available API routes
 */
export const apiRoutes = mysqlTable(
  "api_routes",
  {
    id: int("id").autoincrement().primaryKey(),
    apiVersionId: int("apiVersionId").notNull().references(() => apiVersions.id),
    path: varchar("path", { length: 500 }).notNull(),
    method: varchar("method", { length: 10 }).notNull(), // GET, POST, PUT, DELETE, PATCH
    description: text("description"),
    requestSchema: json("requestSchema").$type<Record<string, unknown>>().notNull(),
    responseSchema: json("responseSchema").$type<Record<string, unknown>>().notNull(),
    rateLimit: int("rateLimit").default(100).notNull(),
    isDeprecated: boolean("isDeprecated").default(false).notNull(),
    deprecatedAt: timestamp("deprecatedAt"),
    createdBy: int("createdBy").notNull(),
    createdAt: timestamp("createdAt").defaultNow().notNull(),
    updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
  },
  (table) => ({
    versionIdx: index("api_routes_version_idx").on(table.apiVersionId),
    pathMethodIdx: index("api_routes_path_method_idx").on(table.path, table.method),
  })
);

export type ApiRoute = typeof apiRoutes.$inferSelect;
export type InsertApiRoute = typeof apiRoutes.$inferInsert;

/**
 * API Versions — Track API versions
 */
export const apiVersions = mysqlTable(
  "api_versions",
  {
    id: int("id").autoincrement().primaryKey(),
    name: varchar("name", { length: 50 }).notNull(),
    version: varchar("version", { length: 20 }).notNull(),
    description: text("description"),
    isActive: boolean("isActive").default(true).notNull(),
    isDeprecated: boolean("isDeprecated").default(false).notNull(),
    deprecatedAt: timestamp("deprecatedAt"),
    createdBy: int("createdBy").notNull(),
    createdAt: timestamp("createdAt").defaultNow().notNull(),
    updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
  },
  (table) => ({
    nameVersionUnique: unique("api_versions_name_version_unique").on(table.name, table.version),
  })
);

export type ApiVersion = typeof apiVersions.$inferSelect;
export type InsertApiVersion = typeof apiVersions.$inferInsert;

/**
 * Webhooks — Webhook configurations
 */
export const webhooks = mysqlTable(
  "webhooks",
  {
    id: int("id").autoincrement().primaryKey(),
    integrationId: int("integrationId").notNull().references(() => integrations.id),
    name: varchar("name", { length: 255 }).notNull(),
    description: text("description"),
    targetUrl: varchar("targetUrl", { length: 2048 }).notNull(),
    secret: varchar("secret", { length: 255 }).notNull(),
    events: json("events").$type<string[]>().notNull(), // ["user.created", "order.completed"]
    isActive: boolean("isActive").default(true).notNull(),
    maxRetries: int("maxRetries").default(3).notNull(),
    retryBackoff: int("retryBackoff").default(1000).notNull(),
    timeout: int("timeout").default(30000).notNull(),
    createdBy: int("createdBy").notNull(),
    createdAt: timestamp("createdAt").defaultNow().notNull(),
    updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
  },
  (table) => ({
    integrationIdx: index("webhooks_integration_idx").on(table.integrationId),
    activeIdx: index("webhooks_active_idx").on(table.isActive),
  })
);

export type Webhook = typeof webhooks.$inferSelect;
export type InsertWebhook = typeof webhooks.$inferInsert;

/**
 * Webhook Events — Historical record of webhook events
 */
export const webhookEvents = mysqlTable(
  "webhook_events",
  {
    id: int("id").autoincrement().primaryKey(),
    webhookId: int("webhookId").notNull().references(() => webhooks.id),
    eventType: varchar("eventType", { length: 100 }).notNull(),
    payload: json("payload").$type<Record<string, unknown>>().notNull(),
    createdAt: timestamp("createdAt").defaultNow().notNull(),
  },
  (table) => ({
    webhookIdx: index("webhook_events_webhook_idx").on(table.webhookId),
    eventTypeIdx: index("webhook_events_type_idx").on(table.eventType),
    createdAtIdx: index("webhook_events_created_idx").on(table.createdAt),
  })
);

export type WebhookEvent = typeof webhookEvents.$inferSelect;
export type InsertWebhookEvent = typeof webhookEvents.$inferInsert;

/**
 * Webhook Deliveries — Track webhook delivery attempts
 */
export const webhookDeliveries = mysqlTable(
  "webhook_deliveries",
  {
    id: int("id").autoincrement().primaryKey(),
    webhookEventId: int("webhookEventId").notNull().references(() => webhookEvents.id),
    webhookId: int("webhookId").notNull().references(() => webhooks.id),
    status: mysqlEnum("status", ["pending", "delivered", "failed", "retrying"]).default("pending").notNull(),
    attempt: int("attempt").default(1).notNull(),
    httpStatus?: int("httpStatus"),
    response: json("response").$type<Record<string, unknown>>(),
    error?: text("error"),
    nextRetryAt?: timestamp("nextRetryAt"),
    deliveredAt?: timestamp("deliveredAt"),
    createdAt: timestamp("createdAt").defaultNow().notNull(),
    updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
  },
  (table) => ({
    webhookIdx: index("webhook_deliveries_webhook_idx").on(table.webhookId),
    statusIdx: index("webhook_deliveries_status_idx").on(table.status),
    createdAtIdx: index("webhook_deliveries_created_idx").on(table.createdAt),
  })
);

export type WebhookDelivery = typeof webhookDeliveries.$inferSelect;
export type InsertWebhookDelivery = typeof webhookDeliveries.$inferInsert;

/**
 * Integrations — Third-party integrations
 */
export const integrations = mysqlTable(
  "integrations",
  {
    id: int("id").autoincrement().primaryKey(),
    name: varchar("name", { length: 255 }).notNull(),
    description: text("description"),
    type: varchar("type", { length: 100 }).notNull(), // "webhook", "api", "oauth", "service"
    integrationType: mysqlEnum("integrationType", ["webhook", "api", "oauth", "service"]).notNull(),
    config: json("config").$type<Record<string, unknown>>().notNull(),
    credentials: json("credentials").$type<Record<string, unknown>>(),
    isActive: boolean("isActive").default(true).notNull(),
    lastHealthCheck?: timestamp("lastHealthCheck"),
    lastHealthStatus?: varchar("lastHealthStatus", { length: 50 }),
    ownerId: int("ownerId").notNull(),
    createdBy: int("createdBy").notNull(),
    createdAt: timestamp("createdAt").defaultNow().notNull(),
    updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
  },
  (table) => ({
    typeIdx: index("integrations_type_idx").on(table.type),
    ownerIdx: index("integrations_owner_idx").on(table.ownerId),
    activeIdx: index("integrations_active_idx").on(table.isActive),
  })
);

export type Integration = typeof integrations.$inferSelect;
export type InsertIntegration = typeof integrations.$inferInsert;

/**
 * OAuth Clients — OAuth 2.0 clients
 */
export const oauthClients = mysqlTable(
  "oauth_clients",
  {
    id: int("id").autoincrement().primaryKey(),
    clientId: varchar("clientId", { length: 255 }).notNull().unique(),
    clientSecret: varchar("clientSecret", { length: 255 }).notNull(),
    name: varchar("name", { length: 255 }).notNull(),
    description: text("description"),
    redirectUris: json("redirectUris").$type<string[]>().notNull(),
    grantTypes: json("grantTypes").$type<string[]>().notNull(), // ["authorization_code", "client_credentials"]
    scopes: json("scopes").$type<string[]>().notNull(),
    isActive: boolean("isActive").default(true).notNull(),
    ownerId: int("ownerId").notNull(),
    createdBy: int("createdBy").notNull(),
    createdAt: timestamp("createdAt").defaultNow().notNull(),
    updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
  },
  (table) => ({
    clientIdIdx: index("oauth_clients_client_id_idx").on(table.clientId),
    ownerIdx: index("oauth_clients_owner_idx").on(table.ownerId),
  })
);

export type OAuthClient = typeof oauthClients.$inferSelect;
export type InsertOAuthClient = typeof oauthClients.$inferInsert;

/**
 * OAuth Tokens — Track OAuth tokens
 */
export const oauthTokens = mysqlTable(
  "oauth_tokens",
  {
    id: int("id").autoincrement().primaryKey(),
    oauthClientId: int("oauthClientId").notNull().references(() => oauthClients.id),
    accessToken: varchar("accessToken", { length: 500 }).notNull().unique(),
    refreshToken: varchar("refreshToken", { length: 500 }).unique(),
    tokenType: varchar("tokenType", { length: 50 }).default("Bearer").notNull(),
    expiresAt: timestamp("expiresAt").notNull(),
    grantType: varchar("grantType", { length: 50 }).notNull(),
    scopes: json("scopes").$type<string[]>().notNull(),
    createdAt: timestamp("createdAt").defaultNow().notNull(),
  },
  (table) => ({
    clientIdx: index("oauth_tokens_client_idx").on(table.oauthClientId),
    accessTokenIdx: index("oauth_tokens_access_token_idx").on(table.accessToken),
    expiresAtIdx: index("oauth_tokens_expires_idx").on(table.expiresAt),
  })
);

export type OAuthToken = typeof oauthTokens.$inferSelect;
export type InsertOAuthToken = typeof oauthTokens.$inferInsert;

/**
 * Rate Limits — Rate limiting configuration
 */
export const rateLimits = mysqlTable(
  "rate_limits",
  {
    id: int("id").autoincrement().primaryKey(),
    integrationId: int("integrationId").references(() => integrations.id),
    oauthClientId: int("oauthClientId").references(() => oauthClients.id),
    requestsPerSecond: int("requestsPerSecond").notNull(),
    requestsPerMinute: int("requestsPerMinute").notNull(),
    requestsPerHour: int("requestsPerHour").notNull(),
    requestsPerDay: int("requestsPerDay").notNull(),
    burstSize: int("burstSize").default(10).notNull(),
    isActive: boolean("isActive").default(true).notNull(),
    createdBy: int("createdBy").notNull(),
    createdAt: timestamp("createdAt").defaultNow().notNull(),
    updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
  },
  (table) => ({
    integrationIdx: index("rate_limits_integration_idx").on(table.integrationId),
    oauthClientIdx: index("rate_limits_oauth_client_idx").on(table.oauthClientId),
  })
);

export type RateLimit = typeof rateLimits.$inferSelect;
export type InsertRateLimit = typeof rateLimits.$inferInsert;

/**
 * API Analytics — Track API usage and performance
 */
export const apiAnalytics = mysqlTable(
  "api_analytics",
  {
    id: bigint("id", { mode: "number" }).autoincrement().primaryKey(),
    apiRouteId: int("apiRouteId").notNull().references(() => apiRoutes.id),
    integrationId: int("integrationId").references(() => integrations.id),
    oauthClientId: int("oauthClientId").references(() => oauthClients.id),
    method: varchar("method", { length: 10 }).notNull(),
    path: varchar("path", { length: 500 }).notNull(),
    statusCode: int("statusCode").notNull(),
    responseTime: int("responseTime").notNull(), // ms
    requestSize: int("requestSize").default(0).notNull(),
    responseSize: int("responseSize").default(0).notNull(),
    errorMessage?: text("errorMessage"),
    userAgent?: varchar("userAgent", { length: 500 }),
    ipAddress?: varchar("ipAddress", { length: 45 }),
    timestamp: timestamp("timestamp").defaultNow().notNull(),
  },
  (table) => ({
    routeIdx: index("api_analytics_route_idx").on(table.apiRouteId),
    integrationIdx: index("api_analytics_integration_idx").on(table.integrationId),
    statusIdx: index("api_analytics_status_idx").on(table.statusCode),
    timestampIdx: index("api_analytics_timestamp_idx").on(table.timestamp),
  })
);

export type ApiAnalytic = typeof apiAnalytics.$inferSelect;
export type InsertApiAnalytic = typeof apiAnalytics.$inferInsert;

/**
 * Gateway Logs — Gateway operations and events
 */
export const gatewayLogs = mysqlTable(
  "gateway_logs",
  {
    id: bigint("id", { mode: "number" }).autoincrement().primaryKey(),
    level: mysqlEnum("level", ["debug", "info", "warn", "error"]).default("info").notNull(),
    message: text("message").notNull(),
    context: json("context").$type<Record<string, unknown>>(),
    integrationId: int("integrationId").references(() => integrations.id),
    oauthClientId: int("oauthClientId").references(() => oauthClients.id),
    stackTrace?: text("stackTrace"),
    timestamp: timestamp("timestamp").defaultNow().notNull(),
  },
  (table) => ({
    levelIdx: index("gateway_logs_level_idx").on(table.level),
    timestampIdx: index("gateway_logs_timestamp_idx").on(table.timestamp),
  })
);

export type GatewayLog = typeof gatewayLogs.$inferSelect;
export type InsertGatewayLog = typeof gatewayLogs.$inferInsert;

/**
 * Audit Log — Complete audit trail of all operations
 */
export const auditLog = mysqlTable(
  "audit_log",
  {
    id: bigint("id", { mode: "number" }).autoincrement().primaryKey(),
    userId: int("userId"),
    integrationId: int("integrationId").references(() => integrations.id),
    oauthClientId: int("oauthClientId").references(() => oauthClients.id),
    action: varchar("action", { length: 100 }).notNull(), // "CREATE", "UPDATE", "DELETE", "READ"
    resourceType: varchar("resourceType", { length: 100 }).notNull(), // "webhook", "integration", "oauth_client"
    resourceId: varchar("resourceId", { length: 255 }).notNull(),
    details: json("details").$type<Record<string, unknown>>(),
    changesBefore: json("changesBefore").$type<Record<string, unknown>>(),
    changesAfter: json("changesAfter").$type<Record<string, unknown>>(),
    ipAddress?: varchar("ipAddress", { length: 45 }),
    userAgent?: varchar("userAgent", { length: 500 }),
    status: mysqlEnum("status", ["success", "failure"]).default("success").notNull(),
    errorMessage?: text("errorMessage"),
    timestamp: timestamp("timestamp").defaultNow().notNull(),
  },
  (table) => ({
    userIdx: index("audit_log_user_idx").on(table.userId),
    actionIdx: index("audit_log_action_idx").on(table.action),
    resourceIdx: index("audit_log_resource_idx").on(table.resourceType, table.resourceId),
    timestampIdx: index("audit_log_timestamp_idx").on(table.timestamp),
  })
);

export type AuditLogEntry = typeof auditLog.$inferSelect;
export type InsertAuditLogEntry = typeof auditLog.$inferInsert;
