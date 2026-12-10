-- Quadritech AI Service - Initial Schema

-- AI Models Table
CREATE TABLE IF NOT EXISTS ai_models (
  id INT AUTO_INCREMENT PRIMARY KEY,
  modelName VARCHAR(255) NOT NULL UNIQUE,
  provider ENUM('openai', 'anthropic', 'google', 'local') NOT NULL,
  capabilities JSON DEFAULT '[]',
  maxTokens INT NOT NULL,
  costPer1kTokens DECIMAL(10, 6) NOT NULL,
  isActive BOOLEAN DEFAULT true,
  createdBy INT NOT NULL,
  createdAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updatedAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_provider (provider),
  INDEX idx_active (isActive)
);

-- AI Conversations Table
CREATE TABLE IF NOT EXISTS ai_conversations (
  id INT AUTO_INCREMENT PRIMARY KEY,
  userId INT NOT NULL,
  workspaceId INT NOT NULL,
  title VARCHAR(500) NOT NULL,
  modelId INT NOT NULL,
  messageCount INT DEFAULT 0,
  totalTokensUsed INT DEFAULT 0,
  totalCost DECIMAL(15, 8) DEFAULT 0,
  archived BOOLEAN DEFAULT false,
  createdAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updatedAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_user (userId),
  INDEX idx_workspace (workspaceId),
  INDEX idx_model (modelId),
  INDEX idx_archived (archived),
  FOREIGN KEY (modelId) REFERENCES ai_models(id)
);

-- AI Messages Table
CREATE TABLE IF NOT EXISTS ai_messages (
  id BIGINT AUTO_INCREMENT PRIMARY KEY,
  conversationId INT NOT NULL,
  role ENUM('user', 'assistant', 'system') NOT NULL,
  content LONGTEXT NOT NULL,
  tokensUsed INT DEFAULT 0,
  responseTimes INT DEFAULT 0,
  metadata JSON,
  createdAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_conversation (conversationId),
  INDEX idx_role (role),
  FOREIGN KEY (conversationId) REFERENCES ai_conversations(id) ON DELETE CASCADE
);

-- Prompt Templates Table
CREATE TABLE IF NOT EXISTS prompt_templates (
  id INT AUTO_INCREMENT PRIMARY KEY,
  templateName VARCHAR(255) NOT NULL,
  category VARCHAR(100) NOT NULL,
  content LONGTEXT NOT NULL,
  variables JSON DEFAULT '[]',
  createdBy INT NOT NULL,
  sharedWithWorkspace INT,
  isPublic BOOLEAN DEFAULT false,
  createdAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updatedAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_category (category),
  INDEX idx_created_by (createdBy),
  INDEX idx_public (isPublic)
);

-- Prompt Versions Table
CREATE TABLE IF NOT EXISTS prompt_versions (
  id INT AUTO_INCREMENT PRIMARY KEY,
  templateId INT NOT NULL,
  versionNumber INT NOT NULL,
  content LONGTEXT NOT NULL,
  createdBy INT NOT NULL,
  createdAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_template (templateId),
  FOREIGN KEY (templateId) REFERENCES prompt_templates(id) ON DELETE CASCADE
);

-- Model Configurations Table
CREATE TABLE IF NOT EXISTS model_configurations (
  id INT AUTO_INCREMENT PRIMARY KEY,
  modelId INT NOT NULL,
  workspaceId INT NOT NULL,
  temperature DECIMAL(3, 2) DEFAULT 0.7,
  maxTokens INT DEFAULT 2000,
  topP DECIMAL(3, 2) DEFAULT 1,
  customInstructions LONGTEXT,
  createdAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updatedAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_model_workspace (modelId, workspaceId),
  FOREIGN KEY (modelId) REFERENCES ai_models(id)
);

-- Knowledge Base Table
CREATE TABLE IF NOT EXISTS knowledge_base (
  id INT AUTO_INCREMENT PRIMARY KEY,
  workspaceId INT NOT NULL,
  documentName VARCHAR(500) NOT NULL,
  content LONGTEXT NOT NULL,
  embeddingVector JSON,
  sourceUrl VARCHAR(2048),
  uploadedBy INT NOT NULL,
  indexedAt TIMESTAMP NULL,
  createdAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updatedAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_workspace (workspaceId)
);

-- Conversation Ratings Table
CREATE TABLE IF NOT EXISTS conversation_ratings (
  id INT AUTO_INCREMENT PRIMARY KEY,
  messageId BIGINT NOT NULL,
  conversationId INT NOT NULL,
  rating ENUM('positive', 'neutral', 'negative') NOT NULL,
  feedbackText LONGTEXT,
  userId INT NOT NULL,
  createdAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_message (messageId),
  INDEX idx_conversation (conversationId),
  FOREIGN KEY (conversationId) REFERENCES ai_conversations(id) ON DELETE CASCADE
);

-- Fine-Tuning Jobs Table
CREATE TABLE IF NOT EXISTS fine_tuning_jobs (
  id INT AUTO_INCREMENT PRIMARY KEY,
  modelId INT NOT NULL,
  trainingDataId INT,
  status ENUM('queued', 'training', 'completed', 'failed') DEFAULT 'queued',
  createdBy INT NOT NULL,
  startedAt TIMESTAMP NULL,
  completedAt TIMESTAMP NULL,
  errorMessage LONGTEXT,
  createdAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_model (modelId),
  INDEX idx_status (status),
  FOREIGN KEY (modelId) REFERENCES ai_models(id)
);

-- AI Usage Analytics Table
CREATE TABLE IF NOT EXISTS ai_usage_analytics (
  id INT AUTO_INCREMENT PRIMARY KEY,
  workspaceId INT NOT NULL,
  modelId INT NOT NULL,
  date TIMESTAMP NOT NULL,
  totalMessages INT DEFAULT 0,
  totalTokens INT DEFAULT 0,
  totalCost DECIMAL(15, 8) DEFAULT 0,
  createdAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_workspace_model_date (workspaceId, modelId, date),
  FOREIGN KEY (modelId) REFERENCES ai_models(id)
);

-- AI Audit Log Table
CREATE TABLE IF NOT EXISTS ai_audit_log (
  id BIGINT AUTO_INCREMENT PRIMARY KEY,
  userId INT NOT NULL,
  action VARCHAR(100) NOT NULL,
  resourceType VARCHAR(100) NOT NULL,
  resourceId VARCHAR(255),
  tokensUsed INT DEFAULT 0,
  cost DECIMAL(15, 8) DEFAULT 0,
  metadata JSON,
  ipAddress VARCHAR(45),
  userAgent LONGTEXT,
  timestamp TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_user (userId),
  INDEX idx_action (action),
  INDEX idx_timestamp (timestamp)
);
