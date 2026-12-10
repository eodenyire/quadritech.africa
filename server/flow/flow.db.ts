import { eq, and, desc, asc, like, gte, lte, sql } from "drizzle-orm";
import {
  workflows,
  workflowSteps,
  workflowTriggers,
  workflowExecutions,
  workflowStepRuns,
  automationRules,
  automationRuns,
  stepTemplates,
  flowAuditLog,
  flowAnalytics,
  Workflow,
  WorkflowExecution,
  WorkflowStepRun,
  AutomationRule,
  StepTemplate,
  FlowAuditLogEntry,
} from "./schema";
import { getDb } from "../db";

// Workflow operations
export async function createWorkflow(data: {
  name: string;
  description?: string;
  workspaceId: string;
  definitionJson: any;
  createdBy: string;
  isTemplate?: boolean;
}) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  const result = await db.insert(workflows).values({
    ...data,
    isTemplate: data.isTemplate || false,
  });

  return result;
}

export async function getWorkflowById(id: string) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  const result = await db.select().from(workflows).where(eq(workflows.id, id)).limit(1);
  return result[0];
}

export async function listWorkflows(
  workspaceId: string,
  options?: {
    status?: string;
    isTemplate?: boolean;
    search?: string;
    limit?: number;
    offset?: number;
  }
) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  let query = db.select().from(workflows).where(eq(workflows.workspaceId, workspaceId));

  if (options?.status) {
    query = query.where(eq(workflows.status, options.status as any));
  }

  if (options?.isTemplate !== undefined) {
    query = query.where(eq(workflows.isTemplate, options.isTemplate));
  }

  if (options?.search) {
    query = query.where(like(workflows.name, `%${options.search}%`));
  }

  query = query.orderBy(desc(workflows.createdAt));

  if (options?.limit) {
    query = query.limit(options.limit);
  }

  if (options?.offset) {
    query = query.offset(options.offset);
  }

  return query;
}

export async function updateWorkflow(
  id: string,
  data: {
    name?: string;
    description?: string;
    definitionJson?: any;
    status?: string;
  }
) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  const result = await db
    .update(workflows)
    .set({
      ...data,
      updatedAt: new Date(),
    })
    .where(eq(workflows.id, id));

  return result;
}

export async function publishWorkflow(id: string) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  const result = await db
    .update(workflows)
    .set({
      status: "published",
      publishedAt: new Date(),
      updatedAt: new Date(),
    })
    .where(eq(workflows.id, id));

  return result;
}

// Workflow Steps operations
export async function addWorkflowStep(data: any) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  const result = await db.insert(workflowSteps).values(data);
  return result;
}

export async function getWorkflowSteps(workflowId: string) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  const result = await db
    .select()
    .from(workflowSteps)
    .where(eq(workflowSteps.workflowId, workflowId))
    .orderBy(asc(workflowSteps.stepNumber));

  return result;
}

// Workflow Triggers operations
export async function createTrigger(data: any) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  const result = await db.insert(workflowTriggers).values(data);
  return result;
}

export async function getTriggersByWorkflow(workflowId: string) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  const result = await db
    .select()
    .from(workflowTriggers)
    .where(eq(workflowTriggers.workflowId, workflowId));

  return result;
}

export async function updateTrigger(
  id: string,
  data: {
    triggerConfig?: any;
    isActive?: boolean;
  }
) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  const result = await db
    .update(workflowTriggers)
    .set({
      ...data,
      updatedAt: new Date(),
    })
    .where(eq(workflowTriggers.id, id));

  return result;
}

export async function deleteTrigger(id: string) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  const result = await db.delete(workflowTriggers).where(eq(workflowTriggers.id, id));
  return result;
}

// Workflow Execution operations
export async function createExecution(data: any) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  const result = await db.insert(workflowExecutions).values(data);
  return result;
}

export async function getExecutionById(id: string) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  const result = await db.select().from(workflowExecutions).where(eq(workflowExecutions.id, id)).limit(1);
  return result[0];
}

export async function getExecutionsByWorkflow(
  workflowId: string,
  options?: {
    status?: string;
    limit?: number;
    offset?: number;
  }
) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  let query = db.select().from(workflowExecutions).where(eq(workflowExecutions.workflowId, workflowId));

  if (options?.status) {
    query = query.where(eq(workflowExecutions.status, options.status as any));
  }

  query = query.orderBy(desc(workflowExecutions.startedAt));

  if (options?.limit) {
    query = query.limit(options.limit);
  }

  if (options?.offset) {
    query = query.offset(options.offset);
  }

  return query;
}

export async function updateExecution(
  id: string,
  data: {
    status?: string;
    completedAt?: Date;
    resultData?: any;
    errorLog?: any;
    durationMs?: number;
  }
) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  const result = await db.update(workflowExecutions).set(data).where(eq(workflowExecutions.id, id));

  return result;
}

// Workflow Step Runs operations
export async function createStepRun(data: any) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  const result = await db.insert(workflowStepRuns).values(data);
  return result;
}

export async function getStepRunsByExecution(executionId: string) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  const result = await db
    .select()
    .from(workflowStepRuns)
    .where(eq(workflowStepRuns.executionId, executionId))
    .orderBy(asc(workflowStepRuns.startedAt));

  return result;
}

export async function updateStepRun(
  id: string,
  data: {
    status?: string;
    startedAt?: Date;
    completedAt?: Date;
    durationMs?: number;
    outputData?: any;
    errorMessage?: string;
    retryAttempt?: number;
  }
) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  const result = await db.update(workflowStepRuns).set(data).where(eq(workflowStepRuns.id, id));

  return result;
}

// Automation Rules operations
export async function createAutomationRule(data: any) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  const result = await db.insert(automationRules).values(data);
  return result;
}

export async function getAutomationRuleById(id: string) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  const result = await db.select().from(automationRules).where(eq(automationRules.id, id)).limit(1);
  return result[0];
}

export async function listAutomationRules(
  workspaceId: string,
  options?: {
    isEnabled?: boolean;
    limit?: number;
    offset?: number;
  }
) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  let query = db.select().from(automationRules).where(eq(automationRules.workspaceId, workspaceId));

  if (options?.isEnabled !== undefined) {
    query = query.where(eq(automationRules.isEnabled, options.isEnabled));
  }

  query = query.orderBy(desc(automationRules.createdAt));

  if (options?.limit) {
    query = query.limit(options.limit);
  }

  if (options?.offset) {
    query = query.offset(options.offset);
  }

  return query;
}

export async function updateAutomationRule(
  id: string,
  data: {
    name?: string;
    description?: string;
    conditionJson?: any;
    actionConfig?: any;
    isEnabled?: boolean;
  }
) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  const result = await db
    .update(automationRules)
    .set({
      ...data,
      updatedAt: new Date(),
    })
    .where(eq(automationRules.id, id));

  return result;
}

export async function toggleAutomationRule(id: string, isEnabled: boolean) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  const result = await db
    .update(automationRules)
    .set({
      isEnabled,
      updatedAt: new Date(),
    })
    .where(eq(automationRules.id, id));

  return result;
}

// Automation Runs operations
export async function createAutomationRun(data: any) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  const result = await db.insert(automationRuns).values(data);
  return result;
}

export async function getAutomationRunHistory(
  ruleId: string,
  options?: {
    limit?: number;
    offset?: number;
  }
) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  let query = db.select().from(automationRuns).where(eq(automationRuns.ruleId, ruleId)).orderBy(desc(automationRuns.triggeredAt));

  if (options?.limit) {
    query = query.limit(options.limit);
  }

  if (options?.offset) {
    query = query.offset(options.offset);
  }

  return query;
}

// Step Templates operations
export async function listStepTemplates(options?: { category?: string; limit?: number; offset?: number }) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  let query = db.select().from(stepTemplates);

  if (options?.category) {
    query = query.where(eq(stepTemplates.category, options.category));
  }

  query = query.orderBy(asc(stepTemplates.name));

  if (options?.limit) {
    query = query.limit(options.limit);
  }

  if (options?.offset) {
    query = query.offset(options.offset);
  }

  return query;
}

export async function getStepTemplate(id: string) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  const result = await db.select().from(stepTemplates).where(eq(stepTemplates.id, id)).limit(1);
  return result[0];
}

// Audit Log operations
export async function createAuditEntry(data: any) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  const result = await db.insert(flowAuditLog).values(data);
  return result;
}

export async function getAuditLog(
  filters?: {
    actorId?: string;
    resourceType?: string;
    resourceId?: string;
    action?: string;
    startDate?: Date;
    endDate?: Date;
    limit?: number;
    offset?: number;
  }
) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  let query = db.select().from(flowAuditLog);

  if (filters?.actorId) {
    query = query.where(eq(flowAuditLog.actorId, filters.actorId));
  }

  if (filters?.resourceType) {
    query = query.where(eq(flowAuditLog.resourceType, filters.resourceType));
  }

  if (filters?.resourceId) {
    query = query.where(eq(flowAuditLog.resourceId, filters.resourceId));
  }

  if (filters?.action) {
    query = query.where(eq(flowAuditLog.action, filters.action));
  }

  if (filters?.startDate) {
    query = query.where(gte(flowAuditLog.timestamp, filters.startDate));
  }

  if (filters?.endDate) {
    query = query.where(lte(flowAuditLog.timestamp, filters.endDate));
  }

  query = query.orderBy(desc(flowAuditLog.timestamp));

  if (filters?.limit) {
    query = query.limit(filters.limit);
  }

  if (filters?.offset) {
    query = query.offset(filters.offset);
  }

  return query;
}

// Analytics operations
export async function upsertAnalytics(data: any) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  const result = await db.insert(flowAnalytics).values(data).onDuplicateKeyUpdate({
    set: data,
  });

  return result;
}

export async function getAnalytics(
  workflowId: string,
  filters?: {
    startDate?: Date;
    endDate?: Date;
  }
) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  let query = db.select().from(flowAnalytics).where(eq(flowAnalytics.workflowId, workflowId));

  if (filters?.startDate) {
    query = query.where(gte(flowAnalytics.date, filters.startDate));
  }

  if (filters?.endDate) {
    query = query.where(lte(flowAnalytics.date, filters.endDate));
  }

  query = query.orderBy(desc(flowAnalytics.date));

  return query;
}
