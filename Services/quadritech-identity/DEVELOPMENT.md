# Development Guide - Quadritech Identity

## Quick Start

### Local Development with Docker

```bash
cd Services/quadritech-identity
docker-compose up
```

This starts:
- MySQL database on port 3306
- Identity service on port 3001
- Adminer (MySQL GUI) on port 8080

Access:
- **API**: http://localhost:3001
- **Admin DB**: http://localhost:8080 (server: mysql, user: identity_user, password: identity_password)

### Manual Development Setup

1. Install dependencies:

```bash
npm install
```

2. Create `.env` file:

```bash
cp .env.example .env
```

3. Update `.env` with your database connection:

```
DATABASE_URL=mysql://identity_user:identity_password@localhost:3306/quadritech_identity
```

4. Set up database:

```bash
npm run db:push
npm run db:seed
```

5. Start development server:

```bash
npm run dev
```

## Project Structure

```
src/
├── db/
│   ├── client.ts           # Database connection
│   ├── schema.ts           # Database schema (users, roles, tokens, etc.)
│   ├── drizzle.config.ts   # Drizzle ORM configuration
│   ├── migrations/         # Auto-generated migrations
│   └── seed.ts             # Demo data seeding
├── routes/
│   ├── oidc.ts             # OIDC/OAuth2 endpoints
│   └── api.ts              # REST API endpoints
├── services/
│   ├── auth.ts             # Authentication logic
│   ├── user.ts             # User management
│   ├── token.ts            # JWT token handling
│   └── mfa.ts              # Multi-factor authentication
├── crypto.ts               # Encryption and hashing utilities
├── env.ts                  # Environment configuration
└── server.ts               # Express application
```

## API Documentation

### OIDC Endpoints

```
GET  /.well-known/openid-configuration    # Discovery
GET  /oidc/authorize                      # Authorization endpoint
POST /oidc/token                          # Token endpoint
GET  /oidc/userinfo                       # User info endpoint
GET  /oidc/logout                         # Logout endpoint
POST /oidc/revoke                         # Token revocation
GET  /oidc/jwks                           # JSON Web Key Set
```

### REST API

```
POST /api/auth/login                      # Login
POST /api/auth/logout                     # Logout
POST /api/auth/password-change            # Change password
POST /api/auth/password-reset/request     # Request password reset
POST /api/auth/password-reset/verify      # Reset password

GET  /api/users/me                        # Get current user
PUT  /api/users/me                        # Update profile
GET  /api/users                           # List users (admin)
POST /api/users                           # Create user (admin)
GET  /api/users/search                    # Search users

GET  /api/mfa/devices                     # List MFA devices
POST /api/mfa/totp/register               # Register TOTP
POST /api/mfa/totp/verify                 # Verify TOTP
DELETE /api/mfa/devices/:deviceId         # Remove MFA device

GET  /api-docs                            # OpenAPI documentation
GET  /health                              # Health check
```

## Database Migrations

### Create a new migration

```bash
npm run db:push
```

This generates migration files in `src/db/migrations/`.

### View migration history

```bash
ls -la src/db/migrations/
```

### Seed demo data

```bash
npm run db:seed
```

Alternatively:

```bash
npx tsx src/db/seed.ts
```

## Testing

### Manual Testing

1. **Login**:

```bash
curl -X POST http://localhost:3001/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"username":"admin","password":"admin123"}'
```

2. **Get Current User**:

```bash
curl http://localhost:3001/api/users/me \
  -H "Cookie: session_id=<session_id>"
```

3. **Register TOTP MFA**:

```bash
curl -X POST http://localhost:3001/api/mfa/totp/register \
  -H "Cookie: session_id=<session_id>" \
  -H "Content-Type: application/json" \
  -d '{"nickname":"My Phone"}'
```

### Integration Test (OAuth Flow)

```bash
# 1. Start authorization flow
# Browser: http://localhost:3001/oidc/authorize?client_id=qcc-client&redirect_uri=http://localhost:3000/callback&response_type=code&scope=openid profile email

# 2. After login and authorization, exchange code for tokens
curl -X POST http://localhost:3001/oidc/token \
  -H "Content-Type: application/x-www-form-urlencoded" \
  -d "grant_type=authorization_code&code=<code>&client_id=qcc-client&client_secret=qcc-secret-change-in-production&redirect_uri=http://localhost:3000/callback"

# 3. Use access token to get user info
curl http://localhost:3001/oidc/userinfo \
  -H "Authorization: Bearer <access_token>"
```

## Configuration

### Environment Variables

See `.env.example` for all available options.

Key variables:

```
NODE_ENV=development|production
DATABASE_URL=mysql://...
JWT_SECRET=your-secret
MASTER_ENCRYPTION_KEY=hex-string-64-chars
IDENTITY_ISSUER=https://identity.quadritech.dev
```

### Security Settings

#### Password Policy

Located in `identitySettings` table:

```sql
INSERT INTO identity_settings (key, value, valueType, description)
VALUES ('password_min_length', '8', 'number', 'Minimum password length');

INSERT INTO identity_settings (key, value, valueType, description)
VALUES ('password_max_age_days', '90', 'number', 'Force password change after N days');
```

#### Account Lockout

Currently hardcoded to 5 failed attempts = 15-minute lockout. To adjust:

```typescript
// src/services/auth.ts
const LOCKOUT_THRESHOLD = 5;
const LOCKOUT_DURATION = 15 * 60 * 1000; // 15 minutes
```

#### Session Timeouts

```typescript
// src/services/auth.ts
const SESSION_IDLE_TIMEOUT = 30 * 60 * 1000; // 30 minutes
const SESSION_ABSOLUTE_TIMEOUT = 24 * 60 * 60 * 1000; // 24 hours
```

## Extending the Service

### Add a New Role

```typescript
import { getDb } from "@/db/client";
import { roles } from "@/db/schema";

const db = getDb();
await db.insert(roles).values({
  name: "viewer",
  description: "Read-only access",
  permissions: ["identity:profile:read", "audit:read"],
  isSystemRole: false,
});
```

### Add a New Permission

Permissions follow the pattern: `service:resource:action`

Examples:
- `identity:user:read` - Read user data
- `identity:user:write` - Modify user data
- `audit:log:export` - Export audit logs
- `mfa:device:manage` - Manage MFA devices

### Register a New OAuth Client

```typescript
import { getDb } from "@/db/client";
import { oauthClients } from "@/db/schema";
import bcrypt from "bcryptjs";

const db = getDb();
const clientSecret = await bcrypt.hash("secret", 12);

await db.insert(oauthClients).values({
  id: "my-app",
  clientName: "My Application",
  clientSecret,
  redirectUris: ["http://localhost:3000/callback"],
  allowedScopes: ["openid", "profile", "email"],
  clientType: "confidential",
  grantTypes: ["authorization_code", "refresh_token"],
  responseTypes: ["code"],
});
```

### Add Custom User Metadata

Metadata is stored as JSON in the `metadata` column:

```typescript
import { updateUser } from "@/services/user";

await updateUser(userId, {
  metadata: {
    department: "Engineering",
    manager: "John Doe",
    office: "San Francisco",
  },
});
```

## Debugging

### Enable Debug Logging

```bash
DEBUG=quadritech:* npm run dev
```

### Database Query Debugging

Add query logging to Drizzle ORM:

```typescript
// src/db/client.ts
import { drizzle } from "drizzle-orm/mysql2";
import * as schema from "./schema";

export function getDb() {
  if (!_db) {
    _db = drizzle(url, { schema, logger: true });
  }
  return _db;
}
```

### View Audit Logs

```sql
SELECT * FROM audit_log
ORDER BY createdAt DESC
LIMIT 10;
```

Filter by event:

```sql
SELECT * FROM audit_log
WHERE eventType = "user.created"
ORDER BY createdAt DESC;
```

Filter by actor:

```sql
SELECT al.*, u.username
FROM audit_log al
JOIN identity_users u ON al.actorId = u.id
WHERE al.actorId = 1
ORDER BY al.createdAt DESC;
```

### Monitor Sessions

```sql
SELECT * FROM sessions
WHERE isActive = true
ORDER BY updatedAt DESC;
```

Invalidate expired sessions:

```sql
UPDATE sessions
SET isActive = false
WHERE expiresAt < NOW();
```

## Performance Optimization

### Database Indexes

Existing indexes:

```
identity_users: username, email, status
mfa_devices: userId
user_roles: userId, roleId (unique)
sessions: userId, expiresAt
tokens: userId, clientId, expiresAt, revokedAt
audit_log: actorId, eventType, resourceType, createdAt, correlationId
```

For high-volume deployments, consider:

```sql
-- Audit log partitioning by month
CREATE TABLE audit_log_2024_01 PARTITION OF audit_log
FOR VALUES FROM ('2024-01-01') TO ('2024-02-01');
```

### Token Cleanup

Implement a background job to clean up expired tokens:

```typescript
// Run daily
setInterval(async () => {
  const db = getDb();
  await db.delete(tokens)
    .where(and(
      eq(tokens.expiresAt, sql`< NOW()`),
      isNull(tokens.revokedAt)
    ));
}, 24 * 60 * 60 * 1000);
```

## Deployment

### Build Docker Image

```bash
docker build -t quadritech/identity:latest .
docker push quadritech/identity:latest
```

### Deploy to Kubernetes

```bash
kubectl apply -f k8s/deployment.yaml
```

### Environment Variables for Production

```bash
export NODE_ENV=production
export DATABASE_URL="mysql://user:password@rds.amazonaws.com:3306/db"
export JWT_SECRET="$(openssl rand -hex 32)"
export MASTER_ENCRYPTION_KEY="$(openssl rand -hex 32)"
export SESSION_SECRET="$(openssl rand -hex 32)"
export IDENTITY_ISSUER="https://identity.quadritech.dev"
export FRONTEND_URL="https://app.quadritech.dev"
```

## Troubleshooting

### "MASTER_ENCRYPTION_KEY must be 64 hex characters"

The key must be exactly 64 hex characters (256 bits):

```bash
# Generate a valid key
openssl rand -hex 32
```

### "Database connection failed"

Check DATABASE_URL:

```bash
# Test connection
mysql -u user -p -h host -e "SELECT 1;"
```

### TOTP codes not working

Ensure system clock is synchronized:

```bash
# Linux
timedatectl status
```

### Session not persisting

Check cookie settings in `src/routes/api.ts`. Ensure:
- Secure flag matches your environment
- SameSite policy allows your frontend domain
- httpOnly is true

## Contributing

1. Create a feature branch
2. Make changes
3. Run tests
4. Submit PR with description

## Support

For issues, contact platform@quadritech.dev
