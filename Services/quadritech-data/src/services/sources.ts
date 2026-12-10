import { getDb } from "../db/client.js";
import { dataSources } from "../db/schema.js";
import { nanoid } from "nanoid";
import { eq } from "drizzle-orm";
import { logAudit } from "./audit.js";

export interface CreateSourceInput {
  name: string;
  type: "database" | "api" | "s3" | "kafka" | "csv" | "json";
  description?: string;
  connectionConfig: Record<string, unknown>;
  credentialsEncrypted: string;
}

export interface UpdateSourceInput {
  name?: string;
  description?: string;
  connectionConfig?: Record<string, unknown>;
  credentialsEncrypted?: string;
  isActive?: boolean;
}

export async function createDataSource(
  input: CreateSourceInput,
  userId: string
) {
  const db = getDb();
  const id = nanoid();

  const newSource = {
    id,
    name: input.name,
    type: input.type,
    description: input.description || null,
    connectionConfig: input.connectionConfig,
    credentialsEncrypted: input.credentialsEncrypted,
    isActive: true,
  };

  await db.insert(dataSources).values(newSource);

  await logAudit({
    action: "CREATE",
    entityType: "DataSource",
    entityId: id,
    userId,
    changes: { created: newSource },
  });

  return newSource;
}

export async function listDataSources(filters?: { isActive?: boolean }) {
  const db = getDb();

  let query = db.select().from(dataSources);

  if (filters?.isActive !== undefined) {
    query = query.where((s) => s.isActive.equals(filters.isActive!));
  }

  return query;
}

export async function getDataSource(id: string) {
  const db = getDb();
  const source = await db
    .select()
    .from(dataSources)
    .where(eq(dataSources.id, id));

  return source[0] || null;
}

export async function updateDataSource(
  id: string,
  input: UpdateSourceInput,
  userId: string
) {
  const db = getDb();
  const existing = await getDataSource(id);

  if (!existing) {
    throw new Error("Data source not found");
  }

  const updated = {
    ...(input.name !== undefined && { name: input.name }),
    ...(input.description !== undefined && { description: input.description }),
    ...(input.connectionConfig !== undefined && {
      connectionConfig: input.connectionConfig,
    }),
    ...(input.credentialsEncrypted !== undefined && {
      credentialsEncrypted: input.credentialsEncrypted,
    }),
    ...(input.isActive !== undefined && { isActive: input.isActive }),
  };

  await db.update(dataSources).set(updated).where(eq(dataSources.id, id));

  await logAudit({
    action: "UPDATE",
    entityType: "DataSource",
    entityId: id,
    userId,
    changes: { before: existing, after: updated },
  });

  return { ...existing, ...updated };
}

export async function deleteDataSource(id: string, userId: string) {
  const db = getDb();
  const existing = await getDataSource(id);

  if (!existing) {
    throw new Error("Data source not found");
  }

  await db.delete(dataSources).where(eq(dataSources.id, id));

  await logAudit({
    action: "DELETE",
    entityType: "DataSource",
    entityId: id,
    userId,
    changes: { deleted: existing },
  });
}

export async function testDataSourceConnection(id: string, userId: string) {
  const source = await getDataSource(id);

  if (!source) {
    throw new Error("Data source not found");
  }

  // Simulate connection test
  try {
    // Here you would implement actual connection testing based on source type
    const isConnected = true; // Placeholder

    if (isConnected) {
      const db = getDb();
      await db
        .update(dataSources)
        .set({ lastTestedAt: new Date() })
        .where(eq(dataSources.id, id));

      await logAudit({
        action: "TEST_CONNECTION",
        entityType: "DataSource",
        entityId: id,
        userId,
        metadata: { result: "success" },
      });

      return { success: true, message: "Connection successful" };
    }
  } catch (error) {
    await logAudit({
      action: "TEST_CONNECTION",
      entityType: "DataSource",
      entityId: id,
      userId,
      metadata: { result: "failed", error: String(error) },
    });

    throw error;
  }
}
