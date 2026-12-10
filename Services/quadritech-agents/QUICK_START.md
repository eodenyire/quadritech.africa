# Quick Start Guide - AGT Service

## 1. Local Development Setup

### Install & Run

```bash
# Navigate to service directory
cd Services/quadritech-agents

# Install dependencies
npm install

# Start development server
npm run dev
```

Server will start on `http://localhost:3015`

### Verify Installation

```bash
# Health check
curl http://localhost:3015/health

# Expected response:
# {
#   "status": "ok",
#   "service": "AI Agent Platform Service (AGT)",
#   "version": "1.0.0",
#   "timestamp": "2024-01-15T10:30:00.000Z"
# }
```

## 2. Using tRPC Endpoints

### Create a Model Provider

```bash
curl -X POST http://localhost:3015/trpc/models.create \
  -H "Content-Type: application/json" \
  -d '{
    "input": {
      "name": "OpenAI GPT-4",
      "providerType": "openai",
      "model": "gpt-4",
      "maxTokens": 8192,
      "temperature": 0.7,
      "costPer1kTokens": 0.03
    }
  }'
```

### Create an Agent

```bash
curl -X POST http://localhost:3015/trpc/agents.create \
  -H "Content-Type: application/json" \
  -d '{
    "input": {
      "name": "DataAnalyzer",
      "description": "Analyzes and processes data",
      "agentType": "autonomous",
      "capabilities": ["data-analysis", "visualization", "reporting"],
      "modelProviderId": "PROVIDER_UUID_HERE",
      "systemPrompt": "You are a data analysis expert. Analyze the provided data and generate insights.",
      "maxRetries": 3,
      "timeoutSeconds": 300
    }
  }'
```

### Create a Task

```bash
curl -X POST http://localhost:3015/trpc/tasks.create \
  -H "Content-Type: application/json" \
  -d '{
    "input": {
      "agentId": "AGENT_UUID_HERE",
      "title": "Analyze Q4 Sales Data",
      "description": "Perform quarterly analysis of sales metrics",
      "taskType": "analysis",
      "priority": 8,
      "inputs": {
        "dataFile": "q4_sales.csv",
        "format": "summary",
        "includeVisualizations": true
      }
    }
  }'
```

### Send a Message Between Agents

```bash
curl -X POST http://localhost:3015/trpc/communications.send \
  -H "Content-Type: application/json" \
  -d '{
    "input": {
      "fromAgentId": "AGENT1_UUID_HERE",
      "toAgentId": "AGENT2_UUID_HERE",
      "messageType": "coordination",
      "subject": "Task Delegation Request",
      "content": "Please assist with the data analysis task. I need your visualization capabilities."
    }
  }'
```

### List All Agents

```bash
curl -X POST http://localhost:3015/trpc/agents.list \
  -H "Content-Type: application/json" \
  -d '{
    "input": {
      "limit": 10,
      "offset": 0,
      "status": "active"
    }
  }'
```

### Create Knowledge Entry

```bash
curl -X POST http://localhost:3015/trpc/knowledge.create \
  -H "Content-Type: application/json" \
  -d '{
    "input": {
      "agentId": "AGENT_UUID_HERE",
      "category": "best-practices",
      "title": "Data Analysis Guidelines",
      "content": "When analyzing data, always check for outliers and validate assumptions...",
      "source": "internal_wiki",
      "relevanceScore": 0.95,
      "tags": ["data-analysis", "methodology", "guidelines"]
    }
  }'
```

### Create Memory Entry

```bash
curl -X POST http://localhost:3015/trpc/memory.create \
  -H "Content-Type: application/json" \
  -d '{
    "input": {
      "agentId": "AGENT_UUID_HERE",
      "memoryType": "long_term",
      "key": "user_preferences",
      "value": {
        "preferredFormat": "json",
        "detailLevel": "comprehensive",
        "language": "en"
      },
      "relevance": 0.9
    }
  }'
```

### Assign a Task Between Agents

```bash
curl -X POST http://localhost:3015/trpc/coordination.assign \
  -H "Content-Type: application/json" \
  -d '{
    "input": {
      "taskId": "TASK_UUID_HERE",
      "sourceAgentId": "SOURCE_AGENT_UUID_HERE",
      "targetAgentId": "TARGET_AGENT_UUID_HERE",
      "assignmentReason": "Target agent has specialized visualization capabilities"
    }
  }'
```

### Get Agent Metrics

```bash
curl -X POST http://localhost:3015/trpc/metrics.getForAgent \
  -H "Content-Type: application/json" \
  -d '{
    "input": {
      "agentId": "AGENT_UUID_HERE",
      "limit": 30,
      "offset": 0
    }
  }'
```

### Find Best Agent for Task

```bash
curl -X POST http://localhost:3015/trpc/coordination.findBestAgent \
  -H "Content-Type: application/json" \
  -d '{
    "input": {
      "taskType": "analysis",
      "requiredCapabilities": ["data-analysis", "reporting"],
      "agentIds": ["AGENT1_UUID", "AGENT2_UUID", "AGENT3_UUID"]
    }
  }'
```

## 3. Docker Deployment

### Build and Run

```bash
# Build Docker image
docker build -t quadritech-agt:1.0.0 .

# Run container
docker run -p 3015:3015 \
  -v $(pwd)/data:/app/data \
  -e NODE_ENV=production \
  quadritech-agt:1.0.0

# Or use docker-compose
docker-compose up -d

# Check logs
docker-compose logs -f agt-service
```

### Stop Services

```bash
docker-compose down

# Or if using plain docker
docker stop <container_id>
```

## 4. Database Management

### View Database (Drizzle Studio)

```bash
npm run db:studio

# This opens a web interface at http://localhost:3000 to browse the database
```

### Generate Migrations

```bash
npm run db:generate
```

### Push Schema to Database

```bash
npm run db:push
```

## 5. Sample Workflow

### Complete Example: Multi-Agent Coordination

```bash
# 1. Create provider
PROVIDER_ID=$(curl -s -X POST http://localhost:3015/trpc/models.create \
  -H "Content-Type: application/json" \
  -d '{
    "input": {
      "name": "GPT-4-Provider",
      "providerType": "openai",
      "model": "gpt-4",
      "maxTokens": 8192,
      "temperature": 0.7
    }
  }' | jq -r '.result.data.id')

echo "Provider ID: $PROVIDER_ID"

# 2. Create first agent
AGENT1_ID=$(curl -s -X POST http://localhost:3015/trpc/agents.create \
  -H "Content-Type: application/json" \
  -d "{
    \"input\": {
      \"name\": \"DataCollector\",
      \"agentType\": \"autonomous\",
      \"capabilities\": [\"data-collection\", \"validation\"],
      \"modelProviderId\": \"$PROVIDER_ID\"
    }
  }" | jq -r '.result.data.id')

echo "Agent 1 ID: $AGENT1_ID"

# 3. Create second agent
AGENT2_ID=$(curl -s -X POST http://localhost:3015/trpc/agents.create \
  -H "Content-Type: application/json" \
  -d "{
    \"input\": {
      \"name\": \"DataAnalyzer\",
      \"agentType\": \"autonomous\",
      \"capabilities\": [\"data-analysis\", \"visualization\"],
      \"modelProviderId\": \"$PROVIDER_ID\"
    }
  }" | jq -r '.result.data.id')

echo "Agent 2 ID: $AGENT2_ID"

# 4. Create task
TASK_ID=$(curl -s -X POST http://localhost:3015/trpc/tasks.create \
  -H "Content-Type: application/json" \
  -d "{
    \"input\": {
      \"agentId\": \"$AGENT1_ID\",
      \"title\": \"Analyze Sales Data\",
      \"taskType\": \"analysis\",
      \"priority\": 8,
      \"inputs\": {\"dataFile\": \"sales.csv\"}
    }
  }" | jq -r '.result.data.id')

echo "Task ID: $TASK_ID"

# 5. Assign task to Agent 2
ASSIGNMENT_ID=$(curl -s -X POST http://localhost:3015/trpc/coordination.assign \
  -H "Content-Type: application/json" \
  -d "{
    \"input\": {
      \"taskId\": \"$TASK_ID\",
      \"sourceAgentId\": \"$AGENT1_ID\",
      \"targetAgentId\": \"$AGENT2_ID\",
      \"assignmentReason\": \"Requires analysis capabilities\"
    }
  }" | jq -r '.result.data.id')

echo "Assignment ID: $ASSIGNMENT_ID"

# 6. Send message between agents
curl -s -X POST http://localhost:3015/trpc/communications.send \
  -H "Content-Type: application/json" \
  -d "{
    \"input\": {
      \"fromAgentId\": \"$AGENT1_ID\",
      \"toAgentId\": \"$AGENT2_ID\",
      \"messageType\": \"request\",
      \"subject\": \"Analysis Request\",
      \"content\": \"Please analyze the sales data and provide insights.\"
    }
  }" | jq '.result.data'

# 7. Get agent metrics
curl -s -X POST http://localhost:3015/trpc/metrics.getForAgent \
  -H "Content-Type: application/json" \
  -d "{
    \"input\": {
      \"agentId\": \"$AGENT1_ID\",
      \"limit\": 10,
      \"offset\": 0
    }
  }" | jq '.result.data'
```

## 6. API Testing with Postman

### Import Postman Collection

Create a new Postman environment with:
- `baseUrl`: `http://localhost:3015`
- `agentId`: (populated from agent creation)
- `taskId`: (populated from task creation)

Then use the following collections:

**Agents Collection**
- POST `/trpc/agents.create`
- GET `/trpc/agents.list`
- GET `/trpc/agents.getById`
- PATCH `/trpc/agents.update`
- DELETE `/trpc/agents.delete`

**Tasks Collection**
- POST `/trpc/tasks.create`
- GET `/trpc/tasks.list`
- GET `/trpc/tasks.getById`
- PATCH `/trpc/tasks.update`

**Communications Collection**
- POST `/trpc/communications.send`
- GET `/trpc/communications.getInbox`
- GET `/trpc/communications.getSent`

## 7. Troubleshooting

### Port Already in Use

```bash
# Kill process on port 3015
lsof -ti:3015 | xargs kill -9

# Or use a different port
PORT=3016 npm run dev
```

### Database Errors

```bash
# Reset database
rm -rf data/agents.db

# Restart server
npm run dev
```

### tRPC Call Failing

1. Check error message in response
2. Verify UUID format of referenced IDs
3. Check request payload matches schema
4. Verify entity exists (get request first)

### Docker Issues

```bash
# View logs
docker-compose logs agt-service

# Rebuild image
docker-compose build --no-cache

# Reset everything
docker-compose down -v
docker-compose up -d
```

## 8. API Documentation

For complete API documentation, see:
- `README.md` - Comprehensive service documentation
- `IMPLEMENTATION_SUMMARY.md` - Technical specifications
- Zod schemas in `src/schemas/validation.ts` - Request/response types

## 9. Next Steps

1. **Integrate with client application**
   - Use tRPC client for type-safe calls
   - Implement error handling
   - Add loading states

2. **Set up monitoring**
   - Configure health checks
   - Set up logging
   - Add performance monitoring

3. **Configure authentication**
   - Add JWT validation
   - Implement rate limiting
   - Add RBAC

4. **Deploy to production**
   - Use docker-compose or Kubernetes
   - Configure backups
   - Set up monitoring/alerting

---

For more help, see README.md or check the service status at `/status`
