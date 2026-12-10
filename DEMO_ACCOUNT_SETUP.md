# Demo Account Setup & Configuration

**For**: Quadritech Solutions  
**Demo Email**: demo@quadritech.africa  
**Demo Password**: Quadritech.Africa2027@#*  
**Date**: December 10, 2026

---

## 1. Demo Account Overview

The demo account is a special tenant configured for public access that allows customers to test all 12 core services without signing up or providing payment information.

### Account Details
```
Email:        demo@quadritech.africa
Password:     Quadritech.Africa2027@#*
Tenant ID:    demo-tenant
Role:         Demo User
Access Level: Read-only tier with limited write operations
Session TTL:  8 hours (28,800 seconds)
Rate Limit:   1,000 requests/hour per session
Features:     100% of core functionality (minus admin controls)
```

---

## 2. Demo Tenant Seed Data

### Database Setup Script

```sql
-- Create demo tenant
INSERT INTO tenants (
    id, 
    name, 
    slug, 
    email,
    status, 
    created_at
) VALUES (
    'demo-tenant',
    'Quadritech Demo Tenant',
    'demo',
    'demo@quadritech.africa',
    'active',
    NOW()
);

-- Create demo subscription
INSERT INTO subscriptions (
    id,
    tenant_id,
    plan_name,
    status,
    billing_cycle,
    max_users,
    created_at
) VALUES (
    'demo-subscription-1',
    'demo-tenant',
    'enterprise',
    'active',
    'annual',
    999,
    NOW()
);

-- Grant all product entitlements for demo
INSERT INTO entitlements (
    id,
    tenant_id,
    product_id,
    status,
    granted_at
)
SELECT 
    CONCAT('demo-ent-', p.id),
    'demo-tenant',
    p.id,
    'active',
    NOW()
FROM products p;

-- Create demo demo account
INSERT INTO demo_accounts (
    id,
    demo_id,
    email,
    password_hash,
    status,
    created_at
) VALUES (
    'demo-account-1',
    'demo-1',
    'demo@quadritech.africa',
    '$2b$10$...', -- bcrypt hash of 'Quadritech.Africa2027@#*'
    'active',
    NOW()
);

-- Create sample demo data for each service
INSERT INTO demos (
    id,
    tenant_id,
    name,
    description,
    service_type,
    status,
    created_at
)
VALUES
    ('demo-1', 'demo-tenant', 'Identity Demo', 'Test user authentication and authorization', 'identity', 'active', NOW()),
    ('demo-2', 'demo-tenant', 'Workspace Demo', 'Test team collaboration features', 'workspace', 'active', NOW()),
    ('demo-3', 'demo-tenant', 'AI Demo', 'Test AI and ML capabilities', 'ai', 'active', NOW()),
    ('demo-4', 'demo-tenant', 'Operations Demo', 'Test business process automation', 'operations', 'active', NOW()),
    ('demo-5', 'demo-tenant', 'Security Demo', 'Test security and compliance features', 'security', 'active', NOW()),
    ('demo-6', 'demo-tenant', 'Dev Demo', 'Test developer tools and SDKs', 'dev', 'active', NOW()),
    ('demo-7', 'demo-tenant', 'Flow Demo', 'Test workflow automation', 'flow', 'active', NOW()),
    ('demo-8', 'demo-tenant', 'API Demo', 'Test API gateway features', 'api', 'active', NOW()),
    ('demo-9', 'demo-tenant', 'Cloud Demo', 'Test cloud deployment features', 'cloud', 'active', NOW()),
    ('demo-10', 'demo-tenant', 'Data Demo', 'Test data management and analytics', 'data', 'active', NOW()),
    ('demo-11', 'demo-tenant', 'Agents Demo', 'Test autonomous agent management', 'agents', 'active', NOW()),
    ('demo-12', 'demo-tenant', 'Endpoints Demo', 'Test endpoint protection', 'endpoints', 'active', NOW());
```

---

## 3. Demo Account Middleware Implementation

### File: `src/middleware/demoAuth.ts` (QCC Backend)

```typescript
import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import bcrypt from 'bcrypt';

interface DemoAuthRequest extends Request {
  demoUser?: {
    email: string;
    tenantId: string;
    sessionId: string;
    expiresAt: number;
  };
}

export const DEMO_CREDENTIALS = {
  email: 'demo@quadritech.africa',
  password: 'Quadritech.Africa2027@#*',
  tenantId: 'demo-tenant',
};

export const DEMO_SESSION_TTL = 8 * 60 * 60 * 1000; // 8 hours in milliseconds
export const DEMO_RATE_LIMIT = 1000; // requests per hour

/**
 * Hash demo password (run once during setup)
 */
export async function hashDemoPassword() {
  const hash = await bcrypt.hash(DEMO_CREDENTIALS.password, 10);
  console.log('Demo password hash:', hash);
  return hash;
}

/**
 * Middleware: Validate demo credentials
 */
export async function validateDemoCredentials(
  req: DemoAuthRequest,
  res: Response,
  next: NextFunction
) {
  try {
    const { email, password } = req.body;

    // Check credentials
    if (email !== DEMO_CREDENTIALS.email) {
      return res.status(401).json({
        error: 'Invalid demo credentials',
        code: 'INVALID_DEMO_CREDS',
      });
    }

    const passwordMatch = await bcrypt.compare(
      password,
      '$2b$10$...' // Store actual hash in env
    );

    if (!passwordMatch) {
      return res.status(401).json({
        error: 'Invalid demo credentials',
        code: 'INVALID_DEMO_CREDS',
      });
    }

    // Create demo session token
    const expiresAt = Date.now() + DEMO_SESSION_TTL;
    const token = jwt.sign(
      {
        email: DEMO_CREDENTIALS.email,
        tenantId: DEMO_CREDENTIALS.tenantId,
        scope: 'demo',
        type: 'demo-session',
        expiresAt,
      },
      process.env.JWT_SECRET!,
      {
        expiresIn: '8h',
      }
    );

    return res.json({
      token,
      expiresIn: DEMO_SESSION_TTL / 1000,
      tenantId: DEMO_CREDENTIALS.tenantId,
      email: DEMO_CREDENTIALS.email,
    });
  } catch (error) {
    next(error);
  }
}

/**
 * Middleware: Verify demo token
 */
export function verifyDemoToken(
  req: DemoAuthRequest,
  res: Response,
  next: NextFunction
) {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader?.startsWith('Bearer ')) {
      return res.status(401).json({
        error: 'No authorization token',
        code: 'NO_TOKEN',
      });
    }

    const token = authHeader.substring(7);

    // Verify token
    const decoded = jwt.verify(token, process.env.JWT_SECRET!) as any;

    if (decoded.scope !== 'demo' || decoded.type !== 'demo-session') {
      return res.status(401).json({
        error: 'Invalid token type',
        code: 'INVALID_TOKEN_TYPE',
      });
    }

    if (decoded.expiresAt < Date.now()) {
      return res.status(401).json({
        error: 'Demo session expired',
        code: 'SESSION_EXPIRED',
      });
    }

    req.demoUser = {
      email: decoded.email,
      tenantId: decoded.tenantId,
      sessionId: decoded.sessionId,
      expiresAt: decoded.expiresAt,
    };

    next();
  } catch (error) {
    res.status(401).json({
      error: 'Invalid token',
      code: 'INVALID_TOKEN',
    });
  }
}

/**
 * Middleware: Rate limit demo access
 */
const demoSessionCounts = new Map<string, { count: number; resetAt: number }>();

export function rateLimitDemo(
  req: DemoAuthRequest,
  res: Response,
  next: NextFunction
) {
  const sessionId = req.demoUser?.sessionId || req.ip || 'unknown';
  const now = Date.now();

  let session = demoSessionCounts.get(sessionId);

  if (!session || session.resetAt < now) {
    session = { count: 0, resetAt: now + 60 * 60 * 1000 }; // Reset every hour
    demoSessionCounts.set(sessionId, session);
  }

  session.count++;

  if (session.count > DEMO_RATE_LIMIT) {
    return res.status(429).json({
      error: 'Rate limit exceeded',
      code: 'RATE_LIMIT_EXCEEDED',
      retryAfter: Math.ceil((session.resetAt - now) / 1000),
    });
  }

  res.set('X-RateLimit-Limit', DEMO_RATE_LIMIT.toString());
  res.set('X-RateLimit-Remaining', (DEMO_RATE_LIMIT - session.count).toString());
  res.set('X-RateLimit-Reset', session.resetAt.toString());

  next();
}

/**
 * Middleware: Enforce demo read-only restrictions
 */
export function enforceReadOnly(
  req: DemoAuthRequest,
  res: Response,
  next: NextFunction
) {
  if (req.demoUser?.scope === 'demo') {
    // Allow: GET, HEAD, OPTIONS, POST (for read operations)
    if (!['GET', 'HEAD', 'OPTIONS', 'POST'].includes(req.method)) {
      return res.status(403).json({
        error: 'Demo account cannot perform write operations',
        code: 'DEMO_READ_ONLY',
        method: req.method,
      });
    }

    // Restrict certain POST operations
    const restrictedOperations = ['delete', 'drop', 'truncate', 'update_admin'];
    if (
      restrictedOperations.some((op) =>
        req.path.toLowerCase().includes(op)
      )
    ) {
      return res.status(403).json({
        error: 'Operation not allowed for demo account',
        code: 'DEMO_OPERATION_RESTRICTED',
        operation: req.path,
      });
    }
  }

  next();
}
```

---

## 4. Demo Login API Endpoint

### File: `src/trpc/routers/public.ts` (QCC Backend)

```typescript
import { publicProcedure } from '../init';
import { z } from 'zod';
import { validateDemoCredentials } from '../../middleware/demoAuth';

export const publicRouter = t.router({
  /**
   * Login with demo credentials
   * POST /api/demo/login
   */
  demoLogin: publicProcedure
    .input(
      z.object({
        email: z.string().email(),
        password: z.string().min(1),
      })
    )
    .mutation(async ({ input }) => {
      const { email, password } = input;

      if (
        email !== 'demo@quadritech.africa' ||
        password !== 'Quadritech.Africa2027@#*'
      ) {
        throw new Error('Invalid demo credentials');
      }

      const expiresAt = Date.now() + 8 * 60 * 60 * 1000;
      const token = jwt.sign(
        {
          email: 'demo@quadritech.africa',
          tenantId: 'demo-tenant',
          scope: 'demo',
          type: 'demo-session',
          expiresAt,
        },
        process.env.JWT_SECRET!,
        { expiresIn: '8h' }
      );

      return {
        success: true,
        token,
        expiresIn: 8 * 60 * 60,
        user: {
          email: 'demo@quadritech.africa',
          tenantId: 'demo-tenant',
          role: 'demo-user',
        },
        message: 'Demo session created. Expires in 8 hours.',
      };
    }),

  /**
   * Get demo account info
   * GET /api/demo/info
   */
  demoInfo: publicProcedure.query(async () => {
    return {
      email: 'demo@quadritech.africa',
      tenantId: 'demo-tenant',
      features: [
        'identity',
        'workspace',
        'ai',
        'operations',
        'security',
        'dev',
        'flow',
        'api',
        'cloud',
        'data',
        'agents',
        'endpoints',
      ],
      limitations: [
        'No write operations',
        'Session expires after 8 hours',
        '1000 requests/hour limit',
        'No production data access',
      ],
    };
  }),
});
```

---

## 5. Demo Frontend Login Component

### File: `Services/quadritech-qcc-admin/src/pages/demo-login.tsx`

```typescript
import { useState } from 'react';
import { useRouter } from 'next/router';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Alert, AlertDescription } from '@/components/ui/alert';

export default function DemoLogin() {
  const router = useRouter();
  const [email] = useState('demo@quadritech.africa');
  const [password, setPassword] = useState('Quadritech.Africa2027@#*');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    try {
      const response = await fetch('/api/trpc/public.demoLogin', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });

      if (!response.ok) {
        throw new Error('Login failed');
      }

      const { result } = await response.json();
      const { token } = result.data;

      // Store token
      localStorage.setItem('demo_token', token);
      localStorage.setItem('demo_session_start', new Date().toISOString());

      // Redirect to demo dashboard
      router.push('/demo/dashboard');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Login failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-blue-50 to-indigo-100">
      <div className="w-full max-w-md">
        <Card>
          <CardHeader>
            <CardTitle>Demo Account</CardTitle>
            <CardDescription>
              Test Quadritech services with pre-filled demo credentials
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleLogin} className="space-y-4">
              {error && (
                <Alert variant="destructive">
                  <AlertDescription>{error}</AlertDescription>
                </Alert>
              )}

              <div>
                <label className="text-sm font-medium">Email</label>
                <Input
                  type="email"
                  value={email}
                  disabled
                  className="mt-1"
                />
                <p className="text-xs text-gray-500 mt-1">
                  Auto-filled with demo account
                </p>
              </div>

              <div>
                <label className="text-sm font-medium">Password</label>
                <Input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="mt-1"
                />
              </div>

              <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                <h4 className="font-semibold text-sm text-blue-900 mb-2">
                  Demo Features
                </h4>
                <ul className="text-xs text-blue-800 space-y-1">
                  <li>✓ Full access to all 12 services</li>
                  <li>✓ Sandboxed data (no impact on production)</li>
                  <li>✓ 8-hour session duration</li>
                  <li>✓ Read-only operations</li>
                </ul>
              </div>

              <Button
                type="submit"
                className="w-full"
                disabled={loading}
              >
                {loading ? 'Logging in...' : 'Enter Demo'}
              </Button>

              <p className="text-xs text-gray-600 text-center">
                Want to try a specific service?{' '}
                <a href="/" className="text-blue-600 hover:underline">
                  Go to homepage
                </a>
              </p>
            </form>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
```

---

## 6. Demo Service Selector

### File: `Services/quadritech-qcc-admin/src/pages/demo/selector.tsx`

```typescript
import { useState } from 'react';
import { useRouter } from 'next/router';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';

const DEMO_SERVICES = [
  {
    id: 'quadritech-identity',
    name: 'Identity Service',
    description: 'Authentication & Authorization',
    icon: '🔐',
  },
  {
    id: 'quadritech-workspace',
    name: 'Workspace Service',
    description: 'Team & Project Management',
    icon: '👥',
  },
  {
    id: 'quadritech-ai',
    name: 'AI Service',
    description: 'Machine Learning & AI Processing',
    icon: '🤖',
  },
  {
    id: 'quadritech-operations',
    name: 'Operations Service',
    description: 'Business Processes & Workflows',
    icon: '⚙️',
  },
  {
    id: 'quadritech-security',
    name: 'Security Service',
    description: 'Compliance & Access Control',
    icon: '🛡️',
  },
  {
    id: 'quadritech-dev',
    name: 'Developer Service',
    description: 'Dev Tools & SDKs',
    icon: '👨‍💻',
  },
  {
    id: 'quadritech-flow',
    name: 'Flow Service',
    description: 'Automation & Orchestration',
    icon: '🔄',
  },
  {
    id: 'quadritech-api',
    name: 'API Service',
    description: 'API Gateway & Management',
    icon: '🔌',
  },
  {
    id: 'quadritech-cloud',
    name: 'Cloud Service',
    description: 'Infrastructure & Deployment',
    icon: '☁️',
  },
  {
    id: 'quadritech-data',
    name: 'Data Service',
    description: 'Data Management & Analytics',
    icon: '📊',
  },
  {
    id: 'quadritech-agents',
    name: 'Agents Service',
    description: 'Autonomous Agent Management',
    icon: '🦾',
  },
  {
    id: 'quadritech-endpoints',
    name: 'Endpoints Service',
    description: 'Endpoint Protection',
    icon: '🔒',
  },
];

export default function DemoSelector() {
  const router = useRouter();
  const [selectedService, setSelectedService] = useState<string | null>(null);

  const handleSelectService = (serviceId: string) => {
    // Redirect to service demo
    window.location.href = `/admin/demos/${serviceId}`;
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 p-8">
      <div className="max-w-6xl mx-auto">
        <div className="mb-12">
          <h1 className="text-4xl font-bold text-gray-900 mb-2">
            Demo Services
          </h1>
          <p className="text-lg text-gray-600">
            Select a service to explore its capabilities with demo data
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {DEMO_SERVICES.map((service) => (
            <Card
              key={service.id}
              className="hover:shadow-lg transition-shadow cursor-pointer"
              onClick={() => handleSelectService(service.id)}
            >
              <CardHeader>
                <div className="flex items-start justify-between">
                  <div>
                    <CardTitle className="text-lg">{service.name}</CardTitle>
                    <CardDescription>{service.description}</CardDescription>
                  </div>
                  <span className="text-3xl">{service.icon}</span>
                </div>
              </CardHeader>
              <CardContent>
                <Button className="w-full">
                  Try Demo
                </Button>
              </CardContent>
            </Card>
          ))}
        </div>

        <div className="mt-12 bg-white rounded-lg shadow p-8">
          <h2 className="text-xl font-bold mb-4">About Demo Access</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <h3 className="font-semibold mb-2">What You Can Do</h3>
              <ul className="space-y-2 text-sm text-gray-600">
                <li>✓ Explore all service features</li>
                <li>✓ Test workflows and automation</li>
                <li>✓ View sample data and reports</li>
                <li>✓ Create test resources</li>
              </ul>
            </div>
            <div>
              <h3 className="font-semibold mb-2">Limitations</h3>
              <ul className="space-y-2 text-sm text-gray-600">
                <li>✗ No production data access</li>
                <li>✗ Read-only by default</li>
                <li>✗ Limited to 8-hour sessions</li>
                <li>✗ 1,000 requests/hour limit</li>
              </ul>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
```

---

## 7. Demo Session Management

### Environment Variables

```bash
# .env.production

# Demo Account Configuration
DEMO_USERNAME=demo@quadritech.africa
DEMO_PASSWORD=Quadritech.Africa2027@#*
DEMO_TENANT_ID=demo-tenant
DEMO_SESSION_TTL=28800 # 8 hours in seconds
DEMO_RATE_LIMIT=1000 # Requests per hour

# Demo Data
DEMO_DATABASE_URL=mysql://demo_user:demo_pass@db:3306/demo_data
DEMO_DATA_RETENTION=7 # Days to keep demo session data

# Features
DEMO_ALLOW_WRITE_OPERATIONS=false
DEMO_SANDBOX_ENABLED=true
DEMO_AUTO_CLEANUP=true
```

---

## 8. Demo Data Seeding

### Script: `scripts/seed-demo-data.ts`

```typescript
import { db } from '../src/db/client';
import { tenants, subscriptions, entitlements, demos, products } from '../src/db/schema';

async function seedDemoData() {
  console.log('Seeding demo data...');

  try {
    // 1. Create demo tenant
    await db.insert(tenants).values({
      id: 'demo-tenant',
      name: 'Quadritech Demo Tenant',
      slug: 'demo',
      email: 'demo@quadritech.africa',
      status: 'active',
      createdAt: new Date(),
    });

    console.log('✓ Demo tenant created');

    // 2. Create demo subscription
    await db.insert(subscriptions).values({
      id: 'demo-subscription-1',
      tenantId: 'demo-tenant',
      planName: 'enterprise',
      status: 'active',
      billingCycle: 'annual',
      maxUsers: 999,
      createdAt: new Date(),
    });

    console.log('✓ Demo subscription created');

    // 3. Grant entitlements to all products
    const allProducts = await db.select().from(products);
    for (const product of allProducts) {
      await db.insert(entitlements).values({
        id: `demo-ent-${product.id}`,
        tenantId: 'demo-tenant',
        productId: product.id,
        status: 'active',
        grantedAt: new Date(),
      });
    }

    console.log(`✓ Granted entitlements to ${allProducts.length} products`);

    // 4. Create demo demos
    const demoServices = [
      'identity',
      'workspace',
      'ai',
      'operations',
      'security',
      'dev',
      'flow',
      'api',
      'cloud',
      'data',
      'agents',
      'endpoints',
    ];

    for (let i = 0; i < demoServices.length; i++) {
      await db.insert(demos).values({
        id: `demo-${i + 1}`,
        tenantId: 'demo-tenant',
        name: `${demoServices[i]} Demo`,
        description: `Demo environment for ${demoServices[i]} service`,
        serviceType: demoServices[i],
        status: 'active',
        createdAt: new Date(),
      });
    }

    console.log('✓ Created 12 service demos');

    console.log('\n✅ Demo data seeding completed successfully');
  } catch (error) {
    console.error('❌ Error seeding demo data:', error);
    throw error;
  }
}

seedDemoData().catch(console.error);
```

---

## 9. Running Demo Setup

```bash
# 1. Build the project
npm run build

# 2. Run database migrations
npm run db:migrate

# 3. Seed demo data
npm run seed:demo

# 4. Verify demo account
curl -X POST http://localhost:3000/api/trpc/public.demoLogin \
  -H "Content-Type: application/json" \
  -d '{
    "email": "demo@quadritech.africa",
    "password": "Quadritech.Africa2027@#*"
  }'

# 5. Start services
npm run start
```

---

## 10. Demo Access Flow Diagram

```
┌─────────────────────────────────────────────────────────┐
│          Customer visits www.quadritech.africa          │
└──────────────────────┬──────────────────────────────────┘
                       │
                       ▼
        ┌──────────────────────────────┐
        │   Click "Try Service Demo"   │
        └──────────────┬───────────────┘
                       │
                       ▼
        ┌──────────────────────────────┐
        │  Redirect to /admin/demos    │
        │  (Demo Account Selector)     │
        └──────────────┬───────────────┘
                       │
                       ▼
        ┌──────────────────────────────┐
        │   Select Service to Test     │
        │   (12 Core Services)         │
        └──────────────┬───────────────┘
                       │
                       ▼
        ┌──────────────────────────────┐
        │  Nginx Rate Limiting         │
        │  (Demo Zone: 10 req/sec)     │
        └──────────────┬───────────────┘
                       │
                       ▼
        ┌──────────────────────────────┐
        │  Demo Auth Endpoint          │
        │  Validate demo@quadritech..  │
        └──────────────┬───────────────┘
                       │
                       ▼
        ┌──────────────────────────────┐
        │  Create JWT Token            │
        │  Expires: 8 hours            │
        │  Rate Limit: 1000 req/hr     │
        └──────────────┬───────────────┘
                       │
                       ▼
        ┌──────────────────────────────┐
        │  Route to Service Demo       │
        │  /admin/demos/<service>      │
        │  (Tenant: demo-tenant)       │
        └──────────────┬───────────────┘
                       │
                       ▼
        ┌──────────────────────────────┐
        │  Service Instance            │
        │  Sandbox Mode Enabled        │
        │  Read-Only Access            │
        │  Demo Data Only              │
        └──────────────┬───────────────┘
                       │
                       ▼
        ┌──────────────────────────────┐
        │  Customer Tests Service      │
        │  Explores Features           │
        │  Tests Workflows             │
        └──────────────┬───────────────┘
                       │
                       ▼
        ┌──────────────────────────────┐
        │  Session Expires (8 hours)   │
        │  OR Manual Logout            │
        └──────────────┬───────────────┘
                       │
                       ▼
        ┌──────────────────────────────┐
        │  Redirect to Sign Up / Sales │
        │  "Ready to get started?"     │
        └──────────────────────────────┘
```

---

## 11. Troubleshooting Demo Access

### Issue: Demo login fails

**Solution:**
```bash
# 1. Check demo account exists
mysql -u root -p quadritech_prod \
  "SELECT * FROM demo_accounts WHERE email='demo@quadritech.africa';"

# 2. Verify password hash
# (Should match bcrypt hash of 'Quadritech.Africa2027@#*')

# 3. Check environment variables
echo $DEMO_USERNAME
echo $DEMO_PASSWORD

# 4. Restart service
docker-compose restart qcc_admin
```

### Issue: Rate limit exceeded

**Solution:**
```bash
# Check demo session count
redis-cli GET "demo-session-count-<session-id>"

# Reset rate limiter (if needed)
redis-cli FLUSHDB  # WARNING: Clears ALL Redis data

# Or restart Redis
docker-compose restart redis
```

### Issue: Demo data not visible

**Solution:**
```bash
# 1. Verify demo tenant ID in JWT
# Check token at jwt.io

# 2. Run demo data seed
npm run seed:demo

# 3. Check database
mysql -u root -p quadritech_prod \
  "SELECT * FROM tenants WHERE id='demo-tenant';"
```

---

## 12. Monitoring Demo Usage

### Key Metrics to Track

```bash
# 1. Demo login attempts
curl https://quadritech.africa/api/metrics/demo-logins

# 2. Active demo sessions
curl https://quadritech.africa/api/metrics/demo-sessions

# 3. Rate limit hits
curl https://quadritech.africa/api/metrics/demo-rate-limits

# 4. Service popularity by demo usage
curl https://quadritech.africa/api/metrics/demo-service-popularity
```

### Prometheus Metrics

```
demo_login_total{status="success|failure"}
demo_sessions_active{service="quadritech-*"}
demo_requests_total{service="quadritech-*"}
demo_ratelimit_hits_total{session_id="*"}
demo_session_duration_seconds
```

---

**Document Version**: 1.0  
**Last Modified**: December 10, 2026  
**Status**: Ready for Implementation
