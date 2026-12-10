-- Quadritech Developer Platform - Initial Schema

CREATE TABLE IF NOT EXISTS dev_api_products (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(255) NOT NULL UNIQUE,
  description LONGTEXT,
  baseUrl VARCHAR(2048) NOT NULL,
  version VARCHAR(50) DEFAULT '1.0.0',
  rateLimitTier VARCHAR(100) DEFAULT 'standard',
  createdBy INT NOT NULL,
  createdAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updatedAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_name (name)
);

CREATE TABLE IF NOT EXISTS dev_api_endpoints (
  id INT AUTO_INCREMENT PRIMARY KEY,
  productId INT NOT NULL,
  httpMethod VARCHAR(10) NOT NULL,
  path VARCHAR(500) NOT NULL,
  description LONGTEXT,
  requestSchema JSON,
  responseSchema JSON,
  rateLimitPerMin INT DEFAULT 60,
  createdAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_product (productId),
  INDEX idx_path (path),
  FOREIGN KEY (productId) REFERENCES dev_api_products(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS dev_developer_apps (
  id INT AUTO_INCREMENT PRIMARY KEY,
  appName VARCHAR(255) NOT NULL,
  description LONGTEXT,
  ownerId INT NOT NULL,
  apiKey VARCHAR(255) NOT NULL UNIQUE,
  apiSecret VARCHAR(255) NOT NULL,
  rateLimitTier VARCHAR(100) DEFAULT 'free',
  isActive BOOLEAN DEFAULT true,
  createdAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updatedAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_owner (ownerId),
  INDEX idx_api_key (apiKey),
  INDEX idx_active (isActive)
);

CREATE TABLE IF NOT EXISTS dev_api_credentials (
  id INT AUTO_INCREMENT PRIMARY KEY,
  appId INT NOT NULL,
  credentialType VARCHAR(50) NOT NULL,
  credentialValue VARCHAR(500) NOT NULL,
  createdAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  expiresAt TIMESTAMP NULL,
  lastUsed TIMESTAMP NULL,
  INDEX idx_app (appId),
  FOREIGN KEY (appId) REFERENCES dev_developer_apps(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS dev_api_usage_logs (
  id BIGINT AUTO_INCREMENT PRIMARY KEY,
  appId INT NOT NULL,
  endpointId INT NOT NULL,
  timestamp TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  responseTime INT,
  statusCode INT,
  requestSize INT,
  responseSize INT,
  INDEX idx_app (appId),
  INDEX idx_endpoint (endpointId),
  INDEX idx_timestamp (timestamp),
  FOREIGN KEY (appId) REFERENCES dev_developer_apps(id) ON DELETE CASCADE,
  FOREIGN KEY (endpointId) REFERENCES dev_api_endpoints(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS dev_api_quotas (
  id INT AUTO_INCREMENT PRIMARY KEY,
  appId INT NOT NULL,
  quotaType VARCHAR(100) NOT NULL,
  limitValue DECIMAL(15, 2) NOT NULL,
  usedValue DECIMAL(15, 2) DEFAULT 0,
  resetDate TIMESTAMP NOT NULL,
  tierId VARCHAR(100),
  INDEX idx_app (appId),
  FOREIGN KEY (appId) REFERENCES dev_developer_apps(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS dev_documentation (
  id INT AUTO_INCREMENT PRIMARY KEY,
  productId INT NOT NULL,
  title VARCHAR(500) NOT NULL,
  contentMarkdown LONGTEXT NOT NULL,
  version VARCHAR(50) DEFAULT '1.0.0',
  publishedBy INT NOT NULL,
  publishedAt TIMESTAMP NULL,
  createdAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updatedAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_product (productId),
  FOREIGN KEY (productId) REFERENCES dev_api_products(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS dev_sdk_packages (
  id INT AUTO_INCREMENT PRIMARY KEY,
  language VARCHAR(50) NOT NULL,
  productId INT NOT NULL,
  version VARCHAR(50) NOT NULL,
  packageUrl VARCHAR(2048) NOT NULL,
  documentationUrl VARCHAR(2048),
  downloadCount INT DEFAULT 0,
  createdAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_product_language (productId, language),
  FOREIGN KEY (productId) REFERENCES dev_api_products(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS dev_api_versions (
  id INT AUTO_INCREMENT PRIMARY KEY,
  productId INT NOT NULL,
  versionNumber VARCHAR(50) NOT NULL,
  releaseNotes LONGTEXT,
  deprecationDate TIMESTAMP NULL,
  supportedUntil TIMESTAMP NULL,
  createdAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_product (productId),
  FOREIGN KEY (productId) REFERENCES dev_api_products(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS dev_developer_portal_users (
  id INT AUTO_INCREMENT PRIMARY KEY,
  userId INT NOT NULL UNIQUE,
  appCount INT DEFAULT 0,
  totalApiCallsLastMonth BIGINT DEFAULT 0,
  tierStatus VARCHAR(50) DEFAULT 'free',
  createdAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_user (userId)
);

CREATE TABLE IF NOT EXISTS dev_oauth_applications (
  id INT AUTO_INCREMENT PRIMARY KEY,
  appName VARCHAR(255) NOT NULL,
  redirectUris JSON NOT NULL,
  clientId VARCHAR(255) NOT NULL UNIQUE,
  clientSecret VARCHAR(255) NOT NULL,
  scopes JSON NOT NULL,
  createdBy INT NOT NULL,
  createdAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_created_by (createdBy)
);

CREATE TABLE IF NOT EXISTS dev_audit_log (
  id BIGINT AUTO_INCREMENT PRIMARY KEY,
  userId INT NOT NULL,
  action VARCHAR(100) NOT NULL,
  resourceType VARCHAR(100) NOT NULL,
  resourceId VARCHAR(255),
  changes JSON,
  timestamp TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_user (userId),
  INDEX idx_action (action),
  INDEX idx_timestamp (timestamp)
);
