# Integration Guide - Quadritech Endpoint & Device Management Service

## Overview

This guide explains how to integrate the Endpoint & Device Management Service with other Quadritech platform services and external systems.

## Service Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                  Quadritech Platform                        │
├─────────────────────────────────────────────────────────────┤
│                                                              │
│  ┌────────────────┐  ┌────────────────┐  ┌────────────────┐│
│  │   Identity     │  │   Dev Portal   │  │   Analytics    ││
│  │   Service      │  │   Service      │  │   Service      ││
│  └────────┬───────┘  └─────┬──────────┘  └────────┬───────┘│
│           │                │                      │          │
│  ┌────────▼────────────────▼──────────────────────▼────────┐│
│  │                                                           ││
│  │   ENDPOINT & DEVICE MANAGEMENT SERVICE (3016)            ││
│  │                                                           ││
│  │   ┌──────────────────────────────────────────────────┐  ││
│  │   │  Device Registry | Telemetry | Health | Compliance│  ││
│  │   └──────────────────────────────────────────────────┘  ││
│  │                                                           ││
│  └───────┬──────────────┬──────────────┬────────────────────┘│
│          │              │              │                      │
│  ┌───────▼──────┐  ┌───▼──────────┐ ┌─▼──────────────────┐  │
│  │   Security   │  │   Workflow   │ │  Compliance Console │  │
│  │  & Compliance│  │  Automation  │ │   & Reporting       │  │
│  └──────────────┘  └──────────────┘ └─────────────────────┘  │
│                                                              │
└─────────────────────────────────────────────────────────────┘
```

## Integration Patterns

### Pattern 1: Service-to-Service (Synchronous)

**Use Case:** Real-time device queries, policy enforcement

```typescript
// From another service
import { createTRPCProxyClient, httpBatchLink } from "@trpc/client";
import type { AppRouter } from "@quadritech/endpoints";

const endpointsClient = createTRPCProxyClient<AppRouter>({
  links: [
    httpBatchLink({
      url: "http://localhost:3016/trpc",
    }),
  ],
});

// Query devices
const devices = await endpointsClient.devices.list.query({
  limit: 50,
  offset: 0,
  status: "active",
});

// Execute remote action
const action = await endpointsClient.remote.execute.mutate({
  deviceId: "device-123",
  actionType: "reboot",
  priority: "normal",
});
```

### Pattern 2: Event Streaming (Asynchronous)

**Use Case:** Compliance violations, health alerts, deployment completion

```typescript
// Publish events on mutations
async function handleComplianceViolation(deviceId: string) {
  // Event published to message queue
  await eventBus.publish("compliance.violation", {
    deviceId,
    severity: "critical",
    policyId: "policy-456",
    timestamp: new Date(),
  });
  
  // Subscribed services receive event
  // - Security Console: Display alert
  // - Analytics: Track trends
  // - Workflow: Trigger remediation
}
```

### Pattern 3: Webhook Integration

**Use Case:** External MDM systems, SIEM platforms

```typescript
// Register webhook
POST /webhooks/register
{
  "event": "device.non_compliant",
  "targetUrl": "https://external-system.com/webhook",
  "retryPolicy": {
    "maxRetries": 3,
    "backoffMs": 1000
  }
}

// Webhook payload
POST https://external-system.com/webhook
{
  "event": "device.non_compliant",
  "deviceId": "device-123",
  "policyId": "policy-456",
  "timestamp": "2024-01-15T10:30:00Z",
  "data": {
    "failedRules": ["rule-1", "rule-2"],
    "remediationAvailable": true
  }
}
```

## Service Integration Points

### 1. Identity Service Integration

**Purpose:** Authentication, authorization, user tracking

```typescript
// Token validation
import { verifyToken } from "@quadritech/identity";

app.use(async (req, res, next) => {
  const token = req.headers.authorization?.split(" ")[1];
  if (!token) return res.status(401).json({ error: "No token" });
  
  const user = await verifyToken(token);
  req.user = user;
  next();
});

// Audit trail with user info
await createAuditLog(
  "device",
  deviceId,
  "update",
  req.user?.id, // User from identity service
  changes
);
```

### 2. Analytics & Data Platform

**Purpose:** Telemetry aggregation, trend analysis

```typescript
// Export telemetry to analytics
const telemetryBatch = await db
  .select()
  .from(deviceTelemetry)
  .where(gte(deviceTelemetry.createdAt, oneHourAgo));

// Send to analytics platform
await analyticsClient.ingestTelemetry({
  batchId: nanoid(),
  timestamp: new Date(),
  records: telemetryBatch.map(t => ({
    deviceId: t.deviceId,
    metrics: {
      cpuUsage: parseFloat(t.cpuUsage),
      memoryUsage: parseFloat(t.memoryUsage),
    },
    tags: { sourceService: "endpoints" }
  }))
});
```

### 3. Security & Compliance Console

**Purpose:** Policy sync, compliance reporting

```typescript
// Policy sync from compliance console
async function syncPoliciesFromConsole() {
  const remotePolicies = await complianceClient.listPolicies();
  
  for (const policy of remotePolicies) {
    // Check if exists
    const existing = await db
      .select()
      .from(compliancePolicies)
      .where(eq(compliancePolicies.id, policy.id))
      .limit(1);
    
    if (existing.length) {
      // Update
      await db
        .update(compliancePolicies)
        .set(policy)
        .where(eq(compliancePolicies.id, policy.id));
    } else {
      // Create
      await db.insert(compliancePolicies).values(policy);
    }
  }
}
```

### 4. Workflow & Automation Service

**Purpose:** Trigger workflows on events

```typescript
// On compliance violation
if (complianceStatus.status === "non_compliant") {
  await workflowClient.trigger({
    workflowId: "auto-remediate-violation",
    context: {
      deviceId: complianceStatus.deviceId,
      policyId: complianceStatus.policyId,
      failedRules: complianceStatus.failedRules,
    }
  });
}

// On deployment failure
if (deploymentStatus === "failed") {
  await workflowClient.trigger({
    workflowId: "deployment-failure-handler",
    context: {
      deploymentId: deployment.id,
      failureCount: tracking.length,
      failedDevices: tracking
        .filter(t => t.status === "failed")
        .map(t => t.deviceId),
    }
  });
}
```

## Device Agent Integration

### Device Registration

```bash
# Device sends registration request
POST http://endpoint-service:3016/trpc/devices.register
Content-Type: application/json

{
  "deviceName": "LAPTOP-EMP001",
  "deviceType": "laptop",
  "osType": "windows",
  "osVersion": "11",
  "manufacturer": "Dell",
  "model": "XPS 13",
  "serialNumber": "ABC123XYZ",
  "macAddress": "00:1A:2B:3C:4D:5E",
  "ipAddress": "192.168.1.100",
  "hostname": "laptop-emp001",
  "agentVersion": "2.0.1",
  "metadata": {
    "department": "Engineering",
    "location": "San Francisco",
    "costCenter": "ENG-001"
  }
}

# Response
{
  "result": {
    "data": {
      "id": "dev_xyz123",
      "message": "Device registered successfully"
    }
  }
}
```

### Heartbeat Protocol

```bash
# Device sends heartbeat every 60 seconds (configurable)
POST http://endpoint-service:3016/trpc/devices.heartbeat
Content-Type: application/json

{
  "deviceId": "dev_xyz123",
  "status": "active",
  "cpuUsage": 25.5,
  "memoryUsage": 60.2,
  "diskUsage": 45.8,
  "networkIn": 1024000,
  "networkOut": 512000,
  "temperatureCelsius": 55.0,
  "uptime": 3600000,
  "activeProcesses": 125,
  "openConnections": 42
}

# Response
{
  "result": {
    "data": {
      "success": true
    }
  }
}
```

### Remote Action Polling

```bash
# Device polls for pending actions every 30 seconds
GET http://endpoint-service:3016/trpc/remote.list?input={"status":"pending","deviceId":"dev_xyz123"}

# Response
{
  "result": {
    "data": {
      "actions": [
        {
          "id": "action_123",
          "actionType": "run_command",
          "command": "Get-Process | Select-Object Name, CPU, Memory",
          "timeout": 30000
        }
      ]
    }
  }
}

# Device executes action and reports result
POST http://endpoint-service:3016/trpc/remote.update
{
  "actionId": "action_123",
  "data": {
    "status": "completed",
    "result": {
      "stdout": "Name        CPU     Memory\npowershell  2.5     250MB",
      "exitCode": 0,
      "duration": 500
    }
  }
}
```

## REST API Layer (Optional)

For non-tRPC clients, add REST endpoints:

```typescript
import { expressHandler } from "@trpc/server/adapters/express";

// tRPC HTTP middleware
app.use("/trpc/:procedure", expressHandler({
  router: appRouter,
  createContext: () => ({}),
}));

// Optional REST wrapper
app.post("/api/v1/devices/register", async (req, res) => {
  try {
    const caller = appRouter.createCaller({});
    const result = await caller.devices.register(req.body);
    res.json(result);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

app.post("/api/v1/devices/:id/heartbeat", async (req, res) => {
  try {
    const caller = appRouter.createCaller({});
    const result = await caller.devices.heartbeat({
      deviceId: req.params.id,
      ...req.body
    });
    res.json(result);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});
```

## Webhook Implementation

```typescript
// Store webhooks
const webhookSchema = z.object({
  id: z.string(),
  event: z.string(),
  targetUrl: z.string().url(),
  retryPolicy: z.object({
    maxRetries: z.number().default(3),
    backoffMs: z.number().default(1000)
  }),
  active: z.boolean().default(true)
});

// Fire webhook on event
async function fireWebhook(webhook: typeof webhookSchema, payload: any) {
  let attempt = 0;
  
  while (attempt < webhook.retryPolicy.maxRetries) {
    try {
      const response = await fetch(webhook.targetUrl, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload)
      });
      
      if (response.ok) return true;
      
      throw new Error(`HTTP ${response.status}`);
    } catch (error) {
      attempt++;
      if (attempt < webhook.retryPolicy.maxRetries) {
        await new Promise(r => 
          setTimeout(r, webhook.retryPolicy.backoffMs * Math.pow(2, attempt))
        );
      }
    }
  }
  
  return false;
}
```

## Data Export Integration

### Compliance Reporting

```typescript
// Generate compliance report
async function generateComplianceReport(groupId: string) {
  const devices = await db
    .select()
    .from(devices)
    .innerJoin(deviceGroupMembers, 
      eq(devices.id, deviceGroupMembers.deviceId))
    .where(eq(deviceGroupMembers.groupId, groupId));
  
  const compliance = await db
    .select()
    .from(complianceStatus)
    .where(inArray(complianceStatus.deviceId, 
      devices.map(d => d.deviceId)));
  
  return {
    groupId,
    totalDevices: devices.length,
    compliant: compliance.filter(c => c.status === "compliant").length,
    nonCompliant: compliance.filter(c => c.status === "non_compliant").length,
    unknownStatus: compliance.filter(c => c.status === "unknown").length,
    complianceRate: (compliant / totalDevices * 100).toFixed(2),
    details: compliance
  };
}
```

### Audit Log Export

```typescript
// Export audit logs for compliance
async function exportAuditLogs(startDate: Date, endDate: Date) {
  const logs = await db
    .select()
    .from(auditLog)
    .where(and(
      gte(auditLog.timestamp, startDate),
      lte(auditLog.timestamp, endDate)
    ))
    .orderBy(auditLog.timestamp);
  
  // Convert to CSV
  const csv = [
    "timestamp,userId,action,resourceType,resourceId,result",
    ...logs.map(log => 
      `${log.timestamp},${log.userId},${log.action},${log.resourceType},${log.resourceId},${log.result}`
    )
  ].join("\n");
  
  return csv;
}
```

## Deployment Integration

### CI/CD Pipeline

```yaml
# .github/workflows/deploy-endpoints.yml
name: Deploy Endpoints Service

on:
  push:
    paths:
      - "Services/quadritech-endpoints/**"
      - ".github/workflows/deploy-endpoints.yml"

jobs:
  deploy:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v3
      
      - name: Build Docker image
        run: |
          cd Services/quadritech-endpoints
          docker build -t quadritech-endpoints:${{ github.sha }} .
      
      - name: Run tests
        run: |
          cd Services/quadritech-endpoints
          docker-compose up -d
          sleep 10
          curl http://localhost:3016/health
      
      - name: Push to registry
        run: |
          docker tag quadritech-endpoints:${{ github.sha }} \
            registry.quadritech.io/endpoints:${{ github.sha }}
          docker push registry.quadritech.io/endpoints:${{ github.sha }}
      
      - name: Deploy to Kubernetes
        run: |
          kubectl set image deployment/endpoints \
            endpoints=registry.quadritech.io/endpoints:${{ github.sha }}
```

### Kubernetes Deployment

```yaml
# k8s/deployment.yaml
apiVersion: apps/v1
kind: Deployment
metadata:
  name: quadritech-endpoints
spec:
  replicas: 3
  strategy:
    type: RollingUpdate
    rollingUpdate:
      maxSurge: 1
      maxUnavailable: 0
  selector:
    matchLabels:
      app: endpoints
  template:
    metadata:
      labels:
        app: endpoints
        version: v1
    spec:
      containers:
      - name: endpoints
        image: registry.quadritech.io/endpoints:latest
        imagePullPolicy: IfNotPresent
        ports:
        - containerPort: 3016
          name: http
          protocol: TCP
        env:
        - name: DB_HOST
          valueFrom:
            configMapKeyRef:
              name: endpoints-config
              key: db-host
        - name: DB_PASSWORD
          valueFrom:
            secretKeyRef:
              name: endpoints-secrets
              key: db-password
        livenessProbe:
          httpGet:
            path: /health
            port: 3016
          initialDelaySeconds: 10
          periodSeconds: 30
        readinessProbe:
          httpGet:
            path: /ready
            port: 3016
          initialDelaySeconds: 5
          periodSeconds: 10
        resources:
          requests:
            cpu: 250m
            memory: 256Mi
          limits:
            cpu: 1000m
            memory: 1Gi
```

## Monitoring & Observability

### Prometheus Metrics

```typescript
import promClient from "prom-client";

const deviceCount = new promClient.Gauge({
  name: "endpoints_devices_total",
  help: "Total number of registered devices",
  labelNames: ["status", "type"]
});

const telemetryLatency = new promClient.Histogram({
  name: "endpoints_telemetry_latency_ms",
  help: "Telemetry ingestion latency",
  buckets: [10, 50, 100, 500, 1000]
});

app.get("/metrics", async (req, res) => {
  res.set("Content-Type", promClient.register.contentType);
  res.end(await promClient.register.metrics());
});
```

### Distributed Tracing

```typescript
import { BasicTracerProvider } from "@opentelemetry/sdk-trace-node";
import { OTLPTraceExporter } from "@opentelemetry/exporter-trace-otlp-http";

const tracerProvider = new BasicTracerProvider();
const exporter = new OTLPTraceExporter({
  url: process.env.OTEL_EXPORTER_OTLP_ENDPOINT
});

tracerProvider.addSpanProcessor(
  new BatchSpanProcessor(exporter)
);

// Add tracing middleware
app.use((req, res, next) => {
  const span = tracer.startSpan(`${req.method} ${req.path}`);
  res.on("finish", () => span.end());
  next();
});
```

## Troubleshooting Integration Issues

### Device Not Registering

```typescript
// Debug checklist
1. Network connectivity: ping endpoint service
2. DNS resolution: nslookup endpoint-service
3. Port accessibility: curl http://endpoint-service:3016/health
4. Device payload: Check registration schema validation
5. Database: Verify MySQL connectivity
6. Firewall rules: Ensure port 3016 is open
```

### Telemetry Data Not Flowing

```typescript
// Debug steps
1. Check heartbeat response status codes
2. Verify batch timeout not exceeded
3. Monitor database connection pool
4. Check telemetry schema validation
5. Verify disk space on database server
6. Review error logs: docker logs quadritech-endpoints
```

### Compliance Policy Not Enforcing

```typescript
// Verification steps
1. Policy is enabled: check enabled field
2. Target groups have devices: verify groupMembers
3. Compliance status records exist: query complianceStatus
4. Check audit logs for enforce action
5. Verify policy rules are valid JSON
6. Test rule evaluation logic
```

## Conclusion

The Endpoint & Device Management Service integrates seamlessly with the Quadritech ecosystem through:
- **Synchronous APIs** for real-time queries
- **Event streaming** for asynchronous workflows
- **Webhooks** for external systems
- **Standard formats** for data export

Follow these patterns to build a comprehensive device management and compliance platform.
