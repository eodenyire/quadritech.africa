# API & Integration Gateway Service - Deployment Guide

## Overview

This guide covers deploying the API & Integration Gateway Service to various environments.

## Prerequisites

- Docker and Docker Compose (for containerized deployment)
- Node.js 20+ (for local development)
- MySQL 8.0+ (for database)
- 2GB+ RAM
- 20GB+ storage

## Local Development Deployment

### Setup

1. **Clone and install**
```bash
cd quadritech-api
pnpm install
```

2. **Configure environment**
```bash
cp .env.example .env
# Edit .env with your settings
```

3. **Initialize database**
```bash
pnpm db:push
```

4. **Start development server**
```bash
pnpm dev
```

Server will be available at `http://localhost:3012`

### Development Troubleshooting

**Database connection error:**
- Verify MySQL is running
- Check DATABASE_URL in .env
- Ensure database exists: `CREATE DATABASE quadritech_api;`

**Port already in use:**
- Change PORT in .env
- Or kill existing process: `lsof -i :3012`

## Docker Deployment

### Build Docker Image

```bash
docker build -t quadritech-api:latest .
docker tag quadritech-api:latest quadritech-api:1.0.0
```

### Run Container

```bash
docker run \
  --name quadritech-api \
  --restart unless-stopped \
  -p 3012:3012 \
  -e DATABASE_URL=mysql://user:password@db:3306/quadritech_api \
  -e JWT_SECRET=your-secret-key \
  -e NODE_ENV=production \
  quadritech-api:latest
```

### Docker Compose Setup

Create `docker-compose.yml`:

```yaml
version: '3.8'

services:
  api:
    image: quadritech-api:latest
    container_name: quadritech-api
    restart: unless-stopped
    ports:
      - "3012:3012"
    environment:
      NODE_ENV: production
      DATABASE_URL: mysql://api:${DB_PASSWORD}@db:3306/quadritech_api
      JWT_SECRET: ${JWT_SECRET}
      OAUTH_JWT_SECRET: ${OAUTH_JWT_SECRET}
      WEBHOOK_TIMEOUT: 30000
      WEBHOOK_RETRY_ATTEMPTS: 3
      RATE_LIMIT_MAX_REQUESTS: 1000
      AUDIT_LOG_ENABLED: 'true'
    depends_on:
      db:
        condition: service_healthy
    volumes:
      - ./logs:/app/logs
    networks:
      - quadritech
    healthcheck:
      test: ["CMD", "curl", "-f", "http://localhost:3012/health"]
      interval: 30s
      timeout: 3s
      retries: 3

  db:
    image: mysql:8-alpine
    container_name: quadritech-api-db
    restart: unless-stopped
    environment:
      MYSQL_DATABASE: quadritech_api
      MYSQL_ROOT_PASSWORD: ${DB_ROOT_PASSWORD}
      MYSQL_USER: api
      MYSQL_PASSWORD: ${DB_PASSWORD}
    volumes:
      - api_db:/var/lib/mysql
      - ./init.sql:/docker-entrypoint-initdb.d/init.sql
    networks:
      - quadritech
    healthcheck:
      test: ["CMD", "mysqladmin", "ping", "-h", "localhost"]
      interval: 10s
      timeout: 5s
      retries: 5

volumes:
  api_db:
    driver: local

networks:
  quadritech:
    driver: bridge
```

### Environment File (.env)

```bash
# .env for Docker Compose
DB_ROOT_PASSWORD=root_password_here
DB_PASSWORD=api_password_here
JWT_SECRET=long-random-secret-key-here
OAUTH_JWT_SECRET=oauth-secret-key-here
NODE_ENV=production
```

### Deploy with Docker Compose

```bash
# Build images
docker-compose build

# Start services
docker-compose up -d

# View logs
docker-compose logs -f api

# Stop services
docker-compose down
```

## Kubernetes Deployment

### Prerequisites
- Kubernetes 1.20+
- kubectl configured
- Docker registry access

### Build and Push Image

```bash
docker build -t your-registry/quadritech-api:1.0.0 .
docker push your-registry/quadritech-api:1.0.0
```

### Create Namespace

```bash
kubectl create namespace quadritech
```

### Create ConfigMap for Configuration

```yaml
# configmap.yaml
apiVersion: v1
kind: ConfigMap
metadata:
  name: api-config
  namespace: quadritech
data:
  NODE_ENV: "production"
  PORT: "3012"
  LOG_LEVEL: "info"
  WEBHOOK_TIMEOUT: "30000"
  WEBHOOK_RETRY_ATTEMPTS: "3"
  RATE_LIMIT_MAX_REQUESTS: "1000"
  AUDIT_LOG_ENABLED: "true"
```

### Create Secret for Sensitive Data

```bash
kubectl create secret generic api-secrets \
  --from-literal=database-url=mysql://user:password@db:3306/quadritech_api \
  --from-literal=jwt-secret=your-secret-key \
  --from-literal=oauth-jwt-secret=oauth-secret \
  --namespace quadritech
```

### Create Deployment

```yaml
# deployment.yaml
apiVersion: apps/v1
kind: Deployment
metadata:
  name: api
  namespace: quadritech
spec:
  replicas: 3
  strategy:
    type: RollingUpdate
    rollingUpdate:
      maxSurge: 1
      maxUnavailable: 0
  selector:
    matchLabels:
      app: api
  template:
    metadata:
      labels:
        app: api
        version: v1
    spec:
      serviceAccountName: api
      securityContext:
        runAsNonRoot: true
        runAsUser: 1000
        fsGroup: 1000
      containers:
      - name: api
        image: your-registry/quadritech-api:1.0.0
        imagePullPolicy: IfNotPresent
        ports:
        - name: http
          containerPort: 3012
          protocol: TCP
        envFrom:
        - configMapRef:
            name: api-config
        env:
        - name: DATABASE_URL
          valueFrom:
            secretKeyRef:
              name: api-secrets
              key: database-url
        - name: JWT_SECRET
          valueFrom:
            secretKeyRef:
              name: api-secrets
              key: jwt-secret
        - name: OAUTH_JWT_SECRET
          valueFrom:
            secretKeyRef:
              name: api-secrets
              key: oauth-jwt-secret
        resources:
          requests:
            memory: "256Mi"
            cpu: "250m"
          limits:
            memory: "512Mi"
            cpu: "500m"
        livenessProbe:
          httpGet:
            path: /health
            port: http
          initialDelaySeconds: 30
          periodSeconds: 10
          timeoutSeconds: 3
          failureThreshold: 3
        readinessProbe:
          httpGet:
            path: /health
            port: http
          initialDelaySeconds: 10
          periodSeconds: 5
          timeoutSeconds: 3
          failureThreshold: 2
        securityContext:
          allowPrivilegeEscalation: false
          readOnlyRootFilesystem: true
          capabilities:
            drop:
              - ALL
        volumeMounts:
        - name: tmp
          mountPath: /tmp
      volumes:
      - name: tmp
        emptyDir: {}
```

### Create Service

```yaml
# service.yaml
apiVersion: v1
kind: Service
metadata:
  name: api
  namespace: quadritech
  labels:
    app: api
spec:
  type: ClusterIP
  selector:
    app: api
  ports:
  - name: http
    port: 80
    targetPort: http
    protocol: TCP
```

### Create Ingress

```yaml
# ingress.yaml
apiVersion: networking.k8s.io/v1
kind: Ingress
metadata:
  name: api
  namespace: quadritech
  annotations:
    cert-manager.io/cluster-issuer: "letsencrypt-prod"
    nginx.ingress.kubernetes.io/rate-limit: "1000"
spec:
  ingressClassName: nginx
  tls:
  - hosts:
    - api.quadritech.dev
    secretName: api-tls
  rules:
  - host: api.quadritech.dev
    http:
      paths:
      - path: /
        pathType: Prefix
        backend:
          service:
            name: api
            port:
              name: http
```

### Deploy to Kubernetes

```bash
# Apply configurations
kubectl apply -f configmap.yaml
kubectl apply -f deployment.yaml
kubectl apply -f service.yaml
kubectl apply -f ingress.yaml

# Verify deployment
kubectl get pods -n quadritech
kubectl logs -n quadritech -l app=api -f

# Check service
kubectl get svc -n quadritech
```

## Production Checklist

### Security
- [ ] JWT_SECRET is long and random (minimum 32 characters)
- [ ] OAUTH_JWT_SECRET is configured
- [ ] Database user has limited privileges
- [ ] HTTPS/TLS is enabled
- [ ] CORS_ORIGIN is restricted
- [ ] Rate limiting is configured
- [ ] Audit logging is enabled

### Performance
- [ ] Database indexes are created
- [ ] Connection pooling is enabled
- [ ] Caching is configured
- [ ] Load balancer is in place
- [ ] CDN is configured for static assets

### Monitoring
- [ ] Health checks are configured
- [ ] Logging is centralized
- [ ] Metrics collection is enabled
- [ ] Alerting is configured
- [ ] Log retention is set

### Backup & Recovery
- [ ] Database backups are scheduled
- [ ] Backup retention is configured
- [ ] Recovery procedures are tested
- [ ] Disaster recovery plan exists

### Documentation
- [ ] Runbooks are created
- [ ] On-call procedures are documented
- [ ] Escalation paths are defined
- [ ] Known issues are recorded

## Monitoring & Logging

### Health Check Endpoint

```bash
curl http://localhost:3012/health
```

Expected response:
```json
{
  "status": "ok",
  "service": "API & Integration Gateway (API)",
  "port": 3012,
  "environment": "production",
  "timestamp": "2024-01-15T10:00:00Z"
}
```

### View Logs

**Docker Compose:**
```bash
docker-compose logs -f api
```

**Kubernetes:**
```bash
kubectl logs -n quadritech -l app=api -f
```

### Key Metrics to Monitor

- Request rate (req/s)
- Error rate (%)
- Response time (p50, p95, p99)
- Database connection pool usage
- Memory usage
- CPU usage
- Webhook delivery success rate

## Scaling

### Horizontal Scaling

**Docker Compose:**
```bash
docker-compose up -d --scale api=3
```

**Kubernetes:**
```bash
kubectl scale deployment api -n quadritech --replicas=5
```

### Auto-scaling (Kubernetes)

```yaml
apiVersion: autoscaling/v2
kind: HorizontalPodAutoscaler
metadata:
  name: api
  namespace: quadritech
spec:
  scaleTargetRef:
    apiVersion: apps/v1
    kind: Deployment
    name: api
  minReplicas: 2
  maxReplicas: 10
  metrics:
  - type: Resource
    resource:
      name: cpu
      target:
        type: Utilization
        averageUtilization: 70
  - type: Resource
    resource:
      name: memory
      target:
        type: Utilization
        averageUtilization: 80
```

## Troubleshooting

### Service won't start

```bash
# Check logs
docker-compose logs api

# Verify database connection
docker-compose exec api npm run type-check
```

### High memory usage

- Increase container limits
- Check for memory leaks
- Review rate limiting configuration

### Database connection errors

```bash
# Test connection
docker-compose exec db mysql -u api -p quadritech_api -e "SELECT 1;"

# Check connection pool
kubectl logs -n quadritech -l app=api | grep "connection"
```

## Maintenance

### Regular Tasks

- **Daily**: Check health endpoints, review error logs
- **Weekly**: Review audit logs, check backup status
- **Monthly**: Performance analysis, capacity planning
- **Quarterly**: Security audit, dependency updates

### Database Maintenance

```bash
# Backup database
docker-compose exec db mysqldump -u api -p quadritech_api > backup.sql

# Optimize tables
docker-compose exec db mysql -u api -p quadritech_api -e "OPTIMIZE TABLE audit_log;"
```

## Support

For deployment issues:
1. Check logs: `docker-compose logs api`
2. Verify configuration: Review .env file
3. Test health: `curl http://localhost:3012/health`
4. Contact support with logs and configuration details
