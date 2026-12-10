# Quadritech Command Center - Phase 1 Detailed Design

**Date**: December 10, 2026  
**Status**: Design Phase 1  
**Author**: Engineering Team

---

## 1. SYSTEM ARCHITECTURE (PHASE 1)

### 1.1 Component Diagram

```
┌─────────────────────────────────────────────────────────────────────┐
│                     www.quadritech.africa                           │
│                      (Public Website)                               │
│                                                                      │
│  ┌────────────────────┐  ┌────────────────────────────────────┐   │
│  │ Homepage           │  │ Login Button (Staff/Admin)         │   │
│  │ Products Page      │  │ → Redirect to /admin/login         │   │
│  │ Pricing            │  └────────────────────────────────────┘   │
│  │ Resources          │                                            │
│  └────────────────────┘                                            │
└─────────────────────────────────────────────────────────────────────┘
                                  │
                                  ▼
┌─────────────────────────────────────────────────────────────────────┐
│          quadritech.africa/admin (QCC Frontend)                      │
│           (Next.js, TypeScript, React, Tailwind)                   │
│                                                                      │
│  ┌────────────────────────────────────────────────────────────┐   │
│  │ /admin/login                                               │   │
│  │ ┌──────────────────────────────────────────────────────┐  │   │
│  │ │ Login Form                                           │  │   │
│  │ │ Email: [            ]                               │  │   │
│  │ │ Password: [            ]                            │  │   │
│  │ │ [Sign In]                                           │  │   │
│  │ │ Demo Credentials shown                              │  │   │
│  │ └──────────────────────────────────────────────────────┘  │   │
│  └────────────────────────────────────────────────────────────┘   │
│                                                                      │
│  ┌────────────────────────────────────────────────────────────┐   │
│  │ /admin/dashboard (Protected)                              │   │
│  │ ┌──────────────────────────────────────────────────────┐  │   │
│  │ │ Admin Home                                           │  │   │
│  │ │ Welcome, [Name]                                      │  │   │
│  │ │ Role: [Role]                                         │  │   │
│  │ │                                                      │  │   │
│  │ │ Quick Stats / Alerts                                │  │   │
│  │ │ [Stats Cards]                                        │  │   │
│  │ │                                                      │  │   │
│  │ │ [🚀 Launch Products]  [⚙️ Settings]  [📊 Health]   │  │   │
│  │ └──────────────────────────────────────────────────────┘  │   │
│  └────────────────────────────────────────────────────────────┘   │
│                                                                      │
│  ┌────────────────────────────────────────────────────────────┐   │
│  │ /admin/products (Product Launcher - Protected)            │   │
│  │ ┌──────────────────────────────────────────────────────┐  │   │
│  │ │ 12 Product Cards                                     │  │   │
│  │ │ ┌──────────┐ ┌──────────┐ ┌──────────┐             │  │   │
│  │ │ │ Identity │ │Workspace │ │   AI     │ ...         │  │   │
│  │ │ │[Launch]  │ │[Launch]  │ │[Launch]  │             │  │   │
│  │ │ └──────────┘ └──────────┘ └──────────┘             │  │   │
│  │ └──────────────────────────────────────────────────────┘  │   │
│  └────────────────────────────────────────────────────────────┘   │
│                                                                      │
│  ┌────────────────────────────────────────────────────────────┐   │
│  │ /admin/settings (Protected - Admin Only)                   │   │
│  │ ┌──────────────────────────────────────────────────────┐  │   │
│  │ │ Corporate Settings                                   │  │   │
│  │ │ Branding, Contact Info, Feature Flags               │  │   │
│  │ └──────────────────────────────────────────────────────┘  │   │
│  └────────────────────────────────────────────────────────────┘   │
│                                                                      │
│  TRPCClient (httpBatchLink to backend)                             │
│  Auth Context (token storage, useAuth hook)                        │
└─────────────────────────────────────────────────────────────────────┘
                                  │
                                  ▼
┌─────────────────────────────────────────────────────────────────────┐
│        quadritech.africa/admin (QCC Backend - Port 3000)            │
│           (Express, TypeScript, tRPC, MySQL)                       │
│                                                                      │
│  Express App                                                        │
│  ├── CORS Middleware                                               │
│  ├── Auth Middleware (JWT validation)                              │
│  ├── Error Handling Middleware                                     │
│  ├── Logging Middleware                                            │
│  │                                                                  │
│  ├── tRPC Router                                                   │
│  │   ├── auth.login (POST)                                         │
│  │   │   ├── Validate email format                                │
│  │   │   ├── Look up demo account                                 │
│  │   │   ├── Validate password (bcrypt)                           │
│  │   │   ├── Generate JWT                                         │
│  │   │   ├── Log audit event                                      │
│  │   │   └── Return token + user                                  │
│  │   │                                                             │
│  │   ├── auth.me (GET)                                            │
│  │   │   ├── Validate JWT from context                            │
│  │   │   └── Return current user profile                          │
│  │   │                                                             │
│  │   ├── auth.logout (POST)                                       │
│  │   │   ├── Invalidate token (if server-side tracking)          │
│  │   │   ├── Log audit event                                      │
│  │   │   └── Return success                                       │
│  │   │                                                             │
│  │   ├── products.list (GET)                                      │
│  │   │   ├── Filter by user permissions                           │
│  │   │   └── Return 12 products                                   │
│  │   │                                                             │
│  │   ├── products.launch (POST)                                   │
│  │   │   ├── Validate access to product                           │
│  │   │   ├── Generate SSO token                                   │
│  │   │   ├── Log audit event                                      │
│  │   │   └── Return redirect URL or token                         │
│  │   │                                                             │
│  │   ├── audit.list (GET)                                         │
│  │   │   ├── Require auditor role                                 │
│  │   │   ├── Filter by actor, action, date                        │
│  │   │   └── Return audit records                                 │
│  │   │                                                             │
│  │   └── health (GET - unauthenticated)                           │
│  │       └── Return service status                                │
│  │                                                                  │
│  ├── REST Endpoints (for fallback)                                 │
│  │   ├── POST /api/auth/login                                     │
│  │   ├── GET /api/auth/me                                         │
│  │   ├── POST /api/auth/logout                                    │
│  │   └── GET /health                                              │
│  │                                                                  │
│  Services Layer                                                     │
│  ├── AuthService                                                   │
│  │   ├── validateCredentials()                                    │
│  │   ├── generateJWT()                                            │
│  │   ├── validateJWT()                                            │
│  │   └── getDemoAccounts()                                        │
│  │                                                                  │
│  ├── AuditService                                                  │
│  │   ├── logEvent()                                               │
│  │   ├── getEvents()                                              │
│  │   └── export()                                                 │
│  │                                                                  │
│  ├── ProductService                                                │
│  │   ├── getProducts()                                            │
│  │   ├── filterByPermission()                                     │
│  │   └── getProductsByRole()                                      │
│  │                                                                  │
│  └── PermissionService                                             │
│      ├── hasPermission()                                          │
│      ├── getUserRole()                                            │
│      └── canLaunchProduct()                                       │
│                                                                      │
│  Database Layer (MySQL via Drizzle ORM)                            │
│  ├── qcc_users table                                               │
│  ├── qcc_sessions table                                            │
│  ├── qcc_audit_logs table                                          │
│  └── qcc_products table (product metadata for launcher)            │
│                                                                      │
│  Utils                                                              │
│  ├── jwt.ts (token generation/validation)                          │
│  ├── bcrypt.ts (password hashing)                                  │
│  ├── errors.ts (error classes)                                     │
│  └── logger.ts (structured logging)                                │
└─────────────────────────────────────────────────────────────────────┘
                                  │
                                  ▼
┌─────────────────────────────────────────────────────────────────────┐
│                    MySQL Database                                   │
│                                                                      │
│  qcc_users                                                          │
│  ├── id (uuid)                                                      │
│  ├── email (unique)                                                 │
│  ├── password_hash                                                  │
│  ├── first_name, last_name                                          │
│  ├── role                                                           │
│  ├── permissions (JSON array)                                       │
│  ├── last_login                                                     │
│  └── created_at, updated_at                                        │
│                                                                      │
│  qcc_sessions (optional, for server-side tracking)                 │
│  ├── id                                                             │
│  ├── user_id (FK)                                                   │
│  ├── token_hash                                                     │
│  ├── expires_at                                                     │
│  └── created_at                                                     │
│                                                                      │
│  qcc_audit_logs (append-only)                                       │
│  ├── id                                                             │
│  ├── actor_id (FK)                                                  │
│  ├── action (login, launch_product, etc.)                           │
│  ├── resource_type, resource_id                                     │
│  ├── before_state, after_state (JSON)                               │
│  ├── status (success/failure)                                       │
│  ├── correlation_id                                                 │
│  └── timestamp                                                      │
│                                                                      │
│  qcc_products (product metadata for launcher)                       │
│  ├── id                                                             │
│  ├── code (quadritech-identity, etc.)                               │
│  ├── name                                                           │
│  ├── description                                                    │
│  ├── icon_url                                                       │
│  ├── status (available, preview, coming_soon)                       │
│  ├── owner_id                                                       │
│  ├── health_status (from product API)                               │
│  └── metadata (JSON)                                                │
└─────────────────────────────────────────────────────────────────────┘
```

### 1.2 Data Flow: User Login

```
1. User visits www.quadritech.africa
   
2. User clicks "Login" button
   → Redirects to /admin/login
   
3. QCC Frontend (Next.js):
   a. Renders LoginForm component
   b. User enters email & password
   c. User clicks "Sign In"
   d. Frontend validates email format (client-side)
   
4. QCC Frontend calls tRPC:
   POST /trpc/auth.login
   {
     email: "odenyire@quadritech.africa",
     password: "Quadritech.Africa2027@#*"
   }
   
5. QCC Backend (Express + tRPC):
   a. Receives login request
   b. AuthService.validateCredentials()
      - Look up email in demo accounts
      - Validate password with bcrypt
      - If invalid → return 401 error
   c. If valid:
      - Generate JWT token (exp: 8 hours)
      - Create user session (optional)
      - AuditService.logEvent('login', email)
      - Return { token, user, expiresIn }
   
6. QCC Frontend:
   a. Receives token
   b. Stores token in:
      - localStorage (for persistence)
      - React Context (for immediate use)
   c. Sets Authorization header:
      "Authorization: Bearer {token}"
   d. Redirects to /admin/dashboard
   
7. QCC Frontend (/admin/dashboard):
   a. Auth middleware validates token
   b. If valid: render dashboard
   c. If invalid: redirect to /login
   
8. Auth Context provides useAuth hook:
   {
     user: { id, email, firstName, role, permissions },
     isAuthenticated: true,
     token: "...",
     logout: fn
   }
   
9. Dashboard accesses user via:
   const { user } = useAuth();
   
10. Product Launcher filters products:
    products.filter(p => user.permissions.includes(p.id))
    
11. User clicks "Launch Identity Service":
    a. Frontend calls products.launch('quadritech-identity')
    b. Backend returns redirect URL or SSO token
    c. Frontend redirects to product (or performs SSO handoff)
    
12. User logs out:
    a. Frontend clicks "Logout"
    b. Frontend calls auth.logout()
    c. Backend invalidates session
    d. Frontend clears localStorage + Context
    e. Redirects to /login
```

---

## 2. DATABASE SCHEMA (PHASE 1)

### 2.1 qcc_users Table

```sql
CREATE TABLE qcc_users (
  id VARCHAR(36) PRIMARY KEY,
  email VARCHAR(255) UNIQUE NOT NULL,
  password_hash VARCHAR(255) NOT NULL,
  first_name VARCHAR(100),
  last_name VARCHAR(100),
  role VARCHAR(50) NOT NULL,
  permissions JSON,
  status VARCHAR(20) DEFAULT 'active',
  last_login TIMESTAMP NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_email (email),
  INDEX idx_role (role)
);
```

**Demo Data** (Hardcoded in memory, optionally seeded to DB):

```typescript
{
  id: "usr-001",
  email: "odenyire@quadritech.africa",
  password_hash: "$2b$10$...", // bcrypt hash of "Quadritech.Africa2027@#*"
  first_name: "Emmanuel",
  last_name: "Odenyire",
  role: "Platform Administrator",
  permissions: ["admin", "all_products", "settings.write", "audit.read"],
  status: "active",
  created_at: "2026-01-01T00:00:00Z"
}

{
  id: "usr-002",
  email: "savanna@quadritech.africa",
  password_hash: "$2b$10$...", // bcrypt hash of "Quadritech.Africa2027@#*"
  first_name: "Savanna",
  last_name: "Manager",
  role: "Product Manager",
  permissions: ["cms.write", "registry.read", "products.read.cms", "audit.read"],
  status: "active",
  created_at: "2026-01-01T00:00:00Z"
}
```

### 2.2 qcc_sessions Table (Optional)

```sql
CREATE TABLE qcc_sessions (
  id VARCHAR(36) PRIMARY KEY,
  user_id VARCHAR(36) NOT NULL,
  token_hash VARCHAR(255),
  ip_address VARCHAR(45),
  user_agent VARCHAR(500),
  expires_at TIMESTAMP NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES qcc_users(id) ON DELETE CASCADE,
  INDEX idx_user_id (user_id),
  INDEX idx_expires_at (expires_at)
);
```

**Usage**: Track active sessions server-side for logout, session revocation, concurrent session limiting.

### 2.3 qcc_audit_logs Table (Append-Only)

```sql
CREATE TABLE qcc_audit_logs (
  id VARCHAR(36) PRIMARY KEY,
  actor_id VARCHAR(36),
  action VARCHAR(100) NOT NULL,
  resource_type VARCHAR(50),
  resource_id VARCHAR(100),
  before_state JSON,
  after_state JSON,
  status VARCHAR(20) DEFAULT 'success',
  error_message TEXT,
  correlation_id VARCHAR(100),
  ip_address VARCHAR(45),
  user_agent VARCHAR(500),
  timestamp TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (actor_id) REFERENCES qcc_users(id),
  INDEX idx_actor_id (actor_id),
  INDEX idx_action (action),
  INDEX idx_timestamp (timestamp),
  INDEX idx_correlation_id (correlation_id)
);
```

**Audit Actions**:
- `login` - User logged in
- `logout` - User logged out
- `product_launch` - User launched a product
- `settings_update` - Settings changed
- `permission_grant` - Permission granted
- `permission_revoke` - Permission revoked

### 2.4 qcc_products Table (Product Metadata for Launcher)

```sql
CREATE TABLE qcc_products (
  id VARCHAR(36) PRIMARY KEY,
  code VARCHAR(50) UNIQUE NOT NULL,
  name VARCHAR(200) NOT NULL,
  description TEXT,
  long_description TEXT,
  icon_url VARCHAR(500),
  status VARCHAR(50) DEFAULT 'available',
  owner_id VARCHAR(36),
  version VARCHAR(20),
  health_status VARCHAR(20) DEFAULT 'unknown',
  health_updated_at TIMESTAMP,
  display_order INT,
  metadata JSON,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (owner_id) REFERENCES qcc_users(id),
  INDEX idx_code (code),
  INDEX idx_status (status),
  INDEX idx_display_order (display_order)
);
```

**Demo Data** (12 products):

```typescript
[
  { code: "quadritech-identity", name: "Identity Service", status: "available", ... },
  { code: "quadritech-workspace", name: "Workspace", status: "available", ... },
  { code: "quadritech-ai", name: "AI Service", status: "available", ... },
  // ... 9 more
]
```

---

## 3. API SPECIFICATIONS (tRPC + REST)

### 3.1 tRPC Auth Router

**Procedure: `auth.login`**

```typescript
// Input (Zod schema)
input: z.object({
  email: z.string().email("Invalid email"),
  password: z.string().min(1, "Password required")
})

// Output
output: z.object({
  token: z.string(),
  user: z.object({
    id: z.string(),
    email: z.string(),
    firstName: z.string(),
    lastName: z.string(),
    role: z.string(),
    permissions: z.array(z.string())
  }),
  expiresIn: z.number() // seconds
})

// Error responses
404 - User not found
401 - Invalid password
429 - Too many login attempts
500 - Server error
```

**Implementation**:

```typescript
export const authRouter = t.router({
  login: t.procedure
    .input(z.object({
      email: z.string().email(),
      password: z.string().min(1)
    }))
    .mutation(async ({ input, ctx }) => {
      // Rate limiting check
      const attempts = await rateLimit.checkLoginAttempts(input.email);
      if (attempts > 5) {
        throw new TRPCError({
          code: "TOO_MANY_REQUESTS",
          message: "Too many login attempts. Try again later."
        });
      }

      // Validate credentials
      const user = await authService.validateCredentials(
        input.email,
        input.password
      );

      if (!user) {
        await rateLimit.recordFailedAttempt(input.email);
        throw new TRPCError({
          code: "UNAUTHORIZED",
          message: "Invalid email or password"
        });
      }

      // Generate JWT
      const token = await jwt.sign({
        sub: user.id,
        email: user.email,
        role: user.role,
        permissions: user.permissions
      }, {
        expiresIn: "8h"
      });

      // Record audit event
      await auditService.logEvent({
        actor_id: user.id,
        action: "login",
        status: "success",
        ip_address: ctx.ip,
        user_agent: ctx.userAgent
      });

      return {
        token,
        user: {
          id: user.id,
          email: user.email,
          firstName: user.first_name,
          lastName: user.last_name,
          role: user.role,
          permissions: user.permissions
        },
        expiresIn: 8 * 60 * 60 // 8 hours in seconds
      };
    })
});
```

**Procedure: `auth.me`** (Get current user)

```typescript
export const authRouter = t.router({
  me: t.procedure
    .use(isAuthed) // Auth middleware
    .query(async ({ ctx }) => {
      const user = await db.query.qcc_users.findFirst({
        where: eq(qcc_users.id, ctx.user.id)
      });

      if (!user) {
        throw new TRPCError({
          code: "NOT_FOUND",
          message: "User not found"
        });
      }

      return {
        id: user.id,
        email: user.email,
        firstName: user.first_name,
        lastName: user.last_name,
        role: user.role,
        permissions: user.permissions
      };
    })
});
```

**Procedure: `auth.logout`**

```typescript
export const authRouter = t.router({
  logout: t.procedure
    .use(isAuthed)
    .mutation(async ({ ctx }) => {
      // Invalidate session (optional)
      if (ctx.sessionId) {
        await db.delete(qcc_sessions)
          .where(eq(qcc_sessions.id, ctx.sessionId));
      }

      // Record audit event
      await auditService.logEvent({
        actor_id: ctx.user.id,
        action: "logout",
        status: "success"
      });

      return { success: true };
    })
});
```

### 3.2 tRPC Products Router (Launcher)

**Procedure: `products.list`**

```typescript
export const productsRouter = t.router({
  list: t.procedure
    .use(isAuthed)
    .query(async ({ ctx }) => {
      // Get all products
      const products = await db.query.qcc_products.findMany({
        orderBy: asc(qcc_products.display_order)
      });

      // Filter by user permissions
      const filtered = products.filter(p =>
        ctx.user.permissions.includes("all_products") ||
        ctx.user.permissions.includes(`product.${p.code}`)
      );

      return filtered.map(p => ({
        id: p.id,
        code: p.code,
        name: p.name,
        description: p.description,
        icon: p.icon_url,
        status: p.status,
        healthStatus: p.health_status,
        owner: p.owner_id
      }));
    })
});
```

**Procedure: `products.launch`**

```typescript
export const productsRouter = t.router({
  launch: t.procedure
    .use(isAuthed)
    .input(z.object({
      productCode: z.string()
    }))
    .mutation(async ({ input, ctx }) => {
      // Verify access
      const product = await db.query.qcc_products.findFirst({
        where: eq(qcc_products.code, input.productCode)
      });

      if (!product) {
        throw new TRPCError({
          code: "NOT_FOUND",
          message: "Product not found"
        });
      }

      const hasAccess = ctx.user.permissions.includes("all_products") ||
        ctx.user.permissions.includes(`product.${product.code}`);

      if (!hasAccess) {
        throw new TRPCError({
          code: "FORBIDDEN",
          message: "Access denied"
        });
      }

      // Generate SSO token (or return redirect URL)
      const ssoToken = await jwt.sign({
        sub: ctx.user.id,
        email: ctx.user.email,
        role: ctx.user.role,
        source: "qcc"
      }, {
        expiresIn: "5m",
        audience: product.code
      });

      // Record audit event
      await auditService.logEvent({
        actor_id: ctx.user.id,
        action: "product_launch",
        resource_type: "product",
        resource_id: product.id,
        status: "success"
      });

      return {
        redirectUrl: `/admin/${product.code}?token=${ssoToken}`,
        ssoToken
      };
    })
});
```

### 3.3 tRPC Audit Router

**Procedure: `audit.list`**

```typescript
export const auditRouter = t.router({
  list: t.procedure
    .use(isAuthed)
    .input(z.object({
      limit: z.number().default(50).max(100),
      offset: z.number().default(0),
      actor_id: z.string().optional(),
      action: z.string().optional(),
      fromDate: z.date().optional(),
      toDate: z.date().optional()
    }))
    .query(async ({ input, ctx }) => {
      // Only admins can see all audit logs
      if (!ctx.user.permissions.includes("admin")) {
        throw new TRPCError({
          code: "FORBIDDEN",
          message: "Access denied"
        });
      }

      const records = await db.query.qcc_audit_logs.findMany({
        where: and(
          input.actor_id ? eq(qcc_audit_logs.actor_id, input.actor_id) : undefined,
          input.action ? eq(qcc_audit_logs.action, input.action) : undefined,
          input.fromDate ? gte(qcc_audit_logs.timestamp, input.fromDate) : undefined,
          input.toDate ? lte(qcc_audit_logs.timestamp, input.toDate) : undefined
        ),
        orderBy: desc(qcc_audit_logs.timestamp),
        limit: input.limit,
        offset: input.offset
      });

      return records.map(r => ({
        id: r.id,
        actor: r.actor_id,
        action: r.action,
        resource: { type: r.resource_type, id: r.resource_id },
        status: r.status,
        timestamp: r.timestamp
      }));
    })
});
```

---

## 4. FRONTEND ARCHITECTURE (NEXT.JS)

### 4.1 Directory Structure

```
Services/quadritech-qcc-admin/src/
├── pages/
│   ├── _app.tsx                 # App wrapper (QueryClient, Layout)
│   ├── _document.tsx             # HTML setup
│   ├── index.tsx                 # Redirect to /admin
│   ├── login.tsx                 # Login page
│   ├── dashboard.tsx             # Admin home
│   ├── products.tsx              # Product launcher
│   ├── settings.tsx              # Corporate settings
│   └── audit.tsx                 # Audit logs (admin only)
├── components/
│   ├── Layout.tsx                # Main layout wrapper
│   ├── Sidebar.tsx               # Navigation sidebar
│   ├── Header.tsx                # Top header with user menu
│   ├── LoginForm.tsx             # Login form component
│   ├── ProductCard.tsx           # Product launcher card
│   ├── DashboardCard.tsx         # Dashboard stat card
│   ├── ProtectedRoute.tsx        # Auth wrapper for pages
│   ├── LoadingSpinner.tsx        # Loading indicator
│   └── ErrorBoundary.tsx         # Error fallback
├── contexts/
│   └── AuthContext.tsx           # Auth state + useAuth hook
├── hooks/
│   ├── useAuth.ts                # useAuth hook
│   ├── useProtectedRoute.ts      # Protected route hook
│   └── useLocalStorage.ts        # LocalStorage hook
├── lib/
│   ├── trpc.ts                   # tRPC client setup
│   ├── utils.ts                  # Utility functions
│   └── constants.ts              # Constants
├── styles/
│   ├── globals.css               # Global styles
│   └── variables.css             # CSS variables (design system)
├── types/
│   ├── auth.ts                   # Auth types
│   ├── product.ts                # Product types
│   └── audit.ts                  # Audit types
└── utils/
    ├── jwt.ts                    # JWT decode utility
    └── date.ts                   # Date formatting
```

### 4.2 Key Components

**AuthContext.tsx**

```typescript
interface AuthContextType {
  user: User | null;
  token: string | null;
  isLoading: boolean;
  isAuthenticated: boolean;
  login: (email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  refresh: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }) {
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  // Restore session from localStorage on mount
  useEffect(() => {
    const storedToken = localStorage.getItem("auth_token");
    if (storedToken) {
      // Optionally validate token with backend
      setToken(storedToken);
      // Decode token to get user info
      const decoded = decodeToken(storedToken);
      setUser(decoded);
    }
    setIsLoading(false);
  }, []);

  const login = async (email: string, password: string) => {
    setIsLoading(true);
    try {
      const result = await trpc.auth.login.mutate({ email, password });
      setToken(result.token);
      setUser(result.user);
      localStorage.setItem("auth_token", result.token);
    } finally {
      setIsLoading(false);
    }
  };

  const logout = async () => {
    await trpc.auth.logout.mutate({});
    setToken(null);
    setUser(null);
    localStorage.removeItem("auth_token");
  };

  return (
    <AuthContext.Provider value={{ user, token, isLoading, isAuthenticated: !!user, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within AuthProvider");
  }
  return context;
}
```

**ProtectedRoute.tsx**

```typescript
export function ProtectedRoute({ children, requiredPermissions = [] }) {
  const router = useRouter();
  const { user, isAuthenticated, isLoading } = useAuth();

  useEffect(() => {
    if (!isLoading && !isAuthenticated) {
      router.push("/login");
    }
  }, [isAuthenticated, isLoading]);

  if (isLoading) {
    return <LoadingSpinner />;
  }

  if (!isAuthenticated) {
    return null;
  }

  // Check permissions
  if (requiredPermissions.length > 0) {
    const hasPermission = requiredPermissions.some(perm =>
      user?.permissions.includes(perm)
    );

    if (!hasPermission) {
      return <div>Access Denied</div>;
    }
  }

  return children;
}
```

**LoginForm.tsx**

```typescript
export function LoginForm() {
  const router = useRouter();
  const { login } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setIsLoading(true);

    try {
      await login(email, password);
      router.push("/admin/dashboard");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Login failed");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      {error && <div className="text-red-600">{error}</div>}
      
      <input
        type="email"
        value={email}
        onChange={e => setEmail(e.target.value)}
        placeholder="Email"
        required
      />
      
      <input
        type="password"
        value={password}
        onChange={e => setPassword(e.target.value)}
        placeholder="Password"
        required
      />
      
      <button type="submit" disabled={isLoading}>
        {isLoading ? "Signing in..." : "Sign In"}
      </button>

      <div className="text-sm text-gray-600 mt-4">
        <p className="font-semibold">Demo Credentials:</p>
        <p>Email: odenyire@quadritech.africa</p>
        <p>Password: Quadritech.Africa2027@#*</p>
      </div>
    </form>
  );
}
```

---

## 5. AUTHENTICATION FLOW (DETAILED)

### 5.1 Login Sequence (Mermaid)

```
User        WebBrowser      QCCFrontend     QCCBackend      Database
 │               │                │              │              │
 ├─ Visit /admin─┼────────────────┼──────────────┼──────────────┤
 │               │   redirect     │              │              │
 │               │   to /login    │              │              │
 │               │                │              │              │
 ├─ See login    │◄───────────────┤              │              │
 │  form         │                │              │              │
 │               │                │              │              │
 ├─ Enter creds  │                │              │              │
 │  + Click      │                │              │              │
 │  "Sign In"    │                │              │              │
 │               │                │              │              │
 │               │   call POST    │              │              │
 │               │   auth.login   │──────────────►              │
 │               │                │   validate   │              │
 │               │                │   email+pass │              │
 │               │                │              ├─ Query user  │
 │               │                │              │◄──────────────┤
 │               │                │              │              │
 │               │                │              ├─ Validate    │
 │               │                │              │  password    │
 │               │                │              │              │
 │               │                │              ├─ Generate    │
 │               │                │              │  JWT token   │
 │               │                │              │              │
 │               │                │◄─────────────┤              │
 │               │                │  token +     │              │
 │               │                │  user info   │              │
 │               │                │              ├─ Log audit   │
 │               │                │              │◄──────────────┤
 │               │                │              │              │
 ├─ Receive      │◄───────────────┤              │              │
 │  token        │   store in     │              │              │
 │               │   localStorage │              │              │
 │               │                │              │              │
 ├─ Redirect     │   redirect to  │              │              │
 │  to           │   /dashboard   │              │              │
 │  dashboard    │                │              │              │
 │               │   call GET     │              │              │
 │               │   auth.me      │──────────────►              │
 │               │                │   verify JWT │              │
 │               │                │   return user│              │
 │               │                │◄─────────────┤              │
 │               │                │              │              │
 ├─ See          │◄───────────────┤              │              │
 │  dashboard    │   render with  │              │              │
 │               │   user data    │              │              │
 │               │                │              │              │
```

---

## 6. IMPLEMENTATION PRIORITIES & DEPENDENCIES

### 6.1 Frontend Implementation Order

1. **Auth Context** (Day 1)
   - Create AuthContext with login/logout
   - useAuth hook
   - localStorage token storage
   - Dependencies: None

2. **Login Page** (Day 2)
   - LoginForm component
   - Form validation
   - Error handling
   - Dependencies: Auth Context

3. **Protected Route Wrapper** (Day 2)
   - ProtectedRoute component
   - Redirect logic
   - Permission checking
   - Dependencies: Auth Context

4. **Dashboard Page** (Day 3)
   - Dashboard layout
   - User greeting
   - Quick actions
   - Dependencies: Protected Route, Auth Context

5. **Product Launcher** (Day 3-4)
   - ProductCard component
   - Products list
   - Launch logic
   - Dependencies: Dashboard, Protected Route

### 6.2 Backend Implementation Order

1. **Demo Accounts Service** (Day 1)
   - Hardcoded account list
   - Password hashing (bcrypt)
   - Credential validation
   - Dependencies: bcrypt package

2. **JWT Utils** (Day 1)
   - Token generation
   - Token validation
   - Token decoding
   - Dependencies: jose package

3. **Auth Middleware** (Day 2)
   - JWT validation middleware
   - Context creation
   - Error handling
   - Dependencies: JWT utils

4. **tRPC Auth Router** (Day 2)
   - auth.login procedure
   - auth.me procedure
   - auth.logout procedure
   - Dependencies: Demo Accounts, JWT Utils, Auth Middleware

5. **Database Setup** (Day 3)
   - Create qcc_users table
   - Create qcc_audit_logs table
   - Create qcc_sessions table (optional)
   - Create qcc_products table
   - Dependencies: Drizzle ORM

6. **Audit Service** (Day 3)
   - Log events
   - Query audit logs
   - Dependencies: Database

7. **tRPC Products Router** (Day 4)
   - products.list procedure
   - products.launch procedure
   - Permissions filtering
   - Dependencies: Auth Middleware, Audit Service

---

## 7. ERROR HANDLING & EDGE CASES

### 7.1 Frontend Error Scenarios

```typescript
// 1. Network error during login
catch (error) {
  if (error.code === "TRPC_CLIENT_ERROR") {
    // Network error
    setError("Network error. Please check your connection.");
  }
}

// 2. Invalid credentials
// Server returns: { code: "UNAUTHORIZED", message: "Invalid email or password" }

// 3. Too many login attempts
// Server returns: { code: "TOO_MANY_REQUESTS", message: "Try again later" }

// 4. Token expired
// On subsequent request, 401 error triggers redirect to /login

// 5. Permission denied
// Product launcher hides unauthorized products

// 6. Product launch fails
// Show error toast, stay on products page
```

### 7.2 Backend Error Scenarios

```typescript
// 1. User not found
throw new TRPCError({
  code: "NOT_FOUND",
  message: "User not found"
});

// 2. Invalid password
throw new TRPCError({
  code: "UNAUTHORIZED",
  message: "Invalid email or password"
});

// 3. Rate limit exceeded
throw new TRPCError({
  code: "TOO_MANY_REQUESTS",
  message: "Too many attempts. Try again in 15 minutes."
});

// 4. Invalid JWT
throw new TRPCError({
  code: "UNAUTHORIZED",
  message: "Invalid or expired token"
});

// 5. Permission denied
throw new TRPCError({
  code: "FORBIDDEN",
  message: "Access denied"
});

// 6. Database error
throw new TRPCError({
  code: "INTERNAL_SERVER_ERROR",
  message: "Database error"
});
```

---

## 8. TESTING STRATEGY

### 8.1 Unit Tests (Backend)

```typescript
// AuthService.validateCredentials()
test("validateCredentials with correct password", async () => {
  const user = await authService.validateCredentials(
    "odenyire@quadritech.africa",
    "Quadritech.Africa2027@#*"
  );
  expect(user).toBeDefined();
  expect(user.email).toBe("odenyire@quadritech.africa");
});

test("validateCredentials with incorrect password", async () => {
  const user = await authService.validateCredentials(
    "odenyire@quadritech.africa",
    "wrong_password"
  );
  expect(user).toBeNull();
});

test("validateCredentials with non-existent email", async () => {
  const user = await authService.validateCredentials(
    "nonexistent@quadritech.africa",
    "password"
  );
  expect(user).toBeNull();
});

// JWT utils
test("generateToken creates valid JWT", async () => {
  const token = jwt.sign({ sub: "user1" });
  const decoded = jwt.verify(token);
  expect(decoded.sub).toBe("user1");
});

test("verifyToken rejects expired token", () => {
  const expiredToken = jwt.sign({ sub: "user1" }, { expiresIn: "-1s" });
  expect(() => jwt.verify(expiredToken)).toThrow();
});
```

### 8.2 Integration Tests

```typescript
// Login flow
test("POST /trpc/auth.login returns token", async () => {
  const response = await request(app)
    .post("/trpc/auth.login")
    .send({
      email: "odenyire@quadritech.africa",
      password: "Quadritech.Africa2027@#*"
    });
  
  expect(response.status).toBe(200);
  expect(response.body.token).toBeDefined();
  expect(response.body.user.email).toBe("odenyire@quadritech.africa");
});

// Protected endpoint
test("GET /trpc/auth.me without token returns 401", async () => {
  const response = await request(app)
    .get("/trpc/auth.me");
  
  expect(response.status).toBe(401);
});

test("GET /trpc/auth.me with token returns user", async () => {
  const loginRes = await request(app)
    .post("/trpc/auth.login")
    .send({
      email: "odenyire@quadritech.africa",
      password: "Quadritech.Africa2027@#*"
    });
  
  const token = loginRes.body.token;
  
  const response = await request(app)
    .get("/trpc/auth.me")
    .set("Authorization", `Bearer ${token}`);
  
  expect(response.status).toBe(200);
  expect(response.body.user.email).toBe("odenyire@quadritech.africa");
});

// Audit logging
test("Login audit event is recorded", async () => {
  await request(app)
    .post("/trpc/auth.login")
    .send({
      email: "odenyire@quadritech.africa",
      password: "Quadritech.Africa2027@#*"
    });
  
  const auditLogs = await db.query.qcc_audit_logs.findMany({
    where: eq(qcc_audit_logs.action, "login")
  });
  
  expect(auditLogs.length).toBeGreaterThan(0);
  expect(auditLogs[0].status).toBe("success");
});
```

### 8.3 E2E Tests

```typescript
// Full login flow
test("User can login and access dashboard", async () => {
  const page = await browser.newPage();
  
  // Visit login page
  await page.goto("http://localhost:3000/admin/login");
  
  // Fill form
  await page.fill('[name="email"]', "odenyire@quadritech.africa");
  await page.fill('[name="password"]', "Quadritech.Africa2027@#*");
  
  // Submit
  await page.click('[type="submit"]');
  
  // Wait for redirect to dashboard
  await page.waitForNavigation();
  
  // Verify dashboard content
  const title = await page.textContent("h1");
  expect(title).toContain("Welcome");
});

// Product launcher flow
test("User can launch product from dashboard", async () => {
  // ... login first ...
  
  // Click "Products" button
  await page.click('[href="/admin/products"]');
  
  // Wait for products to load
  await page.waitForSelector('[data-testid="product-card"]');
  
  // Count products
  const products = await page.$$('[data-testid="product-card"]');
  expect(products.length).toBe(12);
  
  // Click launch on first product
  await page.click('[data-testid="product-card"] button');
  
  // Verify redirect (URL should change)
  await page.waitForNavigation();
  expect(page.url()).toContain("/admin/quadritech-");
});
```

---

## 9. SECURITY CONSIDERATIONS

### 9.1 Password Storage

- Never store plaintext passwords
- Use bcrypt with salt rounds ≥ 10
- Hash stored in DB, never in logs or responses

### 9.2 Token Management

- JWT stored in HTTP-only cookie (preferred) or localStorage
- Tokens include expiry (8 hours)
- Tokens signed with strong secret (from .env)
- Token validation on every protected request

### 9.3 Rate Limiting

- Max 5 failed login attempts per email per 15 minutes
- Exponential backoff (optional)
- Track by email and IP address

### 9.4 CORS & Headers

- Allow frontend origin only
- No credentials in CORS headers
- CSP headers for XSS prevention
- HSTS for HTTPS enforcement

### 9.5 Audit & Monitoring

- Every login logged (success and failure)
- Every unauthorized access attempt logged
- IP address and user agent recorded
- Log retention per compliance requirements

---

## 10. DEPLOYMENT CONSIDERATIONS

### 10.1 Environment Variables

```bash
# .env.production

# Server
NODE_ENV=production
PORT=3000
HOSTNAME=0.0.0.0

# Database
DATABASE_URL=mysql://user:pass@rds.us-east-1.amazonaws.com:3306/qcc_prod

# JWT
JWT_SECRET=<long-random-string>
JWT_EXPIRY=8h

# CORS
CORS_ORIGIN=https://quadritech.africa
FRONTEND_URL=https://quadritech.africa/admin

# Rate limiting
RATE_LIMIT_WINDOW_MS=900000 # 15 minutes
RATE_LIMIT_MAX_ATTEMPTS=5

# Audit
AUDIT_LOG_RETENTION_DAYS=90
```

### 10.2 Docker Deployment

```dockerfile
FROM node:20-alpine
WORKDIR /app

# Install dependencies
COPY package.json pnpm-lock.yaml ./
RUN npm install -g pnpm && pnpm install --prod

# Copy source
COPY src ./src
COPY tsconfig.json ./

# Build
RUN npm run build

# Expose port
EXPOSE 3000

# Start
CMD ["node", "dist/server.js"]
```

### 10.3 Database Migration

```bash
# Create tables
pnpm run db:push

# Seed demo accounts (optional)
pnpm run db:seed
```

---

## 11. KNOWN LIMITATIONS & FUTURE WORK

### 11.1 Phase 1 Limitations

- Demo accounts hardcoded (move to QI in Phase 1.5)
- No MFA support (Phase 2)
- No session refresh tokens (Phase 2)
- No multi-entity support (Phase 2)
- No SSO handoff fully implemented (placeholder in Phase 1)
- No advanced audit queries (Phase 2)
- No compliance reporting (Phase 3)

### 11.2 Future Enhancements

- **Phase 1.5**: Integrate with Quadritech Identity for real OIDC
- **Phase 2**: MFA, refresh tokens, tenant management
- **Phase 3**: Product registry, website CMS, demo management
- **Phase 4**: Health aggregation, compliance reporting
- **Phase 5**: Advanced analytics, webhooks, integrations

---

## NEXT STEPS

**Approval**: Review and approve this design document.

**If approved**: Proceed to Task 3 (Backend Implementation).

**Key deliverables for Phase 1**:
1. ✓ Assessment (complete)
2. ✓ Design (this document)
3. Backend implementation (Express + tRPC, auth router, demo accounts)
4. Frontend implementation (Next.js, login page, dashboard)
5. Website integration (login button redirect)
6. Testing (unit, integration, E2E)
7. Documentation
8. GitHub commit & push

---

**Document Version**: 1.0  
**Status**: Design Complete, Ready for Implementation  
**Estimated Implementation Time**: 2 weeks (1 week for Phase 1A-C, 1 week for Phase 1D)
