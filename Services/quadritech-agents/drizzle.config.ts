import { defineConfig } from 'drizzle-kit';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export default defineConfig({
  schema: './src/db/schema.ts',
  out: './drizzle',
  driver: 'better-sqlite',
  dbCredentials: {
    url: process.env.DATABASE_URL || path.join(__dirname, 'data', 'agents.db'),
  },
  tablesFilter: ['agents', 'agent_definitions', 'agent_tasks', 'task_assignments', 'task_results', 'agent_communications', 'knowledge_base', 'agent_memory', 'model_providers', 'agent_metrics', 'audit_log'],
});
