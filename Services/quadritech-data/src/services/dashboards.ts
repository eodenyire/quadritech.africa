import { getDb } from "../db/client.js";
import { analyticsDashboards, dashboardWidgets } from "../db/schema.js";
import { nanoid } from "nanoid";
import { eq } from "drizzle-orm";
import { logAudit } from "./audit.js";

export interface CreateDashboardInput {
  name: string;
  description?: string;
  layout: Record<string, unknown>;
  refreshInterval?: number;
  isPublic?: boolean;
}

export interface UpdateDashboardInput {
  name?: string;
  description?: string;
  layout?: Record<string, unknown>;
  refreshInterval?: number;
  isPublic?: boolean;
}

export async function createDashboard(
  input: CreateDashboardInput,
  userId: string
) {
  const db = getDb();
  const id = nanoid();

  const dashboard = {
    id,
    name: input.name,
    description: input.description || null,
    layout: input.layout,
    refreshInterval: input.refreshInterval || 300,
    isPublic: input.isPublic || false,
    ownerId: userId,
    sharedWith: null,
  };

  await db.insert(analyticsDashboards).values(dashboard);

  await logAudit({
    action: "CREATE",
    entityType: "Dashboard",
    entityId: id,
    userId,
    changes: { created: dashboard },
  });

  return dashboard;
}

export async function listDashboards(filters?: {
  ownerId?: string;
  isPublic?: boolean;
  limit?: number;
}) {
  const db = getDb();

  let query = db.select().from(analyticsDashboards);

  if (filters?.ownerId) {
    query = query.where((d) => d.ownerId.equals(filters.ownerId!));
  }

  if (filters?.isPublic !== undefined) {
    query = query.where((d) => d.isPublic.equals(filters.isPublic!));
  }

  const limit = Math.min(filters?.limit ?? 100, 1000);
  return query.limit(limit);
}

export async function getDashboard(id: string) {
  const db = getDb();
  const dashboard = await db
    .select()
    .from(analyticsDashboards)
    .where(eq(analyticsDashboards.id, id));

  return dashboard[0] || null;
}

export async function updateDashboard(
  id: string,
  input: UpdateDashboardInput,
  userId: string
) {
  const db = getDb();
  const existing = await getDashboard(id);

  if (!existing) {
    throw new Error("Dashboard not found");
  }

  if (existing.ownerId !== userId) {
    throw new Error("Unauthorized");
  }

  const updated = {
    ...(input.name !== undefined && { name: input.name }),
    ...(input.description !== undefined && { description: input.description }),
    ...(input.layout !== undefined && { layout: input.layout }),
    ...(input.refreshInterval !== undefined && {
      refreshInterval: input.refreshInterval,
    }),
    ...(input.isPublic !== undefined && { isPublic: input.isPublic }),
  };

  await db
    .update(analyticsDashboards)
    .set(updated)
    .where(eq(analyticsDashboards.id, id));

  await logAudit({
    action: "UPDATE",
    entityType: "Dashboard",
    entityId: id,
    userId,
    changes: { before: existing, after: updated },
  });

  return { ...existing, ...updated };
}

export async function deleteDashboard(id: string, userId: string) {
  const db = getDb();
  const existing = await getDashboard(id);

  if (!existing) {
    throw new Error("Dashboard not found");
  }

  if (existing.ownerId !== userId) {
    throw new Error("Unauthorized");
  }

  await db.delete(analyticsDashboards).where(eq(analyticsDashboards.id, id));
  await db
    .delete(dashboardWidgets)
    .where(eq(dashboardWidgets.dashboardId, id));

  await logAudit({
    action: "DELETE",
    entityType: "Dashboard",
    entityId: id,
    userId,
  });
}

export async function shareDashboard(
  id: string,
  userIds: string[],
  userId: string
) {
  const db = getDb();
  const existing = await getDashboard(id);

  if (!existing) {
    throw new Error("Dashboard not found");
  }

  if (existing.ownerId !== userId) {
    throw new Error("Unauthorized");
  }

  const sharedWith = Array.from(new Set([...(existing.sharedWith as any[] || []), ...userIds]));

  await db
    .update(analyticsDashboards)
    .set({ sharedWith })
    .where(eq(analyticsDashboards.id, id));

  await logAudit({
    action: "SHARE",
    entityType: "Dashboard",
    entityId: id,
    userId,
    metadata: { sharedWith: userIds },
  });

  return { ...existing, sharedWith };
}

export async function unshareDashboardFromUser(
  id: string,
  userIdToRemove: string,
  userId: string
) {
  const db = getDb();
  const existing = await getDashboard(id);

  if (!existing) {
    throw new Error("Dashboard not found");
  }

  if (existing.ownerId !== userId) {
    throw new Error("Unauthorized");
  }

  const sharedWith = (existing.sharedWith as any[] || []).filter(
    (uid) => uid !== userIdToRemove
  );

  await db
    .update(analyticsDashboards)
    .set({ sharedWith })
    .where(eq(analyticsDashboards.id, id));

  await logAudit({
    action: "UNSHARE",
    entityType: "Dashboard",
    entityId: id,
    userId,
    metadata: { unsharedFrom: userIdToRemove },
  });

  return { ...existing, sharedWith };
}

// Dashboard Widgets
export interface CreateWidgetInput {
  dashboardId: string;
  name: string;
  type: "chart" | "table" | "metric" | "gauge" | "heatmap" | "timeline";
  query: string;
  queryConfig?: Record<string, unknown>;
  widgetConfig: Record<string, unknown>;
  position: { x: number; y: number };
  size: { width: number; height: number };
  cacheExpiry?: number;
}

export async function createWidget(input: CreateWidgetInput, userId: string) {
  const db = getDb();
  const id = nanoid();

  // Verify dashboard ownership
  const dashboard = await getDashboard(input.dashboardId);
  if (!dashboard || dashboard.ownerId !== userId) {
    throw new Error("Dashboard not found or unauthorized");
  }

  const widget = {
    id,
    dashboardId: input.dashboardId,
    name: input.name,
    type: input.type,
    query: input.query,
    queryConfig: input.queryConfig || null,
    widgetConfig: input.widgetConfig,
    position: input.position,
    size: input.size,
    cacheExpiry: input.cacheExpiry || 300,
  };

  await db.insert(dashboardWidgets).values(widget);

  await logAudit({
    action: "CREATE",
    entityType: "Widget",
    entityId: id,
    userId,
    changes: { created: widget },
  });

  return widget;
}

export async function listWidgets(dashboardId: string) {
  const db = getDb();

  return db
    .select()
    .from(dashboardWidgets)
    .where(eq(dashboardWidgets.dashboardId, dashboardId));
}

export async function getWidget(id: string) {
  const db = getDb();
  const widget = await db
    .select()
    .from(dashboardWidgets)
    .where(eq(dashboardWidgets.id, id));

  return widget[0] || null;
}

export async function updateWidget(
  id: string,
  input: Partial<CreateWidgetInput>,
  userId: string
) {
  const db = getDb();
  const existing = await getWidget(id);

  if (!existing) {
    throw new Error("Widget not found");
  }

  // Verify dashboard ownership
  const dashboard = await getDashboard(existing.dashboardId);
  if (dashboard?.ownerId !== userId) {
    throw new Error("Unauthorized");
  }

  const updated = {
    ...(input.name !== undefined && { name: input.name }),
    ...(input.type !== undefined && { type: input.type }),
    ...(input.query !== undefined && { query: input.query }),
    ...(input.queryConfig !== undefined && { queryConfig: input.queryConfig }),
    ...(input.widgetConfig !== undefined && {
      widgetConfig: input.widgetConfig,
    }),
    ...(input.position !== undefined && { position: input.position }),
    ...(input.size !== undefined && { size: input.size }),
    ...(input.cacheExpiry !== undefined && { cacheExpiry: input.cacheExpiry }),
  };

  await db
    .update(dashboardWidgets)
    .set(updated)
    .where(eq(dashboardWidgets.id, id));

  await logAudit({
    action: "UPDATE",
    entityType: "Widget",
    entityId: id,
    userId,
    changes: { before: existing, after: updated },
  });

  return { ...existing, ...updated };
}

export async function deleteWidget(id: string, userId: string) {
  const db = getDb();
  const existing = await getWidget(id);

  if (!existing) {
    throw new Error("Widget not found");
  }

  const dashboard = await getDashboard(existing.dashboardId);
  if (dashboard?.ownerId !== userId) {
    throw new Error("Unauthorized");
  }

  await db.delete(dashboardWidgets).where(eq(dashboardWidgets.id, id));

  await logAudit({
    action: "DELETE",
    entityType: "Widget",
    entityId: id,
    userId,
  });
}
