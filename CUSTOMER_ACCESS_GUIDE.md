# Quadritech Solutions - Customer Access & Infrastructure Guide

**Organization**: Quadritech Solutions  
**Primary Domain**: www.quadritech.africa  
**Admin Domain**: quadritech.africa  
**Date**: December 10, 2026  
**Status**: Production Ready

---

## 1. Quick Reference

### Domain Structure
```
www.quadritech.africa
├── Public website
├── Service information pages
└── Demo entry points

quadritech.africa/admin
├── QCC (Quadritech Command Center)
├── Tenant management
├── Service control plane
└── Analytics dashboard

quadritech.africa/admin/demos/<service>
├── Demo environments (12 services)
├── Public, rate-limited access
└── Pre-filled credentials
```

### Demo Account
```
Email:      demo@quadritech.africa
Password:   Quadritech.Africa2027@#*
Session:    8 hours
Limit:      1,000 requests/hour
Features:   100% of core functionality
```

### Services Accessible via Demo
1. **quadritech-identity** - Authentication & Authorization
2. **quadritech-workspace** - Team & Project Management
3. **quadritech-ai** - Machine Learning & AI Processing
4. **quadritech-operations** - Business Processes & Workflows
5. **quadritech-security** - Compliance & Access Control
6. **quadritech-dev** - Developer Tools & SDKs
7. **quadritech-flow** - Automation & Orchestration
8. **quadritech-api** - API Gateway & Management
9. **quadritech-cloud** - Infrastructure & Deployment
10. **quadritech-data** - Data Management & Analytics
11. **quadritech-agents** - Autonomous Agent Management
12. **quadritech-endpoints** - Endpoint Protection

---

## 2. Network Architecture Overview

```
┌─────────────────────────────────────────────────────────────┐
│                     Internet Users                           │
└──────────────────────────┬──────────────────────────────────┘
                           │
                           ▼
         ┌─────────────────────────────────┐
         │  Domain: quadritech.africa       │
         │  DNS: Cloudflare / Route53       │
         │  SSL: Let's Encrypt (Auto-renew) │
         └──────────────┬────────────────────┘
                        │
                        ▼
         ┌─────────────────────────────────┐
         │  Reverse Proxy (Nginx/HAProxy)  │
         │  Load Balancing                 │
         │  Rate Limiting                  │
         │  SSL Termination                │
         └──────────────┬────────────────────┘
                        │
         ┌──────────────┼──────────────┐
         │              │              │
         ▼              ▼              ▼
    ┌────────┐    ┌──────────┐    ┌────────────┐
    │Website │    │QCC Admin │    │Services    │
    │Port    │    │Port 3000 │    │3001-3012   │
    │3100    │    │          │    │            │
    └────────┘    └──────────┘    └────────────┘
                        │              │
                        └──────────────┼──────────┐
                                       │          │
                        ┌──────────────▼─┐  ┌────▼──────────┐
                        │  MySQL DB      │  │ Redis Cache   │
                        │  (MySQL 8.0)   │  │ (Sessions)    │
                        └────────────────┘  └───────────────┘
```

---

## 3. URL Routing Map

### Public Endpoints
```
GET  www.quadritech.africa/              → Website Landing Page
GET  www.quadritech.africa/services       → Services Overview
GET  www.quadritech.africa/services/<id>  → Service Details
GET  www.quadritech.africa/pricing        → Pricing Page
GET  www.quadritech.africa/about          → About Page
GET  www.quadritech.africa/contact        → Contact Page
POST www.quadritech.africa/api/contact    → Contact Form Submit
```

### Demo Access (Public)
```
GET  quadritech.africa/admin/demos                    → Demo Selector
POST quadritech.africa/api/demo/login                 → Demo Login
GET  quadritech.africa/admin/demos/<service>          → Service Demo
GET  quadritech.africa/admin/demos/<service>/health   → Service Health
```

### Admin Control Plane (Authenticated)
```
GET  quadritech.africa/admin                       → Dashboard
GET  quadritech.africa/admin/tenants               → Tenant List
GET  quadritech.africa/admin/subscriptions         → Subscriptions
GET  quadritech.africa/admin/products              → Product Registry
GET  quadritech.africa/admin/integrations          → Integrations
GET  quadritech.africa/admin/audit                 → Audit Logs
```

### Service APIs (Admin)
```
quadritech.africa/admin/quadritech-identity       → Port 3001
quadritech.africa/admin/quadritech-workspace      → Port 3002
quadritech.africa/admin/quadritech-ai             → Port 3003
quadritech.africa/admin/quadritech-operations     → Port 3004
quadritech.africa/admin/quadritech-security       → Port 3005
quadritech.africa/admin/quadritech-dev            → Port 3006
quadritech.africa/admin/quadritech-flow           → Port 3007
quadritech.africa/admin/quadritech-api            → Port 3008
quadritech.africa/admin/quadritech-cloud          → Port 3009
quadritech.africa/admin/quadritech-data           → Port 3010
quadritech.africa/admin/quadritech-agents         → Port 3011
quadritech.africa/admin/quadritech-endpoints      → Port 3012
```

---

## 4. Customer Journey: Testing Services

### Step 1: Visit Website
```
1. Navigate to www.quadritech.africa
2. Browse service offerings
3. Click "Try Service Demo" or "Learn More"
```

### Step 2: Enter Demo
```
1. Redirected to /admin/demos
2. View demo service selector
3. Choose service to test (12 options)
```

### Step 3: Authenticate with Demo Credentials
```
Endpoint: POST quadritech.africa/api/demo/login
Request:
  {
    "email": "demo@quadritech.africa",
    "password": "Quadritech.Africa2027@#*"
  }

Response:
  {
    "token": "eyJhbGc...",
    "expiresIn": 28800,
    "tenantId": "demo-tenant",
    "user": {
      "email": "demo@quadritech.africa",
      "role": "demo-user"
    }
  }
```

### Step 4: Access Service Demo
```
1. Store JWT token locally
2. Redirect to /admin/demos/<service>
3. Nginx validates demo token
4. Service returns demo data
5. Session tracked & rate limited
```

### Step 5: Explore Service
```
- Full access to service features
- Read-only operations (mostly)
- Demo data only (no production data)
- Real-time metrics & reports
- Sandbox workflows & automation
```

### Step 6: Session Expiration
```
After 8 hours:
- Session expires automatically
- JWT becomes invalid
- Redirect to sign up page
- Option to contact sales
```

---

## 5. Technology Stack

### Frontend
- **Website**: Next.js 14+ (React, Tailwind CSS)
- **Admin Dashboard**: Next.js 14+ (React, Tailwind CSS)
- **Deployment**: Vercel / AWS CloudFront
- **CDN**: Cloudflare (DNS, DDoS protection, caching)

### Backend
- **QCC Backend**: Express + tRPC + Node.js
- **Services**: Express + tRPC + Node.js (12 services)
- **API**: tRPC (type-safe RPC framework)
- **Port Range**: 3000-3012 (behind Nginx reverse proxy)

### Database
- **Primary**: MySQL 8.0 (AWS RDS)
- **Cache**: Redis (Sessions, rate limiting, caching)
- **Backup**: Daily snapshots (30-day retention)

### Infrastructure
- **Reverse Proxy**: Nginx or HAProxy
- **Load Balancing**: Built into proxy
- **SSL/TLS**: Let's Encrypt (Auto-renewing)
- **Monitoring**: OpenTelemetry, Prometheus, Grafana

### Security
- **Authentication**: JWT from Identity Service
- **Authorization**: Role-based access control (RBAC)
- **Rate Limiting**: Per-user, per-session quotas
- **DDoS Protection**: Cloudflare / AWS WAF
- **Encryption**: TLS 1.3 in transit, AES-256 at rest

---

## 6. API Response Format (tRPC)

### Success Response
```json
{
  "result": {
    "data": {
      "id": "...",
      "name": "...",
      "status": "..."
    }
  }
}
```

### Error Response
```json
{
  "error": {
    "message": "Error description",
    "code": "ERROR_CODE",
    "data": {
      "zodError": null,
      "httpStatus": 400
    }
  }
}
```

### Demo-Specific Response Headers
```
X-Demo-Access: true
X-RateLimit-Limit: 1000
X-RateLimit-Remaining: 995
X-RateLimit-Reset: 1702300800
X-Session-Expires: 1702387200
```

---

## 7. Rate Limiting Details

### Demo Access Rate Limits
```
Per Session:
- Hard limit: 1,000 requests/hour
- Soft limit: 900 requests/hour (warnings start)
- Burst allowed: 100 concurrent requests
- Timeout: 8 hours of inactivity = session expires

Per IP (Nginx):
- Demo zone: 10 requests/second
- API zone: 100 requests/second
- Global: 1000 requests/second
```

### Rate Limit Headers
```
When approaching limit:
X-RateLimit-Remaining: 50
X-RateLimit-Reset: 1702387200

When exceeded:
HTTP 429 Too Many Requests
Retry-After: 3600 (seconds)
{
  "error": "Rate limit exceeded",
  "retryAfter": 3600
}
```

---

## 8. Demo Data Characteristics

### Data Types
- **Synthetic Users**: Auto-generated test profiles
- **Sample Records**: Pre-populated with realistic data
- **Mock APIs**: External service responses simulated
- **Historical Data**: 30 days of simulated activity
- **Privacy**: No real customer data, all synthetic

### Data Reset
- **Automatic**: Demo environment resets daily at midnight UTC
- **Manual**: Can be reset via `/admin/demos/<service>/reset`
- **Retention**: Demo session data cleared after 24 hours
- **Persistence**: Changes don't persist between sessions

---

## 9. Email Configuration

### Email Addresses
```
noreply@quadritech.africa         → System notifications
support@quadritech.africa         → Customer support
sales@quadritech.africa           → Sales inquiries
billing@quadritech.africa         → Billing notifications
security@quadritech.africa        → Security alerts
```

### Automated Emails
1. **Demo Account Welcome** - Sent to customer after signup
2. **Demo Session Reminder** - 1 hour before expiration
3. **Session Expired** - After session timeout
4. **Contact Sales** - CTA after demo expires
5. **Invoice** - Monthly billing notifications
6. **Security Alert** - Unusual access attempts

---

## 10. Deployment Checklist

### Pre-Launch
- [ ] Domain registered (quadritech.africa)
- [ ] DNS configured (A, CNAME, MX, SPF, DMARC)
- [ ] SSL certificate installed (Let's Encrypt)
- [ ] Database initialized and seeded
- [ ] Demo account created and tested
- [ ] Reverse proxy configured (Nginx/HAProxy)
- [ ] Rate limiting configured
- [ ] Monitoring set up (Prometheus, Grafana)
- [ ] Backup system tested (daily snapshots)
- [ ] Email service configured (SendGrid/SES)

### Launch Day
- [ ] Pull latest code from GitHub
- [ ] Run database migrations
- [ ] Seed demo data
- [ ] Start all services (Docker Compose)
- [ ] Verify health checks
- [ ] Test demo account login
- [ ] Test all service paths
- [ ] Load test (K6 or similar)
- [ ] Security scan (OWASP)
- [ ] Enable monitoring/alerting

### Post-Launch
- [ ] Monitor error logs
- [ ] Check service availability
- [ ] Verify email delivery
- [ ] Test customer signup flow
- [ ] Monitor performance metrics
- [ ] Check SSL certificate expiry
- [ ] Enable CDN caching
- [ ] Set up incident response team

---

## 11. Troubleshooting Guide

### Demo Login Not Working

**Issue**: "Invalid credentials" error

**Solution**:
```bash
# 1. Verify demo account exists
mysql quadritech_prod -e "SELECT * FROM demo_accounts WHERE email='demo@quadritech.africa';"

# 2. Check password hash
# Should be: $2b$10$... (bcrypt hash)

# 3. Test endpoint directly
curl -X POST http://localhost:3000/api/demo/login \
  -H "Content-Type: application/json" \
  -d '{"email":"demo@quadritech.africa","password":"Quadritech.Africa2027@#*"}'

# 4. Check logs
docker-compose logs qcc_admin | grep -i "demo"

# 5. Restart service if needed
docker-compose restart qcc_admin
```

### Rate Limit Exceeded

**Issue**: HTTP 429 response

**Solution**:
```bash
# 1. Check rate limiter state (Redis)
redis-cli KEYS "demo-session-*"

# 2. Clear specific session
redis-cli DEL "demo-session-{session-id}"

# 3. Reset entire rate limiter (careful!)
redis-cli FLUSHDB

# 4. Restart Redis
docker-compose restart redis

# 5. Adjust limits if needed
# Edit DEMO_RATE_LIMIT in .env.production
```

### Service Not Reachable

**Issue**: "Cannot GET /admin/quadritech-identity"

**Solution**:
```bash
# 1. Check service status
docker-compose ps | grep quadritech-identity

# 2. Check service logs
docker-compose logs quadritech_identity

# 3. Verify port binding
netstat -tlnp | grep 3001

# 4. Test service directly
curl http://localhost:3001/health

# 5. Check Nginx config
nginx -t
systemctl reload nginx

# 6. Verify upstream in Nginx
grep -A 5 "upstream quadritech_identity" /etc/nginx/nginx.conf
```

### High Latency

**Issue**: Slow response times

**Solution**:
```bash
# 1. Check database performance
# Analyze slow query log
mysql quadritech_prod -e "SHOW PROCESSLIST;"

# 2. Check Redis performance
redis-cli INFO stats

# 3. Monitor memory usage
docker stats

# 4. Check network latency
mtr -r quadritech.africa

# 5. Enable query caching
# Edit my.cnf: query_cache_size = 256M

# 6. Scale services if needed
docker-compose up -d --scale quadritech-identity=3
```

---

## 12. Performance Metrics

### Target Response Times
```
Admin Dashboard:   < 500ms (p95)
Service APIs:      < 200ms (p95)
Demo Access:       < 1000ms (p95) [higher due to sandbox]
Static Content:    < 100ms (CDN cached)
Database Queries:  < 100ms (p95)
```

### Target Availability
```
Overall:           99.9% uptime (SLA)
Service APIs:      99.95% uptime
Database:          99.99% uptime
```

### Capacity Planning
```
Current:           1,000 concurrent demo sessions
Projected Year 1:  10,000 concurrent sessions
Database:          100GB (initial), 1TB (year 1 projection)
Traffic:           100 req/sec average, 500 req/sec peak
```

---

## 13. Security Considerations

### Demo Account Security
- Credentials stored in `.env.production` (not in code)
- Rotated quarterly
- No access to real customer data
- IP whitelisting available for sensitive environments
- Geographic restrictions possible

### Admin Access
- 2FA required for all admin users
- API keys rotated every 90 days
- Webhook signature verification
- Rate limiting prevents abuse
- Audit log of all admin actions

### Data Protection
- All data encrypted in transit (TLS 1.3)
- Database encrypted at rest (AES-256)
- Regular backups (daily, 30-day retention)
- PII redacted from demo environments
- GDPR compliance (data deletion requests supported)

---

## 14. Compliance & Certifications

### Standards Compliance
- [ ] GDPR (General Data Protection Regulation)
- [ ] CCPA (California Consumer Privacy Act)
- [ ] SOC 2 Type II
- [ ] ISO 27001 (Information Security Management)
- [ ] PCI DSS 3.2.1 (if handling payments)

### Regular Audits
- Quarterly security reviews
- Annual penetration testing
- Monthly vulnerability scans
- Continuous compliance monitoring

---

## 15. Getting Started for Customers

### For New Users
1. Visit www.quadritech.africa
2. Click "Try Demo"
3. Select service to explore
4. Use demo credentials (auto-filled)
5. Test service features for 8 hours
6. No credit card required
7. No data saved between sessions

### For Existing Customers
1. Log in with your account
2. Access admin at quadritech.africa/admin
3. Manage services and subscriptions
4. View analytics and audit logs
5. Configure integrations

### For Developers
1. Visit quadritech.africa/admin/quadritech-dev
2. Access API documentation
3. Download SDKs
4. Test API endpoints
5. Create API keys for development

---

## 16. Support Channels

### Documentation
- API Reference: https://github.com/eodenyire/quadritech.africa/wiki/API
- Developer Guide: https://github.com/eodenyire/quadritech.africa/wiki/Dev-Guide
- Troubleshooting: https://github.com/eodenyire/quadritech.africa/wiki/Troubleshooting

### Contact Methods
- **Email**: support@quadritech.africa
- **Chat**: Live chat on www.quadritech.africa
- **Phone**: +1-800-QUADRI-TECH (pending)
- **Slack Community**: https://slack.quadritech.africa

### Response Times
- Critical Issues: 1 hour
- High Priority: 4 hours
- Medium Priority: 24 hours
- Low Priority: 48 hours

---

## 17. Roadmap & Future Plans

### Q1 2027
- [ ] Enterprise SSO (SAML 2.0, OpenID Connect)
- [ ] Advanced analytics dashboard
- [ ] Custom branding for white-label partners

### Q2 2027
- [ ] Mobile apps (iOS & Android)
- [ ] Voice interface (Alexa, Google Assistant)
- [ ] Blockchain integration

### Q3 2027
- [ ] AI-powered recommendations
- [ ] Advanced workflow builder
- [ ] Real-time collaboration features

### Q4 2027
- [ ] Global expansion (10+ regions)
- [ ] Multi-language support
- [ ] Offline sync capabilities

---

## 18. Contact & Support

**CEO**: Emmanuel Odenyire  
**Email**: eodenyire@gmail.com  
**Support Email**: support@quadritech.africa  
**Sales Email**: sales@quadritech.africa  
**Repository**: https://github.com/eodenyire/quadritech.africa  

---

**Document Version**: 1.0  
**Last Modified**: December 10, 2026  
**Status**: Production Ready  
**Next Review**: Q1 2027
