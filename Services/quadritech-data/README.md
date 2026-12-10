# Quadritech Data & Analytics Service

Enterprise-grade data pipeline, warehouse, and analytics platform for Quadritech.

## Overview

The Data & Analytics Service provides comprehensive capabilities for:

- **Data Pipeline Orchestration**: Extract, transform, and load (ETL) data from multiple sources
- **Data Warehouse Management**: Centralized data storage with SQL query support
- **Analytics Dashboards**: Real-time visualization and business intelligence
- **Report Generation**: Automated report creation and scheduling
- **Data Quality**: Comprehensive data quality metrics and monitoring
- **Data Transformations**: Complex data transformation rules and chaining
- **Full Audit Logging**: Complete audit trail of all operations

## Features

### 1. Data Sources
- Support for multiple data source types: Database, API, S3, Kafka, CSV, JSON
- Encrypted credential management
- Connection testing and health checks
- Source configuration versioning

### 2. Data Pipelines
- Declarative pipeline definitions
- Transformation rule application
- Scheduled execution with cron expressions
- Pipeline monitoring and execution history
- Status tracking: draft, scheduled, running, paused, failed

### 3. Data Warehouse
- Multi-schema table organization
- SQL query execution with result caching
- Table statistics and metadata
- Schema management
- Public/private table access control

### 4. Analytics Dashboards
- Drag-and-drop dashboard builder
- Multiple widget types: charts, tables, metrics, gauges, heatmaps, timelines
- Real-time data refresh
- Dashboard sharing and collaboration
- Custom widget queries

### 5. Report Generation
- Multiple formats: PDF, Excel, PowerPoint, HTML
- Dashboard-based report generation
- Scheduled report delivery via email
- Report templates
- Generation history and versioning

### 6. Data Quality
- Automated quality checks: null counts, duplicates, pattern violations, range violations, referential integrity
- Quality score calculation
- Metric thresholds and status tracking
- Data quality reports

### 7. Transformation Rules
- Rule types: mapping, filter, aggregation, join, split, merge
- Priority-based rule execution
- Rule chaining support
- Active/inactive rule management

### 8. Audit Logging
- Comprehensive audit trail of all operations
- Change tracking with before/after values
- User activity monitoring
- Searchable audit logs

## Technology Stack

- **Runtime**: Node.js 20
- **Framework**: Express.js
- **API**: tRPC
- **Database**: MySQL 8.0
- **Cache**: Redis
- **ORM**: Drizzle ORM
- **Validation**: Zod
- **Observability**: OpenTelemetry

## Getting Started

### Prerequisites

- Node.js 20+
- pnpm 10.18.0+
- MySQL 8.0+
- Redis 7+

### Installation

```bash
# Install dependencies
pnpm install

# Generate database migrations
pnpm db:push

# Start development server
pnpm dev
```

### Environment Setup

Create a `.env` file based on `.env.example`:

```bash
cp .env.example .env
```

Configure the following variables:

```env
NODE_ENV=development
PORT=3014
DATABASE_URL=mysql://user:password@localhost:3306/quadritech_data
ENABLE_AUDIT_LOG=true
```

### Docker Deployment

```bash
# Build and start services
docker-compose up -d

# Check service status
docker-compose ps

# View logs
docker-compose logs -f quadritech-data
```

## API Endpoints

### Health Check
```
GET /health
```

### tRPC Endpoints

All endpoints are exposed through tRPC at `/trpc`.

#### Data Sources
- `sources.list` - List all data sources
- `sources.create` - Create new data source
- `sources.get` - Get data source details
- `sources.update` - Update data source
- `sources.delete` - Delete data source
- `sources.testConnection` - Test source connection

#### Pipelines
- `pipelines.list` - List all pipelines
- `pipelines.create` - Create new pipeline
- `pipelines.get` - Get pipeline details
- `pipelines.update` - Update pipeline
- `pipelines.delete` - Delete pipeline
- `pipelines.schedule` - Schedule pipeline execution
- `pipelines.pause` - Pause pipeline
- `pipelines.resume` - Resume pipeline
- `pipelines.runs.list` - List pipeline execution runs
- `pipelines.runs.get` - Get run details
- `pipelines.runs.stats` - Get run statistics

#### Warehouse
- `warehouse.tables.list` - List warehouse tables
- `warehouse.tables.create` - Create table
- `warehouse.tables.get` - Get table details
- `warehouse.tables.update` - Update table
- `warehouse.tables.delete` - Delete table
- `warehouse.tables.stats` - Get table statistics
- `warehouse.tables.refreshStats` - Refresh statistics
- `warehouse.query` - Execute SQL query

#### Dashboards
- `dashboards.list` - List dashboards
- `dashboards.create` - Create dashboard
- `dashboards.get` - Get dashboard details
- `dashboards.update` - Update dashboard
- `dashboards.delete` - Delete dashboard
- `dashboards.share` - Share dashboard with users
- `dashboards.unshare` - Remove user access
- `dashboards.widgets.list` - List widgets
- `dashboards.widgets.create` - Create widget
- `dashboards.widgets.get` - Get widget details
- `dashboards.widgets.update` - Update widget
- `dashboards.widgets.delete` - Delete widget

#### Reports
- `reports.list` - List reports
- `reports.create` - Create report
- `reports.get` - Get report details
- `reports.update` - Update report
- `reports.delete` - Delete report
- `reports.generate` - Generate report
- `reports.schedules.list` - List schedules
- `reports.schedules.create` - Create schedule
- `reports.schedules.get` - Get schedule details
- `reports.schedules.update` - Update schedule
- `reports.schedules.delete` - Delete schedule

#### Data Quality
- `quality.check` - Check data quality metric
- `quality.getMetrics` - Get table quality metrics
- `quality.getScore` - Get table quality score
- `quality.getReport` - Get quality report
- `quality.autoCheck` - Run automated quality checks

#### Transformations
- `transformations.list` - List rules
- `transformations.create` - Create rule
- `transformations.get` - Get rule details
- `transformations.update` - Update rule
- `transformations.delete` - Delete rule
- `transformations.apply` - Apply transformation rule
- `transformations.applyChain` - Apply chained rules

## Database Schema

### Core Tables (14+ tables)

1. **data_sources** - Data source configurations
2. **data_pipelines** - ETL pipeline definitions
3. **pipeline_runs** - Pipeline execution history
4. **data_warehouse_tables** - Warehouse table definitions
5. **analytics_dashboards** - Dashboard configurations
6. **dashboard_widgets** - Dashboard widgets
7. **reports** - Report definitions
8. **report_schedules** - Report scheduling
9. **data_quality_metrics** - Quality metrics
10. **transformation_rules** - Transformation rules
11. **audit_log** - Audit trail
12. **query_cache** - Query result cache
13. **data_lineage** - Data lineage tracking
14. **user_preferences** - User preferences

## Development

### Type Checking

```bash
pnpm type-check
```

### Database Migrations

```bash
# Generate migration
pnpm db:generate

# Apply migrations
pnpm db:migrate

# Open Drizzle Studio
pnpm db:studio
```

### Project Structure

```
src/
├── db/
│   ├── schema.ts       # Database schema definitions
│   ├── client.ts       # Database client initialization
│   └── drizzle.config.ts
├── schemas/
│   └── index.ts        # Zod validation schemas
├── services/
│   ├── audit.ts        # Audit logging service
│   ├── sources.ts      # Data sources service
│   ├── pipelines.ts    # Pipelines service
│   ├── warehouse.ts    # Warehouse service
│   ├── dashboards.ts   # Dashboards service
│   ├── reports.ts      # Reports service
│   ├── quality.ts      # Data quality service
│   └── transformations.ts
├── routes/
│   └── router.ts       # tRPC router definition
├── env.ts              # Environment configuration
└── server.ts           # Express server setup
```

## Production Deployment

### Pre-deployment Checklist

- [ ] Environment variables configured
- [ ] Database migrations applied
- [ ] SSL/TLS certificates installed
- [ ] Audit logging enabled
- [ ] Backup strategy in place
- [ ] Monitoring and alerting configured

### Deployment Steps

```bash
# Build production image
docker build -t quadritech-data:latest .

# Run production container
docker run -d \
  --name quadritech-data \
  -p 3014:3014 \
  -e NODE_ENV=production \
  -e DATABASE_URL=mysql://user:pass@db:3306/quadritech_data \
  quadritech-data:latest
```

### Kubernetes Deployment

See `k8s/` directory for Kubernetes manifests including:
- Deployment
- Service
- ConfigMap
- Secret
- HorizontalPodAutoscaler

## Monitoring

### Health Checks

```bash
curl http://localhost:3014/health
```

### Logs

```bash
docker-compose logs -f quadritech-data
```

### Metrics

OpenTelemetry integration for distributed tracing:

```env
OTEL_EXPORTER_OTLP_ENDPOINT=http://otel-collector:4318
```

## Security

### Best Practices

1. **Credential Management**: All credentials are encrypted before storage
2. **Audit Logging**: Complete audit trail of all operations
3. **User Authorization**: Role-based access control
4. **Data Encryption**: Data encrypted at rest and in transit
5. **API Security**: tRPC with built-in validation

### Sensitive Operations

- Data source credential management
- Pipeline scheduling
- Report generation
- User access control

## Troubleshooting

### Database Connection Issues

```bash
# Check MySQL connection
docker-compose exec mysql mysqladmin ping -h localhost

# View MySQL logs
docker-compose logs mysql
```

### Service Not Starting

```bash
# Check service logs
docker-compose logs quadritech-data

# Verify environment variables
docker-compose config | grep quadritech-data
```

### High Memory Usage

- Increase cache expiry to reduce memory usage
- Optimize query cache size
- Monitor dashboard refresh intervals

## Support & Documentation

- **API Docs**: Available at `/trpc`
- **Database Schema**: See `src/db/schema.ts`
- **Integration Guide**: See `INTEGRATION.md`
- **Implementation Summary**: See `IMPLEMENTATION_SUMMARY.md`

## License

MIT

## Contributing

Please see CONTRIBUTING.md for contribution guidelines.
