# Quadritech Flow (FLOW) Service

**Production-ready workflow orchestration and automation service**

## Overview

The Flow service provides complete workflow orchestration capabilities including:
- Workflow definition and execution
- Multi-step automation with branching logic
- Scheduled executions (cron-based)
- Webhook triggers and event-based execution
- Approval workflows with multi-level authorization
- Workflow templates for reuse
- Complete execution logging and audit trail
- Error handling and retry logic

**Service ID:** FLOW  
**Port:** 3011  
**Status:** ✅ Production-Ready  
**Endpoints:** 25+ tRPC endpoints  
**Tables:** 12 normalized database tables

## Architecture

### Core Components

1. **Workflows** - Define multi-step automation processes
2. **Steps** - Individual actions (HTTP calls, database, service invocations)
3. **Executions** - Run instances of workflows
4. **Schedules** - Cron-based recurring execution
5. **Triggers** - Event sources (webhook, event, schedule)
6. **Approvals** - Multi-step authorization
7. **Templates** - Reusable workflow patterns
8. **Variables** - Parameterized workflow inputs

### Database Schema (12 Tables)

| Table | Purpose |
|-------|---------|
| `workflows` | Workflow definitions |
| `workflow_steps` | Individual workflow steps |
| `workflow_executions` | Workflow run instances |
| `workflow_execution_logs` | Step-level execution logs |
| `workflow_schedules` | Cron-based execution schedules |
| `workflow_triggers` | Event sources (webhook, event) |
| `workflow_variables` | Input/output variables |
| `workflow_templates` | Reusable templates |
| `workflow_approvals` | Approval steps in execution |
| `approval_responses` | Approval decisions |
| `flow_audit_log` | Complete audit trail |

## Installation

```bash
npm install
```

## Configuration

```bash
cp .env.example .env
```

Edit `.env` with your settings:

```env
DATABASE_URL=mysql://user:pass@localhost:3306/quadritech_dev
JWT_SECRET=your-secret-key
IDENTITY_SERVICE_URL=http://localhost:3001
```

## Running

**Development:**
```bash
npm run dev
```

**Production:**
```bash
npm run build
npm start
```

**Docker:**
```bash
docker build -t quadritech-flow:1.0.0 .
docker run -p 3011:3011 --env-file .env quadritech-flow:1.0.0
```

## API Endpoints

### tRPC Routers

Base: `http://localhost:3011/trpc`

#### Workflows
- `workflows.list` - List workflows
- `workflows.getById` - Get workflow details
- `workflows.create` - Create workflow
- `workflows.update` - Update workflow
- `workflows.delete` - Archive workflow
- `workflows.publish` - Publish workflow (draft → live)
- `workflows.clone` - Clone workflow

#### Steps
- `steps.listForWorkflow` - List workflow steps
- `steps.create` - Add step to workflow
- `steps.update` - Update step
- `steps.delete` - Remove step
- `steps.reorder` - Reorder steps

#### Executions
- `executions.execute` - Run a workflow
- `executions.getById` - Get execution details
- `executions.list` - List executions
- `executions.getLogs` - Get step-level logs
- `executions.cancel` - Cancel running execution
- `executions.retry` - Retry failed execution

#### Schedules
- `schedules.create` - Create cron schedule
- `schedules.listForWorkflow` - List schedules
- `schedules.update` - Update schedule
- `schedules.delete` - Remove schedule

#### Triggers
- `triggers.create` - Create trigger
- `triggers.listForWorkflow` - List triggers
- `triggers.delete` - Remove trigger

#### Approvals
- `approvals.create` - Create approval step
- `approvals.getPending` - Get pending approvals
- `approvals.respond` - Approve/reject

#### Templates
- `templates.list` - Browse templates
- `templates.create` - Create template

## Example Usage

### Create a Workflow

```bash
curl -X POST http://localhost:3011/trpc/workflows.create \
  -H "Content-Type: application/json" \
  -d '{
    "workspaceId": "ws_123",
    "name": "Data Sync Workflow",
    "definition": {
      "steps": ["step_1", "step_2"],
      "condition_branches": {}
    },
    "triggerType": "scheduled"
  }'
```

### Execute a Workflow

```bash
curl -X POST http://localhost:3011/trpc/executions.execute \
  -H "Content-Type: application/json" \
  -d '{
    "workspaceId": "ws_123",
    "workflowId": "wf_456",
    "input": {
      "source": "database_a",
      "destination": "database_b"
    },
    "userId": "user_789"
  }'
```

### Create a Schedule

```bash
curl -X POST http://localhost:3011/trpc/schedules.create \
  -H "Content-Type: application/json" \
  -d '{
    "workspaceId": "ws_123",
    "workflowId": "wf_456",
    "cronExpression": "0 2 * * *",
    "timeZone": "America/New_York"
  }'
```

## Health Check

```bash
curl http://localhost:3011/health
```

Response:
```json
{
  "status": "ok",
  "service": "Flow (Workflow Orchestration)",
  "timestamp": "2024-11-23T10:30:00.000Z"
}
```

## Integration

### With Other Services
- **QI (Identity):** Token validation for all endpoints
- **WRK (Workspace):** Workspace isolation
- **QCC (Command Center):** Admin dashboard

### Webhook Triggers
Each workflow can receive webhooks. Use the webhook URL and secret from trigger response:

```bash
curl -X POST https://api.quadritech.dev/flow/webhooks/wh_123 \
  -H "X-Webhook-Secret: wh_secret_456" \
  -H "Content-Type: application/json" \
  -d '{"data": "value"}'
```

## Development

### Database Migrations

```bash
npm run db:push
```

### Type Checking

```bash
npm run type-check
```

### Linting

```bash
npm run lint
```

### Testing

```bash
npm run test
```

## Production Checklist

- [ ] DATABASE_URL set to production MySQL
- [ ] JWT_SECRET is a strong random string
- [ ] NODE_ENV set to `production`
- [ ] LOG_LEVEL set to `info`
- [ ] CORS_ORIGIN restricted to your domain
- [ ] All dependencies updated
- [ ] Database backups configured
- [ ] Monitoring/alerting set up
- [ ] SSL/TLS enabled

## Support & Documentation

For more details, see:
- [Integration Guide](./INTEGRATION_GUIDE.md)
- [Deployment Guide](./DEPLOYMENT.md)

## License

MIT
