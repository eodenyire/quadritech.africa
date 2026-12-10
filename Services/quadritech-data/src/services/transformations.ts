import { getDb } from "../db/client.js";
import { transformationRules } from "../db/schema.js";
import { nanoid } from "nanoid";
import { eq } from "drizzle-orm";
import { logAudit } from "./audit.js";

export interface CreateTransformationRuleInput {
  name: string;
  description?: string;
  ruleType:
    | "mapping"
    | "filter"
    | "aggregation"
    | "join"
    | "split"
    | "merge";
  sourceField?: string;
  targetField?: string;
  transformation: Record<string, unknown>;
  priority?: number;
}

export interface UpdateTransformationRuleInput {
  name?: string;
  description?: string;
  transformation?: Record<string, unknown>;
  isActive?: boolean;
  priority?: number;
}

export async function createTransformationRule(
  input: CreateTransformationRuleInput,
  userId: string
) {
  const db = getDb();
  const id = nanoid();

  const rule = {
    id,
    name: input.name,
    description: input.description || null,
    ruleType: input.ruleType,
    sourceField: input.sourceField || null,
    targetField: input.targetField || null,
    transformation: input.transformation,
    isActive: true,
    priority: input.priority || 0,
  };

  await db.insert(transformationRules).values(rule);

  await logAudit({
    action: "CREATE",
    entityType: "TransformationRule",
    entityId: id,
    userId,
    changes: { created: rule },
  });

  return rule;
}

export async function listTransformationRules(filters?: {
  ruleType?: string;
  isActive?: boolean;
  limit?: number;
}) {
  const db = getDb();

  let query = db.select().from(transformationRules);

  if (filters?.ruleType) {
    query = query.where((r) => r.ruleType.equals(filters.ruleType!));
  }

  if (filters?.isActive !== undefined) {
    query = query.where((r) => r.isActive.equals(filters.isActive!));
  }

  const limit = Math.min(filters?.limit ?? 100, 1000);
  return query.limit(limit);
}

export async function getTransformationRule(id: string) {
  const db = getDb();
  const rule = await db
    .select()
    .from(transformationRules)
    .where(eq(transformationRules.id, id));

  return rule[0] || null;
}

export async function updateTransformationRule(
  id: string,
  input: UpdateTransformationRuleInput,
  userId: string
) {
  const db = getDb();
  const existing = await getTransformationRule(id);

  if (!existing) {
    throw new Error("Transformation rule not found");
  }

  const updated = {
    ...(input.name !== undefined && { name: input.name }),
    ...(input.description !== undefined && { description: input.description }),
    ...(input.transformation !== undefined && {
      transformation: input.transformation,
    }),
    ...(input.isActive !== undefined && { isActive: input.isActive }),
    ...(input.priority !== undefined && { priority: input.priority }),
  };

  await db
    .update(transformationRules)
    .set(updated)
    .where(eq(transformationRules.id, id));

  await logAudit({
    action: "UPDATE",
    entityType: "TransformationRule",
    entityId: id,
    userId,
    changes: { before: existing, after: updated },
  });

  return { ...existing, ...updated };
}

export async function deleteTransformationRule(id: string, userId: string) {
  const db = getDb();
  const existing = await getTransformationRule(id);

  if (!existing) {
    throw new Error("Transformation rule not found");
  }

  await db.delete(transformationRules).where(eq(transformationRules.id, id));

  await logAudit({
    action: "DELETE",
    entityType: "TransformationRule",
    entityId: id,
    userId,
  });
}

export async function applyTransformationRule(
  ruleId: string,
  data: Record<string, unknown>[],
  userId: string
) {
  const rule = await getTransformationRule(ruleId);

  if (!rule) {
    throw new Error("Transformation rule not found");
  }

  if (!rule.isActive) {
    throw new Error("Transformation rule is not active");
  }

  let transformed = [...data];

  // Apply rule based on type
  switch (rule.ruleType) {
    case "mapping":
      transformed = data.map((row) => ({
        ...row,
        [rule.targetField || "mapped"]: (rule.transformation as any).formula
          ? eval((rule.transformation as any).formula)
          : row[rule.sourceField!],
      }));
      break;

    case "filter":
      transformed = data.filter((row) => {
        const condition = (rule.transformation as any).condition;
        return eval(condition);
      });
      break;

    case "aggregation":
      // Simplified aggregation
      const agg = (rule.transformation as any);
      if (agg.type === "sum") {
        const sum = data.reduce(
          (acc, row) => acc + (row[agg.field] as number || 0),
          0
        );
        transformed = [{ [agg.field]: sum }];
      }
      break;

    case "join":
      // Placeholder for join logic
      break;

    case "split":
      // Placeholder for split logic
      break;

    case "merge":
      // Placeholder for merge logic
      break;
  }

  await logAudit({
    action: "APPLY",
    entityType: "TransformationRule",
    entityId: ruleId,
    userId,
    metadata: { rowsProcessed: transformed.length },
  });

  return transformed;
}

export async function getActiveRulesByPriority() {
  const db = getDb();

  return db
    .select()
    .from(transformationRules)
    .where(eq(transformationRules.isActive, true));
}

export async function applyRuleChain(
  ruleIds: string[],
  data: Record<string, unknown>[],
  userId: string
) {
  let result = data;

  for (const ruleId of ruleIds) {
    result = await applyTransformationRule(ruleId, result, userId);
  }

  return result;
}
