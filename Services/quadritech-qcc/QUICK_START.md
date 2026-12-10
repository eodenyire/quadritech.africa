# QCC Quick Start Guide

Get QCC running in 5 minutes.

## 1. Install

```bash
cd Services/quadritech-qcc
npm install
```

## 2. Configure

Create `.env`:

```env
PORT=3000
NODE_ENV=development

DB_HOST=localhost
DB_PORT=3306
DB_USER=root
DB_PASSWORD=password
DB_NAME=quadritech_qcc

JWT_SECRET=your-secret-min-32-chars-long-here
ALLOWED_ORIGINS=http://localhost:5173,http://localhost:3000

QI_SERVICE_URL=http://localhost:3001
```

## 3. Database

```bash
# Create MySQL database
mysql -u root -p -e "CREATE DATABASE quadritech_qcc;"

# Apply schema
npm run db:push
```

## 4. Run

```bash
npm run dev
```

Server at `http://localhost:3000`

## 5. Test

**Health check** (no auth needed):
```bash
curl http://localhost:3000/health
```

**With authentication** (need JWT from QI):
```bash
# Set your JWT from QI service
export JWT="eyJ0eXAi..."

# Test endpoint
curl http://localhost:3000/trpc/status \
  -H "Authorization: Bearer $JWT"
```

**Create a tenant**:
```bash
curl -X POST http://localhost:3000/trpc/tenant.create \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $JWT" \
  -d '{
    "json": {
      "name": "My Company",
      "slug": "my-company",
      "subscription_tier": "professional"
    }
  }'
```

## Common Commands

```bash
npm run dev              # Dev server with hot reload
npm run build            # Build for production
npm run type-check       # TypeScript check
npm run db:push          # Apply migrations
npm run db:migrate       # Create migration files
npm run db:studio        # Open Drizzle Studio
```

## API Routers

- `/trpc/tenant.*` - Manage tenants
- `/trpc/subscription.*` - Manage subscriptions
- `/trpc/product.*` - Product registry
- `/trpc/audit.*` - Audit logs

## Project Structure

```
src/
├── server.ts            # Express entry point
├── trpc/                # tRPC procedures & routers
├── middleware/          # Express middleware
├── db/                  # Database (Drizzle)
├── services/            # Business logic
└── utils/               # Helpers (auth, errors)
```

## Troubleshooting

**Database error?**
```bash
# Check MySQL is running
mysql -u root -p -e "SELECT 1;"
```

**Token error?**
```bash
# Ensure QI service is running
curl http://localhost:3001/health
```

**Port already in use?**
```bash
# Change port
PORT=3001 npm run dev
```

## Documentation

- `DEPLOYMENT_GUIDE.md` - Full deployment guide
- `BUILD_STATUS.md` - What's built, what's next

## Need Help?

Check the comprehensive testing docs in the root directory:
- `COMPREHENSIVE_TEST_PLAN.md` - Full test suite
- `PHASE_2_QI_TEST_SUITE.md` - QI integration tests
- `ENDPOINT_VERIFICATION_MASTER.md` - All endpoints

---

**Ready to code?** Start with Phase 3: Content/CMS Router 🚀
