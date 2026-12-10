# AI Agent Platform Service (AGT) - Service #11

**Multi-Agent Coordination and Management Platform**

## Overview

The AI Agent Platform Service (AGT) is a comprehensive system for coordinating multiple AI agents, managing their tasks, communications, knowledge, and performance metrics. It provides a robust foundation for building autonomous multi-agent systems with built-in audit logging, memory management, and inter-agent coordination capabilities.

## Service Architecture

### Port: 3015

This service runs on port 3015 and provides:
- **30+ tRPC endpoints** organized into 8 routers
- **SQLite database** with 11 core tables
- **Full audit logging** for compliance and debugging
- **Multi-agent coordination** with task assignment and routing
- **Knowledge management** and semantic memory
- **Performance metrics** and analytics

## Database Schema

### Tables (11 Core + 1 Audit)

| Table | Purpose | Records |
|-------|---------|---------|
| `agents` | AI agent definitions and status | Master records |
| `agent_definitions` | Agent capabilities and configurations | Versioned |
| `agent_tasks` | Task lifecycle and execution | Operational |
| `task_assignments` | Task routing between agents | Coordination |
| `task_results` | Task execution outcomes | Results |
| `agent_communications` | Inter-agent messaging | Real-time |
| `knowledge_base` | Semantic knowledge storage | Vector-ready |
| `agent_memory` | Short/long-term agent memory | Hierarchical |
| `model_providers` | LLM provider configuration | Reference |
| `agent_metrics` | Performance analytics | Time-series |
| `audit_log` | Complete audit trail | Compliance |

### Key Features
- Automatic timestamps on all tables
- JSON support for flexible data models
- Full-text search capabilities
- Indexed queries for performance
- Soft delete via status fields
- Encrypted field support

## API Endpoints

### 1. Agents Router (`/agents`)
- `create` - Register new agent
- `getById` - Retrieve agent details
- `list` - List agents with filtering
- `update` - Update agent configuration
- `delete` - Remove agent
- `updateStatus` - Change agent status
- `getStats` - Agent performance statistics

### 2. Tasks Router (`/tasks`)
- `create` - Create new task
- `getById` - Retrieve task details
- `list` - List tasks with filtering
- `update` - Update task status
- `createResult` - Record task result
- `getResults` - Retrieve task results
- `delete` - Remove task
- `getPending` - Get pending tasks for agent

### 3. Communications Router (`/communications`)
- `send` - Send message between agents
- `getById` - Retrieve message
- `getInbox` - Get inbox for agent
- `getSent` - Get sent messages
- `markAsRead` - Mark message as read
- `markAllAsRead` - Batch read marking
- `getConversation` - Get conversation history
- `delete` - Delete message

### 4. Knowledge Router (`/knowledge`)
- `create` - Add knowledge entry
- `getById` - Retrieve knowledge
- `list` - List knowledge with search
- `update` - Update knowledge entry
- `delete` - Remove knowledge
- `search` - Full-text knowledge search
- `getCategories` - List knowledge categories
- `getTags` - List available tags

### 5. Memory Router (`/memory`)
- `create` - Create memory entry
- `getById` - Retrieve memory (increments access count)
- `getByKey` - Get memory by key
- `list` - List memories by type
- `update` - Update memory entry
- `delete` - Remove memory
- `clearExpired` - Clean up expired memories
- `getStats` - Memory statistics

### 6. Models Router (`/models`)
- `create` - Register LLM provider
- `getById` - Retrieve provider config
- `list` - List providers with filtering
- `update` - Update provider configuration
- `delete` - Remove provider
- `updateStatus` - Change provider status
- `getActive` - Get active providers

### 7. Metrics Router (`/metrics`)
- `record` - Record performance metrics
- `getById` - Retrieve metrics record
- `getForAgent` - Get agent metrics in date range
- `getAggregated` - Aggregated metrics for period
- `compare` - Compare multiple agents
- `getTopPerformers` - Leaderboard endpoint
- `getStats` - Performance statistics (computed)

### 8. Coordination Router (`/coordination`)
- `assign` - Create task assignment
- `getById` - Retrieve assignment
- `list` - List assignments with filtering
- `updateStatus` - Update assignment status
- `getPending` - Get pending assignments
- `getCompleted` - Get completed assignments
- `findBestAgent` - Intelligent agent routing
- `getStats` - Coordination statistics
- `delete` - Remove assignment

## Installation

### Prerequisites
- Node.js 18+ 
- npm or yarn
- SQLite3 (bundled via better-sqlite3)

### Setup

```bash
# Install dependencies
npm install

# Copy environment file
cp .env.example .env

# Generate database schema (optional - auto-created on startup)
npm run db:generate

# Development mode
npm run dev

# Production build
npm run build
npm start
```

## Configuration

### Environment Variables

```env
# Server
PORT=3015
NODE_ENV=development

# Database
DATABASE_URL=./data/agents.db

# CORS
CORS_ORIGIN=http://localhost:3000,http://localhost:5173

# Logging
LOG_LEVEL=info
```

## Docker Deployment

### Build and Run

```bash
# Build image
docker build -t quadritech-agt-service:1.0.0 .

# Run container
docker run -p 3015:3015 \
  -v $(pwd)/data:/app/data \
  -e NODE_ENV=production \
  quadritech-agt-service:1.0.0

# Using docker-compose
docker-compose up -d
```

### Docker Compose Services
- Main AGT service on port 3015
- Persistent data volume
- Health checks configured
- Network isolation

## Usage Examples

### Create an Agent

```typescript
const response = await fetch('http://localhost:3015/trpc/agents.create', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({
    input: {
      name: 'DataAnalyzer',
      description: 'Analyzes and processes data',
      agentType: 'autonomous',
      capabilities: ['data-analysis', 'visualization', 'reporting'],
      modelProviderId: 'uuid-of-provider',
      systemPrompt: 'You are a data analysis expert...',
    }
  })
});

const result = await response.json();
console.log(result.result.data);
```

### Create a Task

```typescript
const response = await fetch('http://localhost:3015/trpc/tasks.create', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({
    input: {
      agentId: 'agent-uuid',
      title: 'Analyze Q4 Data',
      description: 'Perform quarterly analysis',
      taskType: 'analysis',
      priority: 8,
      inputs: {
        dataFile: 'q4_data.csv',
        format: 'summary'
      }
    }
  })
});

const result = await response.json();
console.log(result.result.data);
```

### Assign Task Between Agents

```typescript
const response = await fetch('http://localhost:3015/trpc/coordination.assign', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({
    input: {
      taskId: 'task-uuid',
      sourceAgentId: 'agent1-uuid',
      targetAgentId: 'agent2-uuid',
      assignmentReason: 'Specialized capability required'
    }
  })
});

const result = await response.json();
console.log(result.result.data);
```

## Audit Logging

Every action is logged for compliance and debugging:

- **Entity Types**: agent, task, communication, knowledge, memory, model_provider, metrics
- **Actions**: create, read, update, delete, execute
- **Information Captured**:
  - Actor ID (agent/user performing action)
  - Timestamp
  - IP address
  - User agent
  - Action details
  - Success/failure status

Access audit logs via database queries or implement an audit endpoint.

## Performance Optimization

### Database Indexes
- Status-based filtering
- Agent ID lookups
- Task priority queries
- Time-based range queries
- Full-text search on knowledge

### Caching Strategy
- Cache agent definitions (rarely change)
- Cache active model providers
- Invalidate on updates
- Consider Redis for distributed systems

### Scaling Considerations
- Partition metrics by date
- Archive old audit logs
- Implement task queue for async processing
- Use connection pooling in production

## Development

### Project Structure

```
src/
├── db/
│   ├── schema.ts       # Drizzle ORM schema
│   └── index.ts        # Database initialization
├── trpc/
│   ├── init.ts         # tRPC setup
│   ├── router.ts       # Main router
│   └── routers/        # Individual routers
│       ├── agents.ts
│       ├── tasks.ts
│       ├── communications.ts
│       ├── knowledge.ts
│       ├── memory.ts
│       ├── models.ts
│       ├── metrics.ts
│       └── coordination.ts
├── schemas/
│   └── validation.ts   # Zod schemas
├── utils/
│   └── audit.ts        # Audit logging
└── index.ts            # Server entry point
```

### Scripts

```bash
npm run dev              # Development with auto-reload
npm run build            # Build TypeScript
npm start                # Run production build
npm run type-check       # Type checking
npm run lint             # ESLint
npm run test             # Run tests
npm run db:generate      # Generate migrations
npm run db:push          # Push schema to database
npm run db:studio        # Open Drizzle Studio
```

## Testing

```bash
# Run tests
npm test

# Watch mode
npm test -- --watch

# Coverage
npm test -- --coverage
```

## Troubleshooting

### Database Issues
- Delete `data/agents.db` to reset
- Check `DATABASE_URL` in `.env`
- Verify file permissions in data directory

### Connection Issues
- Verify port 3015 is available
- Check firewall rules
- Verify CORS configuration for client requests

### tRPC Errors
- Check request format matches schema
- Verify UUID formats
- Check authentication headers

## Security Considerations

1. **API Key Management**
   - Encrypt model provider API keys
   - Rotate keys regularly
   - Use environment variables

2. **Access Control**
   - Implement user/role authentication
   - Restrict agent actions per user
   - Audit all sensitive operations

3. **Data Validation**
   - All inputs validated with Zod
   - SQL injection protection via ORM
   - JSON payload size limits

4. **Audit Trail**
   - Complete operation audit log
   - Immutable records
   - Compliance ready

## Support & Documentation

- **Health Check**: `GET /health`
- **Status**: `GET /status`
- **API Docs**: `GET /api`
- **tRPC Endpoint**: `POST /trpc/*`

## Roadmap

- [ ] WebSocket support for real-time coordination
- [ ] Vector database integration for embeddings
- [ ] GraphQL federation layer
- [ ] Advanced scheduling and cron support
- [ ] Multi-tenancy support
- [ ] Advanced access control (RBAC)
- [ ] Monitoring and alerting dashboard
- [ ] Agent auto-scaling

## License

Proprietary - Quadritech

## Version

**1.0.0** - Initial Release

---

**Service #11 in the Quadritech Platform Architecture**
