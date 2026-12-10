# Developer Platform (DEV) Integration Guide

## Service Overview
The Developer Platform (DEV) is service #6 of 13 in the Quadritech ecosystem. It manages API products, developer credentials, usage tracking, and SDK distribution.

**Service ID:** DEV  
**Port:** 3010  
**Core Responsibility:** API & Developer Management  
**Integrates With:** QI (Identity), WRK (Workspace), QCC (Command Center)

---

## Integration Points

### 1. Quadritech Identity (QI) Service - Authentication

**Direction:** DEV calls QI  
**Endpoints Used:**
- `POST /validate-token` - Verify JWT tokens
- `GET /users/:userId` - Get user details
- `POST /audit` - Log audit events

**Example Flow:**
```typescript
// 1. User logs into QCC with QI credentials
// 2. QCC sends JWT token from QI to DEV
// 3. DEV validates token with QI
// 4. If valid, DEV returns user context

const validateUserToken = async (token: string) => {
  const response = await fetch(
    `${config.identity.serviceUrl}/validate-token`,
    {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${token}`,
        'X-Service-Key': config.identity.apiKey,
      },
    }
  );
  return response.json();
};
```

**Expected Token Format:**
```json
{
  "userId": "user_12345",
  "workspaceId": "ws_abcde",
  "roles": ["developer", "admin"],
  "permissions": ["read:products", "write:products"],
  "expiresAt": "2024-11-24T10:30:00Z"
}
```

---

### 2. Enterprise Workspace (WRK) Service - Multi-Tenancy

**Direction:** DEV reads WRK  
**Integration Type:** Workspace context isolation

**Example Flow:**
```typescript
// Every API call includes workspaceId
// DEV ensures data isolation per workspace

// User in workspace "ws_123" can only see:
const userProducts = await db
  .select()
  .from(apiProducts)
  .where(eq(apiProducts.workspaceId, 'ws_123'));

// User in workspace "ws_456" gets different data
```

**Shared Data Model:**
```typescript
interface Request {
  workspaceId: string;  // From WRK context
  userId: string;       // From QI token
  // All queries filtered by workspaceId
}
```

---

### 3. Command Center (QCC) Service - Admin Interface

**Direction:** QCC displays DEV data  
**Integration Type:** REST admin API

**Admin Dashboard Routes:**
```
/admin/dev/products       - Manage API products
/admin/dev/endpoints      - Manage endpoints
/admin/dev/apps           - Manage developer apps
/admin/dev/credentials    - View API keys
/admin/dev/usage          - View usage analytics
/admin/dev/quotas         - Set rate limits
/admin/dev/audit          - View audit logs
```

**Example Admin Query:**
```bash
# QCC queries DEV to display usage dashboard
curl -X GET "http://localhost:3010/admin/dev/usage?appId=app_123&workspaceId=ws_123" \
  -H "Authorization: Bearer <identity_token>"
```

---

## Data Flow Diagrams

### 1. Developer Creates API Product
```
Developer (Browser)
    ↓
QCC (/admin/dev/products)
    ↓
DEV API (POST /trpc/products.create)
    ↓
MySQL (INSERT INTO api_products)
    ↓
QI Service (Audit log)
    ↓
✓ Product created with API endpoints available
```

### 2. Developer Generates API Key
```
Developer (Browser)
    ↓
QCC (/admin/dev/credentials)
    ↓
DEV API (POST /trpc/credentials.create)
    ↓
MySQL (INSERT INTO api_credentials)
       + Store hashed API key
       + Store secret (shown once)
    ↓
QI Service (Audit: "KEY_GENERATED")
    ↓
✓ API key provided to developer (secret hidden)
```

### 3. Developer Uses API Key to Call Endpoint
```
Third-party App
    ↓
(includes API Key in header)
    ↓
DEV API (Any product endpoint)
    ↓
DEV validates key against MySQL
    ↓
If valid:
  - Check quota/rate limit
  - Forward request to product service
  - Log usage in api_usage_logs
  - Return response
Else:
  - Return 401 Unauthorized
```

### 4. Admin Monitors Usage
```
Admin (Browser)
    ↓
QCC Dashboard (/admin/dev)
    ↓
DEV API (GET /admin/dev/usage)
    ↓
MySQL (SELECT FROM api_usage_logs, api_quotas)
    ↓
React Component (UsageAnalytics)
    ↓
✓ Charts & metrics displayed
```

---

## Service Communication Map

```
┌─────────────────────────────────────────────┐
│         Quadritech Ecosystem                 │
├─────────────────────────────────────────────┤
│                                              │
│  QI (Identity)                               │
│  ├─ Users                                    │
│  ├─ Authentication                           │
│  └─ Audit                                    │
│         ↑                                     │
│         │ validates tokens                   │
│         │                                     │
│  ┌──────┴─────────────────────┐             │
│  │                             │             │
│  ▼                             ▼             │
│ DEV (Developer Platform)   WRK (Workspace)   │
│ ├─ API Products            ├─ Teams         │
│ ├─ Endpoints               ├─ Workspaces    │
│ ├─ Credentials             └─ Members       │
│ ├─ Usage Analytics                          │
│ └─ SDK Distribution                         │
│         ↑                                     │
│         │                                     │
│         └───────┬─────────────────────┐     │
│                 ↓                     ▼     │
│           QCC (Command Center)              │
│           └─ Admin Dashboard                │
│              (integrates all services)      │
│                                              │
└─────────────────────────────────────────────┘
```

---

## Cross-Service Queries

### From QCC to DEV
```typescript
// Get all products for workspace
async function getAllProducts(workspaceId: string) {
  return fetch(`http://localhost:3010/admin/dev/products?workspaceId=${workspaceId}`, {
    headers: { 'Authorization': `Bearer ${token}` }
  }).then(r => r.json());
}

// Get usage statistics
async function getUsageStats(appId: string, workspaceId: string) {
  return fetch(
    `http://localhost:3010/admin/dev/usage?appId=${appId}&workspaceId=${workspaceId}`,
    { headers: { 'Authorization': `Bearer ${token}` } }
  ).then(r => r.json());
}
```

### From DEV to QI
```typescript
// Validate a user's permission
async function validateUserPermission(token: string, permission: string) {
  return fetch(`http://localhost:3001/validate-permission`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${token}`
    },
    body: JSON.stringify({ permission })
  }).then(r => r.json());
}

// Log audit event
async function logAuditEvent(action: string, resource: string) {
  return fetch(`http://localhost:3001/audit`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'X-Service-Key': config.identity.apiKey
    },
    body: JSON.stringify({ action, resource })
  }).then(r => r.json());
}
```

---

## Shared Schemas

### Common Request/Response Formats

**Pagination:**
```typescript
interface PaginatedResponse<T> {
  data: T[];
  total: number;
  page: number;
  pageSize: number;
  hasMore: boolean;
}
```

**Error Response:**
```typescript
interface ErrorResponse {
  error: string;
  message?: string;
  code?: string;
  details?: Record<string, any>;
}
```

**Audit Log Entry:**
```typescript
interface AuditLogEntry {
  id: string;
  workspaceId: string;
  userId: string;
  action: string;
  resource: string;
  resourceId: string;
  changes: Record<string, any>;
  timestamp: Date;
  metadata?: Record<string, any>;
}
```

---

## Environment Variables for Integration

```env
# DEV Service needs QI
IDENTITY_SERVICE_URL=http://localhost:3001
IDENTITY_API_KEY=<get-from-qi-admin>

# DEV Service needs to know its own URL (for QCC)
API_BASE_URL=http://localhost:3010

# Database (shared with other services)
DATABASE_URL=mysql://user:pass@localhost:3306/quadritech_dev
```

---

## Testing Cross-Service Integration

### 1. Test DEV ↔ QI Connection
```bash
# Start DEV service
npm run dev

# Test Identity validation
curl -X POST http://localhost:3010/admin/dev/products \
  -H "Authorization: Bearer <valid_qi_token>" \
  -H "Content-Type: application/json" \
  -d '{
    "workspaceId": "ws_123",
    "userId": "user_456",
    "name": "Test Product"
  }'
```

### 2. Test DEV ↔ QCC Integration
```bash
# From QCC service (or Postman)
curl -X GET "http://localhost:3010/admin/dev/products?workspaceId=ws_123" \
  -H "Authorization: Bearer <valid_qi_token>"
```

### 3. Test Multi-Tenancy
```bash
# Create product in workspace 1
curl -X POST http://localhost:3010/admin/dev/products \
  -d '{"workspaceId":"ws_123","userId":"user_123","name":"Product A"}'

# Create product in workspace 2
curl -X POST http://localhost:3010/admin/dev/products \
  -d '{"workspaceId":"ws_456","userId":"user_456","name":"Product B"}'

# Verify isolation
curl "http://localhost:3010/admin/dev/products?workspaceId=ws_123"
# Should only return Product A
```

---

## Common Integration Issues & Solutions

### Issue: "Unauthorized" on API calls
**Cause:** Invalid or expired token from QI  
**Solution:** 
1. Verify QI is running on correct port
2. Check IDENTITY_SERVICE_URL in .env
3. Ensure token is fresh from QI login

### Issue: "Workspace not found"
**Cause:** workspaceId doesn't exist in WRK service  
**Solution:**
1. Create workspace in WRK first
2. Pass correct workspaceId to DEV APIs
3. Verify user is member of workspace

### Issue: "Service unreachable"
**Cause:** DEV can't reach QI or database  
**Solution:**
1. Check all services are running
2. Verify DATABASE_URL is correct
3. Check CORS settings
4. Review service logs: `LOG_LEVEL=debug npm run dev`

---

## Deployment Integration

### In Production
```yaml
# docker-compose.yml - all services together
services:
  identity:
    image: quadritech-identity:latest
    ports:
      - "3001:3001"
  
  dev:
    image: quadritech-dev:latest
    ports:
      - "3010:3010"
    depends_on:
      - identity
      - mysql
    environment:
      IDENTITY_SERVICE_URL: http://identity:3001
      DATABASE_URL: mysql://user:pass@mysql:3306/quadritech_dev
  
  qcc:
    image: quadritech-qcc:latest
    ports:
      - "3000:3000"
    depends_on:
      - dev
      - identity
```

---

## Next Steps

1. **Build remaining services** (FLOW, API, CLD, DATA, AGT, END)
2. **Integrate all services** via QCC dashboard
3. **End-to-end testing** across all 13 services
4. **Deploy to Kubernetes** with service mesh
5. **Monitor cross-service communication** with tracing

---

## Support

For integration issues:
1. Check service logs
2. Verify environment variables
3. Test endpoint directly with curl
4. Review this guide's troubleshooting section
