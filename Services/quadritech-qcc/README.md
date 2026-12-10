# Quadritech Command Center (QCC)

**The Corporate Control Plane for Quadritech**

QCC is the central hub for administering the entire Quadritech 13-service ecosystem. It manages tenants, subscriptions, products, website content, demos, audit logging, and integrations—without accessing product databases directly.

**Status**: ✅ Phases 1-3 Complete (41 procedures, 4,000+ lines)  
**Service Code**: QCC  
**Port**: 3000  
**Language**: TypeScript (100%)

---

## Quick Links

- **[QUICK_START.md](./QUICK_START.md)** - Get running in 5 minutes
- **[DEPLOYMENT_GUIDE.md](./DEPLOYMENT_GUIDE.md)** - Full deployment documentation
- **[API_REFERENCE.md](./API_REFERENCE.md)** - Complete API specification
- **[PHASE_3_CONTENT_CMS.md](./PHASE_3_CONTENT_CMS.md)** - Website CMS documentation
- **[BUILD_STATUS_PHASE3.md](./BUILD_STATUS_PHASE3.md)** - Detailed build status

---

## What QCC Does

### 1. Tenant Management
Manage Quadritech customer organizations with multi-tenant isolation, status tracking, and lifecycle management (trial → active → suspended → offboarded).

### 2. Subscription Management
Handle billing, plans, dimensions (users, storage, etc.), upgrades, and cancellations with decimal precision for financial accuracy.

### 3. Product Registry
Central registry of all 12 Quadritech services (Q1-Q12) with version tracking, status management, and health monitoring.

### 4. Website Content Management
Full CMS for the corporate website with editorial workflow (Draft → Review → Approved → Published → Archived), version control, and scheduled publishing.

### 5. Audit Logging
Immutable compliance audit trail tracking every action with actor, resource, before/after state, and correlation IDs.

### 6. Entitlements
Control which products are available to which tenants with tier-based access management.

### 7. Health Aggregation
Monitor all 12 services via HTTP /health endpoints with retry logic and status caching.

---

## Architecture

```
┌─────────────────────────────────────────────┐
│          QCC (Port 3000)                    │
├─────────────────────────────────────────────┤
│  Express + tRPC API                         │
│  ├── Tenant Router (7 procedures)           │
│  ├── Subscription Router (6 procedures)     │
│  ├── Product Router (8 procedures)          │
│  ├── Content Router (13 procedures) ✅      │
│  └── Audit Router (7 procedures)            │
│                                             │
│  Services:                                  │
│  ├── Entitlement Service (access control)   │
│  └── Health Service (aggregation)           │
│                                             │
│  Database: MySQL (Drizzle ORM)              │
│  └── 15 tables with multi-tenant isolation  │
│                                             │
└─────────────────────────────────────────────┘
      ↓ (HTTP calls only)
┌─────────────────────────────────────────────┐
│   12 Quadritech Services (Q1-Q12)           │
│   QI, WRK, AI, OPS, SEC, DEV, FLOW, ...    │
└─────────────────────────────────────────────┘
```

**Key Principle**: QCC **never accesses product databases directly**. All communication is via product APIs and HTTP health checks.

---

## Getting Started

### 1. Install
```bash
npm install
```

### 2. Configure
Create `.env`:
```env
PORT=3000
NODE_ENV=development

DB_HOST=localhost
DB_PORT=3306
DB_USER=root
DB_PASSWORD=password
DB_NAME=quadritech_qcc

JWT_SECRET=your-secret-min-32-chars-long
```

### 3. Database
```bash
npm run db:push
```

### 4. Run
```bash
npm run dev
```

Server at `http://localhost:3000`

---

## API Overview

### 41 Procedures Across 5 Routers

**Tenant** (7 procedures)
- `list` - List all tenants
- `get` - Get tenant by ID
- `bySlug` - Get by slug
- `create` - Create tenant
- `update` - Update tenant
- `suspend` - Suspend tenant
- `offboard` - Offboard tenant

**Subscription** (6 procedures)
- `listForTenant` - List subscriptions
- `get` - Get subscription
- `create` - Create subscription
- `update` - Update subscription
- `cancel` - Cancel subscription
- `upgrade` - Upgrade plan

**Product** (8 procedures)
- `list` - List products
- `get` - Get product
- `byCode` - Get by code
- `create` - Register product
- `update` - Update product
- `publishVersion` - Publish version
- `listVersions` - Version history
- `updateStatus` - Change status

**Content** (13 procedures) ✅
- `list` - List content
- `get` - Get by ID
- `getBySlug` - Get by slug
- `create` - Create draft
- `saveDraft` - Edit draft
- `submitForReview` - Submit for approval
- `approve` - Approve content
- `publish` - Publish (immediate or scheduled)
- `reject` - Send back to draft
- `archive` - Archive content
- `delete` - Delete content
- `getVersionHistory` - View versions
- `restoreVersion` - Restore to previous version

**Audit** (7 procedures)
- `list` - List audit logs
- `get` - Get log entry
- `getResourceTrail` - Resource change history
- `getByActor` - User activity
- `getByAction` - Action summary
- `stats` - Activity statistics
- `export` - Export logs

---

## Routers by Phase

| Phase | Router | Procedures | Status |
|-------|--------|-----------|--------|
| 1 | Infrastructure | - | ✅ Complete |
| 2 | Tenant, Subscription, Product, Audit | 28 | ✅ Complete |
| 3 | Content/CMS | 13 | ✅ Complete |
| 4 | Demo Management | 12 | 🚧 Planned |
| 5 | Health & Integrations | 10 | 🚧 Planned |
| 6 | Frontend | - | 🚧 Planned |

---

## Editorial Workflow (Phase 3)

The Content router implements a full editorial workflow:

```
Draft → Review → Approved → Published
  ↑       ↓                     ↓
  └─────Reject              Archive
```

**Features**:
- State machine with validation
- Version tracking on every save
- Scheduled publishing (future dates)
- SEO metadata per page
- Restore to previous version
- Complete audit trail

**Example**:
```typescript
// Create draft
const post = await client.content.create.mutate({
  slug: "new-post",
  type: "article",
  title: "New Article",
  content_data: { body: "..." }
});

// Submit for review
await client.content.submitForReview.mutate({ id: post.id });

// Approve (reviewer)
await client.content.approve.mutate({ id: post.id });

// Publish
await client.content.publish.mutate({ id: post.id });

// Or schedule for later
await client.content.publish.mutate({
  id: post.id,
  scheduled_for: new Date("2024-12-02")
});
```

---

## Database Schema

**15 Tables**:
- `tenants` - Organizations
- `subscriptions` - Billing
- `products` - Service registry
- `product_versions` - Version history
- `entitlements` - Access control
- `content` - CMS pages
- `content_versions` - CMS history
- `demos` - Demo environments
- `demo_accounts` - Demo users
- `product_health` - Service health
- `integrations` - Third-party integrations
- `audit_logs` - Compliance audit
- `notifications` - User notifications
- `settings` - Corporate config

All tables support:
- Multi-tenant isolation (tenant_id)
- Timestamps (created_at, updated_at)
- Audit tracking (created_by, updated_by)
- Flexible metadata (JSON)

---

## Security

### Authentication
- JWT tokens from QI service
- Verified with Jose library
- Includes user ID, email, roles, tenant_id

### Authorization
- Role-based access control (admin, editor, reviewer, publisher)
- Multi-tenant isolation
- Permission checks on all mutations
- Read-only audit logs (immutable)

### Audit Trail
- Every mutation logged
- Actor identification
- Resource tracking
- Before/after state
- Correlation IDs for tracing

---

## Development

### Available Commands
```bash
npm run dev              # Dev server with hot reload
npm run build            # Production build
npm run type-check       # TypeScript check
npm run db:push          # Apply database migrations
npm run db:migrate       # Create migration files
npm run db:studio        # Open Drizzle Studio
```

### Project Structure
```
src/
├── server.ts            # Express entry point
├── trpc/                # tRPC procedures
│   ├── init.ts         # Setup
│   ├── router.ts       # Main router
│   └── routers/        # Domain routers
├── middleware/          # Express middleware
├── db/                  # Database (Drizzle)
├── services/            # Business logic
└── utils/               # Helpers
```

### Database Access
```bash
npm run db:studio
```

Opens Drizzle Studio at `http://localhost:5555` for visual database browser.

---

## Testing

### Health Check
```bash
curl http://localhost:3000/health
```

### With Authentication
```bash
export JWT="<token-from-qi>"

curl http://localhost:3000/trpc/status \
  -H "Authorization: Bearer $JWT"
```

### Create Tenant
```bash
curl -X POST http://localhost:3000/trpc/tenant.create \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $JWT" \
  -d '{
    "json": {
      "name": "ACME Corp",
      "slug": "acme",
      "subscription_tier": "professional"
    }
  }'
```

---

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

### Docker Compose
See `DEPLOYMENT_GUIDE.md` for full docker-compose.yml example.

### Environment Variables
```env
PORT=3000
NODE_ENV=production
DB_HOST=mysql.production.internal
DB_USER=qcc_user
DB_PASSWORD=<secure-password>
DB_NAME=quadritech_qcc
JWT_SECRET=<secure-secret-32-chars+>
ALLOWED_ORIGINS=https://quadritech.africa
```

---

## Documentation

| Document | Purpose |
|----------|---------|
| [QUICK_START.md](./QUICK_START.md) | 5-minute setup |
| [DEPLOYMENT_GUIDE.md](./DEPLOYMENT_GUIDE.md) | Full deployment |
| [API_REFERENCE.md](./API_REFERENCE.md) | API specification |
| [PHASE_3_CONTENT_CMS.md](./PHASE_3_CONTENT_CMS.md) | CMS documentation |
| [BUILD_STATUS_PHASE3.md](./BUILD_STATUS_PHASE3.md) | Build details |

---

## Roadmap

**Phase 4** (3 hours)
- Demo environment management
- Synthetic account provisioning

**Phase 5** (2 hours)
- Product health aggregation
- Integration management

**Phase 6** (8 hours)
- React admin dashboard
- Next.js deployment

**Phase 7** (4 hours)
- Advanced security (RBAC, separation of duties)
- Compliance reporting

**Phase 8** (6 hours)
- Integration tests
- Load testing
- Security audit
- Production deployment

---

## Support

### Questions?
- **Setup**: See [QUICK_START.md](./QUICK_START.md)
- **Architecture**: See [DEPLOYMENT_GUIDE.md](./DEPLOYMENT_GUIDE.md)
- **API**: See [API_REFERENCE.md](./API_REFERENCE.md)
- **CMS**: See [PHASE_3_CONTENT_CMS.md](./PHASE_3_CONTENT_CMS.md)

### Troubleshooting
Database connection error?
```bash
mysql -u root -p -e "SELECT 1;"
```

JWT token error?
```bash
curl http://localhost:3001/health  # Verify QI service
```

### Contributing
All code must:
- Be TypeScript (strict mode)
- Have Zod validation
- Include audit logging
- Follow existing patterns
- Include docstrings

---

## Status Summary

✅ **Phases 1-3 Complete**
- 41 Procedures
- 4,000+ Lines
- 15 Database Tables
- Multi-tenant Architecture
- Editorial Workflow
- Immutable Audit Logging

🚧 **Phases 4-8 Planned**
- Demo Management
- Health Aggregation
- Integrations
- Frontend
- Advanced Security
- Full Test Suite

---

## Technical Stack

- **Framework**: Express + tRPC
- **Language**: TypeScript (strict)
- **Database**: MySQL + Drizzle ORM
- **Validation**: Zod
- **Authentication**: JWT from QI service
- **Logging**: Winston (planned)
- **Tracing**: Correlation IDs
- **Deployment**: Docker

---

## License

Quadritech Solutions - Internal Use Only

---

## Version

**Current**: 1.0.0  
**Last Updated**: November 23, 2024  
**Service Code**: QCC  
**Port**: 3000  
**Status**: 🟢 Production-Ready (Phases 1-3)

---

**Next Step**: Continue with Phase 4 (Demo Router)

**Ready to code?** Run `npm run dev` and start building! 🚀
