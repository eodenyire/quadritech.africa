# API Reference - AGT Service

## Overview

This document provides a complete reference for all tRPC endpoints in the AI Agent Platform Service (AGT).

**Base URL**: `http://localhost:3015/trpc`  
**Method**: POST (all endpoints)  
**Content-Type**: application/json

## Response Format

All responses follow this format:

```json
{
  "result": {
    "data": { /* endpoint response */ }
  }
}
```

Error responses:

```json
{
  "error": {
    "message": "Error description",
    "code": "BAD_REQUEST|NOT_FOUND|INTERNAL_SERVER_ERROR"
  }
}
```

---

## 1. Agents Router

### agents.create
Create a new agent.

**Input:**
```typescript
{
  name: string              // 1-255 chars
  description?: string      // Optional
  agentType: 'autonomous' | 'supervised' | 'hybrid'
  capabilities?: string[]   // Array of capability names
  modelProviderId: string  // UUID of model provider
  systemPrompt?: string    // System prompt for LLM
  maxRetries?: number      // 0-10, default 3
  timeoutSeconds?: number  // 1-3600, default 300
  metadata?: object        // Custom metadata
}
```

**Response:**
```typescript
{
  id: string               // UUID
  name: string
  description?: string
  status: string          // 'active', 'inactive', 'error', 'maintenance'
  agentType: string
  capabilities: string[]
  modelProviderId: string
  createdAt: Date
  updatedAt: Date
}
```

**Example:**
```bash
curl -X POST http://localhost:3015/trpc/agents.create \
  -H "Content-Type: application/json" \
  -d '{
    "input": {
      "name": "DataAnalyzer",
      "agentType": "autonomous",
      "capabilities": ["data-analysis", "reporting"],
      "modelProviderId": "uuid-of-provider"
    }
  }'
```

### agents.getById
Get agent by ID.

**Input:**
```typescript
{ id: string }  // UUID
```

**Response:** Agent object (see agents.create)

### agents.list
List agents with filtering.

**Input:**
```typescript
{
  limit?: number          // 1-100, default 10
  offset?: number         // default 0
  status?: string         // Filter by status
  agentType?: string      // Filter by type
  search?: string         // Search in name
}
```

**Response:**
```typescript
{
  agents: Agent[]
  total: number
  limit: number
  offset: number
}
```

### agents.update
Update agent configuration.

**Input:**
```typescript
{
  id: string
  data: {
    name?: string
    description?: string
    capabilities?: string[]
    // ... other optional fields
  }
}
```

**Response:** Updated Agent object

### agents.delete
Delete an agent.

**Input:**
```typescript
{ id: string }
```

**Response:**
```typescript
{ success: boolean }
```

### agents.updateStatus
Change agent status.

**Input:**
```typescript
{
  id: string
  status: 'active' | 'inactive' | 'error' | 'maintenance'
}
```

**Response:** Updated Agent object

### agents.getStats
Get agent performance statistics.

**Input:**
```typescript
{ id: string }
```

**Response:**
```typescript
{
  id: string
  totalTasks: number
  completedTasks: number
  failedTasks: number
  averageExecutionTime: number    // ms
  successRate: number             // 0.0-1.0
}
```

---

## 2. Tasks Router

### tasks.create
Create a new task.

**Input:**
```typescript
{
  agentId: string         // UUID
  title: string           // 1-255 chars
  description?: string
  taskType: 'action' | 'analysis' | 'decision' | 'communication'
  priority?: number       // 1-10, default 5
  inputs?: object         // Task inputs
}
```

**Response:**
```typescript
{
  id: string
  agentId: string
  title: string
  status: 'pending' | 'running' | 'completed' | 'failed' | 'cancelled'
  priority: number
  inputs: object
  outputs?: object
  error?: string
  startTime?: Date
  endTime?: Date
  durationMs?: number
  retryCount: number
  createdAt: Date
  updatedAt: Date
}
```

### tasks.getById
Get task by ID.

**Input:**
```typescript
{ id: string }
```

**Response:** Task object

### tasks.list
List tasks with filtering.

**Input:**
```typescript
{
  limit?: number
  offset?: number
  agentId?: string        // Filter by agent
  status?: string         // Filter by status
  priority?: number       // Filter by priority
  taskType?: string       // Filter by type
}
```

**Response:**
```typescript
{
  tasks: Task[]
  total: number
  limit: number
  offset: number
}
```

### tasks.update
Update task status or outputs.

**Input:**
```typescript
{
  id: string
  data: {
    status?: string
    outputs?: object
    error?: string
    retryCount?: number
  }
}
```

**Response:** Updated Task object

### tasks.createResult
Record task execution result.

**Input:**
```typescript
{
  taskId: string
  agentId: string
  result: object          // Execution result
  success: boolean
  errorMessage?: string
  confidence?: number     // 0.0-1.0
  executionTimeMs?: number
  tokens?: object         // Token usage
}
```

**Response:**
```typescript
{
  id: string
  taskId: string
  agentId: string
  result: object
  success: boolean
  confidence?: number
  executionTimeMs?: number
  createdAt: Date
}
```

### tasks.getResults
Get task results.

**Input:**
```typescript
{
  taskId?: string         // Filter by task
  agentId?: string        // Filter by agent
  limit?: number          // default 50
  offset?: number         // default 0
}
```

**Response:**
```typescript
{
  results: TaskResult[]
  total: number
}
```

### tasks.delete
Delete a task.

**Input:**
```typescript
{ id: string }
```

**Response:**
```typescript
{ success: boolean }
```

### tasks.getPending
Get pending tasks for an agent.

**Input:**
```typescript
{ agentId: string }
```

**Response:** Task[]

---

## 3. Communications Router

### communications.send
Send message between agents.

**Input:**
```typescript
{
  fromAgentId: string
  toAgentId: string
  messageType: 'request' | 'response' | 'coordination' | 'broadcast'
  subject?: string
  content: string         // Message content
  metadata?: object
}
```

**Response:**
```typescript
{
  id: string
  fromAgentId: string
  toAgentId: string
  messageType: string
  content: string
  read: boolean
  readAt?: Date
  createdAt: Date
}
```

### communications.getById
Get message by ID.

**Input:**
```typescript
{ id: string }
```

**Response:** Message object (marks as read)

### communications.getInbox
Get inbox for agent.

**Input:**
```typescript
{
  agentId: string
  limit?: number
  offset?: number
  unreadOnly?: boolean
  messageType?: string
}
```

**Response:**
```typescript
{
  messages: Message[]
  total: number
  unreadCount: number
  limit: number
  offset: number
}
```

### communications.getSent
Get sent messages.

**Input:**
```typescript
{
  agentId: string
  limit?: number
  offset?: number
  messageType?: string
}
```

**Response:**
```typescript
{
  messages: Message[]
  total: number
  limit: number
  offset: number
}
```

### communications.markAsRead
Mark message as read.

**Input:**
```typescript
{ id: string }
```

**Response:** Message object

### communications.markAllAsRead
Mark all messages as read.

**Input:**
```typescript
{ agentId: string }
```

**Response:**
```typescript
{ count: number }
```

### communications.getConversation
Get conversation between agents.

**Input:**
```typescript
{
  agentId1: string
  agentId2: string
  limit?: number
  offset?: number
}
```

**Response:**
```typescript
{
  messages: Message[]
  total: number
}
```

### communications.delete
Delete message.

**Input:**
```typescript
{ id: string }
```

**Response:**
```typescript
{ success: boolean }
```

---

## 4. Knowledge Router

### knowledge.create
Add knowledge entry.

**Input:**
```typescript
{
  agentId: string
  category: string        // Knowledge category
  title: string           // 1-255 chars
  content: string         // Knowledge content
  source?: string
  relevanceScore?: number // 0.0-1.0
  tags?: string[]
  embedding?: string      // Vector representation
}
```

**Response:**
```typescript
{
  id: string
  agentId: string
  category: string
  title: string
  content: string
  relevanceScore?: number
  tags: string[]
  createdAt: Date
  updatedAt: Date
}
```

### knowledge.getById
Get knowledge by ID.

**Input:**
```typescript
{ id: string }
```

**Response:** Knowledge object

### knowledge.list
List knowledge with search.

**Input:**
```typescript
{
  limit?: number
  offset?: number
  agentId?: string
  category?: string
  search?: string
  tags?: string[]
}
```

**Response:**
```typescript
{
  entries: Knowledge[]
  total: number
  limit: number
  offset: number
}
```

### knowledge.update
Update knowledge entry.

**Input:**
```typescript
{
  id: string
  data: {
    // any partial fields
  }
}
```

**Response:** Updated Knowledge object

### knowledge.delete
Delete knowledge.

**Input:**
```typescript
{ id: string }
```

**Response:**
```typescript
{ success: boolean }
```

### knowledge.search
Full-text search knowledge.

**Input:**
```typescript
{
  agentId: string
  query: string           // Search query
  limit?: number          // 1-100, default 10
}
```

**Response:** Knowledge[]

### knowledge.getCategories
Get categories for agent.

**Input:**
```typescript
{ agentId: string }
```

**Response:** string[]

### knowledge.getTags
Get tags for agent.

**Input:**
```typescript
{ agentId: string }
```

**Response:** string[]

---

## 5. Memory Router

### memory.create
Create memory entry.

**Input:**
```typescript
{
  agentId: string
  memoryType: 'short_term' | 'long_term' | 'episodic' | 'semantic'
  key: string             // 1-255 chars
  value: object           // Memory value
  relevance?: number      // 0.0-1.0
  expiresAt?: Date
}
```

**Response:**
```typescript
{
  id: string
  agentId: string
  memoryType: string
  key: string
  value: object
  relevance?: number
  accessCount: number
  lastAccessAt?: Date
  expiresAt?: Date
  createdAt: Date
  updatedAt: Date
}
```

### memory.getById
Get memory and increment access count.

**Input:**
```typescript
{ id: string }
```

**Response:** Memory object (access count incremented)

### memory.getByKey
Get memory by key.

**Input:**
```typescript
{
  agentId: string
  key: string
  memoryType?: string
}
```

**Response:** Memory object (optional)

### memory.list
List memories by type.

**Input:**
```typescript
{
  agentId: string
  memoryType?: string
  limit?: number
  offset?: number
}
```

**Response:**
```typescript
{
  entries: Memory[]
  total: number
  limit: number
  offset: number
}
```

### memory.update
Update memory entry.

**Input:**
```typescript
{
  id: string
  data: {
    // any partial fields except agentId, memoryType, key
  }
}
```

**Response:** Updated Memory object

### memory.delete
Delete memory.

**Input:**
```typescript
{ id: string }
```

**Response:**
```typescript
{ success: boolean }
```

### memory.clearExpired
Clear expired memories.

**Input:**
```typescript
{ agentId: string }
```

**Response:**
```typescript
{ count: number }
```

### memory.getStats
Get memory statistics.

**Input:**
```typescript
{ agentId: string }
```

**Response:**
```typescript
{
  total: number
  byType: {
    short_term: number
    long_term: number
    episodic: number
    semantic: number
  }
  averageRelevance: number
  mostAccessed: Memory[]
}
```

---

## 6. Models Router

### models.create
Register LLM provider.

**Input:**
```typescript
{
  name: string
  providerType: 'openai' | 'anthropic' | 'local' | 'custom'
  apiKey?: string
  baseUrl?: string
  model: string           // Model name/ID
  maxTokens?: number      // default 4096
  temperature?: number    // 0-2, default 0.7
  costPer1kTokens?: number
  metadata?: object
}
```

**Response:**
```typescript
{
  id: string
  name: string
  providerType: string
  model: string
  status: 'active' | 'inactive' | 'error'
  maxTokens: number
  temperature: number
  costPer1kTokens: number
  createdAt: Date
  updatedAt: Date
}
```

### models.getById
Get provider config.

**Input:**
```typescript
{ id: string }
```

**Response:** ModelProvider object

### models.list
List providers.

**Input:**
```typescript
{
  limit?: number
  offset?: number
  status?: string
  providerType?: string
}
```

**Response:**
```typescript
{
  providers: ModelProvider[]
  total: number
  limit: number
  offset: number
}
```

### models.update
Update provider config.

**Input:**
```typescript
{
  id: string
  data: {
    // any partial fields
  }
}
```

**Response:** Updated ModelProvider object

### models.delete
Delete provider.

**Input:**
```typescript
{ id: string }
```

**Response:**
```typescript
{ success: boolean }
```

### models.updateStatus
Change provider status.

**Input:**
```typescript
{
  id: string
  status: 'active' | 'inactive' | 'error'
}
```

**Response:** Updated ModelProvider object

### models.getActive
Get all active providers.

**Input:** (none)

**Response:** ModelProvider[]

---

## 7. Metrics Router

### metrics.record
Record performance metrics.

**Input:**
```typescript
{
  agentId: string
  date: Date
  tasksCompleted?: number
  tasksFailed?: number
  averageExecutionTimeMs?: number
  successRate?: number          // 0.0-1.0
  totalTokensUsed?: number
  totalCost?: number
  uptime?: number              // 0.0-1.0
  communicationCount?: number
  metadata?: object
}
```

**Response:** Metrics object

### metrics.getById
Get metrics record.

**Input:**
```typescript
{ id: string }
```

**Response:** Metrics object

### metrics.getForAgent
Get agent metrics in date range.

**Input:**
```typescript
{
  agentId: string
  startDate?: Date
  endDate?: Date
  limit?: number          // default 30
  offset?: number
}
```

**Response:**
```typescript
{
  metrics: Metrics[]
  total: number
}
```

### metrics.getAggregated
Get aggregated metrics for period.

**Input:**
```typescript
{
  agentId: string
  startDate?: Date
  endDate?: Date
}
```

**Response:**
```typescript
{
  agentId: string
  periodStart?: Date
  periodEnd?: Date
  totalTasksCompleted: number
  totalTasksFailed: number
  averageExecutionTime: number
  averageSuccessRate: number
  totalTokensUsed: number
  totalCost: number
  averageUptime: number
  totalCommunications: number
}
```

### metrics.compare
Compare multiple agents.

**Input:**
```typescript
{
  agentIds: string[]      // 2-10 agents
  startDate?: Date
  endDate?: Date
}
```

**Response:**
```typescript
[
  {
    agentId: string
    totalTasks: number
    successRate: number
    averageExecutionTime: number
    totalCost: number
  }
]
```

### metrics.getTopPerformers
Get leaderboard by metric.

**Input:**
```typescript
{
  metric: 'successRate' | 'executionTime' | 'cost' | 'tasks'
  limit?: number          // 1-50, default 10
  days?: number           // default 30
}
```

**Response:**
```typescript
[
  {
    agentId: string
    value: number
  }
]
```

---

## 8. Coordination Router

### coordination.assign
Create task assignment.

**Input:**
```typescript
{
  taskId: string
  sourceAgentId: string
  targetAgentId: string
  assignmentReason?: string
  metadata?: object
}
```

**Response:**
```typescript
{
  id: string
  taskId: string
  sourceAgentId: string
  targetAgentId: string
  status: 'assigned' | 'accepted' | 'rejected' | 'completed'
  assignmentReason?: string
  acceptanceTime?: Date
  completionTime?: Date
  createdAt: Date
}
```

### coordination.getById
Get assignment.

**Input:**
```typescript
{ id: string }
```

**Response:** Assignment object

### coordination.list
List assignments.

**Input:**
```typescript
{
  limit?: number
  offset?: number
  taskId?: string
  sourceAgentId?: string
  targetAgentId?: string
  status?: string
}
```

**Response:**
```typescript
{
  assignments: Assignment[]
  total: number
  limit: number
  offset: number
}
```

### coordination.updateStatus
Update assignment status.

**Input:**
```typescript
{
  id: string
  status: 'assigned' | 'accepted' | 'rejected' | 'completed'
}
```

**Response:** Updated Assignment object

### coordination.getPending
Get pending assignments for agent.

**Input:**
```typescript
{ agentId: string }
```

**Response:** Assignment[]

### coordination.getCompleted
Get completed assignments.

**Input:**
```typescript
{
  agentId: string
  limit?: number
  offset?: number
}
```

**Response:**
```typescript
{
  assignments: Assignment[]
  total: number
}
```

### coordination.findBestAgent
Find best agent for task.

**Input:**
```typescript
{
  taskType: string
  requiredCapabilities?: string[]
  agentIds?: string[]     // Restrict search
}
```

**Response:**
```typescript
{
  agentId: string
  score: number
  reason: string
} | undefined
```

### coordination.getStats
Get coordination statistics.

**Input:**
```typescript
{
  agentId?: string
  days?: number           // default 30
}
```

**Response:**
```typescript
{
  totalAssignments: number
  accepted: number
  rejected: number
  completed: number
  pending: number
  acceptanceRate: number
  completionRate: number
}
```

### coordination.delete
Delete assignment.

**Input:**
```typescript
{ id: string }
```

**Response:**
```typescript
{ success: boolean }
```

---

## Common Patterns

### Pagination
All list endpoints support pagination:
```typescript
{
  limit: number    // 1-100
  offset: number   // 0+
}
```

### Filtering
Most list endpoints support relevant filters:
```typescript
// Search/filter examples
agents.list({ status: 'active', search: 'DataAnalyzer' })
tasks.list({ agentId: 'uuid', status: 'pending' })
communications.getInbox({ unreadOnly: true })
```

### Error Handling
All errors include descriptive messages:
```typescript
{
  error: {
    message: "Agent not found",
    code: "NOT_FOUND"
  }
}
```

---

## Status Values

### Agent Status
- `active` - Agent is running
- `inactive` - Agent is paused
- `error` - Agent encountered an error
- `maintenance` - Agent is under maintenance

### Task Status
- `pending` - Waiting to execute
- `running` - Currently executing
- `completed` - Successfully completed
- `failed` - Execution failed
- `cancelled` - Manually cancelled

### Assignment Status
- `assigned` - Initial assignment
- `accepted` - Agent accepted task
- `rejected` - Agent rejected task
- `completed` - Task completed by agent

### Provider Status
- `active` - Provider is available
- `inactive` - Provider is disabled
- `error` - Provider encountered an error

---

## Best Practices

1. **Always use UUIDs** - All IDs are UUID format
2. **Handle errors** - Check for error responses
3. **Paginate large results** - Use limit/offset for queries
4. **Cache when possible** - Minimize repeated queries
5. **Use metadata** - Store custom data in metadata fields
6. **Track timing** - Monitor startTime/endTime for tasks
7. **Log operations** - Use audit log for compliance
8. **Validate inputs** - Schemas are enforced server-side

---

**API Reference v1.0.0**  
**Last Updated: 2024**
