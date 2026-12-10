# Quadritech Security & Compliance (SEC) Service

Production-grade security and compliance management service. Provides security policy management, compliance framework mapping, vulnerability tracking, risk assessment, and audit logging.

## Features

- **Security Policies**: Define and enforce security policies
- **Compliance Frameworks**: Map policies to compliance standards (SOC2, HIPAA, GDPR)
- **Vulnerability Management**: Track and manage vulnerabilities
- **Risk Assessment**: Assess and mitigate risks
- **Policy Violations**: Detect and track violations
- **Access Reviews**: Conduct periodic access reviews
- **Encryption Key Management**: Track key rotation and status
- **Audit Logging**: Complete audit trail of security events

## Architecture

### Database Schema (11 Tables)
- Security policies and rules
- Compliance frameworks and mappings
- Vulnerabilities with tracking
- Risk assessments
- Policy violations
- Access reviews
- Security logs
- Encryption keys
- Audit controls
- Complete audit log

### API Layer
- **tRPC Routers**: 30+ endpoints
- **REST Admin API**: 9+ endpoints
- **Authentication**: JWT via Quadritech Identity

### UI Components
- SecurityDashboard: KPI display and compliance score

## Setup

```bash
pnpm install
pnpm db:push
pnpm dev
```

## API Reference

### tRPC Endpoints (30+)

#### Policies
- `sec.policies.list()` - List policies
- `sec.policies.create()` - Create policy
- `sec.policies.getDetails()` - Get policy details

#### Vulnerabilities
- `sec.vulnerabilities.list()` - List vulnerabilities
- `sec.vulnerabilities.create()` - Report vulnerability
- `sec.vulnerabilities.update()` - Update vulnerability
- `sec.vulnerabilities.getTimeline()` - View timeline

#### Risk Assessments
- `sec.risks.list()` - List assessments
- `sec.risks.create()` - Create assessment
- `sec.risks.getMitigations()` - Get mitigations

#### Frameworks
- `sec.frameworks.list()` - List frameworks
- `sec.frameworks.create()` - Create framework
- `sec.frameworks.getMapping()` - Get mappings

#### Access Reviews
- `sec.reviews.list()` - List reviews
- `sec.reviews.create()` - Create review

#### Violations
- `sec.violations.list()` - List violations

#### Keys
- `sec.keys.list()` - List encryption keys
- `sec.keys.create()` - Add key
- `sec.keys.rotationStatus()` - Get rotation status

#### Audit
- `sec.audit.list()` - Query audit log

### REST Admin API (9+)

- `GET /admin/security/policies` - List policies
- `GET /admin/security/vulnerabilities` - List vulnerabilities
- `GET /admin/security/risks` - List risks
- `GET /admin/security/frameworks` - List frameworks
- `GET /admin/security/violations` - List violations
- `GET /admin/security/reviews` - List reviews
- `GET /admin/security/audit` - Audit log
- `GET /admin/security/compliance-status` - Compliance score
- `GET /admin/security/health` - Health check

## Security

- JWT authentication via Quadritech Identity
- Multi-tenant data isolation
- Audit logging of all operations
- Input validation (Zod)
- SQL injection prevention (Drizzle ORM)
- XSS prevention (React escaping)

## License

MIT
