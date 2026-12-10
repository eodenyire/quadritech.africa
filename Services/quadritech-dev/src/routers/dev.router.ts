import { TRPCError } from "@trpc/server";
import { eq, desc } from "drizzle-orm";
import { z } from "zod";
import { publicProcedure, router } from "@server/_core/trpc";
import { getDb, schema } from "@/db";
import {
  CreateDeveloperAppSchema,
  UpdateAppTierSchema,
  ListDocsSchema,
  ListSdksSchema,
  ListVersionsSchema,
  CreateOAuthAppSchema,
} from "@/schemas";
import { generateApiKey, generateApiSecret } from "@/utils";

async function logAuditEvent(
  userId: number,
  action: string,
  resourceType: string,
  resourceId?: string,
  changes?: Record<string, { before: unknown; after: unknown }>
) {
  const db = await getDb();
  if (!db) return;

  try {
    await db.insert(schema.developerAuditLog).values({
      userId,
      action,
      resourceType,
      resourceId,
      changes,
    });
  } catch (error) {
    console.error("Failed to log audit event:", error);
  }
}

export const devRouter = router({
  /**
   * Products Router
   */
  products: router({
    list: publicProcedure.query(async ({ ctx }) => {
      const db = await getDb();
      if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });

      const products = await db
        .select()
        .from(schema.apiProducts)
        .orderBy(desc(schema.apiProducts.createdAt));

      return products;
    }),
  }),

  /**
   * Apps Router
   */
  apps: router({
    list: publicProcedure.query(async ({ ctx }) => {
      const userId = ctx.user?.id;
      if (!userId) throw new TRPCError({ code: "UNAUTHORIZED" });

      const db = await getDb();
      if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });

      const apps = await db
        .select()
        .from(schema.developerApps)
        .where(eq(schema.developerApps.ownerId, userId));

      return apps;
    }),

    create: publicProcedure.input(CreateDeveloperAppSchema).mutation(async ({ input, ctx }) => {
      const userId = ctx.user?.id;
      if (!userId) throw new TRPCError({ code: "UNAUTHORIZED" });

      const db = await getDb();
      if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });

      try {
        const apiKey = generateApiKey();
        const apiSecret = generateApiSecret();

        const result = await db.insert(schema.developerApps).values({
          appName: input.appName,
          description: input.description,
          ownerId: userId,
          apiKey,
          apiSecret,
        });

        await logAuditEvent(userId, "create_app", "app", String(result.insertId));

        return { id: result.insertId, apiKey, apiSecret };
      } catch (error) {
        throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });
      }
    }),

    getCredentials: publicProcedure
      .input(z.object({ appId: z.number().int().positive() }))
      .query(async ({ input, ctx }) => {
        const userId = ctx.user?.id;
        if (!userId) throw new TRPCError({ code: "UNAUTHORIZED" });

        const db = await getDb();
        if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });

        const app = await db
          .select()
          .from(schema.developerApps)
          .where(eq(schema.developerApps.id, input.appId))
          .limit(1);

        if (!app || app.length === 0) throw new TRPCError({ code: "NOT_FOUND" });
        if (app[0].ownerId !== userId) throw new TRPCError({ code: "FORBIDDEN" });

        return { apiKey: app[0].apiKey, apiSecret: app[0].apiSecret };
      }),

    regenerateKey: publicProcedure
      .input(z.object({ appId: z.number().int().positive() }))
      .mutation(async ({ input, ctx }) => {
        const userId = ctx.user?.id;
        if (!userId) throw new TRPCError({ code: "UNAUTHORIZED" });

        const db = await getDb();
        if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });

        const app = await db
          .select()
          .from(schema.developerApps)
          .where(eq(schema.developerApps.id, input.appId))
          .limit(1);

        if (!app || app.length === 0) throw new TRPCError({ code: "NOT_FOUND" });
        if (app[0].ownerId !== userId) throw new TRPCError({ code: "FORBIDDEN" });

        const newApiKey = generateApiKey();
        const newApiSecret = generateApiSecret();

        await db
          .update(schema.developerApps)
          .set({ apiKey: newApiKey, apiSecret: newApiSecret })
          .where(eq(schema.developerApps.id, input.appId));

        await logAuditEvent(userId, "regenerate_key", "app", String(input.appId));

        return { apiKey: newApiKey, apiSecret: newApiSecret };
      }),

    updateQuota: publicProcedure.input(UpdateAppTierSchema).mutation(async ({ input, ctx }) => {
      const userId = ctx.user?.id;
      if (!userId) throw new TRPCError({ code: "UNAUTHORIZED" });

      const db = await getDb();
      if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });

      try {
        const app = await db
          .select()
          .from(schema.developerApps)
          .where(eq(schema.developerApps.id, input.appId))
          .limit(1);

        if (!app || app.length === 0) throw new TRPCError({ code: "NOT_FOUND" });

        await db
          .update(schema.developerApps)
          .set({ rateLimitTier: input.tier })
          .where(eq(schema.developerApps.id, input.appId));

        await logAuditEvent(userId, "update_tier", "app", String(input.appId));

        return { success: true };
      } catch (error) {
        if (error instanceof TRPCError) throw error;
        throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });
      }
    }),
  }),

  /**
   * Endpoints Router
   */
  endpoints: router({
    list: publicProcedure
      .input(z.object({ productId: z.number().int().positive() }))
      .query(async ({ input, ctx }) => {
        const db = await getDb();
        if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });

        const endpoints = await db
          .select()
          .from(schema.apiEndpoints)
          .where(eq(schema.apiEndpoints.productId, input.productId));

        return endpoints;
      }),

    getSchema: publicProcedure
      .input(z.object({ endpointId: z.number().int().positive() }))
      .query(async ({ input, ctx }) => {
        const db = await getDb();
        if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });

        const endpoint = await db
          .select()
          .from(schema.apiEndpoints)
          .where(eq(schema.apiEndpoints.id, input.endpointId))
          .limit(1);

        if (!endpoint || endpoint.length === 0) throw new TRPCError({ code: "NOT_FOUND" });

        return {
          requestSchema: endpoint[0].requestSchema,
          responseSchema: endpoint[0].responseSchema,
        };
      }),
  }),

  /**
   * Documentation Router
   */
  docs: router({
    getProduct: publicProcedure
      .input(z.object({ productId: z.number().int().positive() }))
      .query(async ({ input, ctx }) => {
        const db = await getDb();
        if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });

        const docs = await db
          .select()
          .from(schema.documentation)
          .where(eq(schema.documentation.productId, input.productId));

        return docs;
      }),

    getEndpoint: publicProcedure
      .input(z.object({ endpointId: z.number().int().positive() }))
      .query(async ({ input, ctx }) => {
        const db = await getDb();
        if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });

        const endpoint = await db
          .select()
          .from(schema.apiEndpoints)
          .where(eq(schema.apiEndpoints.id, input.endpointId))
          .limit(1);

        if (!endpoint || endpoint.length === 0) throw new TRPCError({ code: "NOT_FOUND" });

        return endpoint[0];
      }),

    search: publicProcedure
      .input(z.object({ query: z.string().min(1) }))
      .query(async ({ input, ctx }) => {
        const db = await getDb();
        if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });

        const results = await db
          .select()
          .from(schema.documentation)
          .limit(20);

        return results.filter(
          (d) =>
            d.title.toLowerCase().includes(input.query.toLowerCase()) ||
            d.contentMarkdown.toLowerCase().includes(input.query.toLowerCase())
        );
      }),
  }),

  /**
   * Usage Router
   */
  usage: router({
    getStats: publicProcedure
      .input(
        z.object({
          appId: z.number().int().positive(),
          timeRange: z.enum(["7d", "30d", "90d"]).default("30d"),
        })
      )
      .query(async ({ input, ctx }) => {
        const userId = ctx.user?.id;
        if (!userId) throw new TRPCError({ code: "UNAUTHORIZED" });

        const db = await getDb();
        if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });

        const app = await db
          .select()
          .from(schema.developerApps)
          .where(eq(schema.developerApps.id, input.appId))
          .limit(1);

        if (!app || app.length === 0) throw new TRPCError({ code: "NOT_FOUND" });
        if (app[0].ownerId !== userId) throw new TRPCError({ code: "FORBIDDEN" });

        const logs = await db
          .select()
          .from(schema.apiUsageLogs)
          .where(eq(schema.apiUsageLogs.appId, input.appId))
          .limit(100);

        return {
          totalCalls: logs.length,
          avgResponseTime: logs.length > 0 ? logs.reduce((sum, l) => sum + (l.responseTime || 0), 0) / logs.length : 0,
          lastCall: logs.length > 0 ? logs[0].timestamp : null,
        };
      }),

    getUsageLog: publicProcedure
      .input(z.object({ appId: z.number().int().positive(), limit: z.number().int().default(50) }))
      .query(async ({ input, ctx }) => {
        const userId = ctx.user?.id;
        if (!userId) throw new TRPCError({ code: "UNAUTHORIZED" });

        const db = await getDb();
        if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });

        const logs = await db
          .select()
          .from(schema.apiUsageLogs)
          .where(eq(schema.apiUsageLogs.appId, input.appId))
          .orderBy(desc(schema.apiUsageLogs.timestamp))
          .limit(input.limit);

        return logs;
      }),
  }),

  /**
   * Quotas Router
   */
  quotas: router({
    getCurrent: publicProcedure
      .input(z.object({ appId: z.number().int().positive() }))
      .query(async ({ input, ctx }) => {
        const userId = ctx.user?.id;
        if (!userId) throw new TRPCError({ code: "UNAUTHORIZED" });

        const db = await getDb();
        if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });

        const quotas = await db
          .select()
          .from(schema.apiQuotas)
          .where(eq(schema.apiQuotas.appId, input.appId));

        return quotas;
      }),

    getHistory: publicProcedure
      .input(z.object({ appId: z.number().int().positive() }))
      .query(async ({ input, ctx }) => {
        const db = await getDb();
        if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });

        const quotas = await db
          .select()
          .from(schema.apiQuotas)
          .where(eq(schema.apiQuotas.appId, input.appId))
          .orderBy(desc(schema.apiQuotas.resetDate));

        return quotas;
      }),
  }),

  /**
   * SDKs Router
   */
  sdks: router({
    list: publicProcedure.input(ListSdksSchema).query(async ({ input, ctx }) => {
      const db = await getDb();
      if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });

      let query = db.select().from(schema.sdkPackages);

      if (input.language) {
        query = query.where(eq(schema.sdkPackages.language, input.language));
      }

      const sdks = await query.limit(input.limit);

      return sdks;
    }),

    getDownloadLink: publicProcedure
      .input(z.object({ id: z.number().int().positive() }))
      .query(async ({ input, ctx }) => {
        const db = await getDb();
        if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });

        const sdk = await db
          .select()
          .from(schema.sdkPackages)
          .where(eq(schema.sdkPackages.id, input.id))
          .limit(1);

        if (!sdk || sdk.length === 0) throw new TRPCError({ code: "NOT_FOUND" });

        return { url: sdk[0].packageUrl };
      }),
  }),

  /**
   * Versions Router
   */
  versions: router({
    list: publicProcedure.input(ListVersionsSchema).query(async ({ input, ctx }) => {
      const db = await getDb();
      if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });

      const versions = await db
        .select()
        .from(schema.apiVersions)
        .where(eq(schema.apiVersions.productId, input.productId));

      return versions;
    }),

    getDeprecationInfo: publicProcedure
      .input(z.object({ id: z.number().int().positive() }))
      .query(async ({ input, ctx }) => {
        const db = await getDb();
        if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });

        const version = await db
          .select()
          .from(schema.apiVersions)
          .where(eq(schema.apiVersions.id, input.id))
          .limit(1);

        if (!version || version.length === 0) throw new TRPCError({ code: "NOT_FOUND" });

        return {
          deprecationDate: version[0].deprecationDate,
          supportedUntil: version[0].supportedUntil,
        };
      }),
  }),

  /**
   * OAuth Router
   */
  oauth: router({
    listApps: publicProcedure.query(async ({ ctx }) => {
      const userId = ctx.user?.id;
      if (!userId) throw new TRPCError({ code: "UNAUTHORIZED" });

      const db = await getDb();
      if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });

      const apps = await db
        .select()
        .from(schema.oauthApplications)
        .where(eq(schema.oauthApplications.createdBy, userId));

      return apps;
    }),

    create: publicProcedure.input(CreateOAuthAppSchema).mutation(async ({ input, ctx }) => {
      const userId = ctx.user?.id;
      if (!userId) throw new TRPCError({ code: "UNAUTHORIZED" });

      const db = await getDb();
      if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });

      try {
        const clientId = `oauth_${Math.random().toString(36).substr(2, 9)}`;
        const clientSecret = `secret_${Math.random().toString(36).substr(2, 32)}`;

        const result = await db.insert(schema.oauthApplications).values({
          appName: input.appName,
          redirectUris: input.redirectUris,
          clientId,
          clientSecret,
          scopes: input.scopes,
          createdBy: userId,
        });

        await logAuditEvent(userId, "create_oauth_app", "oauth_app", String(result.insertId));

        return { id: result.insertId, clientId, clientSecret };
      } catch (error) {
        throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });
      }
    }),
  }),

  /**
   * Audit Router
   */
  audit: router({
    list: publicProcedure
      .input(z.object({ limit: z.number().int().default(50), offset: z.number().int().default(0) }))
      .query(async ({ input, ctx }) => {
        const userId = ctx.user?.id;
        if (!userId) throw new TRPCError({ code: "UNAUTHORIZED" });

        const db = await getDb();
        if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });

        const logs = await db
          .select()
          .from(schema.developerAuditLog)
          .where(eq(schema.developerAuditLog.userId, userId))
          .orderBy(desc(schema.developerAuditLog.timestamp))
          .limit(input.limit)
          .offset(input.offset);

        return logs;
      }),
  }),
});
