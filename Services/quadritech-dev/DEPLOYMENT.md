# Developer Platform (DEV) Service - Deployment Guide

## Overview
The Developer Platform service provides complete API product management, developer app lifecycle, API credentials, usage analytics, and SDK distribution for the Quadritech ecosystem.

**Service Architecture:**
- **Port:** 3010
- **Language:** TypeScript/Node.js
- **Database:** MySQL (shared)
- **ORM:** Drizzle ORM
- **API:** tRPC + REST (admin)
- **Auth:** JWT + API Keys

---

## Database Setup

### 1. Create Database Tables
Run the migration file to create all 12 tables:

```bash
# Using Drizzle migrations
npm run db:push

# Or manually run:
mysql -h localhost -u quadritech_user -p quadritech_dev < src/db/migrations/0001_dev_schema.sql
```

### 2. Database Schema (12 tables)
- **api_products** - API product definitions
- **api_endpoints** - Individual API endpoints
- **api_credentials** - API keys and secrets
- **developer_apps** - Developer applications
- **api_usage_logs** - Request tracking
- **api_quotas** - Rate limits and quotas
- **documentation** - API docs storage
- **sdk_packages** - SDK versions
- **api_versions** - API version management
- **developer_portal_users** - Portal user access
- **oauth_applications** - OAuth2 app registrations
- **dev_audit_log** - Complete audit trail

---

## Environment Setup

### 1. Create `.env` file from template
```bash
cp .env.example .env
```

### 2. Configure environment variables
```env
# Server
NODE_ENV=production
PORT=3010
API_BASE_URL=https://api.quadritech.dev

# Database
DATABASE_URL=mysql://quadritech_user:password@localhost:3306/quadritech_dev

# Authentication
JWT_SECRET=<generate-secure-random-string>
IDENTITY_SERVICE_URL=http://localhost:3001
IDENTITY_API_KEY=<get-from-identity-service>

# Rate Limiting
RATE_LIMIT_WINDOW_MS=60000
RATE_LIMIT_MAX_REQUESTS=1000

# CORS
CORS_ORIGIN=https://qcc.quadritech.dev,https://app.quadritech.dev

# Logging
LOG_LEVEL=info
```

---

## Installation & Building

### 1. Install Dependencies
```bash
npm install
```

### 2. TypeScript Build
```bash
npm run build
```

### 3. Type Checking
```bash
npm run type-check
```

---

## Running the Service

### Development Mode
```bash
npm run dev
```

### Production Mode
```bash
npm run build
npm start
```

### Docker
```bash
docker build -t quadritech-dev:1.0.0 .
docker run -p 3010:3010 --env-file .env quadritech-dev:1.0.0
```

---

## API Endpoints

### tRPC Routes (Auto-discovered)
Base: `http://localhost:3010/trpc`

**Products Router:**
- `products.list` - List all API products
- `products.create` - Create new product
- `products.update` - Update product
- `products.delete` - Archive product
- `products.getById` - Get product details

**Endpoints Router:**
- `endpoints.list` - List API endpoints
- `endpoints.create` - Create endpoint
- `endpoints.update` - Update endpoint
- `endpoints.delete` - Archive endpoint

**Credentials Router:**
- `credentials.create` - Generate API key/secret
- `credentials.list` - List active keys
- `credentials.revoke` - Revoke key

**Usage Router:**
- `usage.getStats` - Get usage statistics
- `usage.getDetailedLogs` - Get request logs
- `usage.exportUsageReport` - Export CSV

**Quotas Router:**
- `quotas.getForApp` - Get quota limits
- `quotas.update` - Update quota
- `quotas.checkLimit` - Check current usage

**OAuth Router:**
- `oauth.createApp` - Register OAuth2 app
- `oauth.getAuthorizationUrl` - Start OAuth flow
- `oauth.exchangeCode` - Exchange for token
- `oauth.revokeToken` - Revoke OAuth token

**Documentation Router:**
- `docs.create` - Add API documentation
- `docs.update` - Update documentation
- `docs.list` - List all docs

**SDK Router:**
- `sdk.list` - List available SDKs
- `sdk.getVersions` - Get SDK versions
- `sdk.download` - Download SDK package

**Audit Router:**
- `audit.list` - Get audit logs
- `audit.search` - Search logs
- `audit.export` - Export audit trail

### REST Admin API
Base: `http://localhost:3010/admin/dev`

**Products:**
- `GET /products` - List products
- `POST /products` - Create product
- `PUT /products/:id` - Update product
- `DELETE /products/:id` - Archive product

**Endpoints:**
- `GET /endpoints` - List endpoints
- `POST /endpoints` - Create endpoint
- `PUT /endpoints/:id` - Update endpoint
- `DELETE /endpoints/:id` - Archive endpoint

**Apps:**
- `GET /apps` - List developer apps
- `POST /apps` - Create app

**Credentials:**
- `GET /credentials` - List API keys
- `POST /credentials` - Generate new key
- `DELETE /credentials/:id` - Revoke key

**Usage & Quotas:**
- `GET /usage` - Get usage stats
- `GET /quotas` - Get quota info
- `PUT /quotas/:id` - Update quota

**Audit:**
- `GET /audit` - Get audit logs

---

## Health Checks

```bash
curl http://localhost:3010/health
```

Response:
```json
{
  "status": "ok",
  "service": "Developer Platform (DEV)",
  "timestamp": "2024-11-23T10:30:00.000Z"
}
```

---

## React Components

### Available Components
Located in `src/components/`:

1. **DeveloperPortal**
   - Main dashboard with product management
   - Create/edit/delete products
   - View product statistics
   - Manage documentation

2. **ApiKeyManagement**
   - Generate API keys
   - List active credentials
   - Revoke keys with confirmation
   - Copy-to-clipboard for keys
   - Scope-based permissions

3. **UsageAnalytics**
   - Real-time request metrics
   - Error rate monitoring
   - Response time analysis
   - Quota usage tracking
   - Health status indicators

4. **SdkCatalog**
   - Browse available SDKs
   - Language-specific installation
   - Code examples per language
   - Direct links to package repositories
   - Feature highlights

### Usage in React
```tsx
import {
  DeveloperPortal,
  ApiKeyManagement,
  UsageAnalytics,
  SdkCatalog,
} from '@quadritech/dev-service/components';

export function DevPage() {
  return (
    <div>
      <DeveloperPortal workspaceId="ws_123" userId="user_456" />
      <ApiKeyManagement workspaceId="ws_123" appId="app_789" userId="user_456" />
      <UsageAnalytics workspaceId="ws_123" appId="app_789" />
      <SdkCatalog workspaceId="ws_123" productId="prod_101" />
    </div>
  );
}
```

---

## Audit Logging

Every action is logged to `dev_audit_log`:

```sql
SELECT * FROM dev_audit_log
WHERE workspace_id = 'ws_123'
ORDER BY timestamp DESC
LIMIT 50;
```

**Logged Actions:**
- Product create/update/delete
- Endpoint modifications
- Credential generation/revocation
- Quota updates
- API documentation changes
- SDK uploads

---

## Integration with Other Services

### Quadritech Identity Service
- **Used for:** User authentication, JWT validation
- **Connection:** HTTP to `IDENTITY_SERVICE_URL`
- **Auth header:** `Authorization: Bearer <identity_token>`

### Enterprise Workspace (WRK)
- **Used for:** Workspace context, multi-tenancy
- **Shared workspaceId:** All queries filtered by workspace

### Command Center (QCC)
- **Used by:** Admin dashboard to manage all DEV resources
- **Admin routes:** All `/admin/dev/*` endpoints available to QCC

---

## Monitoring & Logging

### Application Logs
```bash
# Real-time logs
docker logs -f container_name

# Log level configuration
LOG_LEVEL=debug npm run dev
```

### Database Query Logging
```env
LOG_SQL=true
```

### Request Tracing
All requests include tracing headers for correlation across services:
- `x-request-id` - Unique request identifier
- `x-trace-id` - Cross-service trace
- `x-span-id` - Request span in trace

---

## Performance Optimization

### Database Indexing
All tables have comprehensive indexes on:
- workspaceId (multi-tenant isolation)
- createdAt (time-series queries)
- status (filtering)
- userId (ownership tracking)

### Caching Strategies
- Product metadata: 5 minute TTL
- SDK list: 1 hour TTL
- Usage statistics: 1 minute TTL

### Rate Limiting
- API: 1000 req/min per key
- Endpoints: 10,000 req/min per product
- Credentials: 100 req/min per app

---

## Security Considerations

### API Key Security
- Keys: Stored hashed in database
- Secrets: Never returned except on creation
- Rotation: Support key versioning
- Revocation: Immediate invalidation

### JWT Authentication
- Secret: Loaded from environment
- Expiry: Configurable (default 24h)
- Refresh: Via Identity service

### SQL Injection Prevention
- Parameterized queries via Drizzle ORM
- Input validation with Zod schemas
- No string interpolation in SQL

### CORS Security
- Whitelist specific origins
- No `*` in production

---

## Disaster Recovery

### Backup Strategy
```bash
# Daily database backup
mysqldump -h localhost -u quadritech_user -p quadritech_dev > backup.sql

# Or use automated backups
docker run --rm -v dev_db:/data mysql:8.0 mysqldump -u quadritech_user -p quadritech_dev
```

### Recovery
```bash
mysql -u quadritech_user -p quadritech_dev < backup.sql
```

---

## Troubleshooting

### Service won't start
1. Check port 3010 not in use: `lsof -i :3010`
2. Verify DATABASE_URL connection
3. Check JWT_SECRET is set
4. Review logs: `LOG_LEVEL=debug npm run dev`

### Database connection fails
1. Verify MySQL is running
2. Check credentials in .env
3. Confirm database exists: `CREATE DATABASE IF NOT EXISTS quadritech_dev;`

### tRPC routes not found
1. Ensure dev.router.ts is imported in server.ts
2. Check router exports are correct
3. Verify tRPC initialization

### React components not rendering
1. Confirm workspaceId and userId are passed
2. Check CORS settings
3. Verify API endpoints are accessible
4. Review browser console for errors

---

## Production Checklist

- [ ] DATABASE_URL set to production MySQL
- [ ] JWT_SECRET is a strong random string
- [ ] NODE_ENV set to `production`
- [ ] LOG_LEVEL set to `info` or `warn`
- [ ] CORS_ORIGIN restricted to your domain
- [ ] IDENTITY_SERVICE_URL points to prod Identity service
- [ ] Database backups configured
- [ ] Monitoring alerts set up
- [ ] SSL/TLS enabled on all endpoints
- [ ] Rate limiting configured for expected load
- [ ] All environment variables reviewed and secured
