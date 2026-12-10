# Quadritech Digital Operations (OPS) Service

Production-grade operations management service for Quadritech. Provides workflow orchestration, incident management, automation rules, infrastructure monitoring, and operational analytics.

## Features

- **Workflow Orchestration**: Automated operation workflows with execution tracking
- **Incident Management**: Create, track, and resolve incidents
- **Automation Rules**: Define and execute automation rules
- **Infrastructure Checks**: Monitor system health
- **Operational Metrics**: Track and analyze metrics
- **Alert Management**: Create and manage system alerts
- **Audit Logging**: Complete audit trail of all operations

## Architecture

### Database Schema (11 Tables)
- Workflows and execution history
- Incidents with timeline tracking
- Automations with execution logs
- Infrastructure checks and results
- Operational metrics
- System alerts
- Complete audit log

### API Layer
- **tRPC Routers**: 25+ endpoints for workflows, incidents, automations, checks, metrics, alerts
- **REST Admin API**: 8+ endpoints for admin operations
- **Authentication**: JWT via Quadritech Identity

### UI Components
- OperationsDashboard: KPI display
- IncidentDashboard: Incident management

## Setup

### Prerequisites
- Node.js 18+
- MySQL 8.0+
- Quadritech Identity service

### Installation
```bash
pnpm install
pnpm db:push
pnpm dev
```

## API Reference

### tRPC Endpoints

#### Workflows
- `ops.workflows.list(workspaceId)` - List workflows
- `ops.workflows.create(name, description, triggerConfig, actionConfig)` - Create workflow
- `ops.workflows.getHistory(workflowId)` - View execution history
- `ops.workflows.execute(id)` - Trigger execution

#### Incidents
- `ops.incidents.list(workspaceId, severity?, status?)` - List incidents
- `ops.incidents.create(title, severity, description)` - Report incident
- `ops.incidents.update(id, {...})` - Update incident
- `ops.incidents.getTimeline(incidentId)` - View timeline

#### Automations
- `ops.automations.list(workspaceId)` - List automations
- `ops.automations.create(name, ruleConfig, actionConfig)` - Create automation
- `ops.automations.toggle(id)` - Enable/disable automation
- `ops.automations.getHistory(automationId)` - View execution history

#### Checks
- `ops.checks.list(workspaceId)` - List checks
- `ops.checks.create(checkType, name, intervalSeconds)` - Add check
- `ops.checks.getResults(checkId)` - View check results

#### Metrics
- `ops.metrics.query(metricName, hoursBack)` - Query metrics
- `ops.metrics.record(metricName, value, unit)` - Record metric

#### Alerts
- `ops.alerts.list(workspaceId, severity?)` - List alerts
- `ops.alerts.create(severity, message, metadata?)` - Create alert
- `ops.alerts.acknowledge(id)` - Acknowledge alert

#### Audit
- `ops.audit.list(workspaceId)` - Query audit log

### REST Admin API

- `GET /admin/operations/workflows` - List all workflows
- `GET /admin/operations/incidents` - List all incidents
- `GET /admin/operations/automations` - List automations
- `GET /admin/operations/checks` - List checks
- `GET /admin/operations/metrics` - Query metrics
- `GET /admin/operations/alerts` - List alerts
- `GET /admin/operations/audit` - Audit log
- `GET /admin/operations/dashboard` - Dashboard data
- `GET /admin/operations/health` - Health check

## Security

- JWT authentication via Quadritech Identity
- Multi-tenant data isolation
- Audit logging of all operations
- Input validation (Zod)
- SQL injection prevention (Drizzle ORM)
- XSS prevention (React escaping)

## Development

```bash
# Start development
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
docker build -t operations-service .

# Docker run
docker run -p 3002:3002 \
  -e DATABASE_URL=mysql://... \
  -e IDENTITY_CLIENT_SECRET=... \
  operations-service
```

## License

MIT
