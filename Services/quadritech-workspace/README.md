# Quadritech Enterprise Workspace (WRK) Service

Production-grade multi-tenant workspace management service for Quadritech. Provides team collaboration infrastructure, project/resource organization, and workspace administration.

## Features

- **Multi-Tenant Workspaces**: Isolated environments with role-based access control
- **Team Management**: Create teams, manage members, and allocate resources
- **Project Organization**: Organize work into projects with status tracking
- **Resource Allocation**: Track and manage resource allocation per workspace
- **Audit Logging**: Complete audit trail of all workspace actions
- **Role-Based Access**: Owner, Admin, Member roles with granular permissions
- **Soft Delete**: Archive workspaces without data loss
- **Admin Console**: Full-featured React admin UI for workspace management

## Architecture

### Database Schema
- `workspaces` - Core workspace entities
- `workspace_members` - Team members and access control
- `projects` - Projects within workspaces
- `teams` - Teams within workspaces
- `team_members` - Team membership
- `resource_allocations` - Resource tracking
- `workspace_audit_log` - Audit trail
- `workspace_settings` - Configuration and preferences

### API Layer
- **tRPC Routers**: Type-safe API for client applications
- **REST Admin API**: Admin endpoints for workspace management
- **Authentication**: JWT-based auth via Quadritech Identity

### UI Components
- WorkspaceList: Browse and search workspaces
- WorkspaceDetail: View/edit workspace details
- MemberManagement: Invite, remove, and manage roles
- ResourceAllocation: Visual resource editor
- AuditLog: Audit trail viewer with filtering

## Setup

### Prerequisites
- Node.js 18+
- MySQL 8.0+
- Quadritech Identity service running

### Environment Variables
```
DATABASE_URL=mysql://user:password@localhost:3306/quadritech
IDENTITY_ISSUER=https://identity.quadritech.local
IDENTITY_CLIENT_ID=workspace-service
IDENTITY_CLIENT_SECRET=your-secret
```

### Installation
```bash
pnpm install
pnpm db:push
pnpm dev
```

### Build & Deploy
```bash
pnpm build
pnpm start
```

## API Documentation

### tRPC Routers

#### workspace.list()
List all workspaces for authenticated user.
```typescript
query('workspace.list')
```

#### workspace.create(input)
Create a new workspace.
```typescript
mutation('workspace.create', {
  name: string
  description?: string
  settings?: Record<string, unknown>
})
```

#### workspace.update(id, input)
Update workspace details.
```typescript
mutation('workspace.update', {
  id: number
  name?: string
  description?: string
  settings?: Record<string, unknown>
})
```

#### workspace.members.list(workspaceId)
List workspace members with roles.
```typescript
query('workspace.members.list', { workspaceId: number })
```

#### workspace.members.invite(workspaceId, email, role)
Invite user to workspace.
```typescript
mutation('workspace.members.invite', {
  workspaceId: number
  email: string
  role: 'member' | 'admin'
})
```

#### workspace.members.updateRole(workspaceId, userId, role)
Change member role.
```typescript
mutation('workspace.members.updateRole', {
  workspaceId: number
  userId: number
  role: 'member' | 'admin'
})
```

#### workspace.members.remove(workspaceId, userId)
Remove member from workspace.
```typescript
mutation('workspace.members.remove', {
  workspaceId: number
  userId: number
})
```

#### workspace.projects.list(workspaceId)
List projects in workspace.
```typescript
query('workspace.projects.list', { 
  workspaceId: number 
  limit?: number
  offset?: number
})
```

#### workspace.projects.create(workspaceId, input)
Create new project.
```typescript
mutation('workspace.projects.create', {
  workspaceId: number
  name: string
  description?: string
})
```

#### workspace.teams.list(workspaceId)
List teams in workspace.
```typescript
query('workspace.teams.list', { 
  workspaceId: number 
})
```

#### workspace.teams.create(workspaceId, input)
Create new team.
```typescript
mutation('workspace.teams.create', {
  workspaceId: number
  name: string
  description?: string
})
```

#### workspace.resources.allocate(workspaceId, input)
Allocate resources to workspace.
```typescript
mutation('workspace.resources.allocate', {
  workspaceId: number
  resourceType: string
  quantityAllocated: number
})
```

#### workspace.audit.list(workspaceId, filters)
Get audit log for workspace.
```typescript
query('workspace.audit.list', {
  workspaceId: number
  action?: string
  resourceType?: string
  limit?: number
  offset?: number
})
```

### REST Admin API

#### GET /admin/workspaces
List all workspaces (admin only).

#### GET /admin/workspaces/:id
Get workspace details.

#### POST /admin/workspaces
Create workspace (admin only).

#### PUT /admin/workspaces/:id
Update workspace (admin only).

#### DELETE /admin/workspaces/:id
Archive workspace (admin only).

#### GET /admin/workspaces/:id/members
Get workspace members.

#### POST /admin/workspaces/:id/members
Add member to workspace.

#### GET /admin/workspaces/:id/audit
Get audit log for workspace.

#### GET /admin/workspaces/:id/resources
Get resource allocation summary.

## Security

- JWT token validation from Quadritech Identity
- Multi-tenant data isolation
- Role-based access control (RBAC)
- Audit logging of all operations
- Rate limiting on API endpoints
- CORS and CSP headers
- Input validation with Zod schemas

## Testing

```bash
pnpm test
```

Tests cover:
- Database operations
- tRPC router functionality
- REST API endpoints
- Authorization and permissions
- Audit logging

## Monitoring

The service includes:
- Request logging middleware
- Error tracking
- Audit trail for compliance
- Resource usage tracking
- Performance metrics

## Integration with Quadritech Identity

The service uses JWT tokens from Quadritech Identity service:

1. Client obtains JWT token from Identity service
2. Client includes token in Authorization header
3. Service validates token signature
4. Service extracts user identity from token claims
5. Service enforces workspace membership checks

## Development

### Code Structure
```
src/
  db/
    schema.ts        # Drizzle ORM schema definitions
    migrations/      # Database migrations
  routers/
    workspace.router.ts   # tRPC workspace router
  api/
    admin.ts         # REST admin API
  middleware/
    auth.ts          # Authentication middleware
    errorHandler.ts  # Error handling
  pages/
    WorkspaceList.tsx
    WorkspaceDetail.tsx
  components/
    WorkspaceForm.tsx
    MemberManagement.tsx
    ResourceAllocation.tsx
    AuditLog.tsx
```

### Running Migrations
```bash
pnpm db:push      # Push schema changes
pnpm db:migrate   # Run pending migrations
```

## License

MIT
