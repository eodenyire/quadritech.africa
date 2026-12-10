# QCC (Command Center) - Deployment Guide

## Overview

QCC (Quadritech Command Center) is the corporate control plane for the Quadritech 13-service ecosystem. It manages:

- **Tenants & Organizations**: Multi-tenant administration
- **Subscriptions**: Billing and plan management
- **Product Registry**: Catalog of all 12 services
- **Entitlements**: Product access control per tenant
- **Health Monitoring**: Continuous health checks on all services
- **Audit Logging**: Immutable compliance audit trail
- **Website CMS**: Corporate website and documentation management
- **Demo Environments**: Product demo provisioning and management

## Architecture

```
┌─────────────────────────────────────────────────────────┐
│                     QCC (Port 3000)                     │
├─────────────────────────────────────────────────────────┤
│                                                         │
│  Express Server + tRPC API                              │
│  ├── Tenant Management                                  │
│  ├── Subscription Management                            │
│  ├── Product Registry                                   │
│  ├── Entitlements (access control)                      │
│  ├── Health Aggregation                                 │
│  ├── Audit Logging                                      │
│  ├── CMS Management (content)                           │
│  └── Demo Management                                    │
│                                                         │
│  Database: MySQL (Drizzle ORM)                          │
│  - 15 tables covering all domains                       │
│  - Immutable audit logs                                 │
│  - Multi-tenant isolation                               │
└─────────────────────────────────────────────────────────┘
              ↓ (HTTP/REST calls only)
┌─────────────────────────────────────────────────────────┐
│          12 Quadritech Services (Product APIs)          │
├─────────────────────────────────────────────────────────┤
│ QI (3001) │ WRK (3002) │ AI (3003) │ OPS (3004) │ ...  │
└─────────────────────────────────────────────────────────┘
```

**Key Principle**: QCC **never accesses product databases directly**. All communication is via product APIs and HTTP health checks.

## Prerequisites

- Node.js 20+
- MySQL 8.0+
- npm or yarn

## Installation

### 1. Install Dependencies

```bash
cd Services/quadritech-qcc
npm install
```

### 2. Setup Environment

Create `.env` file:

```env
# Server
PORT=3000
NODE_ENV=development

# Database
DB_HOST=localhost
DB_PORT=3306
DB_USER=root
DB_PASSWORD=your_password
DB_NAME=quadritech_qcc

# JWT
JWT_SECRET=your-jwt-secret-key-min-32-chars

# CORS
ALLOWED_ORIGINS=http://localhost:5173,http://localhost:3000

# QI (Identity Service) - for staff authentication
QI_SERVICE_URL=http://localhost:3001
QI_API_KEY=your-qi-api-key

# Optional: OpenTelemetry
OTEL_EXPORTER_OTLP_ENDPOINT=http://localhost:4318
```

### 3. Create Database

```bash
# Create database
mysql -u root -p -e "CREATE DATABASE quadritech_qcc CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;"

# Run migrations
npm run db:push
```

## Development

### Start Dev Server

```bash
npm run dev
```

Server runs at `http://localhost:3000`

API: `http://localhost:3000/trpc`
Health: `http://localhost:3000/health`

### Database Studio

```bash
npm run db:studio
```

Opens Drizzle Studio at `http://localhost:5555`

## Project Structure

```
Services/quadritech-qcc/
├── src/
│   ├── server.ts                      # Express entry point
│   ├── index.ts                       # Package exports
│   │
│   ├── middleware/
│   │   └── auth.ts                   # Auth & CORS middleware
│   │
│   ├── trpc/
│   │   ├── init.ts                   # tRPC setup
│   │   ├── router.ts                 # Main router
│   │   └── routers/
│   │       ├── tenant.ts             # Tenant management (CRUD)
│   │       ├── subscription.ts       # Subscription management
│   │       ├── product.ts            # Product registry & versioning
│   │       └── audit.ts              # Immutable audit log
│   │
│   ├── db/
│   │   ├── schema.ts                 # 15 tables (Drizzle)
│   │   ├── client.ts                 # DB connection
│   │   └── drizzle.config.ts         # Drizzle config
│   │
│   ├── services/
│   │   ├── entitlementService.ts    # Product access control
│   │   └── healthService.ts         # Product health aggregation
│   │
│   └── utils/
│       ├── auth.ts                   # JWT verification
│       └── errors.ts                 # Error handling
│
├── package.json
├── tsconfig.json
├── .env.example
└── DEPLOYMENT_GUIDE.md (this file)
```

## API Routers

### 1. Tenant Router (`/trpc/tenant.*)

```typescript
tenant.list()              // List all tenants (admin)
tenant.get(id)             // Get tenant by ID
tenant.bySlug(slug)        // Get tenant by slug
tenant.create(data)        // Create new tenant (admin)
tenant.update(id, data)    // Update tenant
tenant.suspend(id)         // Suspend tenant
tenant.offboard(id)        // Offboard tenant
```

### 2. Subscription Router (`/trpc/subscription.*)

```typescript
subscription.listForTenant(tenant_id)
subscription.get(id)
subscription.create(tenant_id, plan)
subscription.update(id, updates)
subscription.cancel(id, reason)
subscription.upgrade(id, new_plan)
```

### 3. Product Router (`/trpc/product.*)

```typescript
product.list(status?)      // List products (Q1-Q12)
product.get(id)            // Get product details
product.byCode(code)       // Get by code (QI, WRK, AI, etc.)
product.create(data)       // Register new product (admin)
product.update(id, data)   // Update product info
product.publishVersion()   // Publish new version
product.listVersions()     // Product version history
product.updateStatus()     // Available/Beta/Deprecated
```

### 4. Audit Router (`/trpc/audit.*)

```typescript
audit.list(filters)        // List audit logs (admin)
audit.get(id)              // Get audit log
audit.getResourceTrail()   // Change history for resource
audit.getByActor()         // User's actions
audit.getByAction()        // All instances of action
audit.stats()              // Activity summary
audit.export()             // Export logs (JSON/CSV)
```

## Services

### Entitlement Service

Controls which products are available to which tenants.

```typescript
checkEntitlement({ tenant_id, product_id })    // Check access
grantEntitlement({ tenant_id, product_id })    // Grant access
revokeEntitlement({ tenant_id, product_id })   // Remove access
listTenantEntitlements(tenant_id)               // User's products
listProductEntitlements(product_id)             // Product users
```

### Health Service

Aggregates health from all 12 services via HTTP /health endpoints.

```typescript
checkProductHealth(product_id)        // Single service health
checkAllProductHealth()                // All services health
getProductHealthStatus(product_id)     // Current status
getHealthDashboard()                   // Dashboard summary
```

## Authentication

QCC uses **JWT tokens issued by QI (Identity Service)**. 

Tokens must include:
- `sub`: User ID
- `email`: User email
- `name`: User name
- `roles`: Array of roles (e.g., ["staff", "admin"])
- `exp`: Expiration time

Include token in requests:

```bash
curl http://localhost:3000/trpc/health \
  -H "Authorization: Bearer <jwt_token>"
```

## Database Schema

15 tables cover all operational domains:

```
Core Entities:
├── tenants                 # Organizations
├── subscriptions           # Billing/plans
├── products                # Service registry (Q1-Q12)
├── product_versions        # Version history
├── entitlements            # Access control

Operations:
├── content                 # CMS pages/articles
├── content_versions        # Content history
├── demos                   # Demo environments
├── demo_accounts           # Demo user accounts
├── product_health          # Health status

Management:
├── integrations            # Third-party integrations
├── audit_logs              # Immutable audit trail
├── notifications           # User notifications
└── settings                # Corporate settings
```

## Deployment

### Docker

```dockerfile
FROM node:20-alpine
WORKDIR /app
COPY package*.json ./
RUN npm ci --only=production
COPY dist ./dist
ENV NODE_ENV=production
EXPOSE 3000
CMD ["node", "dist/server.js"]
```

Build:
```bash
npm run build
docker build -t quadritech-qcc:latest .
```

Run:
```bash
docker run -p 3000:3000 \
  -e DB_HOST=mysql \
  -e DB_USER=root \
  -e DB_PASSWORD=password \
  -e JWT_SECRET=your-secret \
  quadritech-qcc:latest
```

### Docker Compose

```yaml
version: "3.8"

services:
  qcc:
    build: ./Services/quadritech-qcc
    ports:
      - "3000:3000"
    environment:
      DB_HOST: mysql
      DB_USER: root
      DB_PASSWORD: password
      DB_NAME: quadritech_qcc
      JWT_SECRET: dev-secret
    depends_on:
      - mysql

  mysql:
    image: mysql:8.0
    environment:
      MYSQL_ROOT_PASSWORD: password
      MYSQL_DATABASE: quadritech_qcc
    volumes:
      - qcc_db:/var/lib/mysql

volumes:
  qcc_db:
```

Start:
```bash
docker-compose up
```

## Testing QCC

### Health Check

```bash
curl http://localhost:3000/health
```

### Authenticate

Get JWT from QI service, then:

```bash
curl http://localhost:3000/trpc/status \
  -H "Authorization: Bearer <token>"
```

### Create Tenant

```bash
curl -X POST http://localhost:3000/trpc/tenant.create \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer <token>" \
  -d '{
    "json": {
      "name": "ACME Corp",
      "slug": "acme-corp",
      "subscription_tier": "professional"
    }
  }'
```

### List Products

```bash
curl http://localhost:3000/trpc/product.list \
  -H "Authorization: Bearer <token>"
```

## Monitoring

### Health Endpoint

```bash
curl http://localhost:3000/health
```

Response:
```json
{
  "status": "ok",
  "service": "qcc",
  "version": "1.0.0",
  "environment": "development",
  "timestamp": "2024-11-23T10:30:00Z"
}
```

### Logs

Logs include:
- Request/response times
- Database queries
- Authentication events
- Audit trail entries
- Service health checks

## Security Considerations

1. **JWT Secrets**: Use strong, random secrets (min 32 chars)
2. **Database**: Enable SSL/TLS connections
3. **CORS**: Restrict to known origins only
4. **Rate Limiting**: Consider adding rate limits for public endpoints
5. **Audit Logs**: Enable immutable log storage
6. **Data Residency**: Respect data residency settings per tenant

## Troubleshooting

### Database Connection Error

```
Error: connect ECONNREFUSED 127.0.0.1:3306
```

Check MySQL is running:
```bash
mysql -u root -p -e "SELECT 1;"
```

### JWT Token Error

```
Error: Invalid or expired token
```

Ensure token is from QI service and not expired:
```bash
curl http://localhost:3001/health  # Verify QI is running
```

### Tenant Not Found

Ensure tenant exists:
```bash
# List tenants
curl http://localhost:3000/trpc/tenant.list \
  -H "Authorization: Bearer <token>"
```

## Next Steps

**Phase 3 (Content/CMS Router)**:
- Website content management
- Editorial workflow
- Publication scheduling

**Phase 4 (Demo Router)**:
- Demo environment provisioning
- Synthetic account management
- Reset & lifecycle

**Phase 5 (Integration Router)**:
- Third-party integrations
- Webhooks
- Sync management

**Phase 6 (Frontend)**:
- React admin dashboard
- Next.js deployment
- Real-time updates (Socket.io)

**Phase 7 (Security & Compliance)**:
- RBAC (role-based access control)
- Separation of duties
- Compliance reporting

## Support

For issues, see the comprehensive test documentation in the root directory.

---

**Version**: 1.0.0  
**Last Updated**: November 23, 2024  
**Service Code**: QCC  
**Port**: 3000
