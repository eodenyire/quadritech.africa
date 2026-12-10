# Deployment Guide - Workspace Service

Production deployment guide for Quadritech Enterprise Workspace Service.

## Pre-Deployment Checklist

- [ ] Environment variables configured
- [ ] Database migrations run
- [ ] JWT secrets generated
- [ ] SSL certificates ready
- [ ] Admin users identified
- [ ] CORS origins configured
- [ ] Rate limiting configured
- [ ] Monitoring setup
- [ ] Backup strategy defined
- [ ] Load testing completed

## Local Development

### 1. Setup

```bash
# Clone repository
git clone <repo-url>
cd Services/quadritech-workspace

# Install dependencies
pnpm install

# Setup environment
cp .env.example .env.local
# Edit .env.local with your configuration
```

### 2. Database Setup

```bash
# Create database
mysql -u root -p -e "CREATE DATABASE quadritech CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;"

# Run migrations
pnpm db:push

# Or manually run SQL
mysql -u root -p quadritech < 0001_workspace_schema.sql
```

### 3. Run Development Server

```bash
pnpm dev
```

Server runs at `http://localhost:3000`

### 4. Run Tests

```bash
pnpm test
```

## Docker Deployment

### Build Image

```bash
docker build -t quadritech-workspace:latest .
docker tag quadritech-workspace:latest quadritech-workspace:1.0.0
```

### Run Container

```bash
docker run -d \
  --name quadritech-workspace \
  -p 3000:3000 \
  -e DATABASE_URL="mysql://user:password@db:3306/quadritech" \
  -e IDENTITY_ISSUER="https://identity.quadritech.local" \
  -e IDENTITY_CLIENT_SECRET="your-secret" \
  -e JWT_SECRET="your-jwt-secret" \
  quadritech-workspace:latest
```

### Docker Compose

```yaml
version: '3.9'

services:
  workspace:
    image: quadritech-workspace:latest
    ports:
      - "3000:3000"
    environment:
      DATABASE_URL: mysql://user:password@db:3306/quadritech
      IDENTITY_ISSUER: https://identity.quadritech.local
      IDENTITY_CLIENT_SECRET: ${IDENTITY_CLIENT_SECRET}
      JWT_SECRET: ${JWT_SECRET}
      NODE_ENV: production
    depends_on:
      - db
    healthcheck:
      test: ["CMD", "curl", "-f", "http://localhost:3000/admin/health"]
      interval: 30s
      timeout: 10s
      retries: 3
      start_period: 5s

  db:
    image: mysql:8.0
    environment:
      MYSQL_ROOT_PASSWORD: ${DB_ROOT_PASSWORD}
      MYSQL_DATABASE: quadritech
    volumes:
      - db_data:/var/lib/mysql
      - ./0001_workspace_schema.sql:/docker-entrypoint-initdb.d/01-schema.sql
    ports:
      - "3306:3306"

volumes:
  db_data:
```

## Production Deployment

### 1. Prerequisites

- MySQL 8.0+
- Node.js 20+
- SSL/TLS certificate
- Domain name (e.g., workspace.quadritech.local)
- Quadritech Identity service running

### 2. Environment Configuration

Create `.env` with production values:

```bash
# Core
NODE_ENV=production
PORT=3000

# Database
DATABASE_URL=mysql://user:password@prod-db:3306/quadritech

# Authentication
IDENTITY_ISSUER=https://identity.quadritech.local
IDENTITY_CLIENT_ID=workspace-service
IDENTITY_CLIENT_SECRET=<strong-secret-from-identity>
JWT_SECRET=<32+-char-random-string>

# Service
ADMIN_USERS=1,2,3
INVITATION_BASE_URL=https://workspace.quadritech.local

# Security
CORS_ORIGINS=https://app.quadritech.local,https://admin.quadritech.local
RATE_LIMIT_WINDOW_MS=900000
RATE_LIMIT_MAX_REQUESTS=100

# Logging
LOG_LEVEL=info
```

### 3. Database Preparation

```bash
# Create production database
mysql -u admin -p -e "CREATE DATABASE quadritech_prod CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;"

# Run migrations
mysql -u admin -p quadritech_prod < 0001_workspace_schema.sql

# Create backup user
mysql -u root -p <<EOF
CREATE USER 'backup'@'localhost' IDENTIFIED BY 'backup_password';
GRANT SELECT ON quadritech_prod.* TO 'backup'@'localhost';
FLUSH PRIVILEGES;
EOF
```

### 4. Build and Deploy

```bash
# Build application
pnpm build

# Create distribution
mkdir -p /opt/workspace-service
cp -r dist /opt/workspace-service/
cp node_modules /opt/workspace-service/ -r
cp package.json /opt/workspace-service/
```

### 5. Systemd Service

Create `/etc/systemd/system/workspace-service.service`:

```ini
[Unit]
Description=Quadritech Workspace Service
After=network.target mysql.service
Requires=mysql.service

[Service]
Type=simple
User=workspace
WorkingDirectory=/opt/workspace-service
EnvironmentFile=/opt/workspace-service/.env
ExecStart=/usr/bin/node dist/index.js
Restart=on-failure
RestartSec=10
StandardOutput=journal
StandardError=journal

[Install]
WantedBy=multi-user.target
```

Enable and start:

```bash
sudo systemctl daemon-reload
sudo systemctl enable workspace-service
sudo systemctl start workspace-service
```

### 6. Nginx Reverse Proxy

```nginx
upstream workspace_backend {
    server localhost:3000;
    keepalive 32;
}

server {
    listen 443 ssl http2;
    server_name workspace.quadritech.local;

    ssl_certificate /etc/ssl/certs/workspace.quadritech.local.crt;
    ssl_certificate_key /etc/ssl/private/workspace.quadritech.local.key;
    ssl_protocols TLSv1.2 TLSv1.3;
    ssl_ciphers HIGH:!aNULL:!MD5;
    ssl_prefer_server_ciphers on;

    client_max_body_size 50M;

    # Rate limiting
    limit_req_zone $binary_remote_addr zone=api_limit:10m rate=10r/s;
    limit_req zone=api_limit burst=50 nodelay;

    location / {
        proxy_pass http://workspace_backend;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_cache_bypass $http_upgrade;
        proxy_read_timeout 60s;
        proxy_connect_timeout 60s;
    }

    location /admin/health {
        access_log off;
        proxy_pass http://workspace_backend;
        proxy_http_version 1.1;
        proxy_set_header Host $host;
    }
}

# Redirect HTTP to HTTPS
server {
    listen 80;
    server_name workspace.quadritech.local;
    return 301 https://$server_name$request_uri;
}
```

### 7. Monitoring Setup

Install monitoring tools:

```bash
# Application monitoring with PM2
npm install -g pm2
pm2 install pm2-auto-pull

# System monitoring
sudo apt-get install prometheus-node-exporter

# Log aggregation
sudo apt-get install filebeat
```

Configure PM2:

```bash
pm2 start dist/index.js --name "workspace-service" --instances max
pm2 save
pm2 startup
```

### 8. Backup Strategy

Daily automated backups:

```bash
#!/bin/bash
# /opt/backup-workspace.sh

TIMESTAMP=$(date +"%Y%m%d_%H%M%S")
BACKUP_DIR="/backup/workspace"
DB_NAME="quadritech_prod"

mkdir -p $BACKUP_DIR

# Database backup
mysqldump -u backup -p$BACKUP_PASSWORD $DB_NAME | gzip > $BACKUP_DIR/db_$TIMESTAMP.sql.gz

# Keep only last 30 days
find $BACKUP_DIR -name "db_*.sql.gz" -mtime +30 -delete

# Upload to S3
aws s3 cp $BACKUP_DIR/db_$TIMESTAMP.sql.gz s3://quadritech-backups/workspace/
```

Add to crontab:

```
0 2 * * * /opt/backup-workspace.sh
```

### 9. Health Checks

Monitor service health:

```bash
# Check service status
curl https://workspace.quadritech.local/admin/health

# Monitor logs
journalctl -u workspace-service -f

# Database connectivity
mysql -u user -p -h prod-db -e "SELECT 1;"
```

### 10. Zero-Downtime Deployment

```bash
#!/bin/bash
# Deploy new version without downtime

# 1. Build new version
pnpm build

# 2. Run tests
pnpm test

# 3. Update service
pm2 start dist/index.js --name "workspace-service-v2" --instances max

# 4. Run health checks
sleep 5
curl https://workspace.quadritech.local/admin/health

# 5. Switch traffic (via load balancer or nginx)
# Update upstream in nginx/load balancer

# 6. Gracefully stop old version
pm2 stop workspace-service-v1 --wait-ready --listen-timeout 30000

# 7. Remove old version
pm2 delete workspace-service-v1
```

## Performance Tuning

### Database Optimization

```sql
-- Optimize common queries
ANALYZE TABLE wrk_workspaces;
ANALYZE TABLE wrk_workspace_members;
ANALYZE TABLE wrk_workspace_audit_log;

-- Check index usage
SELECT object_schema, object_name, count_read, count_write
FROM performance_schema.table_io_waits_summary_by_index_usage
WHERE object_schema != 'mysql'
ORDER BY count_read + count_write DESC;
```

### Connection Pooling

```javascript
// In database config
const pool = new mysql2.createPool({
  host: process.env.DB_HOST,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME,
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0,
});
```

### Caching Strategy

```typescript
// Cache frequently accessed data
const workspaceCache = new Map();
const CACHE_TTL = 5 * 60 * 1000; // 5 minutes

async function getCachedWorkspace(id: number) {
  const cached = workspaceCache.get(id);
  if (cached && Date.now() - cached.timestamp < CACHE_TTL) {
    return cached.data;
  }

  const workspace = await db.query(...);
  workspaceCache.set(id, { data: workspace, timestamp: Date.now() });
  return workspace;
}
```

## Troubleshooting

### Service won't start

```bash
# Check logs
journalctl -u workspace-service -n 100

# Check database connection
mysql -u user -p -h host -D quadritech_prod -e "SELECT 1;"

# Check port availability
lsof -i :3000
```

### High memory usage

```bash
# Check process
ps aux | grep workspace-service

# Monitor memory
watch -n 1 'ps aux | grep workspace-service'

# Increase memory limit in systemd
# Edit /etc/systemd/system/workspace-service.service
# Add: MemoryLimit=2G
```

### Database connection errors

```bash
# Check connection string
echo $DATABASE_URL

# Test connection
mysql -u$DB_USER -p$DB_PASSWORD -h$DB_HOST -D$DB_NAME -e "SELECT 1;"

# Check MySQL status
systemctl status mysql
```

## Scaling

### Horizontal Scaling

```yaml
# docker-compose.yml
services:
  workspace1:
    image: quadritech-workspace:latest
    ports:
      - "3001:3000"

  workspace2:
    image: quadritech-workspace:latest
    ports:
      - "3002:3000"

  workspace3:
    image: quadritech-workspace:latest
    ports:
      - "3003:3000"

  load_balancer:
    image: nginx:latest
    ports:
      - "443:443"
    volumes:
      - ./nginx.conf:/etc/nginx/nginx.conf
```

### Database Scaling

For high load:
- Read replicas for queries
- Write primary for mutations
- Connection pooling
- Query optimization

## Security Checklist

- [ ] HTTPS/TLS enabled
- [ ] Database credentials in secrets manager
- [ ] API keys rotated regularly
- [ ] Rate limiting enabled
- [ ] CORS properly configured
- [ ] SQL injection prevention (Drizzle ORM)
- [ ] XSS prevention
- [ ] CSRF tokens (if applicable)
- [ ] Input validation (Zod)
- [ ] Audit logging enabled
- [ ] Sensitive data encryption
- [ ] Regular security updates

## Maintenance

### Weekly

- Monitor error logs
- Check disk space
- Review rate limit violations

### Monthly

- Analyze slow queries
- Update dependencies
- Review audit logs for anomalies

### Quarterly

- Load testing
- Disaster recovery drill
- Security audit

## Support

For issues or questions:
- Check logs: `journalctl -u workspace-service -f`
- Run diagnostics: `pnpm test`
- Contact: ops@quadritech.local
