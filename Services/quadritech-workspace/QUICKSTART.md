# Quick Start Guide - Workspace Service

Get the Workspace Service up and running in 5 minutes.

## Prerequisites

- Node.js 18+
- MySQL 8.0+ or MySQL compatible database
- Quadritech Identity service running
- pnpm package manager

## 1. Setup (2 minutes)

```bash
# Navigate to project
cd Services/quadritech-workspace

# Create environment file
cp .env.example .env.local

# Edit configuration
nano .env.local
# Update:
# - DATABASE_URL
# - IDENTITY_ISSUER
# - IDENTITY_CLIENT_SECRET
# - JWT_SECRET
```

## 2. Database Setup (1 minute)

```bash
# Run migrations
pnpm db:push

# Or manually
mysql -u user -p database_name < 0001_workspace_schema.sql
```

## 3. Start Server (1 minute)

```bash
# Install dependencies (first time)
pnpm install

# Start development server
pnpm dev

# Server running at http://localhost:3000
```

## 4. Test API (1 minute)

```bash
# Health check
curl http://localhost:3000/admin/health

# List workspaces (requires auth token)
curl -H "Authorization: Bearer YOUR_JWT_TOKEN" \
  http://localhost:3000/trpc/wrk.list?input=%7B%7D
```

## 5. Use tRPC Client

```typescript
import { trpc } from '@/utils/trpc';

// Create workspace
const workspace = await trpc.wrk.create.mutate({
  name: "My Team",
  description: "Team workspace"
});

// List workspaces
const workspaces = await trpc.wrk.list.query();

// Invite member
await trpc.wrk.members.invite.mutate({
  workspaceId: workspace.id,
  email: "user@example.com",
  role: "admin"
});
```

## UI Components

Add to your React routes:

```typescript
import { WorkspaceList } from '@services/quadritech-workspace/WorkspaceList';
import { WorkspaceDetail } from '@services/quadritech-workspace/WorkspaceDetail';

// In your router
<Route path="/workspaces" component={WorkspaceList} />
<Route path="/workspaces/:id" component={WorkspaceDetail} />
```

## Common Tasks

### Create Workspace

```typescript
const ws = await trpc.wrk.create.mutate({
  name: "Engineering",
  description: "Engineering team workspace"
});
```

### Add Member

```typescript
await trpc.wrk.members.invite.mutate({
  workspaceId: 1,
  email: "engineer@company.com",
  role: "admin"
});
```

### List Members

```typescript
const members = await trpc.wrk.members.list.query({
  workspaceId: 1
});
```

### Create Project

```typescript
await trpc.wrk.projects.create.mutate({
  workspaceId: 1,
  name: "Website Redesign",
  description: "Q1 2024 redesign"
});
```

### Allocate Resources

```typescript
await trpc.wrk.resources.allocate.mutate({
  workspaceId: 1,
  resourceType: "api_calls",
  quantityAllocated: 10000
});
```

### View Audit Log

```typescript
const logs = await trpc.wrk.audit.list.query({
  workspaceId: 1,
  limit: 50
});
```

### Get Settings

```typescript
const settings = await trpc.wrk.settings.get.query({
  workspaceId: 1
});
```

### Update Settings

```typescript
await trpc.wrk.settings.update.mutate({
  workspaceId: 1,
  requireTwoFactor: true,
  maxMembers: 50
});
```

## Admin API Endpoints

```bash
# List all workspaces
curl -H "Authorization: Bearer TOKEN" \
  http://localhost:3000/admin/workspaces

# Get workspace details
curl -H "Authorization: Bearer TOKEN" \
  http://localhost:3000/admin/workspaces/1

# Get audit log
curl -H "Authorization: Bearer TOKEN" \
  http://localhost:3000/admin/workspaces/1/audit

# Get resource summary
curl -H "Authorization: Bearer TOKEN" \
  http://localhost:3000/admin/workspaces/1/resources

# Platform stats
curl -H "Authorization: Bearer TOKEN" \
  http://localhost:3000/admin/stats
```

## Run Tests

```bash
pnpm test
```

## Build for Production

```bash
pnpm build
```

## Docker Deployment

```bash
# Build image
docker build -t workspace-service .

# Run container
docker run -p 3000:3000 \
  -e DATABASE_URL=mysql://user:password@db:3306/db \
  -e IDENTITY_CLIENT_SECRET=secret \
  workspace-service
```

## Troubleshooting

### "Database unavailable" error
- Check DATABASE_URL in .env.local
- Verify MySQL is running
- Test connection: `mysql -u user -p -h host -D database -e "SELECT 1;"`

### "Authentication failed" error
- Verify JWT_SECRET matches Identity service
- Check token expiration
- Ensure token includes user ID

### "Permission denied" error
- Check user is member of workspace
- Verify user role (member/admin/owner)
- Review audit log for denied actions

### Port 3000 already in use
```bash
# Kill process using port 3000
lsof -ti:3000 | xargs kill -9

# Or use different port
PORT=3001 pnpm dev
```

## Documentation Links

- **Full API Reference:** [API.md](API.md)
- **Deployment Guide:** [DEPLOYMENT.md](DEPLOYMENT.md)
- **Integration Guide:** [integration.ts](integration.ts)
- **Project README:** [README.md](README.md)

## Support

For issues:
1. Check logs: `pnpm dev` output
2. Review [API.md](API.md) for endpoint details
3. Check [DEPLOYMENT.md](DEPLOYMENT.md) troubleshooting
4. Review database schema: `0001_workspace_schema.sql`

## What's Next?

1. ✅ Set up environment (.env.local)
2. ✅ Run database migrations
3. ✅ Start development server
4. ✅ Test API endpoints
5. ✅ Integrate into your application
6. ✅ Deploy to production

**You're ready to use the Workspace Service!**
