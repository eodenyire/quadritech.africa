import { getDb } from "../db/client.js";
import { reports, reportSchedules } from "../db/schema.js";
import { nanoid } from "nanoid";
import { eq } from "drizzle-orm";
import { logAudit } from "./audit.js";

export interface CreateReportInput {
  name: string;
  description?: string;
  dashboardId?: string;
  templateId?: string;
  format: "pdf" | "excel" | "powerpoint" | "html";
}

export interface UpdateReportInput {
  name?: string;
  description?: string;
  format?: "pdf" | "excel" | "powerpoint" | "html";
}

export async function createReport(
  input: CreateReportInput,
  userId: string
) {
  const db = getDb();
  const id = nanoid();

  const report = {
    id,
    name: input.name,
    description: input.description || null,
    dashboardId: input.dashboardId || null,
    templateId: input.templateId || null,
    format: input.format,
    status: "draft" as const,
    generatedUrl: null,
    generatedAt: null,
    createdBy: userId,
  };

  await db.insert(reports).values(report);

  await logAudit({
    action: "CREATE",
    entityType: "Report",
    entityId: id,
    userId,
    changes: { created: report },
  });

  return report;
}

export async function listReports(filters?: {
  dashboardId?: string;
  status?: string;
  createdBy?: string;
  limit?: number;
}) {
  const db = getDb();

  let query = db.select().from(reports);

  if (filters?.dashboardId) {
    query = query.where((r) => r.dashboardId.equals(filters.dashboardId!));
  }

  if (filters?.status) {
    query = query.where((r) => r.status.equals(filters.status as any));
  }

  if (filters?.createdBy) {
    query = query.where((r) => r.createdBy.equals(filters.createdBy!));
  }

  const limit = Math.min(filters?.limit ?? 100, 1000);
  return query.limit(limit);
}

export async function getReport(id: string) {
  const db = getDb();
  const report = await db.select().from(reports).where(eq(reports.id, id));

  return report[0] || null;
}

export async function updateReport(
  id: string,
  input: UpdateReportInput,
  userId: string
) {
  const db = getDb();
  const existing = await getReport(id);

  if (!existing) {
    throw new Error("Report not found");
  }

  if (existing.createdBy !== userId) {
    throw new Error("Unauthorized");
  }

  const updated = {
    ...(input.name !== undefined && { name: input.name }),
    ...(input.description !== undefined && { description: input.description }),
    ...(input.format !== undefined && { format: input.format }),
  };

  await db.update(reports).set(updated).where(eq(reports.id, id));

  await logAudit({
    action: "UPDATE",
    entityType: "Report",
    entityId: id,
    userId,
    changes: { before: existing, after: updated },
  });

  return { ...existing, ...updated };
}

export async function deleteReport(id: string, userId: string) {
  const db = getDb();
  const existing = await getReport(id);

  if (!existing) {
    throw new Error("Report not found");
  }

  if (existing.createdBy !== userId) {
    throw new Error("Unauthorized");
  }

  await db.delete(reports).where(eq(reports.id, id));
  await db
    .delete(reportSchedules)
    .where(eq(reportSchedules.reportId, id));

  await logAudit({
    action: "DELETE",
    entityType: "Report",
    entityId: id,
    userId,
  });
}

export async function generateReport(
  id: string,
  userId: string
) {
  const db = getDb();
  const existing = await getReport(id);

  if (!existing) {
    throw new Error("Report not found");
  }

  if (existing.createdBy !== userId) {
    throw new Error("Unauthorized");
  }

  // Simulate report generation
  const generatedUrl = `https://reports.example.com/${id}`;
  const generatedAt = new Date();

  await db
    .update(reports)
    .set({ status: "generated", generatedUrl, generatedAt })
    .where(eq(reports.id, id));

  await logAudit({
    action: "GENERATE",
    entityType: "Report",
    entityId: id,
    userId,
    metadata: { generatedUrl },
  });

  return { ...existing, status: "generated", generatedUrl, generatedAt };
}

// Report Schedules
export interface CreateReportScheduleInput {
  reportId: string;
  name: string;
  schedule: string; // Cron expression
  recipients: string[]; // Email addresses
}

export interface UpdateReportScheduleInput {
  name?: string;
  schedule?: string;
  recipients?: string[];
  isActive?: boolean;
}

export async function createReportSchedule(
  input: CreateReportScheduleInput,
  userId: string
) {
  const db = getDb();
  const id = nanoid();

  // Verify report ownership
  const report = await getReport(input.reportId);
  if (!report || report.createdBy !== userId) {
    throw new Error("Report not found or unauthorized");
  }

  const schedule = {
    id,
    reportId: input.reportId,
    name: input.name,
    schedule: input.schedule,
    recipients: input.recipients,
    isActive: true,
    lastExecutedAt: null,
    nextExecutedAt: null,
    executionCount: 0,
  };

  await db.insert(reportSchedules).values(schedule);

  await logAudit({
    action: "CREATE",
    entityType: "ReportSchedule",
    entityId: id,
    userId,
    changes: { created: schedule },
  });

  return schedule;
}

export async function listReportSchedules(filters?: {
  reportId?: string;
  isActive?: boolean;
}) {
  const db = getDb();

  let query = db.select().from(reportSchedules);

  if (filters?.reportId) {
    query = query.where((s) => s.reportId.equals(filters.reportId!));
  }

  if (filters?.isActive !== undefined) {
    query = query.where((s) => s.isActive.equals(filters.isActive!));
  }

  return query;
}

export async function getReportSchedule(id: string) {
  const db = getDb();
  const schedule = await db
    .select()
    .from(reportSchedules)
    .where(eq(reportSchedules.id, id));

  return schedule[0] || null;
}

export async function updateReportSchedule(
  id: string,
  input: UpdateReportScheduleInput,
  userId: string
) {
  const db = getDb();
  const existing = await getReportSchedule(id);

  if (!existing) {
    throw new Error("Report schedule not found");
  }

  // Verify report ownership
  const report = await getReport(existing.reportId);
  if (report?.createdBy !== userId) {
    throw new Error("Unauthorized");
  }

  const updated = {
    ...(input.name !== undefined && { name: input.name }),
    ...(input.schedule !== undefined && { schedule: input.schedule }),
    ...(input.recipients !== undefined && { recipients: input.recipients }),
    ...(input.isActive !== undefined && { isActive: input.isActive }),
  };

  await db
    .update(reportSchedules)
    .set(updated)
    .where(eq(reportSchedules.id, id));

  await logAudit({
    action: "UPDATE",
    entityType: "ReportSchedule",
    entityId: id,
    userId,
    changes: { before: existing, after: updated },
  });

  return { ...existing, ...updated };
}

export async function deleteReportSchedule(id: string, userId: string) {
  const db = getDb();
  const existing = await getReportSchedule(id);

  if (!existing) {
    throw new Error("Report schedule not found");
  }

  const report = await getReport(existing.reportId);
  if (report?.createdBy !== userId) {
    throw new Error("Unauthorized");
  }

  await db.delete(reportSchedules).where(eq(reportSchedules.id, id));

  await logAudit({
    action: "DELETE",
    entityType: "ReportSchedule",
    entityId: id,
    userId,
  });
}

export async function executeReportSchedule(id: string) {
  const db = getDb();
  const existing = await getReportSchedule(id);

  if (!existing) {
    throw new Error("Report schedule not found");
  }

  const updated = {
    lastExecutedAt: new Date(),
    executionCount: (existing.executionCount || 0) + 1,
  };

  await db
    .update(reportSchedules)
    .set(updated)
    .where(eq(reportSchedules.id, id));

  // Trigger report generation and email sending
  await logAudit({
    action: "EXECUTE",
    entityType: "ReportSchedule",
    entityId: id,
    userId: "system",
    metadata: { recipients: existing.recipients },
  });

  return { ...existing, ...updated };
}
