/**
 * Core type definitions for API Gateway Service
 */

export interface AuthContext {
  userId?: number;
  apiKey?: string;
  integrationId?: number;
  oauthClientId?: string;
  scopes?: string[];
}

export interface AuditLog {
  id: number;
  userId?: number;
  action: string;
  resourceType: string;
  resourceId: string;
  details?: Record<string, unknown>;
  ipAddress?: string;
  userAgent?: string;
  createdAt: Date;
}

export interface WebhookDelivery {
  id: number;
  webhookId: number;
  eventType: string;
  payload: Record<string, unknown>;
  status: 'pending' | 'delivered' | 'failed' | 'retrying';
  attempts: number;
  lastAttemptAt?: Date;
  nextRetryAt?: Date;
  error?: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface RateLimitInfo {
  limit: number;
  remaining: number;
  reset: number;
  retryAfter?: number;
}

export interface ApiAnalytics {
  id: number;
  apiRouteId: number;
  integrationId?: number;
  method: string;
  path: string;
  statusCode: number;
  responseTime: number;
  requestSize: number;
  responseSize: number;
  timestamp: Date;
}

export interface OAuth2Context {
  clientId: string;
  scopes: string[];
  grantType: 'authorization_code' | 'client_credentials' | 'refresh_token';
  expiresAt: number;
  refreshToken?: string;
}

export interface IntegrationConfig {
  id: number;
  name: string;
  type: string;
  config: Record<string, unknown>;
  isActive: boolean;
  credentials?: Record<string, unknown>;
}

export interface ApiRoute {
  id: number;
  path: string;
  method: string;
  description?: string;
  apiVersionId: number;
  rateLimit: number;
}

export interface WebhookEvent {
  id: number;
  webhookId: number;
  event: string;
  payload: Record<string, unknown>;
  deliveryId: number;
  createdAt: Date;
}
