# Cloud Management Service (CLD) - Service #9

A comprehensive cloud resource management system built with Express.js, tRPC, Drizzle ORM, and PostgreSQL. This service provides multi-cloud support with features for resource management, cost optimization, disaster recovery, and comprehensive audit logging.

## Features

- **Multi-Cloud Provider Support**: AWS, Azure, GCP, and custom providers
- **Resource Management**: Track and manage cloud resources across multiple accounts and regions
- **Cost Optimization**: Analyze spending patterns and generate cost optimization recommendations
- **Disaster Recovery**: Plan and manage disaster recovery strategies with backup and failover capabilities
- **Infrastructure as Code**: Deploy infrastructure using templates
- **Comprehensive Audit Logging**: Track all actions and changes with detailed audit trails
- **Real-time Monitoring**: Monitor deployments and resource lifecycle events
- **RESTful API**: Built with tRPC for type-safe API communication

## Technology Stack

- **Runtime**: Node.js 20
- **Language**: TypeScript
- **Framework**: Express.js
- **API**: tRPC
- **Database**: PostgreSQL
- **ORM**: Drizzle ORM
- **Validation**: Zod
- **Logging**: Winston
- **Containerization**: Docker & Docker Compose

## Project Structure

```
Services/quadritech-cloud/
├── src/
│   ├── db/
│   │   ├── index.ts              # Database connection
│   │   └── schema.ts             # Drizzle schema (11 tables)
│   ├── trpc/
│   │   ├── trpc.ts               # tRPC configuration
│   │   ├── router.ts             # Main router combining all sub-routers
│   │   └── routers/
│   │       ├── providers.ts       # Cloud provider management (8 endpoints)
│   │       ├── accounts.ts        # Cloud account management (7 endpoints)
│   │       ├── resources.ts       # Resource management (8 endpoints)
│   │       ├── templates.ts       # Infrastructure templates (8 endpoints)
│   │       ├── deployments.ts     # Deployment management (8 endpoints)
│   │       ├── cost.ts            # Cost optimization (7 endpoints)
│   │       ├── dr.ts              # Disaster recovery (8 endpoints)
│   │       └── monitoring.ts      # Audit & monitoring (11 endpoints)
│   ├── schemas/
│   │   └── validation.ts          # Zod validation schemas
│   ├── utils/
│   │   ├── audit.ts               # Audit logging utilities
│   │   └── logger.ts              # Winston logger configuration
│   └── server.ts                  # Express server setup
├── Dockerfile                     # Container image definition
├── docker-compose.yml             # Multi-container orchestration
├── drizzle.config.ts              # Drizzle ORM configuration
├── tsconfig.json                  # TypeScript configuration
├── package.json                   # Dependencies and scripts
├── .env.example                   # Environment variables template
├── init-db.sql                    # Database initialization
└── README.md                      # This file
```

## Database Schema

### Tables (11 Core + Audit)

1. **cloud_providers**: Cloud provider configurations
2. **cloud_accounts**: Cloud account credentials and metadata
3. **cloud_regions**: Available regions for each provider
4. **resource_groups**: Logical grouping of resources
5. **resources**: Individual cloud resources
6. **resource_costs**: Historical cost tracking
7. **infrastructure_templates**: Deployment templates
8. **deployments**: Deployment records and status
9. **disaster_recovery**: DR plans and configurations
10. **cost_optimization_rules**: Optimization recommendations
11. **cloud_audit_log**: Comprehensive audit trail

## API Endpoints

### Providers Router (8 endpoints)
- `POST /trpc/providers.create` - Create cloud provider
- `GET /trpc/providers.listAll` - List all providers
- `GET /trpc/providers.listActive` - List active providers
- `GET /trpc/providers.getById` - Get provider by ID
- `GET /trpc/providers.getByProviderId` - Get by provider ID
- `PATCH /trpc/providers.update` - Update provider
- `DELETE /trpc/providers.delete` - Delete provider
- `POST /trpc/providers.syncRegions` - Sync provider regions

### Accounts Router (7 endpoints)
- `POST /trpc/accounts.create` - Create cloud account
- `GET /trpc/accounts.listAll` - List all accounts
- `GET /trpc/accounts.listActive` - List active accounts
- `GET /trpc/accounts.getById` - Get account by ID
- `GET /trpc/accounts.getByAccountId` - Get by account ID
- `GET /trpc/accounts.listByProvider` - List by provider
- `PATCH /trpc/accounts.update` - Update account

### Resources Router (8 endpoints)
- `POST /trpc/resources.create` - Create resource
- `GET /trpc/resources.listAll` - List all resources
- `GET /trpc/resources.listByAccount` - List by account
- `GET /trpc/resources.listByType` - List by type
- `GET /trpc/resources.getById` - Get by ID
- `GET /trpc/resources.getByResourceId` - Get by resource ID
- `GET /trpc/resources.getStats` - Get statistics
- `PATCH /trpc/resources.update` - Update resource

### Templates Router (8 endpoints)
- `POST /trpc/templates.create` - Create template
- `GET /trpc/templates.listAll` - List all templates
- `GET /trpc/templates.listPublic` - List public templates
- `GET /trpc/templates.listByCategory` - List by category
- `GET /trpc/templates.listByProvider` - List by provider
- `GET /trpc/templates.getById` - Get by ID
- `PATCH /trpc/templates.update` - Update template
- `POST /trpc/templates.clone` - Clone template

### Deployments Router (8 endpoints)
- `POST /trpc/deployments.create` - Create deployment
- `GET /trpc/deployments.listAll` - List all deployments
- `GET /trpc/deployments.listByAccount` - List by account
- `GET /trpc/deployments.listByStatus` - List by status
- `GET /trpc/deployments.getById` - Get by ID
- `GET /trpc/deployments.getStats` - Get statistics
- `PATCH /trpc/deployments.updateStatus` - Update status
- `POST /trpc/deployments.rollback` - Rollback deployment

### Cost Router (7 endpoints)
- `POST /trpc/cost.recordCost` - Record resource cost
- `GET /trpc/cost.listByAccount` - List costs by account
- `GET /trpc/cost.listByResource` - List costs by resource
- `GET /trpc/cost.getSummary` - Get cost summary
- `GET /trpc/cost.listRulesByAccount` - List optimization rules
- `GET /trpc/cost.getRecommendations` - Get recommendations
- `GET /trpc/cost.getTotalSavings` - Get total potential savings

### DR Router (8 endpoints)
- `POST /trpc/dr.create` - Create DR plan
- `GET /trpc/dr.listAll` - List all plans
- `GET /trpc/dr.listActive` - List active plans
- `GET /trpc/dr.listByAccount` - List by account
- `GET /trpc/dr.listByType` - List by type
- `GET /trpc/dr.getById` - Get by ID
- `POST /trpc/dr.test` - Test DR plan
- `POST /trpc/dr.execute` - Execute DR plan (failover)

### Monitoring Router (11 endpoints)
- `GET /trpc/monitoring.queryLogs` - Query audit logs with filters
- `GET /trpc/monitoring.logsByAccount` - Get logs by account
- `GET /trpc/monitoring.logsByAction` - Get logs by action
- `GET /trpc/monitoring.logsByActor` - Get logs by actor
- `GET /trpc/monitoring.getFailedOperations` - Get failed operations
- `GET /trpc/monitoring.getHealth` - Get system health
- `GET /trpc/monitoring.getStats` - Get audit statistics
- `GET /trpc/monitoring.exportLogs` - Export logs (CSV/JSON)
- `GET /trpc/monitoring.getResourceEvents` - Get resource lifecycle events
- `GET /trpc/monitoring.getAlerts` - Get failure alerts
- `POST /trpc/monitoring.createAuditLog` - Create audit log entry

**Total: 65+ tRPC endpoints**

## Getting Started

### Prerequisites

- Node.js 20+
- Docker & Docker Compose
- PostgreSQL 16+ (or use Docker)

### Installation

1. **Clone the repository**
```bash
cd Services/quadritech-cloud
```

2. **Install dependencies**
```bash
npm install
```

3. **Set up environment variables**
```bash
cp .env.example .env
# Edit .env with your configuration
```

4. **Start PostgreSQL and the service with Docker**
```bash
docker-compose up -d
```

Or **run locally** (requires PostgreSQL):

```bash
npm run build
npm start
```

### Development

1. **Start development server**
```bash
npm run dev
```

2. **Generate/push database migrations**
```bash
npm run db:push
```

3. **Open Drizzle Studio**
```bash
npm run db:studio
```

## API Usage Examples

### Creating a Cloud Provider
```typescript
const response = await fetch('http://localhost:3013/trpc/providers.create', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({
    providerId: 'aws',
    name: 'Amazon Web Services',
    apiEndpoint: 'https://api.aws.amazon.com',
    authType: 'apikey',
    supportedRegions: ['us-east-1', 'us-west-2', 'eu-west-1']
  })
});
```

### Querying Audit Logs
```typescript
const response = await fetch('http://localhost:3013/trpc/monitoring.queryLogs', {
  method: 'GET',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({
    status: 'failure',
    limit: 50,
    offset: 0
  })
});
```

## Service Health

Access service health and information:

- **Health Check**: `GET http://localhost:3013/health`
- **Service Info**: `GET http://localhost:3013/api/info`

## Logging

Logs are written to:
- `logs/combined.log` - All logs
- `logs/error.log` - Error logs only

Log level can be configured via `LOG_LEVEL` environment variable.

## Docker

### Build Image
```bash
docker build -t cloud-management-service:1.0.0 .
```

### Run Container
```bash
docker run -p 3013:3013 \
  -e DB_HOST=postgres \
  -e DB_USER=postgres \
  -e DB_PASSWORD=password \
  cloud-management-service:1.0.0
```

### Docker Compose
```bash
docker-compose up -d          # Start all services
docker-compose logs -f        # View logs
docker-compose down           # Stop all services
docker-compose down -v        # Stop and remove volumes
```

## Configuration

### Environment Variables

```env
# Server
PORT=3013
NODE_ENV=development
LOG_LEVEL=info

# Database
DB_HOST=localhost
DB_PORT=5432
DB_NAME=cloud_service
DB_USER=postgres
DB_PASSWORD=password

# Audit
AUDIT_LOG_ENABLED=true
```

## Development

### Run Linter
```bash
npm run lint
```

### Run Type Check
```bash
npm run type-check
```

### Run Tests
```bash
npm run test
```

## Production Deployment

1. Build the image:
```bash
docker build -t cloud-management-service:1.0.0 .
```

2. Push to registry:
```bash
docker push your-registry/cloud-management-service:1.0.0
```

3. Deploy using Kubernetes or Docker Swarm:
```yaml
apiVersion: v1
kind: Pod
metadata:
  name: cloud-service
spec:
  containers:
  - name: cloud-service
    image: cloud-management-service:1.0.0
    ports:
    - containerPort: 3013
    env:
    - name: DB_HOST
      value: "postgres"
    - name: NODE_ENV
      value: "production"
```

## Security Considerations

1. **Credentials Management**: Store cloud provider credentials securely using environment variables or secret management services
2. **Audit Logging**: All actions are logged to the audit table for compliance
3. **Input Validation**: All inputs are validated using Zod schemas
4. **Error Handling**: Sensitive error details are not exposed in responses
5. **CORS**: Configure CORS appropriately for your environment

## Monitoring & Observability

The service provides:
- **Audit Logs**: Complete action trail with timestamps and actor information
- **Health Checks**: Built-in health endpoint for monitoring
- **Structured Logging**: JSON formatted logs for aggregation
- **Resource Statistics**: Track resource utilization and costs
- **Deployment Monitoring**: Track deployment status and costs

## Troubleshooting

### Database Connection Issues
```bash
# Check database connectivity
docker-compose logs postgres

# Reset database
docker-compose down -v
docker-compose up -d
```

### Service Won't Start
```bash
# Check service logs
docker-compose logs cloud-service

# Check environment variables
docker-compose exec cloud-service env
```

### Port Already in Use
```bash
# Change port in docker-compose.yml or .env
PORT=3014
```

## Performance Optimization

- Database indexes on frequently queried columns
- Connection pooling with pg
- Request/response compression via Express middleware
- Caching strategies for read-heavy operations

## Scaling

### Horizontal Scaling
- Run multiple service instances behind a load balancer
- Use PostgreSQL connection pooling (pgBouncer)
- Implement caching layer (Redis)

### Vertical Scaling
- Increase Node.js heap size: `--max-old-space-size=4096`
- Database query optimization
- Connection pool tuning

## Support

For issues and questions:
1. Check the logs: `docker-compose logs cloud-service`
2. Review the API documentation in this README
3. Check database schema in `src/db/schema.ts`

## License

This service is part of the Quadritech Platform.

## Changelog

### Version 1.0.0 (Initial Release)
- Multi-cloud provider support
- 65+ tRPC endpoints
- Comprehensive audit logging
- Cost optimization framework
- Disaster recovery management
- Infrastructure templating
- Full Docker support
