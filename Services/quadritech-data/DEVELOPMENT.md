# Quadritech Data & Analytics Service - Development Guide

## Development Setup

### Prerequisites

- Node.js 20+
- pnpm 10.18.0+
- MySQL 8.0+
- Redis 7+
- Git

### Quick Start

```bash
# Clone repository
git clone <repository>
cd Services/quadritech-data

# Install dependencies
pnpm install

# Create .env file
cp .env.example .env

# Update .env with local database URL
# DATABASE_URL=mysql://root:root@localhost:3306/quadritech_data

# Apply migrations
pnpm db:push

# Start development server
pnpm dev
```

The service will start on http://localhost:3014

## Project Structure

```
src/
├── db/
│   ├── schema.ts       # 14 database tables
│   ├── client.ts       # Database initialization
│   └── drizzle.config.ts
│
├── schemas/
│   └── index.ts        # Zod validation schemas (12 schemas)
│
├── services/
│   ├── audit.ts        # Audit logging
│   ├── sources.ts      # Data sources (CRUD + testing)
│   ├── pipelines.ts    # Pipeline management (CRUD + execution)
│   ├── warehouse.ts    # Warehouse operations (CRUD + querying)
│   ├── dashboards.ts   # Dashboards (CRUD + widgets + sharing)
│   ├── reports.ts      # Reports (CRUD + generation + scheduling)
│   ├── quality.ts      # Data quality (checks + scoring)
│   └── transformations.ts # Transformation rules (CRUD + application)
│
├── routes/
│   └── router.ts       # tRPC router (28+ endpoints)
│
├── env.ts              # Environment validation
└── server.ts           # Express server
```

## Common Development Tasks

### Adding a New Endpoint

1. **Create service function** in `src/services/`:

```typescript
// src/services/example.ts
export async function newOperation(input: InputType) {
  const db = getDb();
  // Implementation
  return result;
}
```

2. **Add validation schema** in `src/schemas/index.ts`:

```typescript
export const NewOperationSchema = z.object({
  field: z.string().min(1),
});
```

3. **Add route** in `src/routes/router.ts`:

```typescript
example: t.router({
  newOperation: t.procedure
    .input(NewOperationSchema)
    .mutation(async ({ input }) => exampleService.newOperation(input))
})
```

### Working with Database

#### Viewing Data

```bash
# Open Drizzle Studio
pnpm db:studio

# Access at http://localhost:3000
```

#### Creating Migrations

```bash
# After modifying schema.ts
pnpm db:generate

# Apply migrations
pnpm db:migrate
```

#### Resetting Database

```bash
# WARNING: This deletes all data
docker-compose down -v
docker-compose up -d mysql
pnpm db:push
```

### Testing Endpoints

#### Using curl

```bash
# List data sources
curl -X POST http://localhost:3014/trpc/sources.list \
  -H "Content-Type: application/json" \
  -d '{}'

# Create data source
curl -X POST http://localhost:3014/trpc/sources.create \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Test Source",
    "type": "database",
    "connectionConfig": {"host": "localhost"},
    "credentialsEncrypted": "encrypted"
  }'
```

#### Using TypeScript Client

```typescript
import { createTRPCClient, httpBatchLink } from '@trpc/client';
import type { Router } from './src/routes/router';

const client = createTRPCClient<Router>({
  links: [
    httpBatchLink({
      url: 'http://localhost:3014/trpc',
    }),
  ],
});

// Use client
const sources = await client.sources.list.query();
```

### Debugging

#### Enable Debug Logging

```env
LOG_LEVEL=debug
```

#### Using VS Code Debugger

Create `.vscode/launch.json`:

```json
{
  "version": "0.2.0",
  "configurations": [
    {
      "type": "node",
      "request": "launch",
      "name": "Launch",
      "program": "${workspaceFolder}/src/server.ts",
      "preLaunchTask": "tsc: build",
      "outFiles": ["${workspaceFolder}/dist/**/*.js"]
    }
  ]
}
```

#### Debugging with Docker

```bash
# Start container with debug port exposed
docker-compose -f docker-compose.debug.yml up

# Connect debugger to localhost:9229
```

### Code Quality

#### Type Checking

```bash
pnpm type-check
```

#### Code Formatting

```bash
# Format code
pnpm format

# Check formatting
prettier --check .
```

## Testing

### Unit Tests

```bash
pnpm test
```

Example test:

```typescript
// tests/services/sources.test.ts
import { describe, it, expect } from 'vitest';
import * as sourcesService from '../../src/services/sources';

describe('Data Sources', () => {
  it('should create a data source', async () => {
    const source = await sourcesService.createDataSource(
      {
        name: 'Test',
        type: 'database',
        connectionConfig: {},
        credentialsEncrypted: 'encrypted',
      },
      'user-id'
    );

    expect(source.id).toBeDefined();
    expect(source.name).toBe('Test');
  });
});
```

### Integration Tests

```bash
# Start services
docker-compose up -d

# Run integration tests
pnpm test:integration
```

## Performance Optimization

### Query Optimization

```typescript
// Use query caching
await warehouseService.executeQuery({
  query: "SELECT * FROM sales",
  useCache: true,
  cacheTtl: 3600  // Cache for 1 hour
});
```

### Database Indexing

Check current indexes:

```sql
SHOW INDEXES FROM audit_log;
```

Indexes are defined in `schema.ts`:

```typescript
(table) => ({
  entityIdx: index("idx_entity_type_id").on(table.entityType, table.entityId),
})
```

### Caching Strategy

- Query results: 1 hour default TTL
- Dashboard data: 5 minutes (adjustable)
- Report generation: No cache (always fresh)

## Common Issues & Solutions

### Database Connection Error

```
Error: connect ECONNREFUSED 127.0.0.1:3306
```

**Solution:**
```bash
# Check MySQL is running
docker-compose ps mysql

# Start if not running
docker-compose up -d mysql

# Check connection
mysql -h localhost -u root -p
```

### Port Already in Use

```
Error: listen EADDRINUSE :::3014
```

**Solution:**
```bash
# Kill process using port
lsof -i :3014
kill -9 <PID>

# Or change PORT in .env
PORT=3015
```

### TypeScript Errors

```
Type 'unknown' is not assignable to type 'string'
```

**Solution:**
- Use strict type checking
- Add proper type annotations
- Run `pnpm type-check` frequently

### Permission Denied Errors

```bash
# Give execute permissions
chmod +x ./src/db/migrations/*.sql

# In Docker
docker-compose exec -u root quadritech-data chown nodejs:nodejs /app
```

## Best Practices

### Code Style

1. **Function Naming**
   - Operations: `createX`, `getX`, `updateX`, `deleteX`
   - Queries: `listX`, `getX`, `findX`
   - Helpers: `calculateX`, `validateX`, `formatX`

2. **Error Handling**
   ```typescript
   try {
     // operation
   } catch (error) {
     logger.error('Operation failed', error);
     throw new Error('User-friendly message');
   }
   ```

3. **Type Safety**
   ```typescript
   // ✓ Good
   function create(input: CreateSourceInput): Promise<DataSource>
   
   // ✗ Bad
   function create(input: any): any
   ```

### Logging

```typescript
// Use structured logging
logger.info('Pipeline executed', {
  pipelineId,
  recordsProcessed,
  duration,
  status
});
```

### Documentation

Document all functions:

```typescript
/**
 * Creates a new data source
 * @param input - Source configuration
 * @param userId - User creating the source
 * @returns Created source with ID
 * @throws Error if source name is not unique
 */
export async function createDataSource(
  input: CreateSourceInput,
  userId: string
): Promise<DataSource> {
  // Implementation
}
```

## Deployment Workflow

### Development

```bash
# Start services
docker-compose up -d

# Run dev server
pnpm dev

# Access at http://localhost:3014
```

### Staging

```bash
# Build image
docker build -t quadritech-data:staging .

# Push to registry
docker tag quadritech-data:staging registry.example.com/quadritech-data:staging
docker push registry.example.com/quadritech-data:staging

# Deploy to staging
kubectl set image deployment/data-service-staging \
  data-service=registry.example.com/quadritech-data:staging
```

### Production

```bash
# Build with version tag
docker build -t quadritech-data:v1.0.0 .

# Push to registry
docker tag quadritech-data:v1.0.0 registry.example.com/quadritech-data:v1.0.0
docker push registry.example.com/quadritech-data:v1.0.0

# Deploy to production
kubectl set image deployment/data-service \
  data-service=registry.example.com/quadritech-data:v1.0.0

# Monitor rollout
kubectl rollout status deployment/data-service
```

## Git Workflow

### Creating Feature Branch

```bash
git checkout -b feature/new-feature
```

### Commit Message Format

```
type: description

- Detailed explanation if needed
- Multiple points if necessary

Fixes #123
```

Types: `feat`, `fix`, `docs`, `style`, `refactor`, `test`, `chore`

### Pull Request

1. Push to feature branch
2. Create pull request
3. Request review
4. Address feedback
5. Squash and merge

## Useful Commands

```bash
# Type checking
pnpm type-check

# Format code
pnpm format

# Check formatting
prettier --check .

# Generate migrations
pnpm db:generate

# Apply migrations
pnpm db:migrate

# Open DB studio
pnpm db:studio

# Build for production
pnpm build

# Start production server
pnpm start

# View logs
docker-compose logs -f quadritech-data

# Access MySQL
docker-compose exec mysql mysql -u root -p quadritech_data
```

## Support

- **Documentation**: Check README.md
- **API Docs**: Available at `/trpc`
- **Issues**: Create GitHub issue
- **Questions**: Ask in team Slack channel

## Resources

- [Express.js Docs](https://expressjs.com/)
- [tRPC Docs](https://trpc.io/)
- [Drizzle ORM Docs](https://orm.drizzle.team/)
- [MySQL Docs](https://dev.mysql.com/doc/)
- [Zod Docs](https://zod.dev/)
- [TypeScript Docs](https://www.typescriptlang.org/docs/)
