# Quadritech Enterprise AI Assistant (AI) Service

Production-grade AI and LLM management service for Quadritech. Provides multi-model support, conversation management, prompt templates, knowledge base integration, and usage analytics.

## Features

- **Multi-Model Support**: OpenAI, Anthropic, Google, local models
- **Conversation Management**: Create, archive, and manage AI conversations
- **Message History**: Full message tracking with token counts and response times
- **Prompt Templates**: Reusable prompt templates with version control
- **Knowledge Base**: RAG-ready document storage with embedding support
- **Usage Analytics**: Track token usage and costs per workspace/model
- **Audit Logging**: Complete audit trail of all AI interactions
- **Model Configuration**: Workspace-specific temperature, max tokens, and instructions

## Architecture

### Database Schema
- `ai_models` - Available LLM models
- `ai_conversations` - User conversations
- `ai_messages` - Messages within conversations
- `prompt_templates` - Reusable prompts
- `prompt_versions` - Template version history
- `model_configurations` - Workspace-specific settings
- `knowledge_base` - RAG documents
- `conversation_ratings` - User feedback
- `fine_tuning_jobs` - Model fine-tuning tracking
- `ai_usage_analytics` - Usage aggregation
- `ai_audit_log` - Audit trail

### API Layer
- **tRPC Routers**: Type-safe API for conversations, messages, templates, knowledge base
- **REST Admin API**: Admin endpoints for models, analytics, audit logs

### UI Components
- ChatInterface: Interactive chat with real-time messaging
- ConversationList: Manage active conversations
- ModelManager: Configure available models
- UsageAnalytics: Track token usage and costs

## Setup

### Prerequisites
- Node.js 18+
- MySQL 8.0+
- Quadritech Identity service running

### Environment Variables
```
DATABASE_URL=mysql://user:password@localhost:3306/quadritech
IDENTITY_ISSUER=https://identity.quadritech.local
IDENTITY_CLIENT_ID=ai-service
IDENTITY_CLIENT_SECRET=your-secret
OPENAI_API_KEY=sk-...
ANTHROPIC_API_KEY=sk-ant-...
```

### Installation
```bash
pnpm install
pnpm db:push
pnpm dev
```

## API Endpoints

### tRPC Routers

#### Models
- `ai.models.list()` - Get available models
- `ai.models.getCapabilities(id)` - Get model details

#### Conversations
- `ai.conversations.list(workspaceId)` - List conversations
- `ai.conversations.get(id)` - Get conversation with messages
- `ai.conversations.create(title, modelId)` - Create conversation
- `ai.conversations.archive(id)` - Archive conversation

#### Messages
- `ai.messages.send(conversationId, content)` - Send message
- `ai.messages.rate(messageId, rating, feedback)` - Rate response

#### Templates
- `ai.templates.list(category)` - List templates
- `ai.templates.create(name, content, variables)` - Create template

#### Knowledge Base
- `ai.knowledge.upload(documentName, content)` - Upload document
- `ai.knowledge.list(workspaceId)` - List knowledge base entries

#### Analytics
- `ai.usage.getStats(workspaceId, timeRange)` - Get usage statistics

#### Audit
- `ai.audit.list(filters)` - View audit log

### REST Admin API

- `GET /admin/ai/models` - List models
- `POST /admin/ai/models` - Add model
- `GET /admin/ai/conversations` - List conversations
- `GET /admin/ai/usage` - Usage analytics
- `GET /admin/ai/templates` - List templates
- `POST /admin/ai/templates` - Create template
- `GET /admin/ai/knowledge` - Knowledge base entries
- `GET /admin/ai/audit` - Audit log
- `GET /admin/ai/health` - Health check

## Security

- JWT authentication via Quadritech Identity
- Multi-tenant data isolation
- Audit logging of all interactions
- Input validation (Zod schemas)
- SQL injection prevention (Drizzle ORM)
- XSS prevention (React escaping)

## Integration with Quadritech Identity

1. Client obtains JWT token from Identity service
2. Client includes token in Authorization header
3. Service validates token signature
4. Service enforces data isolation per user/workspace

## Code Structure

```
src/
  db/
    schema.ts        # Drizzle ORM schema
    migrations/      # Database migrations
    index.ts         # Database connection
  routers/
    ai.router.ts     # tRPC routers (models, conversations, messages, etc.)
  api/
    admin.api.ts     # REST admin endpoints
  components/
    ChatInterface.tsx
    ConversationList.tsx
    ModelManager.tsx
    UsageAnalytics.tsx
  schemas.ts         # Zod validation schemas
```

## Development

```bash
# Start development server
pnpm dev

# Run tests
pnpm test

# Type check
pnpm type-check

# Build
pnpm build
```

## Deployment

```bash
# Docker build
docker build -t ai-service .

# Docker run
docker run -p 3001:3001 \
  -e DATABASE_URL=mysql://... \
  -e IDENTITY_CLIENT_SECRET=... \
  ai-service
```

## License

MIT
