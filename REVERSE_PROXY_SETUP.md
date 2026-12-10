# Reverse Proxy & Routing Setup Guide

**For**: Quadritech Solutions  
**Domain**: quadritech.africa & www.quadritech.africa  
**Date**: December 10, 2026

---

## 1. Quick Reference - Service Mapping

| Service | Port | Admin Path | Demo Path |
|---------|------|-----------|-----------|
| QCC Admin Frontend | 3000 | /admin | - |
| quadritech-identity | 3001 | /admin/quadritech-identity | /admin/demos/quadritech-identity |
| quadritech-workspace | 3002 | /admin/quadritech-workspace | /admin/demos/quadritech-workspace |
| quadritech-ai | 3003 | /admin/quadritech-ai | /admin/demos/quadritech-ai |
| quadritech-operations | 3004 | /admin/quadritech-operations | /admin/demos/quadritech-operations |
| quadritech-security | 3005 | /admin/quadritech-security | /admin/demos/quadritech-security |
| quadritech-dev | 3006 | /admin/quadritech-dev | /admin/demos/quadritech-dev |
| quadritech-flow | 3007 | /admin/quadritech-flow | /admin/demos/quadritech-flow |
| quadritech-api | 3008 | /admin/quadritech-api | /admin/demos/quadritech-api |
| quadritech-cloud | 3009 | /admin/quadritech-cloud | /admin/demos/quadritech-cloud |
| quadritech-data | 3010 | /admin/quadritech-data | /admin/demos/quadritech-data |
| quadritech-agents | 3011 | /admin/quadritech-agents | /admin/demos/quadritech-agents |
| quadritech-endpoints | 3012 | /admin/quadritech-endpoints | /admin/demos/quadritech-endpoints |
| Website Frontend | 3100 | - | - |

---

## 2. Nginx Configuration (Recommended)

### File: `/etc/nginx/sites-available/quadritech.africa`

```nginx
# Upstream definitions
upstream website {
    server localhost:3100;
    keepalive 32;
}

upstream qcc_admin {
    server localhost:3000;
    keepalive 32;
}

upstream quadritech_identity {
    server localhost:3001;
    keepalive 32;
}

upstream quadritech_workspace {
    server localhost:3002;
    keepalive 32;
}

upstream quadritech_ai {
    server localhost:3003;
    keepalive 32;
}

upstream quadritech_operations {
    server localhost:3004;
    keepalive 32;
}

upstream quadritech_security {
    server localhost:3005;
    keepalive 32;
}

upstream quadritech_dev {
    server localhost:3006;
    keepalive 32;
}

upstream quadritech_flow {
    server localhost:3007;
    keepalive 32;
}

upstream quadritech_api {
    server localhost:3008;
    keepalive 32;
}

upstream quadritech_cloud {
    server localhost:3009;
    keepalive 32;
}

upstream quadritech_data {
    server localhost:3010;
    keepalive 32;
}

upstream quadritech_agents {
    server localhost:3011;
    keepalive 32;
}

upstream quadritech_endpoints {
    server localhost:3012;
    keepalive 32;
}

# Rate limiting zones
limit_req_zone $binary_remote_addr zone=demo_limit:10m rate=10r/s;
limit_req_zone $binary_remote_addr zone=api_limit:10m rate=100r/s;
limit_req_zone $http_x_forwarded_for zone=global_limit:10m rate=1000r/s;

# Main HTTP server block
server {
    listen 80;
    listen [::]:80;
    server_name quadritech.africa www.quadritech.africa;
    
    # Redirect HTTP to HTTPS
    return 301 https://$server_name$request_uri;
}

# HTTPS server block
server {
    listen 443 ssl http2;
    listen [::]:443 ssl http2;
    server_name quadritech.africa www.quadritech.africa;
    
    # SSL Certificates (Let's Encrypt)
    ssl_certificate /etc/letsencrypt/live/quadritech.africa/fullchain.pem;
    ssl_certificate_key /etc/letsencrypt/live/quadritech.africa/privkey.pem;
    
    # SSL Configuration
    ssl_protocols TLSv1.3 TLSv1.2;
    ssl_ciphers HIGH:!aNULL:!MD5;
    ssl_prefer_server_ciphers on;
    ssl_session_cache shared:SSL:10m;
    ssl_session_timeout 10m;
    
    # Security Headers
    add_header Strict-Transport-Security "max-age=31536000; includeSubDomains" always;
    add_header X-Content-Type-Options "nosniff" always;
    add_header X-Frame-Options "SAMEORIGIN" always;
    add_header X-XSS-Protection "1; mode=block" always;
    add_header Referrer-Policy "strict-origin-when-cross-origin" always;
    add_header Content-Security-Policy "default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline';" always;
    
    # Logging
    access_log /var/log/nginx/quadritech.access.log;
    error_log /var/log/nginx/quadritech.error.log;
    
    # Gzip compression
    gzip on;
    gzip_vary on;
    gzip_proxied any;
    gzip_comp_level 6;
    gzip_types text/plain text/css text/xml text/javascript application/json application/javascript application/xml+rss;
    
    # === WEBSITE (www.quadritech.africa) ===
    location / {
        proxy_pass http://website;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_cache_bypass $http_upgrade;
    }
    
    # === AUTH VALIDATION ENDPOINT ===
    location /auth/validate {
        proxy_pass http://quadritech_identity/validate-token;
        proxy_pass_request_body off;
        proxy_set_header Content-Length "";
        proxy_set_header X-Original-Request-URI $request_uri;
        internal;
    }
    
    # === DEMO AUTH ENDPOINT ===
    location /auth/demo-validate {
        proxy_pass http://qcc_admin/api/demo-auth;
        proxy_pass_request_body off;
        proxy_set_header Content-Length "";
        internal;
    }
    
    # === QCC ADMIN DASHBOARD ===
    location /admin {
        # Require authentication
        auth_request /auth/validate;
        auth_request_set $auth_status $upstream_status;
        
        # Rate limiting
        limit_req zone=api_limit burst=50 nodelay;
        
        proxy_pass http://qcc_admin;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_cache_bypass $http_upgrade;
    }
    
    # === SERVICE APIS (Admin Access) ===
    
    # Identity Service
    location /admin/quadritech-identity {
        auth_request /auth/validate;
        limit_req zone=api_limit burst=50 nodelay;
        proxy_pass http://quadritech_identity;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }
    
    # Workspace Service
    location /admin/quadritech-workspace {
        auth_request /auth/validate;
        limit_req zone=api_limit burst=50 nodelay;
        proxy_pass http://quadritech_workspace;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }
    
    # AI Service
    location /admin/quadritech-ai {
        auth_request /auth/validate;
        limit_req zone=api_limit burst=50 nodelay;
        proxy_pass http://quadritech_ai;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }
    
    # Operations Service
    location /admin/quadritech-operations {
        auth_request /auth/validate;
        limit_req zone=api_limit burst=50 nodelay;
        proxy_pass http://quadritech_operations;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }
    
    # Security Service
    location /admin/quadritech-security {
        auth_request /auth/validate;
        limit_req zone=api_limit burst=50 nodelay;
        proxy_pass http://quadritech_security;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }
    
    # Dev Service
    location /admin/quadritech-dev {
        auth_request /auth/validate;
        limit_req zone=api_limit burst=50 nodelay;
        proxy_pass http://quadritech_dev;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }
    
    # Flow Service
    location /admin/quadritech-flow {
        auth_request /auth/validate;
        limit_req zone=api_limit burst=50 nodelay;
        proxy_pass http://quadritech_flow;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }
    
    # API Service
    location /admin/quadritech-api {
        auth_request /auth/validate;
        limit_req zone=api_limit burst=50 nodelay;
        proxy_pass http://quadritech_api;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }
    
    # Cloud Service
    location /admin/quadritech-cloud {
        auth_request /auth/validate;
        limit_req zone=api_limit burst=50 nodelay;
        proxy_pass http://quadritech_cloud;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }
    
    # Data Service
    location /admin/quadritech-data {
        auth_request /auth/validate;
        limit_req zone=api_limit burst=50 nodelay;
        proxy_pass http://quadritech_data;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }
    
    # Agents Service
    location /admin/quadritech-agents {
        auth_request /auth/validate;
        limit_req zone=api_limit burst=50 nodelay;
        proxy_pass http://quadritech_agents;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }
    
    # Endpoints Service
    location /admin/quadritech-endpoints {
        auth_request /auth/validate;
        limit_req zone=api_limit burst=50 nodelay;
        proxy_pass http://quadritech_endpoints;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }
    
    # === DEMO ACCESS (Public, Rate Limited) ===
    
    location /admin/demos/ {
        # Rate limiting for demo access
        limit_req zone=demo_limit burst=20 nodelay;
        
        # Demo authentication
        auth_request /auth/demo-validate;
        
        # Rewrite to service path
        rewrite ^/admin/demos/(.*)$ /api/demo/$1 break;
        proxy_pass http://qcc_admin;
        proxy_http_version 1.1;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_set_header X-Demo-Access "true";
    }
    
    # === HEALTH CHECKS ===
    location /health {
        access_log off;
        proxy_pass http://qcc_admin/health;
        proxy_http_version 1.1;
        proxy_set_header Host $host;
    }
    
    # === 404 ===
    error_page 404 /404.html;
    location = /404.html {
        root /var/www/quadritech;
    }
}
```

---

## 3. Enable & Test Nginx Configuration

```bash
# Check syntax
sudo nginx -t

# Enable site
sudo ln -s /etc/nginx/sites-available/quadritech.africa /etc/nginx/sites-enabled/

# Reload Nginx
sudo systemctl reload nginx

# Check status
sudo systemctl status nginx
```

---

## 4. SSL Certificate Setup (Let's Encrypt)

```bash
# Install Certbot
sudo apt install certbot python3-certbot-nginx -y

# Generate certificate
sudo certbot certonly --nginx -d quadritech.africa -d www.quadritech.africa

# Auto-renewal setup
sudo systemctl enable certbot.timer
sudo systemctl start certbot.timer

# Check renewal
sudo certbot renew --dry-run
```

---

## 5. HAProxy Alternative Configuration

### File: `/etc/haproxy/haproxy.cfg`

```haproxy
global
    log stdout local0
    log stdout local1 notice
    chroot /var/lib/haproxy
    stats socket /run/haproxy/admin.sock mode 660 level admin
    stats timeout 30s
    user haproxy
    group haproxy
    daemon

    ssl-default-bind-ciphers ECDHE+AESGCM:ECDHE+CHACHA20:DHE+AESGCM:DHE+CHACHA20:!aNULL:!eNULL:!EXPORT:!DSS:!DES:!RC4:!3DES:!MD5:!PSK
    ssl-default-bind-options ssl-min-ver TLSv1.2

defaults
    log     global
    mode    http
    option  httplog
    option  dontlognull
    timeout connect 5000
    timeout client  50000
    timeout server  50000
    option  forwardfor
    option  http-server-close
    
    # Error files
    errorfile 400 /etc/haproxy/errors/400.http
    errorfile 403 /etc/haproxy/errors/403.http
    errorfile 408 /etc/haproxy/errors/408.http
    errorfile 500 /etc/haproxy/errors/500.http
    errorfile 502 /etc/haproxy/errors/502.http
    errorfile 503 /etc/haproxy/errors/503.http
    errorfile 504 /etc/haproxy/errors/504.http

# Backend services
backend website
    balance roundrobin
    server web1 localhost:3100 check

backend qcc_admin
    balance roundrobin
    server qcc1 localhost:3000 check

backend quadritech_identity
    balance roundrobin
    server identity1 localhost:3001 check

backend quadritech_workspace
    balance roundrobin
    server workspace1 localhost:3002 check

backend quadritech_ai
    balance roundrobin
    server ai1 localhost:3003 check

backend quadritech_operations
    balance roundrobin
    server ops1 localhost:3004 check

backend quadritech_security
    balance roundrobin
    server security1 localhost:3005 check

backend quadritech_dev
    balance roundrobin
    server dev1 localhost:3006 check

backend quadritech_flow
    balance roundrobin
    server flow1 localhost:3007 check

backend quadritech_api
    balance roundrobin
    server api1 localhost:3008 check

backend quadritech_cloud
    balance roundrobin
    server cloud1 localhost:3009 check

backend quadritech_data
    balance roundrobin
    server data1 localhost:3010 check

backend quadritech_agents
    balance roundrobin
    server agents1 localhost:3011 check

backend quadritech_endpoints
    balance roundrobin
    server endpoints1 localhost:3012 check

# Frontend
frontend http_in
    bind *:80
    bind *:443 ssl crt /etc/ssl/private/quadritech.pem
    
    # Redirect HTTP to HTTPS
    http-request redirect scheme https code 301 if !{ ssl_fc }
    
    # Security headers
    http-response set-header Strict-Transport-Security "max-age=31536000; includeSubDomains" if { ssl_fc }
    http-response set-header X-Frame-Options "SAMEORIGIN"
    http-response set-header X-Content-Type-Options "nosniff"
    
    # Host-based routing
    acl is_quadritech_admin path_beg /admin
    acl is_demo path_beg /admin/demos
    acl is_health path /health
    
    # Service-specific routing
    acl service_identity path_beg /admin/quadritech-identity
    acl service_workspace path_beg /admin/quadritech-workspace
    acl service_ai path_beg /admin/quadritech-ai
    acl service_operations path_beg /admin/quadritech-operations
    acl service_security path_beg /admin/quadritech-security
    acl service_dev path_beg /admin/quadritech-dev
    acl service_flow path_beg /admin/quadritech-flow
    acl service_api path_beg /admin/quadritech-api
    acl service_cloud path_beg /admin/quadritech-cloud
    acl service_data path_beg /admin/quadritech-data
    acl service_agents path_beg /admin/quadritech-agents
    acl service_endpoints path_beg /admin/quadritech-endpoints
    
    # Routing
    use_backend quadritech_identity if service_identity
    use_backend quadritech_workspace if service_workspace
    use_backend quadritech_ai if service_ai
    use_backend quadritech_operations if service_operations
    use_backend quadritech_security if service_security
    use_backend quadritech_dev if service_dev
    use_backend quadritech_flow if service_flow
    use_backend quadritech_api if service_api
    use_backend quadritech_cloud if service_cloud
    use_backend quadritech_data if service_data
    use_backend quadritech_agents if service_agents
    use_backend quadritech_endpoints if service_endpoints
    
    use_backend qcc_admin if is_quadritech_admin !is_demo
    use_backend qcc_admin if is_demo
    
    default_backend website

# Stats page
listen stats
    bind *:8404
    stats enable
    stats uri /stats
    stats refresh 30s
    stats admin if TRUE
```

---

## 6. Docker Compose Setup

### File: `docker-compose.prod.yml`

```yaml
version: '3.9'

services:
  # Reverse Proxy
  nginx:
    image: nginx:latest
    ports:
      - "80:80"
      - "443:443"
    volumes:
      - ./nginx.conf:/etc/nginx/nginx.conf:ro
      - ./quadritech.conf:/etc/nginx/sites-available/quadritech.africa:ro
      - /etc/letsencrypt:/etc/letsencrypt:ro
      - ./ssl:/etc/nginx/ssl:ro
    networks:
      - quadritech
    depends_on:
      - qcc_admin
      - website

  # QCC Admin
  qcc_admin:
    image: quadritech/qcc-admin:latest
    ports:
      - "3000:3000"
    environment:
      NODE_ENV: production
      DATABASE_URL: mysql://user:pass@db:3306/qcc
      JWT_SECRET: ${JWT_SECRET}
      DEMO_USERNAME: demo@quadritech.africa
      DEMO_PASSWORD: Quadritech.Africa2027@#*
    networks:
      - quadritech
    depends_on:
      - db
    restart: always

  # Services (Identity, Workspace, AI, etc.)
  quadritech_identity:
    image: quadritech/identity:latest
    ports:
      - "3001:3000"
    environment:
      NODE_ENV: production
      DATABASE_URL: mysql://user:pass@db:3306/identity
      JWT_SECRET: ${JWT_SECRET}
    networks:
      - quadritech
    depends_on:
      - db
    restart: always

  quadritech_workspace:
    image: quadritech/workspace:latest
    ports:
      - "3002:3000"
    environment:
      NODE_ENV: production
      DATABASE_URL: mysql://user:pass@db:3306/workspace
    networks:
      - quadritech
    depends_on:
      - db
    restart: always

  # ... (repeat for all 12 services)

  # Website
  website:
    image: quadritech/website:latest
    ports:
      - "3100:3000"
    environment:
      NODE_ENV: production
      NEXT_PUBLIC_API_URL: https://quadritech.africa/admin
    networks:
      - quadritech
    restart: always

  # Database
  db:
    image: mysql:8.0
    environment:
      MYSQL_ROOT_PASSWORD: ${MYSQL_ROOT_PASSWORD}
      MYSQL_DATABASE: quadritech_prod
    volumes:
      - db_data:/var/lib/mysql
      - ./init.sql:/docker-entrypoint-initdb.d/init.sql:ro
    networks:
      - quadritech
    restart: always

  # Redis (for sessions)
  redis:
    image: redis:latest
    ports:
      - "6379:6379"
    networks:
      - quadritech
    restart: always

networks:
  quadritech:
    driver: bridge

volumes:
  db_data:
```

---

## 7. Deployment Steps

```bash
# 1. Clone repository
git clone https://github.com/eodenyire/quadritech.africa.git
cd quadritech.africa

# 2. Set environment variables
cp .env.example .env.production
# Edit .env.production with production values

# 3. Build Docker images
docker-compose -f docker-compose.prod.yml build

# 4. Start services
docker-compose -f docker-compose.prod.yml up -d

# 5. Verify deployment
curl https://quadritech.africa/health

# 6. Test demo access
curl https://quadritech.africa/admin/demos/quadritech-identity \
  -H "Authorization: Bearer demo_token"

# 7. Monitor logs
docker-compose -f docker-compose.prod.yml logs -f
```

---

## 8. Health Check URLs

```bash
# Main health
curl https://quadritech.africa/health

# Service health
curl https://quadritech.africa/admin/quadritech-identity/health
curl https://quadritech.africa/admin/quadritech-workspace/health
# ... (repeat for all services)

# Demo health
curl https://quadritech.africa/admin/demos/quadritech-identity/health
```

---

## 9. Monitoring & Alerts

### Prometheus Scrape Config

```yaml
scrape_configs:
  - job_name: 'quadritech-services'
    scrape_interval: 15s
    metrics_path: '/metrics'
    static_configs:
      - targets: ['localhost:3000', 'localhost:3001', 'localhost:3002', ...]
```

### Alerting Rules

```yaml
groups:
  - name: quadritech
    rules:
      - alert: ServiceDown
        expr: up == 0
        for: 1m
        
      - alert: HighErrorRate
        expr: rate(errors_total[5m]) > 0.05
        
      - alert: HighLatency
        expr: histogram_quantile(0.95, latency_bucket) > 1000
```

---

**Document Version**: 1.0  
**Last Modified**: December 10, 2026  
**Status**: Ready for Implementation
