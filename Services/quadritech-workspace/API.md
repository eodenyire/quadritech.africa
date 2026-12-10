# Workspace Service API Documentation

Complete API reference for the Quadritech Enterprise Workspace (WRK) Service.

## Base URLs

- **tRPC**: `http://localhost:3000/trpc`
- **REST Admin API**: `http://localhost:3000/admin`

## Authentication

All endpoints require JWT token from Quadritech Identity service.

### Headers
```
Authorization: Bearer <jwt_token>
Content-Type: application/json
```

## tRPC API

### Workspace Queries

#### `wrk.list(input)`
List all workspaces for authenticated user.

**Input:**
```typescript
{
  limit?: number;        // 1-100, default 20
  offset?: number;       // default 0
  archived?: boolean;    // filter archived workspaces
}
```

**Returns:**
```typescript
Array<{
  id: number;
  name: string;
  slug: string;
  description?: string;
  archived: boolean;
  createdAt: Date;
  memberCount: number;
}>
```

**Example:**
```javascript
const workspaces = await trpc.wrk.list.query({
  limit: 10,
  offset: 0
});
```

---

#### `wrk.getById(input)`
Get workspace details by ID.

**Input:**
```typescript
{
  id: number;
}
```

**Returns:**
```typescript
{
  id: number;
  name: string;
  slug: string;
  description?: string;
  ownerId: number;
  settings: Record<string, unknown>;
  archived: boolean;
  createdAt: Date;
  updatedAt: Date;
  memberCount: number;
}
```

---

### Workspace Mutations

#### `wrk.create(input)`
Create new workspace.

**Input:**
```typescript
{
  name: string;                    // 1-255 chars
  description?: string;            // max 2000 chars
  settings?: Record<string, unknown>;
}
```

**Returns:**
```typescript
{
  id: number;
  slug: string;
  name: string;
}
```

**Errors:**
- `UNAUTHORIZED`: User not authenticated
- `BAD_REQUEST`: Invalid input
- `INTERNAL_SERVER_ERROR`: Database error

---

#### `wrk.update(input)`
Update workspace details.

**Input:**
```typescript
{
  id: number;
  name?: string;
  description?: string;
  settings?: Record<string, unknown>;
}
```

**Requires:** Admin or higher role

---

#### `wrk.archive(input)`
Archive workspace (soft delete).

**Input:**
```typescript
{
  id: number;
}
```

**Requires:** Owner role only

---

### Member Management

#### `wrk.members.list(input)`
List workspace members.

**Input:**
```typescript
{
  workspaceId: number;
  limit?: number;    // default 20
  offset?: number;   // default 0
}
```

**Returns:**
```typescript
Array<{
  id: number;
  workspaceId: number;
  userId: number;
  role: 'owner' | 'admin' | 'member';
  permissions: string[];
  joinedAt: Date;
  invitedBy?: number;
  invitedAt?: Date;
}>
```

---

#### `wrk.members.invite(input)`
Invite user to workspace.

**Input:**
```typescript
{
  workspaceId: number;
  email: string;              // valid email
  role: 'member' | 'admin';   // default 'member'
}
```

**Returns:**
```typescript
{
  token: string;
  expiresAt: Date;
}
```

**Requires:** Admin or higher role

---

#### `wrk.members.updateRole(input)`
Change member role.

**Input:**
```typescript
{
  workspaceId: number;
  userId: number;
  role: 'owner' | 'admin' | 'member';
}
```

**Requires:** Admin or higher role

---

#### `wrk.members.remove(input)`
Remove member from workspace.

**Input:**
```typescript
{
  workspaceId: number;
  userId: number;
}
```

**Requires:** Admin or higher role

---

### Projects

#### `wrk.projects.list(input)`
List projects in workspace.

**Input:**
```typescript
{
  workspaceId: number;
  limit?: number;
  offset?: number;
  status?: 'active' | 'on-hold' | 'completed' | 'archived';
}
```

---

#### `wrk.projects.create(input)`
Create project.

**Input:**
```typescript
{
  workspaceId: number;
  name: string;
  description?: string;
}
```

---

#### `wrk.projects.update(input)`
Update project.

**Input:**
```typescript
{
  id: number;
  workspaceId: number;
  name?: string;
  description?: string;
  status?: 'active' | 'on-hold' | 'completed' | 'archived';
  archived?: boolean;
}
```

---

### Teams

#### `wrk.teams.list(input)`
List teams in workspace.

**Input:**
```typescript
{
  workspaceId: number;
  limit?: number;
  offset?: number;
}
```

---

#### `wrk.teams.create(input)`
Create team.

**Input:**
```typescript
{
  workspaceId: number;
  name: string;
  description?: string;
}
```

---

### Resources

#### `wrk.resources.list(input)`
List resource allocations.

**Input:**
```typescript
{
  workspaceId: number;
}
```

**Returns:**
```typescript
Array<{
  id: number;
  workspaceId: number;
  resourceType: string;
  quantityAllocated: number;
  quantityUsed: number;
  unit: string;
  createdAt: Date;
  updatedAt: Date;
}>
```

---

#### `wrk.resources.allocate(input)`
Allocate resource to workspace.

**Input:**
```typescript
{
  workspaceId: number;
  resourceType: 'api_calls' | 'storage_gb' | 'seats' | 'concurrent_connections';
  quantityAllocated: number;
  unit?: string;
}
```

**Requires:** Admin or higher role

---

### Audit Log

#### `wrk.audit.list(input)`
Get audit log for workspace.

**Input:**
```typescript
{
  workspaceId: number;
  action?: string;
  resourceType?: string;
  actorId?: number;
  startDate?: Date;
  endDate?: Date;
  limit?: number;    // default 50
  offset?: number;   // default 0
}
```

**Returns:**
```typescript
Array<{
  id: bigint;
  workspaceId: number;
  actorId?: number;
  action: string;
  resourceType: string;
  resourceId?: string;
  changes?: Record<string, { before: unknown; after: unknown }>;
  metadata?: Record<string, unknown>;
  ipAddress?: string;
  userAgent?: string;
  timestamp: Date;
}>
```

**Requires:** Admin or higher role

---

### Settings

#### `wrk.settings.get(input)`
Get workspace settings.

**Input:**
```typescript
{
  workspaceId: number;
}
```

**Returns:**
```typescript
{
  id: number;
  workspaceId: number;
  allowPublicAccess: boolean;
  requireTwoFactor: boolean;
  defaultRole: 'member' | 'viewer';
  invitationExpiry: number;
  maxMembers: number;
  branding?: {
    logo?: string;
    color?: string;
    companyName?: string;
  };
  createdAt: Date;
  updatedAt: Date;
}
```

---

#### `wrk.settings.update(input)`
Update workspace settings.

**Input:**
```typescript
{
  workspaceId: number;
  allowPublicAccess?: boolean;
  requireTwoFactor?: boolean;
  defaultRole?: 'member' | 'viewer';
  invitationExpiry?: number;      // 1-365 days
  maxMembers?: number;            // -1 for unlimited
  branding?: {
    logo?: string;
    color?: string;
    companyName?: string;
  };
}
```

**Requires:** Admin or higher role

---

## REST Admin API

Admin endpoints require `role === 'admin'` and are protected by admin middleware.

### Workspaces

#### `GET /admin/workspaces`
List all workspaces.

**Query Parameters:**
```
limit: number       // 1-100, default 20
offset: number      // default 0
archived: boolean   // filter archived
```

**Response:**
```json
{
  "data": [
    {
      "id": 1,
      "name": "Team Alpha",
      "slug": "team-alpha",
      "description": "...",
      "archived": false,
      "ownerId": 1,
      "createdAt": "2024-01-01T00:00:00Z",
      "updatedAt": "2024-01-01T00:00:00Z"
    }
  ],
  "pagination": {
    "limit": 20,
    "offset": 0,
    "total": 1
  }
}
```

---

#### `GET /admin/workspaces/:id`
Get workspace details.

**Response:**
```json
{
  "id": 1,
  "name": "Team Alpha",
  "slug": "team-alpha",
  "description": "...",
  "archived": false,
  "ownerId": 1,
  "memberCount": 5,
  "projectCount": 3,
  "createdAt": "2024-01-01T00:00:00Z",
  "updatedAt": "2024-01-01T00:00:00Z"
}
```

---

#### `POST /admin/workspaces`
Create workspace.

**Request Body:**
```json
{
  "name": "New Team",
  "description": "Description",
  "ownerId": 1,
  "settings": {}
}
```

---

#### `PUT /admin/workspaces/:id`
Update workspace.

**Request Body:**
```json
{
  "name": "Updated Name",
  "description": "Updated description",
  "settings": {}
}
```

---

#### `DELETE /admin/workspaces/:id`
Archive workspace.

---

#### `GET /admin/workspaces/:id/members`
List workspace members.

---

#### `POST /admin/workspaces/:id/members`
Add member to workspace.

**Request Body:**
```json
{
  "userId": 2,
  "role": "admin"
}
```

---

#### `GET /admin/workspaces/:id/audit`
Get audit log.

**Query Parameters:**
```
action: string        // filter by action
resourceType: string  // filter by resource type
limit: number        // default 50
offset: number       // default 0
```

---

#### `GET /admin/workspaces/:id/resources`
Get resource allocations.

**Response:**
```json
[
  {
    "id": 1,
    "workspaceId": 1,
    "resourceType": "api_calls",
    "quantityAllocated": 1000,
    "quantityUsed": 450,
    "unit": "calls/month",
    "usagePercentage": 45,
    "createdAt": "2024-01-01T00:00:00Z",
    "updatedAt": "2024-01-01T00:00:00Z"
  }
]
```

---

#### `GET /admin/health`
Health check endpoint.

**Response:**
```json
{
  "status": "healthy"
}
```

---

#### `GET /admin/stats`
Platform statistics.

**Response:**
```json
{
  "workspaces": 42,
  "members": 156,
  "projects": 89,
  "timestamp": "2024-01-01T12:00:00Z"
}
```

---

## Error Responses

All errors follow standard HTTP status codes:

```typescript
// 400 Bad Request
{
  "error": "Invalid input",
  "details": { ... }
}

// 401 Unauthorized
{
  "error": "Authentication required"
}

// 403 Forbidden
{
  "error": "Insufficient permissions"
}

// 404 Not Found
{
  "error": "Resource not found"
}

// 500 Internal Server Error
{
  "error": "Internal server error"
}

// 503 Service Unavailable
{
  "error": "Database unavailable"
}
```

---

## Rate Limiting

API endpoints are rate limited:

- **Global**: 100 requests per 15 minutes
- **Per User**: 1000 requests per hour
- **Admin Endpoints**: 500 requests per hour

Rate limit headers:
```
X-RateLimit-Limit: 100
X-RateLimit-Remaining: 95
X-RateLimit-Reset: 1234567890
```

---

## Pagination

Paginated endpoints return:

```json
{
  "data": [...],
  "pagination": {
    "limit": 20,
    "offset": 0,
    "total": 100
  }
}
```

**Default Limits:**
- Workspaces: 20
- Members: 20
- Projects: 20
- Audit Log: 50

---

## Webhook Events (Future)

Workspace events that can trigger webhooks:
- `workspace.created`
- `workspace.updated`
- `workspace.archived`
- `member.invited`
- `member.joined`
- `member.removed`
- `project.created`
- `resource.allocated`

---

## Best Practices

1. **Always validate input** using provided Zod schemas
2. **Handle errors gracefully** with proper error messages
3. **Use pagination** for large result sets
4. **Cache responses** when appropriate
5. **Log all operations** via audit log
6. **Rate limit requests** to prevent abuse
7. **Validate JWT tokens** on every request
8. **Encrypt sensitive data** at rest
9. **Use HTTPS** in production
10. **Implement CORS** properly

---

## Examples

### Create Workspace and Invite Members

```typescript
// Create workspace
const workspace = await trpc.wrk.create.mutate({
  name: "Engineering Team",
  description: "Main engineering workspace"
});

// Invite members
await trpc.wrk.members.invite.mutate({
  workspaceId: workspace.id,
  email: "engineer1@example.com",
  role: "admin"
});

await trpc.wrk.members.invite.mutate({
  workspaceId: workspace.id,
  email: "engineer2@example.com",
  role: "member"
});
```

### Create Project and Allocate Resources

```typescript
// Create project
const project = await trpc.wrk.projects.create.mutate({
  workspaceId: workspace.id,
  name: "Platform Redesign",
  description: "Q1 2024 redesign initiative"
});

// Allocate resources
await trpc.wrk.resources.allocate.mutate({
  workspaceId: workspace.id,
  resourceType: "api_calls",
  quantityAllocated: 10000
});
```

### View Audit Log

```typescript
const logs = await trpc.wrk.audit.list.query({
  workspaceId: workspace.id,
  limit: 50,
  offset: 0
});

logs.forEach(log => {
  console.log(`${log.timestamp}: ${log.action} on ${log.resourceType}`);
});
```
