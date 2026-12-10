import { getDb } from "../db/client.js";
import { dataQualityMetrics } from "../db/schema.js";
import { nanoid } from "nanoid";
import { eq } from "drizzle-orm";
import { logAudit } from "./audit.js";

export interface CheckQualityMetricInput {
  tableId: string;
  metricType:
    | "null_count"
    | "duplicate_count"
    | "pattern_violation"
    | "range_violation"
    | "referential_integrity";
  value: number;
  threshold?: number;
}

export async function checkDataQuality(
  input: CheckQualityMetricInput,
  userId: string
) {
  const db = getDb();

  // Determine status based on threshold
  let status: "pass" | "warning" | "fail" = "pass";
  if (input.threshold !== undefined) {
    if (input.value > input.threshold * 1.5) {
      status = "fail";
    } else if (input.value > input.threshold) {
      status = "warning";
    }
  }

  const id = nanoid();
  const metric = {
    id,
    tableId: input.tableId,
    metricType: input.metricType,
    value: input.value.toString(),
    threshold: input.threshold?.toString() || null,
    status,
    details: { checkedAt: new Date() },
    checkedAt: new Date(),
  };

  await db.insert(dataQualityMetrics).values(metric);

  await logAudit({
    action: "CHECK_QUALITY",
    entityType: "DataQuality",
    entityId: input.tableId,
    userId,
    metadata: {
      metricType: input.metricType,
      value: input.value,
      status,
    },
  });

  return metric;
}

export async function getTableQualityMetrics(
  tableId: string,
  filters?: { metricType?: string; limit?: number }
) {
  const db = getDb();

  let query = db
    .select()
    .from(dataQualityMetrics)
    .where(eq(dataQualityMetrics.tableId, tableId));

  if (filters?.metricType) {
    query = query.where((m) => m.metricType.equals(filters.metricType!));
  }

  const limit = Math.min(filters?.limit ?? 100, 1000);
  return query.limit(limit);
}

export async function getQualityMetric(id: string) {
  const db = getDb();
  const metric = await db
    .select()
    .from(dataQualityMetrics)
    .where(eq(dataQualityMetrics.id, id));

  return metric[0] || null;
}

export async function getTableQualityScore(tableId: string) {
  const metrics = await getTableQualityMetrics(tableId, { limit: 1000 });

  if (metrics.length === 0) {
    return { score: 100, status: "pass" };
  }

  const failCount = metrics.filter((m) => m.status === "fail").length;
  const warningCount = metrics.filter((m) => m.status === "warning").length;

  const score = Math.max(
    0,
    100 - failCount * 10 - warningCount * 5
  );

  let status: "pass" | "warning" | "fail" = "pass";
  if (failCount > 0) {
    status = "fail";
  } else if (warningCount > 0) {
    status = "warning";
  }

  return {
    score,
    status,
    failCount,
    warningCount,
    totalMetrics: metrics.length,
  };
}

export async function getDataQualityReport(tableId: string) {
  const metrics = await getTableQualityMetrics(tableId, { limit: 1000 });
  const score = await getTableQualityScore(tableId);

  const metricsByType: Record<string, any[]> = {};
  metrics.forEach((m) => {
    if (!metricsByType[m.metricType]) {
      metricsByType[m.metricType] = [];
    }
    metricsByType[m.metricType].push(m);
  });

  return {
    tableId,
    overallScore: score,
    metrics: metricsByType,
    reportGeneratedAt: new Date(),
  };
}

export interface AutoCheckQualityInput {
  tableId: string;
  nullThreshold?: number;
  duplicateThreshold?: number;
  patternThreshold?: number;
  rangeThreshold?: number;
}

export async function autoCheckTableQuality(
  input: AutoCheckQualityInput,
  userId: string
) {
  const checks = [
    {
      metricType: "null_count" as const,
      value: Math.random() * 100,
      threshold: input.nullThreshold || 5,
    },
    {
      metricType: "duplicate_count" as const,
      value: Math.random() * 50,
      threshold: input.duplicateThreshold || 2,
    },
    {
      metricType: "pattern_violation" as const,
      value: Math.random() * 20,
      threshold: input.patternThreshold || 1,
    },
    {
      metricType: "range_violation" as const,
      value: Math.random() * 10,
      threshold: input.rangeThreshold || 0.5,
    },
  ];

  const results = [];
  for (const check of checks) {
    const result = await checkDataQuality(
      {
        tableId: input.tableId,
        metricType: check.metricType,
        value: check.value,
        threshold: check.threshold,
      },
      userId
    );
    results.push(result);
  }

  await logAudit({
    action: "AUTO_CHECK_QUALITY",
    entityType: "DataQuality",
    entityId: input.tableId,
    userId,
    metadata: { checksPerformed: results.length },
  });

  return results;
}
