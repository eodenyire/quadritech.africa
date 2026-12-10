# Project Structure - AGT Service

## Directory Layout

```
Services/quadritech-agents/
├── src/
│   ├── db/
│   │   ├── schema.ts              # Drizzle ORM schema (11 tables + audit)
│   │   └── index.ts               # Database initialization
│   │
│   ├── trpc/
│   │   ├── init.ts                # tRPC configuration & context
│   │   ├── router.ts              # Main tRPC router (combines all)
│   │   │
│   │   └── routers/               # Individual router implementations
│   │       ├── agents.ts          # 7 endpoints: agent CRUD & stats
│   │       ├── tasks.ts           # 8 endpoints: task lifecycle
│   │       ├── communications.ts  # 8 endpoints: inter-agent messaging
│   │       ├── knowledge.ts       # 8 endpoints: knowledge base
│   │       ├── memory.ts          # 8 endpoints: agent memory
│   │       ├── models.ts          # 7 endpoints: LLM providers
│   │       ├── metrics.ts         # 7 endpoints: performance analytics
│   │       └── coordination.ts    # 9 endpoints: task assignment
│   │
│   ├── schemas/
│   │   └── validation.ts          # Zod schemas (25+ types)
│   │
│   ├── utils/
│   │   └── audit.ts               # Audit logging utilities
│   │
│   └── index.ts                   # Express server entry point
│
├── data/
│   └── agents.db                  # SQLite database (auto-created)
│
├── drizzle/
│   └── migrations/                # Database migrations (auto-generated)
│
├── dist/
│   └── ...                        # Compiled JavaScript (auto-generated)
│
├── Dockerfile                     # Docker image definition
├── docker-compose.yml             # Docker Compose orchestration
├── drizzle.config.ts              # Drizzle Kit configuration
├── tsconfig.json                  # TypeScript configuration
├── package.json                   # Dependencies & scripts
├── .env.example                   # Environment template
├── .gitignore                     # Git ignore rules
│
├── README.md                      # Complete service documentation
├── IMPLEMENTATION_SUMMARY.md      # Technical specifications
├── QUICK_START.md                 # Quick start guide
└── PROJECT_STRUCTURE.md           # This file
```

## File Descriptions

### Database Layer (`src/db/`)

#### `schema.ts` (550 lines)
Defines all 12 database tables using Drizzle ORM:
- **agents** - AI agent definitions and status
- **agent_definitions** - Versioned agent configs
- **agent_tasks** - Task lifecycle management
- **task_assignments** - Inter-agent task routing
- **task_results** - Task execution outcomes
- **agent_communications** - Inter-agent messaging
- **knowledge_base** - Semantic knowledge storage
- **agent_memory** - Agent memory management
- **model_providers** - LLM provider configuration
- **agent_metrics** - Performance metrics
- **audit_log** - Complete audit trail

Features:
- Automatic timestamps
- JSON field support
- Comprehensive indexing (15+ indexes)
- Full-text search ready
- Foreign key ready

#### `index.ts` (40 lines)
Database initialization and connection:
- SQLite database setup
- WAL mode configuration
- Foreign key enforcement
- Database path resolution

### tRPC Layer (`src/trpc/`)

#### `init.ts` (25 lines)
tRPC initialization and context:
- Context creation
- Request ID generation
- Timing information
- User identification
- Request metadata

#### `router.ts` (15 lines)
Main router combining all sub-routers:
- agents router
- tasks router
- communications router
- knowledge router
- memory router
- models router
- metrics router
- coordination router

#### `routers/agents.ts` (220 lines)
Agent management endpoints:
- `create` - Create agent
- `getById` - Retrieve agent
- `list` - List with pagination/filtering
- `update` - Update agent config
- `delete` - Remove agent
- `updateStatus` - Change status
- `getStats` - Performance statistics

#### `routers/tasks.ts` (180 lines)
Task management endpoints:
- `create` - Create task
- `getById` - Retrieve task
- `list` - List with filtering
- `update` - Update status/outputs
- `createResult` - Record result
- `getResults` - Retrieve results
- `delete` - Remove task
- `getPending` - Get pending tasks

#### `routers/communications.ts` (200 lines)
Inter-agent messaging endpoints:
- `send` - Send message
- `getById` - Retrieve message
- `getInbox` - Get inbox
- `getSent` - Get sent messages
- `markAsRead` - Mark read
- `markAllAsRead` - Batch read
- `getConversation` - Conversation history
- `delete` - Delete message

#### `routers/knowledge.ts` (150 lines)
Knowledge base endpoints:
- `create` - Add knowledge
- `getById` - Retrieve entry
- `list` - List knowledge
- `update` - Update entry
- `delete` - Remove entry
- `search` - Full-text search
- `getCategories` - List categories
- `getTags` - List tags

#### `routers/memory.ts` (200 lines)
Agent memory endpoints:
- `create` - Create memory
- `getById` - Retrieve & track access
- `getByKey` - Get by key
- `list` - List by type
- `update` - Update entry
- `delete` - Remove entry
- `clearExpired` - Clean expired
- `getStats` - Memory statistics

#### `routers/models.ts` (160 lines)
LLM provider endpoints:
- `create` - Register provider
- `getById` - Retrieve config
- `list` - List providers
- `update` - Update config
- `delete` - Remove provider
- `updateStatus` - Change status
- `getActive` - Get active only

#### `routers/metrics.ts` (200 lines)
Performance metrics endpoints:
- `record` - Record metrics
- `getById` - Retrieve record
- `getForAgent` - Agent metrics
- `getAggregated` - Aggregated metrics
- `compare` - Compare agents
- `getTopPerformers` - Leaderboard
- Performance statistics (computed)

#### `routers/coordination.ts` (250 lines)
Task coordination endpoints:
- `assign` - Create assignment
- `getById` - Retrieve assignment
- `list` - List assignments
- `updateStatus` - Update status
- `getPending` - Get pending
- `getCompleted` - Get completed
- `findBestAgent` - Intelligent routing
- `getStats` - Coordination stats
- `delete` - Remove assignment

### Validation Layer (`src/schemas/`)

#### `validation.ts` (600 lines)
Zod schemas for all data types:

**Agent Schemas**
- `createAgentSchema`
- `updateAgentSchema`
- `agentResponseSchema`
- `agentStatusSchema`

**Task Schemas**
- `createAgentTaskSchema`
- `updateTaskSchema`
- `agentTaskResponseSchema`

**Communication Schemas**
- `createCommunicationSchema`
- `updateCommunicationSchema`
- `communicationResponseSchema`

**Knowledge Schemas**
- `createKnowledgeSchema`
- `updateKnowledgeSchema`
- `knowledgeResponseSchema`

**Memory Schemas**
- `createMemorySchema`
- `updateMemorySchema`
- `memoryResponseSchema`

**Model Provider Schemas**
- `createModelProviderSchema`
- `updateModelProviderSchema`
- `modelProviderResponseSchema`

**Metrics Schemas**
- `createMetricsSchema`
- `metricsResponseSchema`

**Common Schemas**
- `paginationSchema`
- `dateRangeSchema`

### Utilities (`src/utils/`)

#### `audit.ts` (40 lines)
Audit logging functionality:
- `logAudit()` - Log operation
- `getAuditLogs()` - Query audit trail
- Error handling for failed logs

### Server (`src/`)

#### `index.ts` (140 lines)
Express server implementation:
- Middleware setup (helmet, CORS, logging)
- Health check endpoint
- Status endpoint
- API documentation endpoint
- tRPC middleware integration
- Error handling
- Graceful shutdown

## Configuration Files

### `tsconfig.json` (30 lines)
TypeScript configuration:
- ES2020 target
- Strict mode enabled
- Path aliases (@/*)
- Source maps
- Declaration files

### `package.json` (50 lines)
Dependencies and scripts:
- tRPC server & Express adapter
- Drizzle ORM with better-sqlite3
- Zod for validation
- Express, CORS, Helmet
- UUID generation
- dotenv for config

### `drizzle.config.ts` (25 lines)
Drizzle Kit configuration:
- Schema path
- SQLite driver
- Database path
- Migration output

### `.env.example` (15 lines)
Environment variable template:
- Port configuration
- Database URL
- CORS settings
- Log level
- Optional integrations

### `.gitignore` (40 lines)
Git ignore rules:
- node_modules/
- dist/ and build/
- .env files
- Database files
- Logs
- OS/IDE files
- Coverage

### `Dockerfile` (45 lines)
Docker image:
- Multi-stage build
- Alpine Linux
- Node 20
- Health checks
- Signal handling

### `docker-compose.yml` (40 lines)
Docker Compose:
- AGT service configuration
- Port mapping
- Volume management
- Environment setup
- Health checks
- Network configuration

## Documentation Files

### `README.md` (3000+ lines)
Comprehensive documentation:
- Service overview
- Architecture explanation
- Database schema reference
- Complete API endpoint listing
- Usage examples
- Docker deployment
- Configuration guide
- Development guide
- Troubleshooting
- Security considerations
- Performance optimization
- Roadmap

### `IMPLEMENTATION_SUMMARY.md` (700+ lines)
Technical specifications:
- Completed deliverables
- Database design details
- API endpoints summary
- Validation layer overview
- Server implementation
- Docker configuration
- Performance characteristics
- Security implementation
- Testing strategy
- Deployment guide
- Disaster recovery
- Monitoring setup

### `QUICK_START.md` (500+ lines)
Quick start guide:
- Local setup instructions
- Example API calls
- Docker deployment
- Database management
- Complete workflow example
- Postman setup
- Troubleshooting
- Next steps

### `PROJECT_STRUCTURE.md` (This file)
Project structure guide:
- Directory layout
- File descriptions
- Module organization
- Key files overview

## Module Organization

### By Concern

**Database Tier**
- `src/db/schema.ts` - Schema definitions
- `src/db/index.ts` - Database setup

**API Tier**
- `src/trpc/init.ts` - tRPC setup
- `src/trpc/router.ts` - Router composition
- `src/trpc/routers/*` - Individual routers

**Validation Tier**
- `src/schemas/validation.ts` - Zod schemas

**Utility Tier**
- `src/utils/audit.ts` - Audit logging

**Server Tier**
- `src/index.ts` - Express server

### By Feature

**Agent Management**
- `src/trpc/routers/agents.ts`
- Schema: `createAgentSchema`, etc.

**Task Orchestration**
- `src/trpc/routers/tasks.ts`
- `src/trpc/routers/coordination.ts`
- Schema: `createAgentTaskSchema`, etc.

**Communication**
- `src/trpc/routers/communications.ts`
- Schema: `createCommunicationSchema`, etc.

**Knowledge Management**
- `src/trpc/routers/knowledge.ts`
- Schema: `createKnowledgeSchema`, etc.

**Memory Management**
- `src/trpc/routers/memory.ts`
- Schema: `createMemorySchema`, etc.

**Model Management**
- `src/trpc/routers/models.ts`
- Schema: `createModelProviderSchema`, etc.

**Analytics & Metrics**
- `src/trpc/routers/metrics.ts`
- Schema: `createMetricsSchema`, etc.

## Key Statistics

| Metric | Value |
|--------|-------|
| Total Files | 25+ |
| Source Files | 20 |
| Configuration Files | 5 |
| Documentation Files | 4 |
| Database Tables | 12 |
| API Endpoints | 32+ |
| Zod Schemas | 25+ |
| Total Lines of Code | 3000+ |
| Indexes | 15+ |

## Development Workflow

1. **Schema Changes** → Update `src/db/schema.ts`
2. **New Endpoints** → Create in `src/trpc/routers/`
3. **Validation** → Add to `src/schemas/validation.ts`
4. **Build** → `npm run build`
5. **Test** → `npm test`
6. **Deploy** → `docker build & docker run`

## Extension Points

### Add New Router
1. Create `src/trpc/routers/new-feature.ts`
2. Implement endpoints
3. Import in `src/trpc/router.ts`
4. Add schemas to `src/schemas/validation.ts`

### Add New Table
1. Define in `src/db/schema.ts`
2. Generate migration: `npm run db:generate`
3. Push to database: `npm run db:push`

### Add New Endpoint
1. Add to appropriate router
2. Add Zod schema
3. Add to audit logging
4. Update documentation

## Best Practices

1. **Keep routers focused** - One concern per router
2. **Use schemas** - All inputs must have Zod schemas
3. **Log everything** - Audit all operations
4. **Handle errors** - Return meaningful error messages
5. **Index queries** - Use indexed fields for filtering
6. **Paginate results** - Large result sets use pagination
7. **Cache strategically** - Cache rarely-changing data
8. **Document changes** - Update README as you add features

---

**Service #11 - Quadritech Platform**  
**Version 1.0.0**
