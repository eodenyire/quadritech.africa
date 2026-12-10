# Build stage
FROM node:20-alpine AS builder

WORKDIR /app

# Install dependencies
COPY pnpm-lock.yaml package.json ./
RUN npm install -g pnpm@10.18.0 && pnpm install --frozen-lockfile

# Copy source
COPY . .

# Build application
RUN pnpm run build

# Runtime stage
FROM node:20-alpine

WORKDIR /app

# Install dumb-init for proper signal handling
RUN apk add --no-cache dumb-init

# Copy package.json for runtime dependencies
COPY package.json pnpm-lock.yaml ./
RUN npm install -g pnpm@10.18.0 && pnpm install --prod --frozen-lockfile

# Copy built application from builder
COPY --from=builder /app/dist ./dist

# Health check
HEALTHCHECK --interval=30s --timeout=10s --start-period=5s --retries=3 \
  CMD node -e "require('http').get('http://localhost:3000/admin/health', (r) => r.statusCode === 200 ? process.exit(0) : process.exit(1))"

# Use dumb-init to run Node process
ENTRYPOINT ["dumb-init", "--"]

# Start application
CMD ["node", "dist/index.js"]

# Expose port
EXPOSE 3000

# Metadata
LABEL org.opencontainers.image.title="Quadritech Enterprise Workspace Service"
LABEL org.opencontainers.image.description="Multi-tenant workspace management service"
LABEL org.opencontainers.image.version="1.0.0"
