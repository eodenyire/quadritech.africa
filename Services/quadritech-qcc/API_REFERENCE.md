# QCC API Reference

## Base URL

```
http://localhost:3000/trpc
```

## Authentication

All endpoints (except `/health`) require JWT token:

```
Authorization: Bearer <jwt_from_qi_service>
```

## Endpoints

### Tenant Management

#### `tenant.list()`
**Admin only** - List all tenants

**Input**:
```typescript
{
  limit?: number          // 1-100, default 20
  offset?: number         // default 0
  status?: "active" | "suspended" | "offboarded"
}
```

**Output**:
```typescript
{
  tenants: Tenant[]
  limit: number
  offset: number
  total: number
}
```

#### `tenant.get()`
Get single tenant

**Input**:
```typescript
{ id: string }
```

**Output**:
```typescript
{
  id: string
  name: string
  slug: string
  status: "active" | "suspended" | "offboarded"
  subscription_tier: "free" | "starter" | "professional" | "enterprise"
  created_at: Date
  updated_at: Date
  // ... more fields
}
```

#### `tenant.bySlug()`
Get tenant by slug

**Input**:
```typescript
{ slug: string }
```

**Output**: Same as `tenant.get()`

#### `tenant.create()`
Create new tenant (admin only)

**Input**:
```typescript
{
  name: string              // required
  slug: string              // required, /^[a-z0-9-]+$/
  description?: string
  logo_url?: string         // URL
  website?: string          // URL
  subscription_tier?: "free" | "starter" | "professional" | "enterprise"
  data_residency?: "us-east-1" | "eu-west-1" | "ap-southeast-1"
  lifecycle_state?: "trial" | "active" | "suspended" | "offboarded"
}
```

**Output**: Created Tenant object

#### `tenant.update()`
Update tenant

**Input**:
```typescript
{
  id: string
  updates: Partial<TenantInputSchema>  // any subset of fields
}
```

**Output**: Updated Tenant object

#### `tenant.suspend()`
Suspend tenant

**Input**:
```typescript
{
  id: string
  reason: string
}
```

**Output**:
```typescript
{
  success: boolean
  message: string
}
```

#### `tenant.offboard()`
Complete offboarding

**Input**:
```typescript
{
  id: string
  reason: string
}
```

**Output**: Same as suspend

---

### Subscription Management

#### `subscription.listForTenant()`
List subscriptions for tenant

**Input**:
```typescript
{ tenant_id: string }
```

**Output**:
```typescript
Subscription[]
```

#### `subscription.get()`
Get subscription

**Input**:
```typescript
{ id: string }
```

**Output**:
```typescript
{
  id: string
  tenant_id: string
  plan_id: string
  dimensions: Record<string, number>
  monthly_cost: Decimal
  billing_cycle_start: Date
  billing_cycle_end: Date
  status: "active" | "cancelled"
  created_at: Date
  updated_at: Date
}
```

#### `subscription.create()`
Create subscription

**Input**:
```typescript
{
  tenant_id: string
  subscription: {
    plan_id: string
    dimensions: Record<string, number>  // e.g., { users: 100 }
    monthly_cost: string | number
    billing_cycle_start: Date | string
    billing_cycle_end: Date | string
  }
}
```

**Output**: Created Subscription object

#### `subscription.update()`
Update subscription

**Input**:
```typescript
{
  id: string
  updates: {
    plan_id?: string
    dimensions?: Record<string, number>
    monthly_cost?: string | number
    billing_cycle_start?: Date | string
    billing_cycle_end?: Date | string
  }
}
```

**Output**: Updated Subscription object

#### `subscription.cancel()`
Cancel subscription

**Input**:
```typescript
{
  id: string
  reason: string
}
```

**Output**:
```typescript
{
  success: boolean
  message: string
}
```

#### `subscription.upgrade()`
Upgrade subscription plan

**Input**:
```typescript
{
  id: string
  new_plan_id: string
  new_dimensions: Record<string, number>
  new_cost: string | number
}
```

**Output**: Updated Subscription object

---

### Product Registry

#### `product.list()`
List all products (Q1-Q12)

**Input**:
```typescript
{
  status?: "available" | "beta" | "deprecated"
  limit?: number  // 1-100, default 50
}
```

**Output**:
```typescript
Product[]
```

#### `product.get()`
Get product details

**Input**:
```typescript
{ id: string }
```

**Output**:
```typescript
{
  id: string
  code: string              // QI, WRK, AI, OPS, etc.
  name: string
  division: string
  category: string
  version: string           // current version
  status: "available" | "beta" | "deprecated"
  public_url?: string
  demo_url?: string
  docs_url?: string
  api_base_url?: string
  health_check_url?: string
  current_version?: ProductVersion
  created_at: Date
  updated_at: Date
  published_at?: Date
}
```

#### `product.byCode()`
Get product by code

**Input**:
```typescript
{ code: string }  // "QI", "WRK", "AI", etc.
```

**Output**: Same as `product.get()`

#### `product.create()`
Register new product (admin only)

**Input**:
```typescript
{
  code: string              // /^[A-Z]+$/, e.g. "QCC"
  name: string
  division: string
  category: string
  short_description?: string
  long_description?: string
  public_url?: string       // URL
  demo_url?: string         // URL
  docs_url?: string         // URL
  icon_url?: string         // URL
  api_base_url?: string     // URL
  health_check_url?: string // URL
  certifications?: string[]
  integrations?: string[]
}
```

**Output**: Created Product object

#### `product.update()`
Update product

**Input**:
```typescript
{
  id: string
  updates: Partial<ProductInputSchema>
}
```

**Output**: Updated Product object

#### `product.publishVersion()`
Publish new product version

**Input**:
```typescript
{
  product_id: string
  version: string           // e.g. "2.0.0"
  changes: string           // release notes
}
```

**Output**:
```typescript
{
  id: string
  product_id: string
  version: string
  name: string
  status: "published"
  published_by: string
  published_at: Date
}
```

#### `product.listVersions()`
List product version history

**Input**:
```typescript
{ product_id: string }
```

**Output**:
```typescript
ProductVersion[]
```

#### `product.updateStatus()`
Update product status

**Input**:
```typescript
{
  id: string
  status: "available" | "beta" | "deprecated"
}
```

**Output**:
```typescript
{
  success: boolean
  status: string
}
```

---

### Audit Logs (Read-Only)

#### `audit.list()`
List audit logs (admin only)

**Input**:
```typescript
{
  actor_id?: string
  action?: string
  resource_type?: string
  resource_id?: string
  from_date?: Date
  to_date?: Date
  limit?: number            // 1-1000, default 100
  offset?: number           // default 0
}
```

**Output**:
```typescript
{
  logs: AuditLog[]
  limit: number
  offset: number
  count: number
}
```

#### `audit.get()`
Get audit log entry (admin only)

**Input**:
```typescript
{ id: string }
```

**Output**:
```typescript
{
  id: string
  actor_id: string
  actor_email: string
  action: string            // "CREATE", "UPDATE", "DELETE", etc.
  resource_type: string     // "tenant", "subscription", "product"
  resource_id: string
  before_state?: Record<string, unknown>
  after_state?: Record<string, unknown>
  reason?: string
  correlation_id: string    // for tracing
  source_ip: string
  user_agent: string
  created_at: Date          // immutable
}
```

#### `audit.getResourceTrail()`
Get change history for resource (admin only)

**Input**:
```typescript
{
  resource_type: string
  resource_id: string
  limit?: number            // default 100
}
```

**Output**:
```typescript
AuditLog[]
```

#### `audit.getByActor()`
Get user's action history (admin only)

**Input**:
```typescript
{
  actor_id: string
  limit?: number            // default 100
}
```

**Output**:
```typescript
AuditLog[]
```

#### `audit.getByAction()`
Get all instances of action (admin only)

**Input**:
```typescript
{
  action: string            // "CREATE", "UPDATE", etc.
  limit?: number            // default 100
}
```

**Output**:
```typescript
AuditLog[]
```

#### `audit.stats()`
Activity summary (admin only)

**Input**:
```typescript
{
  from_date?: Date
  to_date?: Date
}
```

**Output**:
```typescript
{
  total: number
  by_action: Record<string, number>  // counts per action
  from_date?: Date
  to_date?: Date
}
```

#### `audit.export()`
Export audit logs (admin only)

**Input**:
```typescript
{
  from_date?: Date
  to_date?: Date
  format: "json" | "csv"    // default "json"
}
```

**Output**:
```typescript
{
  format: "json" | "csv"
  data: AuditLog[] | string[][]
}
```

---

## Public Endpoints

### GET `/health`
Health check (no auth required)

**Response**:
```json
{
  "status": "ok",
  "service": "qcc",
  "version": "1.0.0",
  "environment": "development",
  "timestamp": "2024-11-23T10:30:00Z"
}
```

### Query `health` (tRPC)
Public health endpoint

**Response**:
```json
{
  "status": "ok",
  "service": "qcc",
  "timestamp": "2024-11-23T10:30:00Z"
}
```

---

## Protected Endpoints

### Query `status` (tRPC)
Check authentication status

**Response**:
```json
{
  "status": "authenticated",
  "user": {
    "id": "user-123",
    "email": "admin@company.com",
    "roles": ["admin", "staff"]
  },
  "timestamp": "2024-11-23T10:30:00Z"
}
```

### Query `echo` (tRPC)
Echo test endpoint

**Input**:
```typescript
{ message: string }
```

**Response**:
```typescript
{
  echo: string
  timestamp: Date
}
```

---

## Error Responses

All errors follow this format:

```typescript
{
  error: string               // "UNAUTHORIZED", "NOT_FOUND", etc.
  message: string             // Human-readable message
  correlationId: string       // For tracing
  data?: {
    zodError?: {              // If validation error
      fieldErrors: Record<string, string[]>
      formErrors: string[]
    }
  }
}
```

### Common Error Codes

- `UNAUTHORIZED` (401) - Missing or invalid token
- `FORBIDDEN` (403) - Permission denied
- `NOT_FOUND` (404) - Resource not found
- `BAD_REQUEST` (400) - Invalid input
- `CONFLICT` (409) - Resource already exists
- `INTERNAL_SERVER_ERROR` (500) - Server error

---

## Example Requests

### Create Tenant

```bash
curl -X POST http://localhost:3000/trpc/tenant.create \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer eyJ0eXAi..." \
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
curl "http://localhost:3000/trpc/product.list?input=%7B%7D" \
  -H "Authorization: Bearer eyJ0eXAi..."
```

### Create Subscription

```bash
curl -X POST http://localhost:3000/trpc/subscription.create \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer eyJ0eXAi..." \
  -d '{
    "json": {
      "tenant_id": "tenant-123",
      "subscription": {
        "plan_id": "pro-annual",
        "dimensions": {"users": 100, "storage_gb": 500},
        "monthly_cost": "999.99",
        "billing_cycle_start": "2024-11-23T00:00:00Z",
        "billing_cycle_end": "2025-11-23T00:00:00Z"
      }
    }
  }'
```

### Export Audit Logs

```bash
curl "http://localhost:3000/trpc/audit.export?input=%7B%22format%22:%22csv%22%7D" \
  -H "Authorization: Bearer eyJ0eXAi..."
```

---

## Rate Limiting

None yet - add via middleware if needed.

## Versioning

API version is in package.json (`version: "1.0.0"`).

Breaking changes will increment major version.

---

**Last Updated**: November 23, 2024  
**Service**: QCC (Command Center)  
**Status**: Phase 2 (Core Infrastructure)
