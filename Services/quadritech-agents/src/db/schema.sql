-- Agent Platform Database Schema
-- Service #11 - Multi-agent orchestration system

-- 1. Model Providers Table
CREATE TABLE IF NOT EXISTS model_providers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name VARCHAR(255) NOT NULL UNIQUE,
  type VARCHAR(50) NOT NULL, -- 'openai', 'anthropic', 'huggingface', 'ollama', 'custom'
  base_url VARCHAR(2048),
  api_key_encrypted VARCHAR(1024),
  rate_limit INT DEFAULT 100,
  rate_limit_window INT DEFAULT 60, -- seconds
  is_active BOOLEAN DEFAULT true,
  metadata JSONB,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 2. Agents Table
CREATE TABLE IF NOT EXISTS agents (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name VARCHAR(255) NOT NULL,
  description TEXT,
  type VARCHAR(50) NOT NULL, -- 'autonomous', 'reactive', 'deliberative', 'hybrid'
  status VARCHAR(50) DEFAULT 'idle', -- 'idle', 'active', 'busy', 'error', 'paused'
  model_provider_id UUID REFERENCES model_providers(id),
  model_name VARCHAR(255),
  temperature DECIMAL(3,2) DEFAULT 0.7,
  max_tokens INT DEFAULT 2048,
  system_prompt TEXT,
  capabilities JSONB, -- array of capability tags
  config JSONB,
  health_status VARCHAR(50) DEFAULT 'healthy', -- 'healthy', 'degraded', 'unhealthy'
  last_heartbeat TIMESTAMP,
  metadata JSONB,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  created_by UUID,
  INDEX idx_agents_status (status),
  INDEX idx_agents_type (type)
);

-- 3. Agent Definitions Table
CREATE TABLE IF NOT EXISTS agent_definitions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  agent_id UUID NOT NULL REFERENCES agents(id) ON DELETE CASCADE,
  version INT DEFAULT 1,
  definition JSONB NOT NULL, -- complete agent configuration
  instructions TEXT,
  tools JSONB, -- available tools/functions
  permissions JSONB, -- role-based access control
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  created_by UUID,
  INDEX idx_agent_definitions_agent_id (agent_id),
  INDEX idx_agent_definitions_version (version)
);

-- 4. Tasks Table
CREATE TABLE IF NOT EXISTS tasks (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name VARCHAR(255) NOT NULL,
  description TEXT,
  status VARCHAR(50) DEFAULT 'pending', -- 'pending', 'assigned', 'in_progress', 'completed', 'failed', 'cancelled'
  priority INT DEFAULT 0, -- 0-100, higher = more important
  type VARCHAR(100), -- task classification
  input JSONB,
  expected_output JSONB,
  deadline TIMESTAMP,
  retry_count INT DEFAULT 0,
  max_retries INT DEFAULT 3,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  created_by UUID,
  INDEX idx_tasks_status (status),
  INDEX idx_tasks_priority (priority),
  INDEX idx_tasks_created_at (created_at)
);

-- 5. Task Assignments Table
CREATE TABLE IF NOT EXISTS task_assignments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  task_id UUID NOT NULL REFERENCES tasks(id) ON DELETE CASCADE,
  agent_id UUID NOT NULL REFERENCES agents(id),
  assigned_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  started_at TIMESTAMP,
  completed_at TIMESTAMP,
  estimated_duration INT, -- seconds
  actual_duration INT, -- seconds
  status VARCHAR(50) DEFAULT 'pending', -- 'pending', 'accepted', 'in_progress', 'completed', 'failed'
  notes TEXT,
  INDEX idx_task_assignments_task_id (task_id),
  INDEX idx_task_assignments_agent_id (agent_id),
  INDEX idx_task_assignments_status (status)
);

-- 6. Task Results Table
CREATE TABLE IF NOT EXISTS task_results (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  task_id UUID NOT NULL REFERENCES tasks(id) ON DELETE CASCADE,
  assignment_id UUID REFERENCES task_assignments(id),
  agent_id UUID NOT NULL REFERENCES agents(id),
  status VARCHAR(50), -- 'success', 'failed', 'partial', 'timeout'
  result JSONB,
  error_message TEXT,
  execution_time_ms INT,
  tokens_used INT,
  confidence_score DECIMAL(3,2),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  metadata JSONB,
  INDEX idx_task_results_task_id (task_id),
  INDEX idx_task_results_agent_id (agent_id),
  INDEX idx_task_results_status (status)
);

-- 7. Agent Communications Table
CREATE TABLE IF NOT EXISTS agent_communications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  sender_id UUID NOT NULL REFERENCES agents(id),
  recipient_id UUID REFERENCES agents(id),
  message_type VARCHAR(50), -- 'query', 'response', 'broadcast', 'coordination'
  subject VARCHAR(255),
  content TEXT,
  protocol VARCHAR(50), -- 'rpc', 'pubsub', 'queue', 'direct'
  priority INT DEFAULT 0,
  status VARCHAR(50) DEFAULT 'pending', -- 'pending', 'sent', 'received', 'acknowledged', 'failed'
  sent_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  received_at TIMESTAMP,
  acknowledged_at TIMESTAMP,
  metadata JSONB,
  INDEX idx_communications_sender (sender_id),
  INDEX idx_communications_recipient (recipient_id),
  INDEX idx_communications_status (status),
  INDEX idx_communications_sent_at (sent_at)
);

-- 8. Knowledge Base Table
CREATE TABLE IF NOT EXISTS knowledge_base (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title VARCHAR(255) NOT NULL,
  content TEXT NOT NULL,
  category VARCHAR(100),
  tags JSONB, -- array of tags
  source VARCHAR(255),
  embeddings VECTOR, -- for semantic search (pgvector)
  relevance_score DECIMAL(3,2),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  created_by UUID,
  INDEX idx_knowledge_base_category (category),
  INDEX idx_knowledge_base_created_at (created_at)
);

-- 9. Agent Memory Table
CREATE TABLE IF NOT EXISTS agent_memory (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  agent_id UUID NOT NULL REFERENCES agents(id) ON DELETE CASCADE,
  memory_type VARCHAR(50), -- 'short_term', 'long_term', 'episodic', 'semantic'
  key VARCHAR(255),
  value JSONB,
  relevance_score DECIMAL(3,2),
  expiry TIMESTAMP,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_agent_memory_agent_id (agent_id),
  INDEX idx_agent_memory_type (memory_type),
  INDEX idx_agent_memory_key (key),
  UNIQUE(agent_id, memory_type, key)
);

-- 10. Agent Metrics Table
CREATE TABLE IF NOT EXISTS agent_metrics (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  agent_id UUID NOT NULL REFERENCES agents(id) ON DELETE CASCADE,
  metric_name VARCHAR(100) NOT NULL,
  metric_value DECIMAL(15,2),
  unit VARCHAR(50),
  dimension JSONB, -- tags for grouping (time period, task type, etc.)
  timestamp TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_agent_metrics_agent_id (agent_id),
  INDEX idx_agent_metrics_name (metric_name),
  INDEX idx_agent_metrics_timestamp (timestamp)
);

-- 11. Audit Log Table
CREATE TABLE IF NOT EXISTS audit_log (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  event_type VARCHAR(100) NOT NULL,
  entity_type VARCHAR(100),
  entity_id UUID,
  actor_id UUID,
  action VARCHAR(50), -- 'create', 'read', 'update', 'delete'
  changes JSONB,
  status VARCHAR(50), -- 'success', 'failure'
  error_message TEXT,
  ip_address VARCHAR(45),
  user_agent TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_audit_log_event_type (event_type),
  INDEX idx_audit_log_entity_id (entity_id),
  INDEX idx_audit_log_actor_id (actor_id),
  INDEX idx_audit_log_created_at (created_at)
);

-- 12. Agent Coordination Table
CREATE TABLE IF NOT EXISTS agent_coordination (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  coordination_id UUID UNIQUE,
  coordination_type VARCHAR(50), -- 'sequential', 'parallel', 'hierarchical', 'negotiation'
  primary_agent_id UUID NOT NULL REFERENCES agents(id),
  participant_agents JSONB, -- array of agent IDs
  status VARCHAR(50) DEFAULT 'pending', -- 'pending', 'in_progress', 'completed', 'failed'
  objective TEXT,
  strategy JSONB,
  result JSONB,
  started_at TIMESTAMP,
  completed_at TIMESTAMP,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_coordination_type (coordination_type),
  INDEX idx_coordination_status (status)
);

-- 13. Model Configurations Table
CREATE TABLE IF NOT EXISTS model_configurations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  model_provider_id UUID REFERENCES model_providers(id),
  agent_id UUID REFERENCES agents(id),
  model_name VARCHAR(255) NOT NULL,
  parameters JSONB, -- temperature, max_tokens, top_p, etc.
  is_default BOOLEAN DEFAULT false,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_model_configs_agent_id (agent_id)
);

-- 14. Session Management Table
CREATE TABLE IF NOT EXISTS agent_sessions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  agent_id UUID NOT NULL REFERENCES agents(id) ON DELETE CASCADE,
  session_key VARCHAR(255) UNIQUE,
  status VARCHAR(50) DEFAULT 'active', -- 'active', 'paused', 'closed'
  context JSONB,
  started_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  ended_at TIMESTAMP,
  duration_seconds INT,
  INDEX idx_agent_sessions_agent_id (agent_id),
  INDEX idx_agent_sessions_status (status)
);

-- Create indexes for common queries
CREATE INDEX idx_agents_created_at ON agents(created_at);
CREATE INDEX idx_agents_health ON agents(health_status);
CREATE INDEX idx_tasks_deadline ON tasks(deadline);
CREATE INDEX idx_communications_created_at ON agent_communications(created_at);
CREATE INDEX idx_metrics_timestamp ON agent_metrics(timestamp);

-- Create materialized view for agent performance metrics
CREATE MATERIALIZED VIEW agent_performance_summary AS
SELECT 
  a.id,
  a.name,
  COUNT(DISTINCT tr.id) as total_tasks_completed,
  AVG(CASE WHEN tr.status = 'success' THEN 1 ELSE 0 END) as success_rate,
  AVG(tr.execution_time_ms) as avg_execution_time,
  SUM(tr.tokens_used) as total_tokens_used,
  AVG(tr.confidence_score) as avg_confidence,
  MAX(ta.completed_at) as last_activity
FROM agents a
LEFT JOIN task_results tr ON a.id = tr.agent_id
LEFT JOIN task_assignments ta ON tr.assignment_id = ta.id
GROUP BY a.id, a.name;

-- Timestamps for tracking
ALTER TABLE model_providers ADD COLUMN IF NOT EXISTS deleted_at TIMESTAMP;
ALTER TABLE agents ADD COLUMN IF NOT EXISTS deleted_at TIMESTAMP;
ALTER TABLE tasks ADD COLUMN IF NOT EXISTS deleted_at TIMESTAMP;
