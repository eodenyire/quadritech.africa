-- Quadritech Operations Service - Initial Schema

CREATE TABLE IF NOT EXISTS ops_workflows (
  id INT AUTO_INCREMENT PRIMARY KEY,
  workspaceId INT NOT NULL,
  name VARCHAR(255) NOT NULL,
  description LONGTEXT,
  status ENUM('active', 'paused', 'archived') DEFAULT 'active',
  triggerConfig JSON NOT NULL,
  actionConfig JSON NOT NULL,
  createdBy INT NOT NULL,
  archived BOOLEAN DEFAULT false,
  createdAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updatedAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_workspace (workspaceId),
  INDEX idx_status (status)
);

CREATE TABLE IF NOT EXISTS ops_workflow_runs (
  id INT AUTO_INCREMENT PRIMARY KEY,
  workflowId INT NOT NULL,
  status ENUM('pending', 'running', 'success', 'failed', 'cancelled') DEFAULT 'pending',
  startedAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  completedAt TIMESTAMP NULL,
  resultData JSON,
  errorLog LONGTEXT,
  duration INT,
  INDEX idx_workflow (workflowId),
  INDEX idx_status (status),
  FOREIGN KEY (workflowId) REFERENCES ops_workflows(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS ops_incidents (
  id INT AUTO_INCREMENT PRIMARY KEY,
  workspaceId INT NOT NULL,
  title VARCHAR(500) NOT NULL,
  description LONGTEXT,
  severity ENUM('critical', 'high', 'medium', 'low') NOT NULL,
  status ENUM('open', 'investigating', 'identified', 'resolved', 'closed') DEFAULT 'open',
  assignedTo INT,
  createdBy INT NOT NULL,
  rootCause LONGTEXT,
  resolution LONGTEXT,
  createdAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  resolvedAt TIMESTAMP NULL,
  updatedAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_workspace (workspaceId),
  INDEX idx_severity (severity),
  INDEX idx_status (status)
);

CREATE TABLE IF NOT EXISTS ops_incident_timeline (
  id BIGINT AUTO_INCREMENT PRIMARY KEY,
  incidentId INT NOT NULL,
  eventType VARCHAR(100) NOT NULL,
  description LONGTEXT,
  actorId INT,
  timestamp TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_incident (incidentId),
  FOREIGN KEY (incidentId) REFERENCES ops_incidents(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS ops_automations (
  id INT AUTO_INCREMENT PRIMARY KEY,
  workspaceId INT NOT NULL,
  name VARCHAR(255) NOT NULL,
  description LONGTEXT,
  ruleConfig JSON NOT NULL,
  actionConfig JSON NOT NULL,
  enabled BOOLEAN DEFAULT true,
  createdBy INT NOT NULL,
  createdAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updatedAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_workspace (workspaceId),
  INDEX idx_enabled (enabled)
);

CREATE TABLE IF NOT EXISTS ops_automation_executions (
  id INT AUTO_INCREMENT PRIMARY KEY,
  automationId INT NOT NULL,
  triggeredAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  success BOOLEAN NOT NULL,
  resultData JSON,
  errorMessage LONGTEXT,
  INDEX idx_automation (automationId),
  FOREIGN KEY (automationId) REFERENCES ops_automations(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS ops_infrastructure_checks (
  id INT AUTO_INCREMENT PRIMARY KEY,
  workspaceId INT NOT NULL,
  checkType VARCHAR(100) NOT NULL,
  name VARCHAR(255) NOT NULL,
  intervalSeconds INT DEFAULT 300,
  lastRun TIMESTAMP NULL,
  status ENUM('healthy', 'degraded', 'unhealthy', 'unknown') DEFAULT 'unknown',
  nextRun TIMESTAMP NULL,
  createdAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_workspace (workspaceId),
  INDEX idx_status (status)
);

CREATE TABLE IF NOT EXISTS ops_check_results (
  id INT AUTO_INCREMENT PRIMARY KEY,
  checkId INT NOT NULL,
  timestamp TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  status ENUM('healthy', 'degraded', 'unhealthy') NOT NULL,
  responseTime INT,
  details JSON,
  INDEX idx_check (checkId),
  INDEX idx_status (status),
  FOREIGN KEY (checkId) REFERENCES ops_infrastructure_checks(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS ops_operational_metrics (
  id INT AUTO_INCREMENT PRIMARY KEY,
  workspaceId INT NOT NULL,
  metricName VARCHAR(255) NOT NULL,
  value DECIMAL(20, 4) NOT NULL,
  unit VARCHAR(50) NOT NULL,
  timestamp TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  sourceService VARCHAR(100),
  INDEX idx_workspace_metric (workspaceId, metricName),
  INDEX idx_timestamp (timestamp)
);

CREATE TABLE IF NOT EXISTS ops_alerts (
  id INT AUTO_INCREMENT PRIMARY KEY,
  workspaceId INT NOT NULL,
  severity ENUM('critical', 'high', 'medium', 'low', 'info') NOT NULL,
  message LONGTEXT NOT NULL,
  status ENUM('active', 'acknowledged', 'resolved') DEFAULT 'active',
  resolvedAt TIMESTAMP NULL,
  metadata JSON,
  createdAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_workspace (workspaceId),
  INDEX idx_severity (severity),
  INDEX idx_status (status)
);

CREATE TABLE IF NOT EXISTS ops_audit_log (
  id BIGINT AUTO_INCREMENT PRIMARY KEY,
  workspaceId INT NOT NULL,
  actorId INT NOT NULL,
  action VARCHAR(100) NOT NULL,
  resourceType VARCHAR(100) NOT NULL,
  resourceId VARCHAR(255),
  changes JSON,
  metadata JSON,
  ipAddress VARCHAR(45),
  userAgent LONGTEXT,
  timestamp TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_workspace (workspaceId),
  INDEX idx_actor (actorId),
  INDEX idx_action (action),
  INDEX idx_timestamp (timestamp)
);
