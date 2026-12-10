import { getDb } from "../db/client.js";
import { dataPipelines, pipelineRuns } from "../db/schema.js";
import { nanoid } from "nanoid";
import { eq } from "drizzle-orm";
import { logAudit } from "./audit.js";

export interface CreatePipelineInput {
  name: string;
  description?: string;
  sourceId: string;
  targetTableId?: string;
  transformationRules?: Record<string, unknown>;
  schedule?: string;
}

export interface UpdatePipelineInput {
  name?: string;
  description?: string;
  status?: "draft" | "scheduled" | "running" | "paused" | "failed";
  transformationRules?: Record<string, unknown>;
  schedule?: string;
  isActive?: boolean;
}

export async function createDataPipeline(
  input: CreatePipelineInput,
  userId: string
) {
  const db = getDb();
  const id = nanoid();

  const newPipeline = {
    id,
    name: input.name,
    description: input.description || null,
    sourceId: input.sourceId,
    targetTableId: input.targetTableId || null,
    status: "draft" as const,
    transformationRules: input.transformationRules || null,
    schedule: input.schedule || null,
    isActive: true,
    createdBy: userId,
  };

  await db.insert(dataPipelines).values(newPipeline);

  await logAudit({
    action: "CREATE",
    entityType: "DataPipeline",
    entityId: id,
    userId,
    changes: { created: newPipeline },
  });

  return newPipeline;
}

export async function listDataPipelines(filters?: {
  sourceId?: string;
  status?: string;
  isActive?: boolean;
}) {
  const db = getDb();

  let query = db.select().from(dataPipelines);

  if (filters?.sourceId) {
    query = query.where((p) => p.sourceId.equals(filters.sourceId!));
  }

  if (filters?.status) {
    query = query.where((p) => p.status.equals(filters.status as any));
  }

  if (filters?.isActive !== undefined) {
    query = query.where((p) => p.isActive.equals(filters.isActive!));
  }

  return query;
}

export async function getDataPipeline(id: string) {
  const db = getDb();
  const pipeline = await db
    .select()
    .from(dataPipelines)
    .where(eq(dataPipelines.id, id));

  return pipeline[0] || null;
}

export async function updateDataPipeline(
  id: string,
  input: UpdatePipelineInput,
  userId: string
) {
  const db = getDb();
  const existing = await getDataPipeline(id);

  if (!existing) {
    throw new Error("Pipeline not found");
  }

  const updated = {
    ...(input.name !== undefined && { name: input.name }),
    ...(input.description !== undefined && { description: input.description }),
    ...(input.status !== undefined && { status: input.status }),
    ...(input.transformationRules !== undefined && {
      transformationRules: input.transformationRules,
    }),
    ...(input.schedule !== undefined && { schedule: input.schedule }),
    ...(input.isActive !== undefined && { isActive: input.isActive }),
  };

  await db.update(dataPipelines).set(updated).where(eq(dataPipelines.id, id));

  await logAudit({
    action: "UPDATE",
    entityType: "DataPipeline",
    entityId: id,
    userId,
    changes: { before: existing, after: updated },
  });

  return { ...existing, ...updated };
}

export async function deleteDataPipeline(id: string, userId: string) {
  const db = getDb();
  const existing = await getDataPipeline(id);

  if (!existing) {
    throw new Error("Pipeline not found");
  }

  await db.delete(dataPipelines).where(eq(dataPipelines.id, id));

  await logAudit({
    action: "DELETE",
    entityType: "DataPipeline",
    entityId: id,
    userId,
    changes: { deleted: existing },
  });
}

export async function schedulePipeline(
  id: string,
  schedule: string,
  userId: string
) {
  const db = getDb();
  const existing = await getDataPipeline(id);

  if (!existing) {
    throw new Error("Pipeline not found");
  }

  await db
    .update(dataPipelines)
    .set({ schedule, status: "scheduled" })
    .where(eq(dataPipelines.id, id));

  await logAudit({
    action: "SCHEDULE",
    entityType: "DataPipeline",
    entityId: id,
    userId,
    metadata: { schedule },
  });
}

export async function pausePipeline(id: string, userId: string) {
  return updateDataPipeline(id, { status: "paused" }, userId);
}

export async function resumePipeline(id: string, userId: string) {
  return updateDataPipeline(id, { status: "scheduled" }, userId);
}

// Pipeline Run Management
export interface CreatePipelineRunInput {
  pipelineId: string;
}

export async function createPipelineRun(input: CreatePipelineRunInput) {
  const db = getDb();
  const id = nanoid();

  const run = {
    id,
    pipelineId: input.pipelineId,
    status: "pending" as const,
    recordsProcessed: 0,
    recordsFailed: 0,
  };

  await db.insert(pipelineRuns).values(run);
  return run;
}

export async function getPipelineRun(id: string) {
  const db = getDb();
  const run = await db
    .select()
    .from(pipelineRuns)
    .where(eq(pipelineRuns.id, id));

  return run[0] || null;
}

export async function listPipelineRuns(
  pipelineId: string,
  filters?: { status?: string; limit?: number }
) {
  const db = getDb();

  let query = db.select().from(pipelineRuns).where(eq(pipelineRuns.pipelineId, pipelineId));

  if (filters?.status) {
    query = query.where((r) => r.status.equals(filters.status as any));
  }

  const limit = Math.min(filters?.limit ?? 100, 1000);
  query = query.limit(limit);

  return query;
}

export async function updatePipelineRunStatus(
  id: string,
  status: "pending" | "running" | "completed" | "failed" | "skipped",
  update?: {
    recordsProcessed?: number;
    recordsFailed?: number;
    errorMessage?: string;
    duration?: number;
  }
) {
  const db = getDb();

  const updateData = {
    status,
    ...(update?.recordsProcessed !== undefined && {
      recordsProcessed: update.recordsProcessed,
    }),
    ...(update?.recordsFailed !== undefined && {
      recordsFailed: update.recordsFailed,
    }),
    ...(update?.errorMessage !== undefined && {
      errorMessage: update.errorMessage,
    }),
    ...(update?.duration !== undefined && { duration: update.duration }),
    ...(status === "running" && { startedAt: new Date() }),
    ...(
      (status === "completed" || status === "failed" || status === "skipped") &&
      { completedAt: new Date() }
    ),
  };

  await db.update(pipelineRuns).set(updateData).where(eq(pipelineRuns.id, id));

  return updateData;
}

export async function getPipelineRunsStats(pipelineId: string) {
  const db = getDb();

  const runs = await db
    .select()
    .from(pipelineRuns)
    .where(eq(pipelineRuns.pipelineId, pipelineId));

  const stats = {
    total: runs.length,
    completed: runs.filter((r) => r.status === "completed").length,
    failed: runs.filter((r) => r.status === "failed").length,
    running: runs.filter((r) => r.status === "running").length,
    totalRecordsProcessed: runs.reduce((sum, r) => sum + (r.recordsProcessed || 0), 0),
  };

  return stats;
}
