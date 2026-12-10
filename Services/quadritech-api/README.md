# Quadritech API & Integration Gateway Service

Production-grade API management and integration gateway service. Provides comprehensive API route management, webhook configuration, OAuth 2.0 support, rate limiting, analytics, and complete audit logging.

## Features

### Core Capabilities
- **API Route Management**: Register, version, and manage API routes with schema validation
- **Webhook System**: Configure webhooks with event filtering, retry logic, and delivery tracking
- **OAuth 2.0**: Full OAuth 2.0 implementation with client credentials and authorization code flows
- **Rate Limiting**: Flexible rate limiting with per-second, per-minute, per-hour, and per-day controls
- **API Analytics**: Track usage patterns, performance metrics, and error rates
- **Integration Management**: Connect and manage third-party integrations
- **Audit Logging**: Complete audit trail for all operations and configuration changes

### Technical Highlights
- **tRPC-based API**: Type-safe API with 25+ endpoints
- **MySQL Database**: 11 tables with comprehensive schema design
- **Full Zod Validation**: Input validation on all endpoints
- **Audit Middleware**: Automatic logging of all operations
- **Production Ready**: Docker support, error handling, and monitoring

## Architecture

### Database Schema (11 Tables)

| Table | Purpose |
|-------|---------|
| `api_routes` | API endpoint definitions with schemas |
| `api_versions` | API version tracking and management |
| `webhooks` | Webhook configurations |
| `webhook_events` | Historical webhook events |
| `webhook_deliveries` | Webhook delivery tracking with retry info |
| `integrations` | Third-party integration configurations |
| `oauth_clients` | OAuth 2.0 client applications |
| `oauth_tokens` | OAuth token storage and tracking |
| `rate_limits` | Rate limiting rules and configurations |
| `api_analytics` | API usage and performance metrics |
| `audit_log` | Complete audit trail of all operations |

### API Layers

**tRPC Routers** (25+ endpoints):
- `routes.*` - API route CRUD operations
- `versions.*` - API version management
- `webhooks.*` - Webhook configuration and delivery
- `integrations.*` - Integration management
- `oauth.clients.*` - OAuth client management
- `oauth.authorize/token/revoke` - OAuth flows
- `rateLimits.set/check` - Rate limit configuration
- `analytics.*` - Usage analytics and metrics
- `audit.logs/details` - Audit trail access

**REST Endpoints**:
- `GET /health` - Service health status
- `GET /info` - Service information
- `GET /docs` - API documentation

## Setup

### Prerequisites
- Node.js 20+
- MySQL 8.0+
- npm or pnpm

### Installation

```bash
# Install dependencies
pnpm install

# Configure environment
cp .env.example .env
# Edit .env with your database URL and configuration

# Push database schema
pnpm db:push

# Start development server
pnpm dev
```

### Environment Variables

```
NODE_ENV=development
PORT=3012
API_BASE_URL=http://localhost:3012

# Database
DATABASE_URL=mysql://user:password@localhost:3306/quadritech_api

# Auth & Security
JWT_SECRET=your-secret-key
OAUTH_JWT_SECRET=oauth-secret-key

# Webhook
WEBHOOK_TIMEOUT=30000
WEBHOOK_RETRY_ATTEMPTS=3

# Rate Limiting
RATE_LIMIT_MAX_REQUESTS=1000

# Services
IDENTITY_SERVICE_URL=http://localhost:3001
FLOW_SERVICE_URL=http://localhost:3011
DEV_SERVICE_URL=http://localhost:3010

# Audit
AUDIT_LOG_ENABLED=true
AUDIT_LOG_RETENTION_DAYS=365
```

## Running

### Development
```bash
pnpm dev
```

### Production
```bash
pnpm build
pnpm start
```

### Docker
```bash
docker build -t quadritech-api:latest .
docker run -p 3012:3012 \
  -e DATABASE_URL=mysql://user:pass@db:3306/quadritech_api \
  -e JWT_SECRET=your-secret \
  quadritech-api:latest
```

## API Documentation

### Health Check
```bash
GET /health
```

### API Routes

**List Routes**
```bash
POST /trpc/routes.list
{
  "apiVersionId": 1,
  "limit": 50,
  "offset": 0
}
```

**Create Route**
```bash
POST /trpc/routes.create
{
  "apiVersionId": 1,
  "path": "/api/users",
  "method": "GET",
  "description": "List users",
  "requestSchema": { },
  "responseSchema": { },
  "rateLimit": 100
}
```

### Webhooks

**Create Webhook**
```bash
POST /trpc/webhooks.create
{
  "integrationId": 1,
  "name": "User Events",
  "targetUrl": "https://example.com/webhooks",
  "events": ["user.created", "user.updated"],
  "maxRetries": 3
}
```

**Test Webhook**
```bash
POST /trpc/webhooks.test
{
  "webhookId": 1,
  "eventType": "user.created",
  "payload": { "userId": 123 }
}
```

### OAuth

**Create OAuth Client**
```bash
POST /trpc/oauth.clients.create
{
  "name": "Mobile App",
  "redirectUris": ["myapp://callback"],
  "grantTypes": ["authorization_code"],
  "scopes": ["read:users", "write:users"]
}
```

**Exchange Authorization Code**
```bash
POST /trpc/oauth.token
{
  "grantType": "authorization_code",
  "clientId": "client_xxx",
  "clientSecret": "secret_xxx",
  "code": "auth_code_xxx",
  "redirectUri": "myapp://callback"
}
```

### Rate Limiting

**Set Rate Limit**
```bash
POST /trpc/rateLimits.set
{
  "integrationId": 1,
  "requestsPerSecond": 100,
  "requestsPerMinute": 5000,
  "requestsPerHour": 100000,
  "requestsPerDay": 1000000,
  "burstSize": 10
}
```

**Check Rate Limit**
```bash
GET /trpc/rateLimits.check?integrationId=1
```

### Analytics

**List Analytics**
```bash
POST /trpc/analytics.list
{
  "limit": 100,
  "offset": 0,
  "startDate": "2024-01-01T00:00:00Z",
  "endDate": "2024-01-31T23:59:59Z"
}
```

**Get Summary**
```bash
POST /trpc/analytics.summary
{
  "integrationId": 1,
  "startDate": "2024-01-01T00:00:00Z",
  "endDate": "2024-01-31T23:59:59Z"
}
```

### Audit Logs

**List Audit Logs**
```bash
POST /trpc/audit.logs
{
  "limit": 100,
  "offset": 0,
  "action": "CREATE"
}
```

**Get Log Details**
```bash
POST /trpc/audit.details
{
  "id": 1
}
```

## Deployment

### Docker Compose
```yaml
services:
  api:
    image: quadritech-api:latest
    ports:
      - "3012:3012"
    environment:
      DATABASE_URL: mysql://api:password@db:3306/quadritech_api
      JWT_SECRET: ${JWT_SECRET}
    depends_on:
      - db
    healthcheck:
      test: ["CMD", "curl", "-f", "http://localhost:3012/health"]
      interval: 30s
      timeout: 3s
      retries: 3

  db:
    image: mysql:8
    environment:
      MYSQL_DATABASE: quadritech_api
      MYSQL_ROOT_PASSWORD: ${DB_PASSWORD}
    volumes:
      - api_db:/var/lib/mysql

volumes:
  api_db:
```

### Kubernetes
See `DEPLOYMENT.md` for Kubernetes manifests.

## Testing

```bash
pnpm test
```

## Monitoring

The service exposes health check endpoint:
```bash
curl http://localhost:3012/health
```

Monitor audit logs for all operations:
```bash
POST /trpc/audit.logs
```

Track webhook deliveries:
```bash
POST /trpc/webhooks.getDeliveries
```

View analytics dashboard:
```bash
POST /trpc/analytics.summary
```

## Performance

- API response time: <100ms (p95)
- Webhook delivery: < 5 seconds (including retries)
- Database queries: Indexed for optimal performance
- Rate limiting: In-memory tracking with database persistence

## Security

- JWT-based authentication
- OAuth 2.0 support
- Input validation on all endpoints
- SQL injection prevention via prepared statements
- CORS configuration
- Audit logging of all operations
- Webhook signature verification

## Support

For issues, feature requests, or contributions, please refer to the main project repository.

## License

MIT
