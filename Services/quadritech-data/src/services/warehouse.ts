import { getDb } from "../db/client.js";
import { dataWarehouseTables, queryCache } from "../db/schema.js";
import { nanoid } from "nanoid";
import { eq } from "drizzle-orm";
import { logAudit } from "./audit.js";
import crypto from "crypto";

export interface TableDefinition {
  name: string;
  type: string;
  nullable?: boolean;
  primaryKey?: boolean;
}

export interface CreateWarehouseTableInput {
  name: string;
  description?: string;
  schema?: string;
  tableDefinition: TableDefinition[];
  isPublic?: boolean;
}

export async function createWarehouseTable(
  input: CreateWarehouseTableInput,
  userId: string
) {
  const db = getDb();
  const id = nanoid();

  const table = {
    id,
    name: input.name,
    description: input.description || null,
    schema: input.schema || "warehouse",
    tableDefinition: input.tableDefinition,
    totalRecords: 0,
    totalSize: "0.00",
    isPublic: input.isPublic || false,
  };

  await db.insert(dataWarehouseTables).values(table);

  await logAudit({
    action: "CREATE",
    entityType: "WarehouseTable",
    entityId: id,
    userId,
    changes: { created: table },
  });

  return table;
}

export async function listWarehouseTables(filters?: {
  schema?: string;
  isPublic?: boolean;
}) {
  const db = getDb();

  let query = db.select().from(dataWarehouseTables);

  if (filters?.schema) {
    query = query.where((t) => t.schema.equals(filters.schema!));
  }

  if (filters?.isPublic !== undefined) {
    query = query.where((t) => t.isPublic.equals(filters.isPublic!));
  }

  return query;
}

export async function getWarehouseTable(id: string) {
  const db = getDb();
  const table = await db
    .select()
    .from(dataWarehouseTables)
    .where(eq(dataWarehouseTables.id, id));

  return table[0] || null;
}

export async function updateWarehouseTable(
  id: string,
  input: Partial<CreateWarehouseTableInput>,
  userId: string
) {
  const db = getDb();
  const existing = await getWarehouseTable(id);

  if (!existing) {
    throw new Error("Warehouse table not found");
  }

  const updated = {
    ...(input.name !== undefined && { name: input.name }),
    ...(input.description !== undefined && { description: input.description }),
    ...(input.isPublic !== undefined && { isPublic: input.isPublic }),
  };

  await db
    .update(dataWarehouseTables)
    .set(updated)
    .where(eq(dataWarehouseTables.id, id));

  await logAudit({
    action: "UPDATE",
    entityType: "WarehouseTable",
    entityId: id,
    userId,
    changes: { before: existing, after: updated },
  });

  return { ...existing, ...updated };
}

export async function deleteWarehouseTable(id: string, userId: string) {
  const db = getDb();
  const existing = await getWarehouseTable(id);

  if (!existing) {
    throw new Error("Warehouse table not found");
  }

  await db.delete(dataWarehouseTables).where(eq(dataWarehouseTables.id, id));

  await logAudit({
    action: "DELETE",
    entityType: "WarehouseTable",
    entityId: id,
    userId,
    changes: { deleted: existing },
  });
}

export interface QueryExecutionInput {
  query: string;
  parameters?: Record<string, unknown>;
  useCache?: boolean;
  cacheTtl?: number;
}

export async function executeQuery(
  input: QueryExecutionInput,
  userId: string
) {
  // Generate query hash for caching
  const queryHash = crypto
    .createHash("sha256")
    .update(input.query + JSON.stringify(input.parameters || {}))
    .digest("hex");

  const db = getDb();

  // Check cache if enabled
  if (input.useCache !== false) {
    const cached = await db
      .select()
      .from(queryCache)
      .where(eq(queryCache.queryHash, queryHash));

    if (cached.length > 0 && cached[0].expiresAt > new Date()) {
      await logAudit({
        action: "EXECUTE_QUERY",
        entityType: "Query",
        entityId: queryHash,
        userId,
        metadata: { cached: true, rowCount: cached[0].rowCount },
      });

      return {
        data: cached[0].result,
        rowCount: cached[0].rowCount || 0,
        cached: true,
        executionTime: 0,
      };
    }
  }

  try {
    // Simulate query execution
    // In production, this would execute against the data warehouse
    const startTime = Date.now();
    const result = {
      data: [],
      rowCount: 0,
    };
    const executionTime = Date.now() - startTime;

    // Store in cache
    const cacheTtl = input.cacheTtl || 300;
    const expiresAt = new Date(Date.now() + cacheTtl * 1000);

    await db.insert(queryCache).values({
      id: nanoid(),
      queryHash,
      query: input.query,
      result,
      rowCount: result.rowCount,
      executionTime,
      expiresAt,
    });

    await logAudit({
      action: "EXECUTE_QUERY",
      entityType: "Query",
      entityId: queryHash,
      userId,
      metadata: { cached: false, rowCount: result.rowCount, executionTime },
    });

    return {
      data: result.data,
      rowCount: result.rowCount,
      cached: false,
      executionTime,
    };
  } catch (error) {
    await logAudit({
      action: "EXECUTE_QUERY",
      entityType: "Query",
      entityId: queryHash,
      userId,
      metadata: { error: String(error) },
    });

    throw error;
  }
}

export async function getTableStats(tableId: string) {
  const table = await getWarehouseTable(tableId);

  if (!table) {
    throw new Error("Table not found");
  }

  return {
    id: table.id,
    name: table.name,
    totalRecords: table.totalRecords || 0,
    totalSize: parseFloat(table.totalSize as any) || 0,
    lastRefreshedAt: table.lastRefreshedAt,
    columnCount: (table.tableDefinition as any[]).length,
  };
}

export async function refreshTableStats(tableId: string, userId: string) {
  const db = getDb();
  const table = await getWarehouseTable(tableId);

  if (!table) {
    throw new Error("Table not found");
  }

  // Simulate refresh
  const updatedStats = {
    lastRefreshedAt: new Date(),
  };

  await db
    .update(dataWarehouseTables)
    .set(updatedStats)
    .where(eq(dataWarehouseTables.id, tableId));

  await logAudit({
    action: "REFRESH_STATS",
    entityType: "WarehouseTable",
    entityId: tableId,
    userId,
  });

  return { ...table, ...updatedStats };
}
