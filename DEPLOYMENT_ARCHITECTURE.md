# Quadritech Solutions - Deployment Architecture

**Last Updated**: December 10, 2026  
**Status**: Production Architecture Blueprint  
**Author**: Emmanuel Odenyire (CEO)

---

## 1. Domain & DNS Configuration

### Primary Domain
- **Main Website**: `www.quadritech.africa`
- **Email Domain**: `quadritech.africa` (same domain)
- **Admin Control Panel**: `quadritech.africa/admin`
- **Service APIs**: `quadritech.africa/admin/<service-name>`
- **Demo Testing**: `quadritech.africa/admin/demos/<service-name>`

### DNS Records Required
```
Type    | Name                      | Target
--------|---------------------------|----------------------------------
A       | quadritech.africa          | <Primary Load Balancer IP>
A       | www.quadritech.africa      | <Primary Load Balancer IP>
CNAME   | mail.quadritech.africa     | <Mail Server>
MX      | quadritech.africa          | mail.quadritech.africa
TXT     | quadritech.africa          | v=spf1 include:_spf.quadritech.africa ~all
TXT     | _dmarc                     | v=DMARC1; p=quarantine
```

---

## 2. Routing Architecture

### Website Layer (Public)
```
www.quadritech.africa
├── / (Landing Page)
├── /services (Service Overview)
├── /services/<service-name> (Individual Service Pages)
├── /pricing
├── /about
├── /contact
└── /blog
```

### Admin Control Plane Layer (Authenticated)
```
quadritech.africa/admin
├── Dashboard (QCC Main)
├── /tenants (Tenant Management)
├── /subscriptions (Billing & Plans)
├── /products (Service Registry)
├── /content (CMS)
├── /integrations (Third-party Integrations)
├── /audit (Compliance Logs)
└── /services (Service Control)
```

### Service APIs (Admin Access)
```
quadritech.africa/admin/<service-name>
├── /quadritech-identity
├── /quadritech-workspace
├── /quadritech-ai
├── /quadritech-operations
├── /quadritech-security
├── /quadritech-dev
├── /quadritech-flow
├── /quadritech-api
├── /quadritech-cloud
├── /quadritech-data
├── /quadritech-agents
└── /quadritech-endpoints
```

### Demo Testing Layer (Public Demos)
```
quadritech.africa/admin/demos/<service-name>
├── /demos/quadritech-identity
├── /demos/quadritech-workspace
├── /demos/quadritech-ai
├── /demos/quadritech-operations
├── /demos/quadritech-security
├── /demos/quadritech-dev
├── /demos/quadritech-flow
├── /demos/quadritech-api
├── /demos/quadritech-cloud
├── /demos/quadritech-data
├── /demos/quadritech-agents
└── /demos/quadritech-endpoints
```

---

## 3. The 12 Core Services

| # | Service Name | Code | Purpose | Demo URL |
|----|---|---|---|---|
| 1 | Identity Service | `quadritech-identity` | Authentication & Authorization | `/admin/demos/quadritech-identity` |
| 2 | Workspace Service | `quadritech-workspace` | Team & Project Management | `/admin/demos/quadritech-workspace` |
| 3 | AI Service | `quadritech-ai` | Machine Learning & AI Processing | `/admin/demos/quadritech-ai` |
| 4 | Operations Service | `quadritech-operations` | Business Processes & Workflows | `/admin/demos/quadritech-operations` |
| 5 | Security Service | `quadritech-security` | Compliance & Access Control | `/admin/demos/quadritech-security` |
| 6 | Developer Service | `quadritech-dev` | Dev Tools & SDKs | `/admin/demos/quadritech-dev` |
| 7 | Flow Service | `quadritech-flow` | Automation & Orchestration | `/admin/demos/quadritech-flow` |
| 8 | API Service | `quadritech-api` | API Gateway & Management | `/admin/demos/quadritech-api` |
| 9 | Cloud Service | `quadritech-cloud` | Infrastructure & Deployment | `/admin/demos/quadritech-cloud` |
| 10 | Data Service | `quadritech-data` | Data Management & Analytics | `/admin/demos/quadritech-data` |
| 11 | Agents Service | `quadritech-agents` | Autonomous Agent Management | `/admin/demos/quadritech-agents` |
| 12 | Endpoints Service | `quadritech-endpoints` | Endpoint Protection | `/admin/demos/quadritech-endpoints` |

---

## 4. Authentication & Demo Accounts

### Demo Account Credentials
```
Username: demo@quadritech.africa
Password: Quadritech.Africa2027@#*
Email:    demo@quadritech.africa
```

### Demo Account Features
- **Access Level**: Demo/Read-only tier
- **Service Scope**: All 12 core services
- **Data Isolation**: Sandbox environment (no production impact)
- **Session Timeout**: 8 hours (auto-logout)
- **Rate Limiting**: 1000 requests/hour per demo session
- **Features Enabled**: 100% of core features (minus admin controls)

### Demo Account Permissions
- ✅ Create test workspaces/projects
- ✅ Run workflows & automation tests
- ✅ View analytics & reports
- ✅ Test API endpoints
- ✅ Execute sample AI operations
- ✅ Deploy to sandbox cloud environments
- ❌ Modify system settings
- ❌ Access production data
- ❌ Manage billing/subscriptions
- ❌ View other tenants' data

---

## 5. Technology Stack & Deployment

### Website Frontend
- **Framework**: Next.js 14+ (React)
- **Styling**: Tailwind CSS
- **Hosting**: Vercel / AWS CloudFront
- **Domain**: www.quadritech.africa

### Admin Control Plane (QCC)
- **Backend**: Express + tRPC + Node.js
- **Frontend**: Next.js + React + Tailwind
- **Database**: MySQL (hosted on AWS RDS)
- **Cache**: Redis (for sessions, demo account rate limiting)
- **Path**: quadritech.africa/admin

### Core Services (12 Services)
- **Backend**: Express + tRPC + Node.js (each service)
- **Database**: MySQL (shared schema per service)
- **Path**: quadritech.africa/admin/<service-name>
- **Demo Path**: quadritech.africa/admin/demos/<service-name>

### Reverse Proxy & Load Balancing
- **Tool**: Nginx / HAProxy
- **Configuration**: URL path-based routing
- **SSL/TLS**: Let's Encrypt (Auto-renewal)
- **DDoS Protection**: Cloudflare / AWS WAF

---

## 6. URL Routing Rules

### Nginx Configuration Example

```nginx
# Main website
server {
    server_name www.quadritech.africa;
    location / {
        proxy_pass http://website-frontend;
    }
}

# Admin Control Plane
server {
    server_name quadritech.africa;
    
    # QCC Admin Dashboard
    location /admin {
        proxy_pass http://qcc-frontend;
        auth_request /auth;
    }
    
    # Service APIs
    location /admin/quadritech-identity {
        proxy_pass http://quadritech-identity:3001;
        auth_request /auth;
    }
    
    location /admin/quadritech-workspace {
        proxy_pass http://quadritech-workspace:3002;
        auth_request /auth;
    }
    
    # ... (repeat for all 12 services)
    
    # Demo Access (Public, Rate Limited)
    location /admin/demos/ {
        limit_req zone=demo_limit burst=100 nodelay;
        auth_request /demo_auth;
        proxy_pass http://qcc-demo-proxy;
    }
    
    # Auth endpoint
    location /auth {
        proxy_pass http://quadritech-identity:3001/validate-token;
        proxy_pass_request_body off;
        proxy_set_header Content-Length "";
    }
    
    # Demo Auth endpoint
    location /demo_auth {
        proxy_pass http://qcc-demo-proxy/validate-demo;
        proxy_pass_request_body off;
        proxy_set_header Content-Length "";
    }
}

# Rate limiting for demo access
limit_req_zone $binary_remote_addr zone=demo_limit:10m rate=10r/s;
```

---

## 7. Environment Configuration

### Development
```
DOMAIN=localhost:3000
ADMIN_DOMAIN=localhost:3000/admin
DEMO_DOMAIN=localhost:3000/admin/demos
ENVIRONMENT=development
DATABASE_URL=mysql://root:password@localhost:3306/quadritech_dev
```

### Staging
```
DOMAIN=staging.quadritech.africa
ADMIN_DOMAIN=staging.quadritech.africa/admin
DEMO_DOMAIN=staging.quadritech.africa/admin/demos
ENVIRONMENT=staging
DATABASE_URL=mysql://user:pass@rds-staging:3306/quadritech_staging
```

### Production
```
DOMAIN=www.quadritech.africa
ADMIN_DOMAIN=quadritech.africa/admin
DEMO_DOMAIN=quadritech.africa/admin/demos
ENVIRONMENT=production
DATABASE_URL=mysql://user:pass@rds-prod:3306/quadritech_prod
DEMO_ACCOUNT_USERNAME=demo@quadritech.africa
DEMO_ACCOUNT_PASSWORD=Quadritech.Africa2027@#*
```

---

## 8. Demo Service Access Flow

### Customer Journey
```
1. Customer visits www.quadritech.africa
   ↓
2. Clicks "Try Service" or navigates to /admin/demos/quadritech-identity
   ↓
3. Presented with login screen
   ↓
4. Enters demo@quadritech.africa / Quadritech.Africa2027@#*
   ↓
5. Lands in demo workspace (sandbox environment)
   ↓
6. Can test all features with synthetic/demo data
   ↓
7. Session expires after 8 hours or manual logout
   ↓
8. Directed to sign up / contact sales
```

### Demo Service Architecture
```
Demo Request
    ↓
Nginx (Rate Limit: 1000 req/hr)
    ↓
Demo Auth Proxy (Validates: demo@quadritech.africa)
    ↓
QCC Demo Router (tenant_id = "demo-tenant")
    ↓
Service Instance (Read-Only Mode, Sandboxed DB)
    ↓
Response (Demo Data Only)
```

---

## 9. Email Configuration

### Email Infrastructure
- **Domain**: quadritech.africa
- **Email Service**: SendGrid / AWS SES
- **From Address**: noreply@quadritech.africa
- **Support Email**: support@quadritech.africa
- **Sales Email**: sales@quadritech.africa
- **Billing Email**: billing@quadritech.africa

### Email Templates
```
1. Demo Account Welcome (demo@quadritech.africa created)
2. Demo Session Expiring (1 hour before logout)
3. Service API Docs (sent after demo signup)
4. Contact Sales (after demo session)
5. Billing Notifications (subscription updates)
6. Security Alerts (admin access logs)
```

---

## 10. Deployment Checklist

### Pre-Deployment
- [ ] SSL Certificate (Let's Encrypt) installed for quadritech.africa
- [ ] DNS records configured (A, CNAME, MX, SPF, DMARC)
- [ ] MySQL databases created (prod, staging, dev)
- [ ] Redis cluster configured for sessions
- [ ] Nginx/HAProxy reverse proxy configured
- [ ] Environment variables set (.env.production)
- [ ] Demo account created in Identity Service
- [ ] Rate limiting rules configured

### Deployment
- [ ] Pull latest code from GitHub
- [ ] Run database migrations
- [ ] Build frontend assets (Next.js)
- [ ] Start QCC backend
- [ ] Start all 12 services
- [ ] Verify health checks (/health endpoints)
- [ ] Test demo account login
- [ ] Test service routing paths
- [ ] Verify SSL certificates

### Post-Deployment
- [ ] Monitor error logs
- [ ] Test customer signup flow
- [ ] Test demo access from multiple IPs
- [ ] Verify email delivery
- [ ] Check performance metrics
- [ ] Enable CloudFlare/WAF
- [ ] Set up monitoring/alerting (OpenTelemetry)

---

## 11. Service Naming Convention

### URL Patterns
```
Service Registry Name:    quadritech-<service-type>
Admin Path:               /admin/quadritech-<service-type>
Demo Path:                /admin/demos/quadritech-<service-type>
Port (Docker):            3001-3012 (one per service)
Environment Prefix:       QT_<SERVICE_TYPE>_*
```

### Examples
```
Service: Identity
- Registry:  quadritech-identity
- Admin:     quadritech.africa/admin/quadritech-identity
- Demo:      quadritech.africa/admin/demos/quadritech-identity
- Port:      3001
- Env Var:   QT_IDENTITY_PORT=3001

Service: Workspace
- Registry:  quadritech-workspace
- Admin:     quadritech.africa/admin/quadritech-workspace
- Demo:      quadritech.africa/admin/demos/quadritech-workspace
- Port:      3002
- Env Var:   QT_WORKSPACE_PORT=3002
```

---

## 12. Security & Compliance

### Demo Account Security
- Credentials stored in `.env.production` (not in code)
- Rotated quarterly
- Audit logged (every login, every action)
- IP whitelisting available
- Geographic restrictions (optional)

### Admin Access
- 2FA required for all admin users
- Role-based access control (RBAC)
- API key rotation every 90 days
- Webhook signature verification
- Rate limiting per authenticated user

### Data Protection
- All data encrypted in transit (TLS 1.3)
- Database encrypted at rest
- Regular backups (daily, 30-day retention)
- PII redacted from demo environments
- GDPR compliance (data deletion requests)

---

## 13. Monitoring & Observability

### Metrics to Track
```
- Demo account login success rate
- Service API response times
- Error rates by service
- Demo session duration
- Concurrent demo sessions
- Rate limit violations
- SSL certificate expiry
```

### Logging
```
- Request logs (Nginx/HAProxy)
- Application logs (Express)
- Database query logs (MySQL)
- Audit logs (QCC audit table)
- Error tracking (Sentry/DataDog)
```

### Alerting
```
- Service down (immediate)
- Error rate > 5% (5 min window)
- Response time > 1000ms (10 min window)
- SSL expiry < 7 days (daily)
- Database connection pool exhausted (immediate)
- Demo account credentials compromised (immediate)
```

---

## 14. Disaster Recovery

### Backup Strategy
```
- Database: Automated daily snapshots (AWS RDS)
- Code: Git repository (GitHub)
- Secrets: AWS Secrets Manager with versioning
- Configuration: Infrastructure-as-Code (Terraform)
```

### Recovery Procedures
```
1. Database Restore: RDS restore from snapshot (< 15 min)
2. Service Recovery: Pull from GitHub, redeploy via CI/CD (< 5 min)
3. Configuration: Apply Terraform state (< 2 min)
4. DNS Failover: Switch to standby region (manual, < 1 min)
```

---

## 15. Next Steps

### Phase 1: Infrastructure Setup
- [ ] Purchase/configure domain quadritech.africa
- [ ] Set up DNS records
- [ ] Provision cloud infrastructure (AWS/GCP/Azure)
- [ ] Install SSL certificates

### Phase 2: Deployment
- [ ] Configure Nginx reverse proxy
- [ ] Deploy QCC backend & frontend
- [ ] Deploy all 12 core services
- [ ] Create demo account

### Phase 3: Testing
- [ ] E2E testing of all service paths
- [ ] Demo account validation
- [ ] Load testing (K6)
- [ ] Security scanning (OWASP)

### Phase 4: Launch
- [ ] Deploy website frontend
- [ ] Enable analytics tracking
- [ ] Set up customer support (Zendesk/Intercom)
- [ ] Launch marketing campaign

---

## Contact & Support

**CEO**: Emmanuel Odenyire  
**Email**: eodenyire@gmail.com  
**Repository**: https://github.com/eodenyire/quadritech.africa  
**Support**: support@quadritech.africa  

---

**Document Version**: 1.0  
**Last Modified**: December 10, 2026  
**Status**: Ready for Implementation
