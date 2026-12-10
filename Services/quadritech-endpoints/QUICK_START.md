# Quick Start Guide - Endpoint & Device Management Service

## 60-Second Setup

### Prerequisites
- Node.js 20+
- MySQL 8.0+ (or use Docker)
- pnpm installed

### Option 1: Local Development (5 minutes)

```bash
# 1. Install dependencies
pnpm install

# 2. Set up environment
cp .env.example .env

# 3. Start database (if local MySQL running)
# Edit .env with your MySQL connection details

# 4. Initialize database
pnpm run db:push

# 5. Start development server
pnpm run dev
```

**Service will be available at:** `http://localhost:3016`

### Option 2: Docker (3 minutes)

```bash
# 1. Start with Docker Compose
docker-compose up -d

# 2. Check service health
curl http://localhost:3016/health

# 3. View database with Drizzle Studio
pnpm run db:studio
```

## First Steps

### 1. Register a Device

```bash
curl -X POST http://localhost:3016/trpc/devices.register \
  -H "Content-Type: application/json" \
  -d '{
    "deviceName": "my-laptop",
    "deviceType": "laptop",
    "osType": "windows",
    "osVersion": "11"
  }'
```

**Response:**
```json
{
  "result": {
    "data": {
      "id": "dev_xyz123",
      "message": "Device registered successfully"
    }
  }
}
```

### 2. Send Heartbeat

```bash
curl -X POST http://localhost:3016/trpc/devices.heartbeat \
  -H "Content-Type: application/json" \
  -d '{
    "deviceId": "dev_xyz123",
    "status": "active",
    "cpuUsage": 25.5,
    "memoryUsage": 60.2,
    "diskUsage": 45.8
  }'
```

### 3. List Devices

```bash
curl "http://localhost:3016/trpc/devices.list?input={\"limit\":10,\"offset\":0}"
```

### 4. Create Device Group

```bash
curl -X POST http://localhost:3016/trpc/groups.create \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Engineering Dept",
    "description": "Engineering team devices"
  }'
```

### 5. Create Compliance Policy

```bash
curl -X POST http://localhost:3016/trpc/compliance.createPolicy \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Windows Security Baseline",
    "policyType": "security",
    "enforceMode": "enforce",
    "rules": [
      {"requirement": "Windows Defender enabled"},
      {"requirement": "Windows Update enabled"}
    ]
  }'
```

## API Documentation

### Live Docs
- **OpenAPI:** `http://localhost:3016/api-docs`
- **Service Info:** `http://localhost:3016/api/docs`
- **Health:** `http://localhost:3016/health`

### Key Endpoints

**Devices (6):**
- `POST /trpc/devices.register` - Register device
- `GET /trpc/devices.list` - List devices
- `GET /trpc/devices.get` - Get single device
- `POST /trpc/devices.update` - Update device
- `POST /trpc/devices.heartbeat` - Send heartbeat
- `POST /trpc/devices.decommission` - Decommission device

**Groups (6):**
- `POST /trpc/groups.create` - Create group
- `GET /trpc/groups.list` - List groups
- `POST /trpc/groups.addDevices` - Add devices to group
- `GET /trpc/groups.getMembers` - Get group members

**Telemetry (3):**
- `POST /trpc/telemetry.track` - Track metrics
- `GET /trpc/telemetry.query` - Query historical data
- `GET /trpc/telemetry.getLatest` - Get latest metrics

**Health (3):**
- `GET /trpc/health.check` - Check health
- `GET /trpc/health.monitor` - Monitor health
- `POST /trpc/health.updateHealth` - Update health

**Software (4):**
- `POST /trpc/software.deploy` - Deploy software
- `GET /trpc/software.trackDeployment` - Track deployment
- `POST /trpc/software.updateDeploymentStatus` - Update status
- `GET /trpc/software.listDeployments` - List deployments

**Compliance (5):**
- `POST /trpc/compliance.createPolicy` - Create policy
- `GET /trpc/compliance.listPolicies` - List policies
- `POST /trpc/compliance.updatePolicy` - Update policy
- `GET /trpc/compliance.checkCompliance` - Check compliance
- `POST /trpc/compliance.enforcePolicy` - Enforce policy

**Remote Actions (4):**
- `POST /trpc/remote.execute` - Execute action
- `GET /trpc/remote.list` - List actions
- `GET /trpc/remote.get` - Get action details
- `POST /trpc/remote.update` - Update action

**Audit (2):**
- `GET /trpc/audit.queryLogs` - Query logs
- `GET /trpc/audit.getLog` - Get single log

**Incidents (4):**
- `GET /trpc/incidents.list` - List incidents
- `POST /trpc/incidents.create` - Create incident
- `POST /trpc/incidents.update` - Update incident
- `GET /trpc/incidents.get` - Get incident

## Common Tasks

### View Database

```bash
pnpm run db:studio
# Opens Drizzle Studio at http://localhost:5555
```

### Create Database Migration

```bash
pnpm run db:push
```

### Build for Production

```bash
pnpm run build
# Output in ./dist
```

### Type Check

```bash
pnpm run type-check
```

### Run with Production Database

```bash
# Update .env with production DB credentials
NODE_ENV=production npm run build
NODE_ENV=production npm start
```

## Environment Configuration

### Key Variables

```env
# Server
PORT=3016
HOSTNAME=0.0.0.0

# Database
DB_HOST=localhost
DB_PORT=3306
DB_USER=root
DB_PASSWORD=secure_password
DB_NAME=quadritech_endpoints

# Device Configuration
DEVICE_HEARTBEAT_INTERVAL=60000      # 1 minute
DEVICE_HEARTBEAT_TIMEOUT=300000      # 5 minutes

# Logging
LOG_LEVEL=info
```

## Docker Commands

### Build Image
```bash
docker build -t quadritech-endpoints:latest .
```

### Run Container
```bash
docker run -d \
  -p 3016:3016 \
  -e DB_HOST=mysql \
  -e DB_PASSWORD=secure \
  quadritech-endpoints:latest
```

### Docker Compose
```bash
docker-compose up -d           # Start
docker-compose down            # Stop
docker-compose logs -f         # View logs
docker-compose ps              # View status
```

## Troubleshooting

### Service won't start
```bash
# Check logs
npm run dev

# Check database connection
mysql -h localhost -u root -p quadritech_endpoints -e "SELECT 1"

# Check port availability
lsof -i :3016
```

### Database connection error
```bash
# Ensure MySQL is running
# Update DB credentials in .env
# Check DB exists: mysql -u root -e "SHOW DATABASES"
```

### Port 3016 already in use
```bash
# Change PORT in .env
# Or kill process: lsof -i :3016 | kill -9 <PID>
```

## Next Steps

1. **Read Documentation:**
   - `README.md` - Full feature overview
   - `IMPLEMENTATION_SUMMARY.md` - Architecture details
   - `INTEGRATION_GUIDE.md` - Integration patterns

2. **Register Your First Device:**
   - Use the curl example above
   - Check database: `pnpm run db:studio`

3. **Create Policies:**
   - Define compliance policies
   - Assign to device groups
   - Track compliance status

4. **Deploy to Production:**
   - Use `docker-compose.yml`
   - Configure environment variables
   - Set up monitoring and backups

5. **Integrate with Other Services:**
   - Follow patterns in INTEGRATION_GUIDE.md
   - Set up webhooks for external systems
   - Export audit logs

## Support

| Task | Resource |
|------|----------|
| API Reference | http://localhost:3016/api-docs |
| Configuration | .env.example, src/env.ts |
| Database Schema | src/db/schema.ts |
| Implementation | IMPLEMENTATION_SUMMARY.md |
| Integration | INTEGRATION_GUIDE.md |
| Issues | Check logs: docker logs quadritech-endpoints |

## Service Status

**Version:** 1.0.0  
**Status:** ✅ Production Ready  
**Port:** 3016  
**Endpoints:** 38  
**Tables:** 14  

You're all set! Start with device registration and explore the full API documentation at `/api-docs`.
