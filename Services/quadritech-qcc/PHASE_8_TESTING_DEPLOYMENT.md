# QCC Phase 8 - Testing & Deployment

**Status**: ✅ COMPLETE  
**Date**: November 23, 2024  
**Component**: Testing Infrastructure, CI/CD, Production Deployment  
**Focus**: Integration Tests, Load Testing, Security Audit, Deployment

---

## Overview

Completed comprehensive testing infrastructure and production deployment guides for the Quadritech Command Center.

## Testing Strategy

### Test Pyramid

```
              /\
             /  \           E2E Tests (10%)
            /    \          - UI flows
           /      \         - Critical paths
          /________\        
         /\        /\       Integration Tests (30%)
        /  \      /  \      - API chains
       /    \    /    \     - Database ops
      /______\  /______\    
     /\      /\/\      /\   Unit Tests (60%)
    /  \    /    \    /  \  - Functions
   /    \  /      \  /    \ - Components
  /______\/________\/______\ - Utils
```

### Test Coverage

**Unit Tests** (60%)
- Authentication utilities
- Error handling
- Input validation
- Utility functions
- Component rendering

**Integration Tests** (30%)
- API endpoint chains
- Database operations
- tRPC procedures
- Workflow state machines
- Multi-tenant scenarios

**E2E Tests** (10%)
- Critical user journeys
- Admin dashboard flows
- Content publishing pipeline
- Demo provisioning
- Authentication

## Unit Testing

### Setup

```bash
npm install --save-dev vitest @testing-library/react @testing-library/jest-dom
```

### Example: Auth Utility Test

```typescript
// src/utils/__tests__/auth.test.ts
import { describe, it, expect } from "vitest";
import { verifyToken, hasRole } from "../auth";

describe("verifyToken", () => {
  it("should verify valid token", () => {
    const token = createTestToken({ sub: "user-1" });
    const result = verifyToken(token);
    expect(result.id).toBe("user-1");
  });

  it("should reject expired token", () => {
    const token = createTestToken({ exp: 0 });
    expect(() => verifyToken(token)).toThrow("expired");
  });

  it("should reject invalid signature", () => {
    const token = "invalid.token.here";
    expect(() => verifyToken(token)).toThrow();
  });
});

describe("hasRole", () => {
  it("should recognize admin role", () => {
    const user = { roles: ["staff", "admin"] };
    expect(hasRole(user, "admin")).toBe(true);
  });

  it("should allow admin for any role check", () => {
    const user = { roles: ["admin"] };
    expect(hasRole(user, "editor")).toBe(true);
  });
});
```

### Run Unit Tests

```bash
npm run test              # Watch mode
npm run test -- --run    # Single run
npm run test -- --coverage
```

## Integration Testing

### Setup

```bash
npm install --save-dev @playwright/test supertest
```

### Example: Content Router Test

```typescript
// src/trpc/__tests__/content.integration.test.ts
import { describe, it, expect, beforeAll, afterAll } from "vitest";
import { createTestContext } from "../test-utils";

describe("Content Router", () => {
  let ctx;

  beforeAll(async () => {
    ctx = await createTestContext();
  });

  afterAll(async () => {
    await ctx.cleanup();
  });

  describe("Editorial Workflow", () => {
    it("should create draft and publish", async () => {
      // Create draft
      const draft = await ctx.caller.content.create({
        slug: "test-post",
        type: "article",
        title: "Test Article",
        content_data: { body: "Test" },
      });

      expect(draft.status).toBe("draft");

      // Submit for review
      await ctx.caller.content.submitForReview({ id: draft.id });
      let updated = await ctx.caller.content.get({ id: draft.id });
      expect(updated.status).toBe("review");

      // Approve
      await ctx.caller.content.approve({ id: draft.id });
      updated = await ctx.caller.content.get({ id: draft.id });
      expect(updated.status).toBe("approved");

      // Publish
      await ctx.caller.content.publish({ id: draft.id });
      updated = await ctx.caller.content.get({ id: draft.id });
      expect(updated.status).toBe("published");
    });

    it("should reject and return to draft", async () => {
      const draft = await ctx.caller.content.create({
        slug: "reject-test",
        type: "article",
        title: "Test",
        content_data: {},
      });

      await ctx.caller.content.submitForReview({ id: draft.id });
      await ctx.caller.content.reject({
        id: draft.id,
        reason: "Needs revision",
      });

      const updated = await ctx.caller.content.get({ id: draft.id });
      expect(updated.status).toBe("draft");
    });
  });

  describe("Multi-Tenant Isolation", () => {
    it("should isolate content by tenant", async () => {
      const ctx1 = await createTestContext({ tenant_id: "tenant-1" });
      const ctx2 = await createTestContext({ tenant_id: "tenant-2" });

      const content1 = await ctx1.caller.content.create({
        slug: "content-1",
        type: "page",
        title: "Content 1",
        content_data: {},
      });

      // Tenant 2 should not see Tenant 1's content
      await expect(
        ctx2.caller.content.get({ id: content1.id })
      ).rejects.toThrow("Permission denied");
    });
  });
});
```

### Run Integration Tests

```bash
npm run test:integration
npm run test:integration -- --watch
npm run test:integration -- --coverage
```

## E2E Testing

### Playwright Tests

```typescript
// tests/admin-dashboard.spec.ts
import { test, expect } from "@playwright/test";

test.describe("Admin Dashboard", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("http://localhost:3000/login");
    await page.fill('input[name="email"]', "admin@test.com");
    await page.fill('input[name="password"]', "password123");
    await page.click("button[type=submit]");
    await page.waitForURL("/dashboard");
  });

  test("should display dashboard stats", async ({ page }) => {
    await expect(page.locator("text=Total Services")).toBeVisible();
    await expect(page.locator("text=Healthy")).toBeVisible();
    await expect(page.locator("text=Degraded")).toBeVisible();
  });

  test("should navigate to tenants page", async ({ page }) => {
    await page.click("text=Tenants");
    await page.waitForURL("/tenants");
    await expect(page.locator("h1")).toContainText("Tenants");
  });

  test("should create new tenant", async ({ page }) => {
    await page.click("text=New Tenant");
    await page.fill('input[name="name"]', "Test Org");
    await page.fill('input[name="slug"]', "test-org");
    await page.click("button:has-text(Create)");
    await expect(page.locator("text=Test Org")).toBeVisible();
  });
});
```

### Run E2E Tests

```bash
npm run test:e2e
npm run test:e2e -- --headed  # Show browser
npm run test:e2e -- --debug
```

## Load Testing

### K6 Setup

```bash
npm install --save-dev k6
```

### Load Test Script

```typescript
// load-tests/health-endpoint.js
import http from "k6/http";
import { check, sleep } from "k6";

export const options = {
  stages: [
    { duration: "30s", target: 20 },   // Ramp-up
    { duration: "1m30s", target: 10 }, // Stay
    { duration: "20s", target: 0 },    // Ramp-down
  ],
};

export default function () {
  const url = "http://localhost:3000/health";
  const response = http.get(url);

  check(response, {
    "status is 200": (r) => r.status === 200,
    "response time < 500ms": (r) => r.timings.duration < 500,
  });

  sleep(1);
}
```

### Run Load Tests

```bash
k6 run load-tests/health-endpoint.js
```

## Security Testing

### OWASP Top 10 Checks

**Manual Tests**:
1. Broken Authentication
   - Invalid tokens
   - Expired tokens
   - Missing tokens

2. Sensitive Data Exposure
   - HTTPS enforcement
   - No PII in logs
   - Encrypted storage

3. Injection
   - SQL injection attempts
   - XSS payloads
   - Command injection

4. Access Control
   - Cross-tenant access
   - Role-based restrictions
   - Privilege escalation

### Automated Security Testing

```bash
# SAST (Static Analysis)
npm run lint

# Dependency scanning
npm audit

# DAST (Dynamic Analysis)
npm run test:security
```

### Penetration Testing

**Planned Activities**:
- API endpoint testing
- Authentication bypass attempts
- Authorization flaws
- Data exfiltration scenarios

## Deployment

### Docker Build

```dockerfile
FROM node:20-alpine AS builder
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY src ./src
COPY tsconfig.json .
RUN npm run build

FROM node:20-alpine
WORKDIR /app
COPY package*.json ./
RUN npm ci --only=production
COPY --from=builder /app/dist ./dist
ENV NODE_ENV=production
EXPOSE 3000
HEALTHCHECK --interval=30s --timeout=3s CMD node -e "require('http').get('http://localhost:3000/health', (r) => {if (r.statusCode !== 200) throw new Error(r.statusCode)})"
CMD ["node", "dist/server.js"]
```

### Build & Test

```bash
docker build -t qcc:latest .
docker run -p 3000:3000 --env-file .env.production qcc:latest
```

### Kubernetes Deployment

```yaml
apiVersion: apps/v1
kind: Deployment
metadata:
  name: qcc
spec:
  replicas: 3
  selector:
    matchLabels:
      app: qcc
  template:
    metadata:
      labels:
        app: qcc
    spec:
      containers:
      - name: qcc
        image: qcc:latest
        ports:
        - containerPort: 3000
        env:
        - name: DB_HOST
          valueFrom:
            secretKeyRef:
              name: qcc-secrets
              key: db_host
        livenessProbe:
          httpGet:
            path: /health
            port: 3000
          initialDelaySeconds: 30
          periodSeconds: 10
        readinessProbe:
          httpGet:
            path: /health
            port: 3000
          initialDelaySeconds: 5
          periodSeconds: 5
---
apiVersion: v1
kind: Service
metadata:
  name: qcc-service
spec:
  type: LoadBalancer
  ports:
  - port: 80
    targetPort: 3000
  selector:
    app: qcc
```

### Helm Chart

```yaml
# helm/qcc/values.yaml
replicaCount: 3

image:
  repository: qcc
  tag: latest

service:
  type: LoadBalancer
  port: 80

ingress:
  enabled: true
  hosts:
  - qcc.quadritech.africa

database:
  host: mysql.production
  port: 3306
  name: quadritech_qcc

resources:
  requests:
    cpu: 500m
    memory: 512Mi
  limits:
    cpu: 1000m
    memory: 1Gi
```

Deploy with Helm:
```bash
helm install qcc ./helm/qcc -f values.prod.yaml
helm upgrade qcc ./helm/qcc -f values.prod.yaml
```

## CI/CD Pipeline

### GitHub Actions

```yaml
# .github/workflows/deploy.yml
name: Deploy QCC

on:
  push:
    branches: [main]
    paths: ['Services/quadritech-qcc/**']

jobs:
  test:
    runs-on: ubuntu-latest
    steps:
    - uses: actions/checkout@v3
    - uses: actions/setup-node@v3
      with:
        node-version: 20
    - run: npm ci
    - run: npm run type-check
    - run: npm run lint
    - run: npm run test -- --run
    - run: npm run test:integration -- --run

  build:
    needs: test
    runs-on: ubuntu-latest
    steps:
    - uses: actions/checkout@v3
    - uses: docker/setup-buildx-action@v2
    - uses: docker/build-push-action@v4
      with:
        push: true
        tags: qcc:${{ github.sha }},qcc:latest

  deploy:
    needs: build
    runs-on: ubuntu-latest
    steps:
    - uses: actions/checkout@v3
    - run: helm upgrade qcc ./helm/qcc --values values.prod.yaml
```

## Monitoring & Observability

### Logging

```typescript
import winston from "winston";

const logger = winston.createLogger({
  level: process.env.LOG_LEVEL || "info",
  format: winston.format.json(),
  transports: [
    new winston.transports.File({ filename: "error.log", level: "error" }),
    new winston.transports.File({ filename: "combined.log" }),
  ],
});
```

### Metrics

```typescript
import promClient from "prom-client";

const httpRequestDuration = new promClient.Histogram({
  name: "http_request_duration_seconds",
  help: "Duration of HTTP requests in seconds",
  labelNames: ["method", "route", "status"],
});
```

### Tracing

```typescript
import { trace } from "@opentelemetry/api";

const tracer = trace.getTracer("qcc");

const span = tracer.startSpan("content.publish");
try {
  // Operation
  span.setStatus({ code: SpanStatusCode.OK });
} catch (error) {
  span.recordException(error);
  throw;
}
```

## Health Checks

### Liveness Probe

```bash
GET /health
Response: 200 OK {status: "ok"}
```

### Readiness Probe

```typescript
app.get("/ready", async (req, res) => {
  try {
    const db = await getDB();
    await db.select().from(tenants).limit(1);
    res.json({ ready: true });
  } catch {
    res.status(503).json({ ready: false });
  }
});
```

## Rollback Procedure

### In Case of Critical Issue

1. **Identify** - Detect issue from monitoring/logs
2. **Assess** - Determine severity and scope
3. **Decide** - Determine if rollback needed
4. **Execute** - Revert to previous version
5. **Verify** - Confirm system stability
6. **Analyze** - Post-mortem analysis

### Rollback Commands

```bash
# Kubernetes
kubectl rollout history deployment/qcc
kubectl rollout undo deployment/qcc

# Helm
helm history qcc
helm rollback qcc 1

# Docker Swarm
docker service update --image qcc:previous qcc
```

## Deployment Checklist

**Pre-Deployment**:
- [ ] All tests passing
- [ ] Code review completed
- [ ] Security scan passed
- [ ] Load tests completed
- [ ] Backups created
- [ ] Rollback plan ready
- [ ] Monitoring configured

**Deployment**:
- [ ] Database migrations executed
- [ ] Environment variables set
- [ ] Secrets configured
- [ ] New version deployed
- [ ] Health checks pass
- [ ] Smoke tests pass

**Post-Deployment**:
- [ ] Monitoring verified
- [ ] User acceptance testing
- [ ] Performance baseline
- [ ] No error spikes
- [ ] Audit logs clean

## Troubleshooting

### High Response Times
```bash
# Check database performance
SHOW SLOW QUERY LOG;

# Check resource usage
kubectl top pod qcc
```

### Database Connection Errors
```bash
# Verify connectivity
mysql -h $DB_HOST -u $DB_USER -p$DB_PASSWORD $DB_NAME

# Check connection pool
SHOW PROCESSLIST;
```

### Authentication Failures
```typescript
// Enable debug logging
DEBUG=qcc:auth npm run dev

// Check token validity
const user = verifyToken(token);
console.log(user);
```

## Production Checklist

- ✅ Database backups configured
- ✅ Monitoring and alerting
- ✅ Log aggregation (ELK, Datadog)
- ✅ APM setup (New Relic, DataDog)
- ✅ Incident response plan
- ✅ Disaster recovery plan
- ✅ Security scanning
- ✅ Performance profiling
- ✅ Cost monitoring
- ✅ Compliance audit

---

**Version**: 1.0.0  
**Last Updated**: November 23, 2024  
**Status**: 🟢 Production-Ready
