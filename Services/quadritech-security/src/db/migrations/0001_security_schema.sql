-- Quadritech Security & Compliance Service - Initial Schema

CREATE TABLE IF NOT EXISTS sec_policies (
  id INT AUTO_INCREMENT PRIMARY KEY,
  workspaceId INT NOT NULL,
  name VARCHAR(255) NOT NULL,
  description LONGTEXT,
  policyType VARCHAR(100) NOT NULL,
  rules JSON NOT NULL,
  enforcementLevel ENUM('required', 'recommended', 'optional') DEFAULT 'recommended',
  createdBy INT NOT NULL,
  createdAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updatedAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_workspace (workspaceId),
  INDEX idx_type (policyType)
);

CREATE TABLE IF NOT EXISTS sec_compliance_frameworks (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(255) NOT NULL UNIQUE,
  standardName VARCHAR(255) NOT NULL,
  description LONGTEXT,
  requirements JSON NOT NULL,
  createdBy INT NOT NULL,
  createdAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_standard (standardName)
);

CREATE TABLE IF NOT EXISTS sec_framework_mappings (
  id INT AUTO_INCREMENT PRIMARY KEY,
  frameworkId INT NOT NULL,
  policyId INT NOT NULL,
  requirementId VARCHAR(255) NOT NULL,
  evidenceType VARCHAR(100) NOT NULL,
  INDEX idx_framework_policy (frameworkId, policyId),
  FOREIGN KEY (frameworkId) REFERENCES sec_compliance_frameworks(id) ON DELETE CASCADE,
  FOREIGN KEY (policyId) REFERENCES sec_policies(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS sec_vulnerabilities (
  id INT AUTO_INCREMENT PRIMARY KEY,
  workspaceId INT NOT NULL,
  title VARCHAR(500) NOT NULL,
  severity ENUM('critical', 'high', 'medium', 'low') NOT NULL,
  cveId VARCHAR(50),
  description LONGTEXT,
  affectedComponent VARCHAR(255) NOT NULL,
  discoveredBy INT NOT NULL,
  status ENUM('open', 'in_progress', 'remediated', 'accepted') DEFAULT 'open',
  remediationPlan LONGTEXT,
  createdAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updatedAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_workspace (workspaceId),
  INDEX idx_severity (severity),
  INDEX idx_status (status)
);

CREATE TABLE IF NOT EXISTS sec_vulnerability_tracking (
  id INT AUTO_INCREMENT PRIMARY KEY,
  vulnerabilityId INT NOT NULL,
  statusChange VARCHAR(100) NOT NULL,
  changedBy INT NOT NULL,
  timestamp TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_vulnerability (vulnerabilityId),
  FOREIGN KEY (vulnerabilityId) REFERENCES sec_vulnerabilities(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS sec_risk_assessments (
  id INT AUTO_INCREMENT PRIMARY KEY,
  workspaceId INT NOT NULL,
  title VARCHAR(500) NOT NULL,
  riskLevel ENUM('critical', 'high', 'medium', 'low') NOT NULL,
  probability INT NOT NULL,
  impact INT NOT NULL,
  mitigationSteps JSON NOT NULL,
  ownerId INT NOT NULL,
  createdAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updatedAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_workspace (workspaceId),
  INDEX idx_risk_level (riskLevel)
);

CREATE TABLE IF NOT EXISTS sec_policy_violations (
  id INT AUTO_INCREMENT PRIMARY KEY,
  workspaceId INT NOT NULL,
  policyId INT NOT NULL,
  violatingEntity VARCHAR(255) NOT NULL,
  violationType VARCHAR(100) NOT NULL,
  severity ENUM('critical', 'high', 'medium', 'low') NOT NULL,
  detectedAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  remediationStatus ENUM('open', 'in_progress', 'resolved') DEFAULT 'open',
  INDEX idx_workspace (workspaceId),
  INDEX idx_policy (policyId),
  INDEX idx_severity (severity),
  FOREIGN KEY (policyId) REFERENCES sec_policies(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS sec_access_reviews (
  id INT AUTO_INCREMENT PRIMARY KEY,
  workspaceId INT NOT NULL,
  reviewerId INT NOT NULL,
  reviewType VARCHAR(100) NOT NULL,
  scope VARCHAR(255) NOT NULL,
  findings JSON,
  recommendedActions JSON,
  completedAt TIMESTAMP NULL,
  createdAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_workspace (workspaceId),
  INDEX idx_reviewer (reviewerId)
);

CREATE TABLE IF NOT EXISTS sec_security_logs (
  id BIGINT AUTO_INCREMENT PRIMARY KEY,
  workspaceId INT NOT NULL,
  eventType VARCHAR(100) NOT NULL,
  actorId INT,
  resourceId VARCHAR(255),
  action VARCHAR(100) NOT NULL,
  details JSON,
  timestamp TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_workspace (workspaceId),
  INDEX idx_event_type (eventType),
  INDEX idx_timestamp (timestamp)
);

CREATE TABLE IF NOT EXISTS sec_encryption_keys (
  id INT AUTO_INCREMENT PRIMARY KEY,
  workspaceId INT NOT NULL,
  keyName VARCHAR(255) NOT NULL,
  keyType VARCHAR(100) NOT NULL,
  rotationSchedule VARCHAR(100) NOT NULL,
  lastRotated TIMESTAMP NULL,
  nextRotation TIMESTAMP NULL,
  status ENUM('active', 'retired', 'compromised') DEFAULT 'active',
  createdAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_workspace (workspaceId),
  INDEX idx_status (status)
);

CREATE TABLE IF NOT EXISTS sec_audit_control_mappings (
  id INT AUTO_INCREMENT PRIMARY KEY,
  workspaceId INT NOT NULL,
  securityPolicyId INT NOT NULL,
  auditRequirementId VARCHAR(255) NOT NULL,
  controlDescription LONGTEXT,
  testProcedure LONGTEXT,
  createdAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_workspace (workspaceId)
);

CREATE TABLE IF NOT EXISTS sec_audit_log (
  id BIGINT AUTO_INCREMENT PRIMARY KEY,
  workspaceId INT NOT NULL,
  actorId INT NOT NULL,
  action VARCHAR(100) NOT NULL,
  resourceType VARCHAR(100) NOT NULL,
  resourceId VARCHAR(255),
  changes JSON,
  timestamp TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_workspace (workspaceId),
  INDEX idx_actor (actorId),
  INDEX idx_action (action),
  INDEX idx_timestamp (timestamp)
);
