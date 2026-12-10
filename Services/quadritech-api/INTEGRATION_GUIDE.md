# API & Integration Gateway Service - Integration Guide

This guide provides detailed instructions for integrating with the API & Integration Gateway Service and using its features.

## Table of Contents
1. [Service Overview](#service-overview)
2. [API Routes Management](#api-routes-management)
3. [Webhook Configuration](#webhook-configuration)
4. [OAuth 2.0 Integration](#oauth-20-integration)
5. [Rate Limiting](#rate-limiting)
6. [Analytics & Monitoring](#analytics--monitoring)
7. [Audit Logging](#audit-logging)
8. [Error Handling](#error-handling)

## Service Overview

### Service Details
- **Name**: Quadritech API & Integration Gateway
- **Port**: 3012
- **API Type**: tRPC + REST
- **Authentication**: JWT + OAuth 2.0
- **Database**: MySQL 8.0+

### Health Check
```bash
GET http://localhost:3012/health

Response:
{
  "status": "ok",
  "service": "API & Integration Gateway (API)",
  "port": 3012,
  "environment": "production",
  "timestamp": "2024-01-15T10:00:00Z"
}
```

### Service Info
```bash
GET http://localhost:3012/info

Response:
{
  "service": "Quadritech API & Integration Gateway",
  "version": "1.0.0",
  "features": [
    "API Route Management",
    "Webhook Configuration & Delivery",
    "OAuth 2.0 Support",
    "Rate Limiting",
    "API Analytics",
    "Audit Logging",
    "Integration Management"
  ]
}
```

## API Routes Management

### Create API Version

First, create an API version to organize your routes:

```bash
POST http://localhost:3012/trpc/versions.create

Request:
{
  "name": "Public API",
  "version": "1.0.0",
  "description": "Public API v1"
}

Response:
{
  "id": 1,
  "success": true
}
```

### Create API Route

Define an API endpoint with request/response schemas:

```bash
POST http://localhost:3012/trpc/routes.create

Request:
{
  "apiVersionId": 1,
  "path": "/api/v1/users",
  "method": "GET",
  "description": "List all users",
  "requestSchema": {
    "type": "object",
    "properties": {
      "limit": { "type": "integer", "default": 50 },
      "offset": { "type": "integer", "default": 0 }
    }
  },
  "responseSchema": {
    "type": "object",
    "properties": {
      "data": { "type": "array" },
      "total": { "type": "integer" }
    }
  },
  "rateLimit": 1000
}

Response:
{
  "id": 1,
  "success": true
}
```

### List Routes

```bash
POST http://localhost:3012/trpc/routes.list

Request:
{
  "apiVersionId": 1,
  "limit": 50,
  "offset": 0
}

Response:
{
  "data": [
    {
      "id": 1,
      "path": "/api/v1/users",
      "method": "GET",
      "rateLimit": 1000,
      "createdAt": "2024-01-15T10:00:00Z"
    }
  ],
  "meta": {
    "limit": 50,
    "offset": 0,
    "total": 1,
    "hasMore": false
  },
  "timestamp": "2024-01-15T10:00:00Z"
}
```

### Deprecate Route

Mark an API route as deprecated:

```bash
POST http://localhost:3012/trpc/routes.deprecate

Request:
{
  "id": 1
}

Response:
{
  "success": true
}
```

## Webhook Configuration

### Create Webhook

Configure a webhook to receive events:

```bash
POST http://localhost:3012/trpc/webhooks.create

Request:
{
  "integrationId": 1,
  "name": "User Events Webhook",
  "description": "Receives user-related events",
  "targetUrl": "https://example.com/webhooks/users",
  "events": [
    "user.created",
    "user.updated",
    "user.deleted"
  ],
  "maxRetries": 3,
  "retryBackoff": 1000,
  "timeout": 30000
}

Response:
{
  "id": 1,
  "secret": "whsec_abc123def456...",
  "success": true
}
```

**Note**: Store the `secret` securely - it's used for HMAC signature verification.

### Webhook Payload Verification

Verify webhook signatures using the secret:

```javascript
const crypto = require('crypto');

function verifyWebhookSignature(payload, signature, secret) {
  const hmac = crypto
    .createHmac('sha256', secret)
    .update(JSON.stringify(payload))
    .digest('hex');
  
  return hmac === signature;
}
```

### Test Webhook

Send a test event to verify webhook configuration:

```bash
POST http://localhost:3012/trpc/webhooks.test

Request:
{
  "webhookId": 1,
  "eventType": "user.created",
  "payload": {
    "userId": 123,
    "email": "user@example.com",
    "createdAt": "2024-01-15T10:00:00Z"
  }
}

Response:
{
  "success": true,
  "eventId": 1
}
```

### Track Webhook Deliveries

Monitor webhook delivery attempts:

```bash
POST http://localhost:3012/trpc/webhooks.getDeliveries

Request:
{
  "webhookId": 1,
  "limit": 50,
  "offset": 0
}

Response:
{
  "data": [
    {
      "id": 1,
      "webhookId": 1,
      "status": "delivered",
      "attempt": 1,
      "httpStatus": 200,
      "deliveredAt": "2024-01-15T10:00:05Z",
      "createdAt": "2024-01-15T10:00:00Z"
    },
    {
      "id": 2,
      "webhookId": 1,
      "status": "failed",
      "attempt": 1,
      "httpStatus": 500,
      "error": "Internal Server Error",
      "nextRetryAt": "2024-01-15T10:00:02Z",
      "createdAt": "2024-01-15T10:00:00Z"
    }
  ],
  "meta": {
    "limit": 50,
    "offset": 0,
    "total": 2
  }
}
```

### Webhook Retry Logic

The system automatically retries failed deliveries with exponential backoff:

- **Initial attempt**: Immediately
- **Retry 1**: 1 second
- **Retry 2**: 2 seconds
- **Retry 3**: 4 seconds

Configure via `maxRetries` and `retryBackoff` parameters.

## OAuth 2.0 Integration

### Create OAuth Client

Register an application for OAuth access:

```bash
POST http://localhost:3012/trpc/oauth.clients.create

Request:
{
  "name": "Mobile Application",
  "description": "iOS and Android app",
  "redirectUris": [
    "myapp://callback",
    "https://localhost:3000/callback"
  ],
  "grantTypes": [
    "authorization_code",
    "refresh_token"
  ],
  "scopes": [
    "read:users",
    "write:users",
    "read:profile"
  ]
}

Response:
{
  "id": 1,
  "clientId": "client_123abc...",
  "clientSecret": "secret_456def...",
  "success": true
}
```

**Important**: Store `clientSecret` securely - it's never returned again.

### Authorization Code Flow

#### 1. Request Authorization Code

```bash
POST http://localhost:3012/trpc/oauth.authorize

Request:
{
  "clientId": "client_123abc...",
  "redirectUri": "myapp://callback",
  "responseType": "code",
  "scope": ["read:users", "write:users"],
  "state": "random_state_value"
}

Response:
{
  "success": true,
  "code": "auth_code_xyz789...",
  "state": "random_state_value"
}
```

#### 2. Exchange Authorization Code for Token

```bash
POST http://localhost:3012/trpc/oauth.token

Request:
{
  "grantType": "authorization_code",
  "clientId": "client_123abc...",
  "clientSecret": "secret_456def...",
  "code": "auth_code_xyz789...",
  "redirectUri": "myapp://callback"
}

Response:
{
  "accessToken": "eyJhbGciOiJIUzI1NiIs...",
  "tokenType": "Bearer",
  "expiresIn": 3600
}
```

### Client Credentials Flow

For server-to-server authentication:

```bash
POST http://localhost:3012/trpc/oauth.token

Request:
{
  "grantType": "client_credentials",
  "clientId": "client_123abc...",
  "clientSecret": "secret_456def...",
  "scope": "read:users"
}

Response:
{
  "accessToken": "eyJhbGciOiJIUzI1NiIs...",
  "tokenType": "Bearer",
  "expiresIn": 3600
}
```

### Using OAuth Tokens

Include token in API requests:

```bash
GET http://localhost:3012/api/users
Authorization: Bearer eyJhbGciOiJIUzI1NiIs...
```

### Revoke Token

Invalidate a token:

```bash
POST http://localhost:3012/trpc/oauth.revoke

Request:
{
  "token": "eyJhbGciOiJIUzI1NiIs...",
  "clientId": "client_123abc...",
  "clientSecret": "secret_456def..."
}

Response:
{
  "success": true
}
```

## Rate Limiting

### Configure Rate Limits

Set rate limiting rules for an integration or OAuth client:

```bash
POST http://localhost:3012/trpc/rateLimits.set

Request:
{
  "integrationId": 1,
  "requestsPerSecond": 100,
  "requestsPerMinute": 5000,
  "requestsPerHour": 100000,
  "requestsPerDay": 1000000,
  "burstSize": 10
}

Response:
{
  "id": 1,
  "success": true
}
```

### Check Rate Limit Status

```bash
POST http://localhost:3012/trpc/rateLimits.check

Request:
{
  "integrationId": 1
}

Response:
{
  "allowed": true,
  "remaining": 99,
  "resetAt": "2024-01-15T10:01:00Z"
}
```

### Rate Limit Headers

API responses include rate limit information:

```
HTTP/1.1 200 OK
X-RateLimit-Limit: 100
X-RateLimit-Remaining: 99
X-RateLimit-Reset: 1705318800
```

When rate limited:

```
HTTP/1.1 429 Too Many Requests
Retry-After: 60
X-RateLimit-Remaining: 0
X-RateLimit-Reset: 1705318800
```

## Analytics & Monitoring

### View Usage Analytics

```bash
POST http://localhost:3012/trpc/analytics.list

Request:
{
  "limit": 100,
  "offset": 0,
  "startDate": "2024-01-01T00:00:00Z",
  "endDate": "2024-01-31T23:59:59Z",
  "integrationId": 1,
  "statusCode": 200
}

Response:
{
  "data": [
    {
      "id": 1,
      "apiRouteId": 1,
      "integrationId": 1,
      "method": "GET",
      "path": "/api/v1/users",
      "statusCode": 200,
      "responseTime": 45,
      "requestSize": 256,
      "responseSize": 1024,
      "timestamp": "2024-01-15T10:00:00Z"
    }
  ],
  "meta": {
    "limit": 100,
    "offset": 0,
    "total": 1250
  }
}
```

### Get Analytics Summary

```bash
POST http://localhost:3012/trpc/analytics.summary

Request:
{
  "integrationId": 1,
  "startDate": "2024-01-01T00:00:00Z",
  "endDate": "2024-01-31T23:59:59Z"
}

Response:
{
  "totalRequests": 50000,
  "successRate": 98.5,
  "averageResponseTime": 125,
  "topEndpoints": [
    {
      "path": "/api/v1/users",
      "method": "GET",
      "count": 15000,
      "avgResponseTime": 100
    }
  ]
}
```

## Audit Logging

### Query Audit Logs

```bash
POST http://localhost:3012/trpc/audit.logs

Request:
{
  "limit": 100,
  "offset": 0,
  "userId": 1,
  "action": "CREATE",
  "resourceType": "webhook",
  "startDate": "2024-01-01T00:00:00Z",
  "endDate": "2024-01-31T23:59:59Z"
}

Response:
{
  "data": [
    {
      "id": 1,
      "userId": 1,
      "action": "CREATE",
      "resourceType": "webhook",
      "resourceId": "1",
      "details": {
        "name": "User Events",
        "targetUrl": "https://example.com/webhooks"
      },
      "status": "success",
      "ipAddress": "192.168.1.1",
      "userAgent": "Mozilla/5.0...",
      "timestamp": "2024-01-15T10:00:00Z"
    }
  ],
  "meta": {
    "limit": 100,
    "offset": 0,
    "total": 2500
  }
}
```

### Get Audit Log Details

```bash
POST http://localhost:3012/trpc/audit.details

Request:
{
  "id": 1
}

Response:
{
  "data": {
    "id": 1,
    "userId": 1,
    "action": "UPDATE",
    "resourceType": "integration",
    "resourceId": "5",
    "changesBefore": {
      "isActive": true
    },
    "changesAfter": {
      "isActive": false
    },
    "status": "success",
    "timestamp": "2024-01-15T10:00:00Z"
  }
}
```

### Audit Log Retention

- **Retention Period**: 365 days (configurable)
- **Automatic Cleanup**: Daily at midnight
- **Coverage**: 100% of operations (CREATE, UPDATE, DELETE)

## Error Handling

### Standard Error Response

```json
{
  "error": {
    "code": "INTERNAL_SERVER_ERROR",
    "message": "Failed to process request",
    "details": {
      "field": "email",
      "issue": "Invalid email format"
    }
  },
  "timestamp": "2024-01-15T10:00:00Z"
}
```

### Common Error Codes

| Code | Status | Description |
|------|--------|-------------|
| `UNAUTHORIZED` | 401 | Missing or invalid authentication |
| `FORBIDDEN` | 403 | Insufficient permissions |
| `NOT_FOUND` | 404 | Resource not found |
| `BAD_REQUEST` | 400 | Invalid input parameters |
| `CONFLICT` | 409 | Resource already exists |
| `RATE_LIMITED` | 429 | Rate limit exceeded |
| `INTERNAL_SERVER_ERROR` | 500 | Server error |

### Retry Strategy

For failed requests, implement exponential backoff:

```javascript
async function retryRequest(fn, maxAttempts = 3, baseDelay = 1000) {
  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      return await fn();
    } catch (error) {
      if (attempt === maxAttempts) throw error;
      
      // Exponential backoff
      const delay = baseDelay * Math.pow(2, attempt - 1);
      await new Promise(resolve => setTimeout(resolve, delay));
    }
  }
}
```

## Integration Examples

### Webhook Receiver Implementation

```javascript
const express = require('express');
const crypto = require('crypto');

const app = express();
app.use(express.json());

const WEBHOOK_SECRET = 'whsec_abc123...'; // Store securely

function verifySignature(payload, signature) {
  const hmac = crypto
    .createHmac('sha256', WEBHOOK_SECRET)
    .update(JSON.stringify(payload))
    .digest('hex');
  
  return hmac === signature;
}

app.post('/webhooks/users', (req, res) => {
  const signature = req.headers['x-webhook-signature'];
  
  if (!verifySignature(req.body, signature)) {
    return res.status(401).json({ error: 'Invalid signature' });
  }
  
  const event = req.body;
  
  switch (event.type) {
    case 'user.created':
      console.log('New user:', event.data);
      break;
    case 'user.updated':
      console.log('User updated:', event.data);
      break;
  }
  
  res.json({ success: true });
});

app.listen(3000);
```

### OAuth Client Implementation

```javascript
const axios = require('axios');

class OAuthClient {
  constructor(clientId, clientSecret) {
    this.clientId = clientId;
    this.clientSecret = clientSecret;
    this.tokenUrl = 'http://localhost:3012/trpc/oauth.token';
  }
  
  async getToken() {
    const response = await axios.post(this.tokenUrl, {
      grantType: 'client_credentials',
      clientId: this.clientId,
      clientSecret: this.clientSecret
    });
    
    return response.data.accessToken;
  }
  
  async apiRequest(method, path, data = null) {
    const token = await this.getToken();
    
    const response = await axios({
      method,
      url: `http://localhost:3012${path}`,
      headers: {
        'Authorization': `Bearer ${token}`
      },
      data
    });
    
    return response.data;
  }
}

// Usage
const client = new OAuthClient('client_id', 'client_secret');
const users = await client.apiRequest('GET', '/api/v1/users');
```

## Support

For issues or questions, refer to:
- Main README.md for setup and configuration
- IMPLEMENTATION_SUMMARY.md for technical details
- tRPC documentation: https://trpc.io/
