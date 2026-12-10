# Quadritech Developer Platform (DEV) Service

Production-grade API management and developer portal service. Provides API management, SDK distribution, developer applications, rate limiting, and usage analytics.

## Features

- **API Management**: Register and manage APIs
- **API Endpoints**: Document endpoints with schemas
- **Developer Applications**: Create and manage API keys
- **Rate Limiting**: Manage quotas and rate limits
- **Usage Analytics**: Track API usage and costs
- **Documentation**: Create and publish API docs
- **SDK Distribution**: Distribute SDKs for multiple languages
- **OAuth Applications**: Manage OAuth integrations

## Architecture

### Database Schema (12 Tables)
- API products and endpoints
- Developer applications
- API credentials and usage logs
- API quotas and versions
- Documentation and SDKs
- OAuth applications
- Complete audit log

### API Layer
- **tRPC Routers**: 25+ endpoints
- **REST Admin API**: 10+ endpoints
- **Authentication**: JWT via Quadritech Identity

## Setup

```bash
pnpm install
pnpm db:push
pnpm dev
```

## License

MIT
