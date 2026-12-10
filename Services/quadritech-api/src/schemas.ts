import { z } from "zod";

// ==================== API ROUTES ====================
export const CreateApiRouteSchema = z.object({
  apiVersionId: z.number().int().positive(),
  path: z.string().min(1).max(500),
  method: z.enum(["GET", "POST", "PUT", "DELETE", "PATCH", "HEAD", "OPTIONS"]),
  description: z.string().optional(),
  requestSchema: z.record(z.unknown()),
  responseSchema: z.record(z.unknown()),
  rateLimit: z.number().int().positive().default(100),
});

export type CreateApiRoute = z.infer<typeof CreateApiRouteSchema>;

export const UpdateApiRouteSchema = z.object({
  id: z.number().int().positive(),
  description: z.string().optional(),
  requestSchema: z.record(z.unknown()).optional(),
  responseSchema: z.record(z.unknown()).optional(),
  rateLimit: z.number().int().positive().optional(),
});

export type UpdateApiRoute = z.infer<typeof UpdateApiRouteSchema>;

export const ListApiRoutesSchema = z.object({
  apiVersionId: z.number().int().positive(),
  limit: z.number().int().default(50),
  offset: z.number().int().default(0),
});

export type ListApiRoutes = z.infer<typeof ListApiRoutesSchema>;

// ==================== API VERSIONS ====================
export const CreateApiVersionSchema = z.object({
  name: z.string().min(1).max(255),
  version: z.string().min(1).max(20),
  description: z.string().optional(),
});

export type CreateApiVersion = z.infer<typeof CreateApiVersionSchema>;

export const UpdateApiVersionSchema = z.object({
  id: z.number().int().positive(),
  description: z.string().optional(),
  isActive: z.boolean().optional(),
  isDeprecated: z.boolean().optional(),
});

export type UpdateApiVersion = z.infer<typeof UpdateApiVersionSchema>;

// ==================== WEBHOOKS ====================
export const CreateWebhookSchema = z.object({
  integrationId: z.number().int().positive(),
  name: z.string().min(1).max(255),
  description: z.string().optional(),
  targetUrl: z.string().url(),
  events: z.array(z.string()).min(1),
  maxRetries: z.number().int().default(3),
  retryBackoff: z.number().int().default(1000),
  timeout: z.number().int().default(30000),
});

export type CreateWebhook = z.infer<typeof CreateWebhookSchema>;

export const UpdateWebhookSchema = z.object({
  id: z.number().int().positive(),
  name: z.string().optional(),
  description: z.string().optional(),
  targetUrl: z.string().url().optional(),
  events: z.array(z.string()).optional(),
  isActive: z.boolean().optional(),
  maxRetries: z.number().int().optional(),
  retryBackoff: z.number().int().optional(),
  timeout: z.number().int().optional(),
});

export type UpdateWebhook = z.infer<typeof UpdateWebhookSchema>;

export const TestWebhookSchema = z.object({
  webhookId: z.number().int().positive(),
  eventType: z.string(),
  payload: z.record(z.unknown()),
});

export type TestWebhook = z.infer<typeof TestWebhookSchema>;

export const ListWebhooksSchema = z.object({
  integrationId: z.number().int().positive(),
  limit: z.number().int().default(50),
  offset: z.number().int().default(0),
});

export type ListWebhooks = z.infer<typeof ListWebhooksSchema>;

// ==================== INTEGRATIONS ====================
export const CreateIntegrationSchema = z.object({
  name: z.string().min(1).max(255),
  description: z.string().optional(),
  type: z.enum(["webhook", "api", "oauth", "service"]),
  integrationType: z.enum(["webhook", "api", "oauth", "service"]),
  config: z.record(z.unknown()),
  credentials: z.record(z.unknown()).optional(),
});

export type CreateIntegration = z.infer<typeof CreateIntegrationSchema>;

export const UpdateIntegrationSchema = z.object({
  id: z.number().int().positive(),
  name: z.string().optional(),
  description: z.string().optional(),
  config: z.record(z.unknown()).optional(),
  credentials: z.record(z.unknown()).optional(),
  isActive: z.boolean().optional(),
});

export type UpdateIntegration = z.infer<typeof UpdateIntegrationSchema>;

export const ListIntegrationsSchema = z.object({
  limit: z.number().int().default(50),
  offset: z.number().int().default(0),
  type: z.enum(["webhook", "api", "oauth", "service"]).optional(),
});

export type ListIntegrations = z.infer<typeof ListIntegrationsSchema>;

// ==================== OAUTH CLIENTS ====================
export const CreateOAuthClientSchema = z.object({
  name: z.string().min(1).max(255),
  description: z.string().optional(),
  redirectUris: z.array(z.string().url()).min(1),
  grantTypes: z.array(z.enum(["authorization_code", "client_credentials", "refresh_token"])).min(1),
  scopes: z.array(z.string()).min(1),
});

export type CreateOAuthClient = z.infer<typeof CreateOAuthClientSchema>;

export const UpdateOAuthClientSchema = z.object({
  id: z.number().int().positive(),
  name: z.string().optional(),
  description: z.string().optional(),
  redirectUris: z.array(z.string().url()).optional(),
  grantTypes: z.array(z.string()).optional(),
  scopes: z.array(z.string()).optional(),
  isActive: z.boolean().optional(),
});

export type UpdateOAuthClient = z.infer<typeof UpdateOAuthClientSchema>;

export const ListOAuthClientsSchema = z.object({
  limit: z.number().int().default(50),
  offset: z.number().int().default(0),
});

export type ListOAuthClients = z.infer<typeof ListOAuthClientsSchema>;

export const AuthorizeOAuthSchema = z.object({
  clientId: z.string(),
  redirectUri: z.string().url(),
  responseType: z.literal("code"),
  scope: z.array(z.string()),
  state: z.string().optional(),
});

export type AuthorizeOAuth = z.infer<typeof AuthorizeOAuthSchema>;

export const TokenExchangeSchema = z.object({
  grantType: z.enum(["authorization_code", "client_credentials", "refresh_token"]),
  clientId: z.string(),
  clientSecret: z.string(),
  code: z.string().optional(),
  redirectUri: z.string().optional(),
  refreshToken: z.string().optional(),
  scope: z.string().optional(),
});

export type TokenExchange = z.infer<typeof TokenExchangeSchema>;

export const RevokeOAuthSchema = z.object({
  token: z.string(),
  clientId: z.string(),
  clientSecret: z.string(),
});

export type RevokeOAuth = z.infer<typeof RevokeOAuthSchema>;

// ==================== RATE LIMITS ====================
export const SetRateLimitSchema = z.object({
  integrationId: z.number().int().positive().optional(),
  oauthClientId: z.number().int().positive().optional(),
  requestsPerSecond: z.number().int().positive(),
  requestsPerMinute: z.number().int().positive(),
  requestsPerHour: z.number().int().positive(),
  requestsPerDay: z.number().int().positive(),
  burstSize: z.number().int().default(10),
});

export type SetRateLimit = z.infer<typeof SetRateLimitSchema>;

export const CheckRateLimitSchema = z.object({
  integrationId: z.number().int().positive().optional(),
  oauthClientId: z.number().int().positive().optional(),
});

export type CheckRateLimit = z.infer<typeof CheckRateLimitSchema>;

// ==================== ANALYTICS ====================
export const ListAnalyticsSchema = z.object({
  limit: z.number().int().default(100),
  offset: z.number().int().default(0),
  integrationId: z.number().int().optional(),
  statusCode: z.number().int().optional(),
  startDate: z.string().datetime().optional(),
  endDate: z.string().datetime().optional(),
});

export type ListAnalytics = z.infer<typeof ListAnalyticsSchema>;

export const AnalyticsSummarySchema = z.object({
  integrationId: z.number().int().optional(),
  startDate: z.string().datetime().optional(),
  endDate: z.string().datetime().optional(),
});

export type AnalyticsSummary = z.infer<typeof AnalyticsSummarySchema>;

// ==================== AUDIT LOGS ====================
export const ListAuditLogsSchema = z.object({
  limit: z.number().int().default(100),
  offset: z.number().int().default(0),
  userId: z.number().int().optional(),
  action: z.string().optional(),
  resourceType: z.string().optional(),
  startDate: z.string().datetime().optional(),
  endDate: z.string().datetime().optional(),
});

export type ListAuditLogs = z.infer<typeof ListAuditLogsSchema>;

export const GetAuditLogDetailsSchema = z.object({
  id: z.number().int().positive(),
});

export type GetAuditLogDetails = z.infer<typeof GetAuditLogDetailsSchema>;
