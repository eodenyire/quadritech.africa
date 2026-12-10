-- Cloud Management Service Database Initialization Script

-- Create extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- Create cloud_providers table
CREATE TABLE IF NOT EXISTS cloud_providers (
  id SERIAL PRIMARY KEY,
  provider_id VARCHAR(50) UNIQUE NOT NULL,
  name VARCHAR(100) NOT NULL,
  description TEXT,
  api_endpoint VARCHAR(255) NOT NULL,
  auth_type VARCHAR(50) NOT NULL,
  is_active BOOLEAN DEFAULT TRUE,
  supported_regions JSONB,
  metadata JSONB,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Create cloud_accounts table
CREATE TABLE IF NOT EXISTS cloud_accounts (
  id SERIAL PRIMARY KEY,
  account_id VARCHAR(100) UNIQUE NOT NULL,
  provider_id INTEGER NOT NULL REFERENCES cloud_providers(id),
  account_name VARCHAR(255) NOT NULL,
  account_email VARCHAR(255),
  region VARCHAR(50) DEFAULT 'us-east-1',
  credentials JSONB NOT NULL,
  organization_id VARCHAR(100),
  is_active BOOLEAN DEFAULT TRUE,
  last_synced_at TIMESTAMP,
  metadata JSONB,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Create cloud_regions table
CREATE TABLE IF NOT EXISTS cloud_regions (
  id SERIAL PRIMARY KEY,
  region_code VARCHAR(50) NOT NULL,
  provider_id INTEGER NOT NULL REFERENCES cloud_providers(id),
  region_name VARCHAR(255) NOT NULL,
  country VARCHAR(100),
  latitude DECIMAL(10, 8),
  longitude DECIMAL(11, 8),
  is_available BOOLEAN DEFAULT TRUE,
  cost_factor DECIMAL(5, 2) DEFAULT 1.0,
  metadata JSONB,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  UNIQUE(region_code, provider_id)
);

-- Create resource_groups table
CREATE TABLE IF NOT EXISTS resource_groups (
  id SERIAL PRIMARY KEY,
  group_id VARCHAR(100) UNIQUE NOT NULL,
  account_id INTEGER NOT NULL REFERENCES cloud_accounts(id),
  group_name VARCHAR(255) NOT NULL,
  description TEXT,
  tags JSONB,
  is_active BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Create resources table
CREATE TABLE IF NOT EXISTS resources (
  id SERIAL PRIMARY KEY,
  resource_id VARCHAR(255) UNIQUE NOT NULL,
  account_id INTEGER NOT NULL REFERENCES cloud_accounts(id),
  group_id INTEGER REFERENCES resource_groups(id),
  resource_type VARCHAR(100) NOT NULL,
  resource_name VARCHAR(255) NOT NULL,
  region VARCHAR(50) NOT NULL,
  state VARCHAR(50) DEFAULT 'running',
  specifications JSONB,
  tags JSONB,
  cost_per_month DECIMAL(12, 2) DEFAULT 0.00,
  last_modified TIMESTAMP,
  metadata JSONB,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Create resource_costs table
CREATE TABLE IF NOT EXISTS resource_costs (
  id SERIAL PRIMARY KEY,
  resource_id INTEGER NOT NULL REFERENCES resources(id),
  account_id INTEGER NOT NULL REFERENCES cloud_accounts(id),
  date TIMESTAMP NOT NULL,
  hourly DECIMAL(12, 4) DEFAULT 0.0000,
  daily DECIMAL(12, 4) DEFAULT 0.0000,
  monthly DECIMAL(12, 2) DEFAULT 0.00,
  currency VARCHAR(10) DEFAULT 'USD',
  region VARCHAR(50),
  metadata JSONB,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Create infrastructure_templates table
CREATE TABLE IF NOT EXISTS infrastructure_templates (
  id SERIAL PRIMARY KEY,
  template_id VARCHAR(100) UNIQUE NOT NULL,
  template_name VARCHAR(255) NOT NULL,
  description TEXT,
  category VARCHAR(100) NOT NULL,
  provider_id INTEGER NOT NULL REFERENCES cloud_providers(id),
  template_config JSONB NOT NULL,
  parameters JSONB,
  tags JSONB,
  is_public BOOLEAN DEFAULT FALSE,
  created_by VARCHAR(100),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Create deployments table
CREATE TABLE IF NOT EXISTS deployments (
  id SERIAL PRIMARY KEY,
  deployment_id VARCHAR(100) UNIQUE NOT NULL,
  account_id INTEGER NOT NULL REFERENCES cloud_accounts(id),
  template_id INTEGER REFERENCES infrastructure_templates(id),
  deployment_name VARCHAR(255) NOT NULL,
  status VARCHAR(50) DEFAULT 'pending',
  deployment_config JSONB,
  deployed_resources JSONB,
  stack_id VARCHAR(255),
  deployed_by VARCHAR(100),
  region VARCHAR(50),
  estimated_cost DECIMAL(12, 2) DEFAULT 0.00,
  actual_cost DECIMAL(12, 2),
  error_message TEXT,
  metadata JSONB,
  started_at TIMESTAMP,
  completed_at TIMESTAMP,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Create disaster_recovery table
CREATE TABLE IF NOT EXISTS disaster_recovery (
  id SERIAL PRIMARY KEY,
  plan_id VARCHAR(100) UNIQUE NOT NULL,
  account_id INTEGER NOT NULL REFERENCES cloud_accounts(id),
  plan_name VARCHAR(255) NOT NULL,
  description TEXT,
  plan_type VARCHAR(50) NOT NULL,
  primary_region VARCHAR(50) NOT NULL,
  recovery_region VARCHAR(50) NOT NULL,
  rto_minutes INTEGER,
  rpo_minutes INTEGER,
  resource_ids JSONB,
  is_active BOOLEAN DEFAULT TRUE,
  last_tested_at TIMESTAMP,
  last_executed_at TIMESTAMP,
  metadata JSONB,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Create cost_optimization_rules table
CREATE TABLE IF NOT EXISTS cost_optimization_rules (
  id SERIAL PRIMARY KEY,
  rule_id VARCHAR(100) UNIQUE NOT NULL,
  account_id INTEGER NOT NULL REFERENCES cloud_accounts(id),
  rule_name VARCHAR(255) NOT NULL,
  description TEXT,
  rule_type VARCHAR(100) NOT NULL,
  condition JSONB NOT NULL,
  action VARCHAR(255) NOT NULL,
  is_enabled BOOLEAN DEFAULT TRUE,
  estimated_monthly_savings DECIMAL(12, 2) DEFAULT 0.00,
  potential_monthly_savings DECIMAL(12, 2) DEFAULT 0.00,
  last_evaluated_at TIMESTAMP,
  metadata JSONB,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Create cloud_audit_log table
CREATE TABLE IF NOT EXISTS cloud_audit_log (
  id SERIAL PRIMARY KEY,
  audit_id VARCHAR(100) UNIQUE NOT NULL,
  account_id INTEGER REFERENCES cloud_accounts(id),
  action VARCHAR(255) NOT NULL,
  resource_type VARCHAR(100),
  resource_id VARCHAR(255),
  actor VARCHAR(255) NOT NULL,
  actor_type VARCHAR(50) NOT NULL,
  status VARCHAR(50) NOT NULL,
  details JSONB,
  changes JSONB,
  ip_address VARCHAR(50),
  user_agent TEXT,
  error_message TEXT,
  metadata JSONB,
  timestamp TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Create indexes for better query performance
CREATE INDEX idx_cloud_providers_active ON cloud_providers(is_active);
CREATE INDEX idx_cloud_accounts_provider ON cloud_accounts(provider_id);
CREATE INDEX idx_cloud_accounts_active ON cloud_accounts(is_active);
CREATE INDEX idx_resources_account ON resources(account_id);
CREATE INDEX idx_resources_type ON resources(resource_type);
CREATE INDEX idx_resources_group ON resources(group_id);
CREATE INDEX idx_resource_costs_resource ON resource_costs(resource_id);
CREATE INDEX idx_resource_costs_account ON resource_costs(account_id);
CREATE INDEX idx_resource_costs_date ON resource_costs(date);
CREATE INDEX idx_infrastructure_templates_provider ON infrastructure_templates(provider_id);
CREATE INDEX idx_infrastructure_templates_category ON infrastructure_templates(category);
CREATE INDEX idx_deployments_account ON deployments(account_id);
CREATE INDEX idx_deployments_status ON deployments(status);
CREATE INDEX idx_deployments_template ON deployments(template_id);
CREATE INDEX idx_disaster_recovery_account ON disaster_recovery(account_id);
CREATE INDEX idx_cost_optimization_rules_account ON cost_optimization_rules(account_id);
CREATE INDEX idx_cloud_audit_log_account ON cloud_audit_log(account_id);
CREATE INDEX idx_cloud_audit_log_timestamp ON cloud_audit_log(timestamp);
CREATE INDEX idx_cloud_audit_log_action ON cloud_audit_log(action);

-- Grant permissions
GRANT ALL PRIVILEGES ON ALL TABLES IN SCHEMA public TO postgres;
GRANT ALL PRIVILEGES ON ALL SEQUENCES IN SCHEMA public TO postgres;
