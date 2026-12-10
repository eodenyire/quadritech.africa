# Quadritech Identity

Universal identity fabric for the Quadritech ecosystem. A production-grade OIDC/OAuth2.0 provider with comprehensive user directory, MFA, role-based access control, and audit logging.

## Features

### Authentication & Authorization
- **OIDC/OAuth2.0 Provider** - Full OpenID Connect and OAuth 2.0 compliance
  - Authorization Code flow with PKCE
  - Implicit flow
  - Hybrid flow
  - Refresh token flow
  - Resource Owner Password Credentials (not recommended for production UI)
- **Multiple Authentication Methods**
  - Username/email + password
  - Passwordless (magic links, email codes)
  - Federated (SAML, OIDC brokering to external IdPs)
- **Multi-Factor Authentication (MFA)**
  - TOTP (Time-based One-Time Password) - Authenticator apps
  - Push notifications
  - FIDO2/WebAuthn (hardware keys, biometrics)
  - SMS (framework in place)
  - Email codes
  - Backup codes

### User Management
- **User Directory**
  - Staff, customers, and AI agents support
  - Flexible metadata (custom attributes)
  - Soft deletes and account lifecycle
- **Search & Discovery** - Full-text search with filtering
- **Bulk Operations** - Batch user creation, role assignment
- **Self-Service** - Profile management, password reset, email verification

### Access Control
- **Role-Based Access Control (RBAC)**
  - System and custom roles
  - Fine-grained permissions
  - Temporary role assignments with expiry
- **Group Management** - User groups for entitlements
- **Permission Verification** - Runtime permission checks

### Session & Token Management
- **Session Management**
  - Absolute timeout (24 hours)
  - Idle timeout (30 minutes)
  - Multi-device sessions
- **Token Management**
  - JWT-based access tokens
  - Refresh token rotation
  - ID tokens (OIDC)
  - Authorization codes
  - Token revocation
  - Automatic expiry cleanup

### Account Security
- **Password Management**
  - Bcrypt hashing with salt rounds (12)
  - Password history (framework)
  - Expiry policies (configurable)
  - Change & reset flows
- **Account Lockout** - Automatic after 5 failed attempts
- **Device Tracking** - Session per device

### Audit & Compliance
- **Tamper-Proof Audit Log**
  - All identity events logged
  - Actor, action, resource, status, details
  - Searchable by correlation ID
  - Exportable to SIEM
- **Data Protection**
  - AES-256-GCM encryption at rest
  - TLS 1.3 in transit (via reverse proxy)
  - Automatic secrets rotation (framework)

### Federation
- **SAML 2.0 Support** - Enterprise SSO integration
- **OIDC Brokering** - Connect to external identity providers
- **Claim Mapping** - Flexible claim transformation

### API
- **REST API**
  - User CRUD operations
  - Role assignment
  - MFA device management
  - Session management
- **OpenAPI/Swagger** - Auto-generated API documentation

## Tech Stack

- **Backend**: Node.js with Express.js and TypeScript
- **Database**: MySQL with Drizzle ORM
- **Security**: bcryptjs, jose (JWT), crypto (AES-256)
- **MFA**: otplib (TOTP), qrcode (QR code generation)
- **Observability**: OpenTelemetry (optional)

## Installation

### Prerequisites

- Node.js 18+
- MySQL 8.0+
- npm or pnpm

### Setup

1. Clone the repository:

```bash
cd Services/quadritech-identity
```

2. Install dependencies:

```bash
npm install
```

3. Set up environment:

```bash
cp .env.example .env
# Edit .env with your configuration
```

4. Set up database:

```bash
npm run db:push
```

## Running

### Development

```bash
npm run dev
```

The service will start at `http://localhost:3001` by default.

### Production

```bash
npm run build
npm start
```

## API Endpoints

### Authorization

```bash
GET /oidc/authorize?client_id=...&redirect_uri=...&response_type=code&scope=openid profile email
```

### Token

```bash
POST /oidc/token
```

### User Info

```bash
GET /oidc/userinfo
Authorization: Bearer <access_token>
```

### Authentication API

```bash
POST /api/auth/login
POST /api/auth/logout
POST /api/auth/password-change
```

### User Management

```bash
GET /api/users/me
PUT /api/users/me
GET /api/users/search
GET /api/users (admin)
POST /api/users (admin)
```

### MFA

```bash
GET /api/mfa/devices
POST /api/mfa/totp/register
POST /api/mfa/totp/verify
DELETE /api/mfa/devices/:deviceId
```

## Database Schema

Comprehensive MySQL schema with 15+ tables covering users, roles, sessions, tokens, audit logging, and federation.

## Security

- AES-256-GCM encryption at rest
- Bcrypt password hashing (12 salt rounds)
- JWT token verification
- Automatic account lockout after failed attempts
- Tamper-proof audit logging
- TLS 1.3 recommended (via reverse proxy)

## Support

For issues and feature requests, contact the Quadritech platform team.
