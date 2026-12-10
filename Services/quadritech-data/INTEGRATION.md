# Quadritech Data & Analytics Service - Integration Guide

## Overview

The Data & Analytics Service integrates seamlessly with the Quadritech ecosystem. This guide covers integration points, authentication, and best practices.

## Integration Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                    Quadritech Platform                      │
├─────────────────────────────────────────────────────────────┤
│                                                             │
│  ┌────────────────┐  ┌────────────────┐  ┌────────────┐   │
│  │   quadritech-  │  │   quadritech-  │  │ quadritech-│   │
│  │   identity     │  │   workspace    │  │   api      │   │
│  │   (Auth)       │  │   (UI)         │  │ (REST)     │   │
│  └────────┬───────┘  └────────┬───────┘  └─────┬──────┘   │
│           │                   │                 │          │
│           └───────────────────┼─────────────────┘          │
│                               │                            │
│                    ┌──────────▼───────────┐               │
│                    │   Data & Analytics   │               │
│                    │   Service (3014)     │               │
│                    └──────────┬───────────┘               │
│                               │                            │
│         ┌─────────────────────┼─────────────────────┐      │
│         │                     │                     │      │
│    ┌────▼────┐          ┌────▼────┐         ┌──────▼─┐    │
│    │  MySQL  │          │ Redis   │         │External│    │
│    │ Database│          │ Cache   │         │Systems │    │
│    └─────────┘          └─────────┘         └────────┘    │
│                                                             │
└─────────────────────────────────────────────────────────────┘
```

## Authentication & Authorization

### Service-to-Service Authentication

#### With quadritech-identity

1. **Service Registration**
   ```typescript
   // Register data service with identity service
   POST /identity/services/register
   {
     "serviceName": "quadritech-data",
     "port": 3014,
     "endpoint": "http://localhost:3014",
     "capabilities": ["data_pipeline", "warehouse", "analytics"]
   }
   ```

2. **JWT Verification**
   ```typescript
   // Incoming requests include JWT token
   Headers: {
     Authorization: "Bearer eyJhbGc..."
   }
   
   // Verify token with identity service
   GET /identity/verify-token
   Headers: {
     Authorization: "Bearer eyJhbGc..."
   }
   ```

3. **Role-Based Access Control**
   ```typescript
   // User roles determine dashboard access
   const allowedRoles = ["analyst", "admin", "data_engineer"];
   const userRole = token.claims.role;
   
   if (!allowedRoles.includes(userRole)) {
     throw new Error("Unauthorized");
   }
   ```

### API Token Configuration

```typescript
// In .env
SERVICE_TOKEN=service-token-from-identity
SERVICE_SECRET=service-secret-key

// Use for service-to-service calls
const response = await fetch('http://identity-service/verify', {
  headers: {
    'Authorization': `Bearer ${SERVICE_TOKEN}`,
    'X-Service': 'quadritech-data'
  }
});
```

## Data Flow Integration

### ETL Pipeline Orchestration

#### Data Source Configuration

```typescript
// Connect external data sources
POST /trpc/sources.create
{
  "name": "Production Database",
  "type": "database",
  "connectionConfig": {
    "host": "prod-db.example.com",
    "port": 5432,
    "database": "production"
  },
  "credentialsEncrypted": "encrypted-string"
}
```

#### Pipeline Execution

```typescript
// Create pipeline
POST /trpc/pipelines.create
{
  "name": "Daily Sales Sync",
  "sourceId": "source-id",
  "targetTableId": "warehouse-table-id",
  "transformationRules": {
    "fieldMappings": {
      "source_id": "id",
      "source_name": "product_name"
    }
  },
  "schedule": "0 2 * * *"  // 2 AM daily
}

// Monitor execution
GET /trpc/pipelines.runs.list?pipelineId=pipeline-id
```

### Data Warehouse Integration

#### Table Creation

```typescript
// Create warehouse table from schema
POST /trpc/warehouse.tables.create
{
  "name": "sales_metrics",
  "schema": "warehouse",
  "tableDefinition": [
    { "name": "id", "type": "uuid", "primaryKey": true },
    { "name": "date", "type": "date", "nullable": false },
    { "name": "amount", "type": "decimal", "nullable": false },
    { "name": "product_id", "type": "uuid", "nullable": false }
  ],
  "isPublic": true
}
```

#### SQL Query Execution

```typescript
// Execute analytical queries
POST /trpc/warehouse.query
{
  "query": "SELECT date, SUM(amount) as total FROM sales_metrics GROUP BY date",
  "useCache": true,
  "cacheTtl": 3600
}
```

## UI/UX Integration

### Embedding in quadritech-workspace

#### Dashboard Widget Embedding

```html
<!-- Embed dashboard in workspace -->
<iframe 
  src="http://localhost:3014/dashboards/dashboard-id/embed"
  width="100%"
  height="600"
  frameborder="0">
</iframe>
```

#### Real-time Updates

```typescript
// WebSocket subscription for dashboard updates
const ws = new WebSocket('ws://localhost:3014/dashboards/subscribe');

ws.onmessage = (event) => {
  const update = JSON.parse(event.data);
  console.log('Dashboard updated:', update);
};
```

### Theme Integration

```typescript
// Use workspace theme settings
GET /trpc/dashboards.get?id=dashboard-id

// Configure theme preference
POST /dashboards/theme
{
  "theme": "dark",  // from identity service
  "primaryColor": "#007bff"
}
```

## REST API Integration

### Via quadritech-api Service

#### Data Exposure

```typescript
// Expose warehouse table as REST endpoint
POST /api/endpoints
{
  "name": "sales_metrics",
  "type": "query",
  "source": "data_service",
  "query": "SELECT * FROM warehouse.sales_metrics",
  "cacheTtl": 3600,
  "authentication": "jwt"
}

// Access via REST
GET /api/v1/sales_metrics?date=2024-01-01
Authorization: Bearer <token>
```

#### Real-time Data APIs

```typescript
// Subscribe to data updates
POST /api/subscriptions
{
  "table": "sales_metrics",
  "filters": { "date": "2024-01-01" },
  "callback": "https://workspace-service/webhooks/data"
}
```

## Event Integration

### Publishing Events

```typescript
// Emit events when pipeline completes
const event = {
  type: "pipeline.completed",
  serviceId: "quadritech-data",
  timestamp: new Date(),
  data: {
    pipelineId: "pipeline-id",
    recordsProcessed: 15000,
    duration: 300000,
    status: "success"
  }
};

// Send to message queue
await messageQueue.publish('platform.events', event);
```

### Subscribing to Events

```typescript
// Listen for external events
messageQueue.subscribe('platform.events', async (event) => {
  if (event.type === 'data.ready') {
    // Trigger dependent pipeline
    await triggerPipeline(event.data.sourceId);
  }
});
```

## Operational Integration

### With quadritech-operations

#### Incident Detection

```typescript
// Monitor data quality and alert operations
POST /trpc/quality.autoCheck
{
  "tableId": "sales_metrics",
  "nullThreshold": 5,
  "duplicateThreshold": 1
}

// If quality fails, alert operations
if (qualityScore < 50) {
  await operationsService.createIncident({
    severity: "high",
    title: "Data Quality Alert: sales_metrics",
    description: `Quality score dropped to ${qualityScore}%`
  });
}
```

#### Performance Monitoring

```typescript
// Track pipeline performance
GET /trpc/pipelines.runs.stats?pipelineId=pipeline-id

// Response includes:
{
  "total": 100,
  "completed": 95,
  "failed": 2,
  "running": 3,
  "totalRecordsProcessed": 1500000
}

// Report to operations dashboard
await operationsService.updateMetric('data_pipeline_success_rate', 95);
```

### With quadritech-security

#### Compliance Auditing

```typescript
// All operations are audited
GET /trpc/audit.list
{
  "entityType": "DataPipeline",
  "startDate": "2024-01-01",
  "endDate": "2024-01-31"
}

// Response includes:
{
  "id": "audit-id",
  "action": "EXECUTE",
  "entityId": "pipeline-id",
  "userId": "user-id",
  "timestamp": "2024-01-15T10:30:00Z",
  "changes": {
    "status": "draft -> running"
  }
}
```

#### Data Governance

```typescript
// Mark sensitive tables
POST /trpc/warehouse.tables.update
{
  "id": "table-id",
  "isPublic": false,
  "securityLevel": "confidential",
  "dataClassification": "pii"
}

// Enforce access controls
const hasAccess = await securityService.checkTableAccess(userId, tableId);
if (!hasAccess) {
  throw new Error("Access denied");
}
```

## Configuration Integration

### Service Discovery

```typescript
// Register with service discovery
const serviceRegistry = {
  name: "quadritech-data",
  version: "1.0.0",
  port: 3014,
  health: "http://localhost:3014/health",
  endpoints: {
    trpc: "http://localhost:3014/trpc",
    openapi: "http://localhost:3014/openapi.yaml"
  }
};

await discoveryService.register(serviceRegistry);
```

### Environment Configuration

```yaml
# kubernetes-config.yaml
apiVersion: v1
kind: ConfigMap
metadata:
  name: quadritech-data-config
data:
  DATABASE_URL: "mysql://user:pass@mysql-service:3306/quadritech_data"
  REDIS_URL: "redis://redis-service:6379"
  IDENTITY_SERVICE_URL: "http://quadritech-identity:3010"
  API_SERVICE_URL: "http://quadritech-api:3002"
  WORKSPACE_SERVICE_URL: "http://quadritech-workspace:3012"
```

## Deployment Integration

### Kubernetes Integration

```yaml
# service.yaml
apiVersion: v1
kind: Service
metadata:
  name: quadritech-data
spec:
  selector:
    app: quadritech-data
  ports:
    - name: trpc
      port: 3014
      targetPort: 3014
  type: ClusterIP

---
# Network Policy
apiVersion: networking.k8s.io/v1
kind: NetworkPolicy
metadata:
  name: data-service-policy
spec:
  podSelector:
    matchLabels:
      app: quadritech-data
  policyTypes:
    - Ingress
    - Egress
  ingress:
    - from:
        - namespaceSelector:
            matchLabels:
              name: quadritech
      ports:
        - protocol: TCP
          port: 3014
  egress:
    - to:
        - namespaceSelector:
            matchLabels:
              name: quadritech
      ports:
        - protocol: TCP
          port: 3306  # MySQL
        - protocol: TCP
          port: 6379  # Redis
```

### Docker Network Integration

```yaml
# docker-compose.yml
services:
  quadritech-data:
    networks:
      - quadritech-network
    depends_on:
      mysql:
        condition: service_healthy
      redis:
        condition: service_healthy

networks:
  quadritech-network:
    driver: bridge
```

## Monitoring & Alerting Integration

### Prometheus Metrics

```typescript
// Expose Prometheus metrics
app.get('/metrics', (req, res) => {
  res.type('text/plain');
  res.send(prometheus.register.metrics());
});

// Key metrics:
// - data_pipelines_total: Total pipeline executions
// - pipeline_duration_seconds: Pipeline execution time
// - warehouse_queries_total: Total queries executed
// - audit_log_entries_total: Audit log entries
```

### Alerting Rules

```yaml
# prometheus-rules.yaml
groups:
  - name: data-service
    rules:
      - alert: PipelineFailureRate
        expr: (increase(pipeline_failed_total[5m]) / increase(pipeline_total[5m])) > 0.1
        annotations:
          summary: "High pipeline failure rate"
      
      - alert: QueryCacheHitRate
        expr: cache_hit_ratio < 0.5
        annotations:
          summary: "Low query cache hit rate"
```

## Logging Integration

### Centralized Logging

```typescript
// Send logs to centralized system
import winston from 'winston';

const logger = winston.createLogger({
  transports: [
    new winston.transports.File({ filename: 'error.log', level: 'error' }),
    new winston.transports.File({ filename: 'combined.log' }),
    new winston.transports.Console({
      format: winston.format.combine(
        winston.format.colorize(),
        winston.format.simple()
      )
    })
  ]
});

// Ship to ELK/Splunk
logger.transports.push(
  new SplunkTransport({
    token: process.env.SPLUNK_TOKEN,
    host: 'splunk.example.com'
  })
);
```

## Migration & Data Integration

### Data Import

```typescript
// Import data from external systems
POST /trpc/sources.create
{
  "name": "Legacy System",
  "type": "api",
  "connectionConfig": {
    "baseUrl": "https://legacy-system.com/api"
  }
}

// Schedule initial data load
POST /trpc/pipelines.create
{
  "name": "Legacy Data Import",
  "sourceId": "legacy-source-id",
  "targetTableId": "warehouse-table-id"
}
```

### Data Validation

```typescript
// Validate imported data quality
POST /trpc/quality.autoCheck
{
  "tableId": "imported-data",
  "nullThreshold": 2,
  "duplicateThreshold": 0
}

// Generate report
GET /trpc/quality.getReport?tableId=imported-data
```

## Best Practices

### 1. API Usage
- Always include authorization headers
- Use pagination for large datasets
- Implement exponential backoff for retries
- Cache frequently accessed data

### 2. Pipeline Design
- Start with small data volumes for testing
- Use transformation rules for data cleanup
- Monitor pipeline execution regularly
- Set up quality checks for imported data

### 3. Dashboard Design
- Limit widgets per dashboard (max 10)
- Use query caching for performance
- Share dashboards with appropriate groups
- Review and archive unused dashboards

### 4. Security
- Encrypt sensitive data at rest
- Use service-to-service authentication
- Audit all data access
- Review audit logs regularly

### 5. Performance
- Monitor query cache hit rates
- Optimize warehouse queries
- Use appropriate refresh intervals
- Archive old pipeline runs

## Troubleshooting

### Service Not Reachable

```bash
# Check service health
curl http://localhost:3014/health

# Check network connectivity
ping quadritech-data
docker network inspect quadritech-network
```

### Authentication Failures

```bash
# Verify identity service integration
curl http://localhost:3010/health

# Check service token
echo $SERVICE_TOKEN
```

### Database Connection Issues

```bash
# Check MySQL connectivity
docker-compose exec mysql mysql -u root -p$MYSQL_ROOT_PASSWORD -e "SHOW DATABASES;"

# Verify database URL
echo $DATABASE_URL
```

## Support

- Documentation: See README.md and IMPLEMENTATION_SUMMARY.md
- API Reference: Available at `/trpc`
- Issues: Report via platform issue tracking
- Contact: data-service-team@example.com
