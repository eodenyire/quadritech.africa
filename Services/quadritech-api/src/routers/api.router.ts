import { TRPCError } from "@trpc/server";
import { eq, desc, and, gte, lte, inArray } from "drizzle-orm";
import { z } from "zod";
import { publicProcedure, router } from "@server/_core/trpc";
import { getDb, schema } from "@/db";
import {
  CreateApiRouteSchema,
  UpdateApiRouteSchema,
  ListApiRoutesSchema,
  CreateApiVersionSchema,
  UpdateApiVersionSchema,
  CreateWebhookSchema,
  UpdateWebhookSchema,
  TestWebhookSchema,
  ListWebhooksSchema,
  CreateIntegrationSchema,
  UpdateIntegrationSchema,
  ListIntegrationsSchema,
  CreateOAuthClientSchema,
  UpdateOAuthClientSchema,
  ListOAuthClientsSchema,
  AuthorizeOAuthSchema,
  TokenExchangeSchema,
  RevokeOAuthSchema,
  SetRateLimitSchema,
  CheckRateLimitSchema,
  ListAnalyticsSchema,
  ListAuditLogsSchema,
} from "@/schemas";
import { logAuditEvent } from "@/middleware/audit";
import {
  generateApiKey,
  generateClientId,
  generateClientSecret,
  generateWebhookSecret,
  createOAuthToken,
  verifyOAuthToken,
  formatResponse,
  parsePagination,
  generatePaginationMeta,
  delay,
} from "@/utils";

async function logOperation(
  userId: number | undefined,
  action: string,
  resourceType: string,
  resourceId: string,
  details?: Record<string, unknown>
) {
  await logAuditEvent({
    userId,
    action,
    resourceType,
    resourceId,
    details,
  });
}

/**
 * API Routes Router
 */
const routesRouter = router({
  list: publicProcedure.input(ListApiRoutesSchema).query(async ({ input, ctx }) => {
    const db = await getDb();
    if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });

    const { limit, offset } = parsePagination(input.limit, input.offset);

    const routes = await db
      .select()
      .from(schema.apiRoutes)
      .where(eq(schema.apiRoutes.apiVersionId, input.apiVersionId))
      .limit(limit)
      .offset(offset)
      .orderBy(desc(schema.apiRoutes.createdAt));

    const totalResult = await db
      .select({ count: schema.apiRoutes.id })
      .from(schema.apiRoutes)
      .where(eq(schema.apiRoutes.apiVersionId, input.apiVersionId));

    const total = totalResult[0]?.count || 0;

    return formatResponse(routes, generatePaginationMeta(limit, offset, total));
  }),

  create: publicProcedure.input(CreateApiRouteSchema).mutation(async ({ input, ctx }) => {
    const userId = ctx.user?.id;
    if (!userId) throw new TRPCError({ code: "UNAUTHORIZED" });

    const db = await getDb();
    if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });

    try {
      const result = await db.insert(schema.apiRoutes).values({
        apiVersionId: input.apiVersionId,
        path: input.path,
        method: input.method,
        description: input.description,
        requestSchema: input.requestSchema,
        responseSchema: input.responseSchema,
        rateLimit: input.rateLimit,
        createdBy: userId,
      });

      await logOperation(userId, "CREATE", "api_route", String(result.insertId), {
        path: input.path,
        method: input.method,
      });

      return { id: result.insertId, success: true };
    } catch (error) {
      throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });
    }
  }),

  update: publicProcedure.input(UpdateApiRouteSchema).mutation(async ({ input, ctx }) => {
    const userId = ctx.user?.id;
    if (!userId) throw new TRPCError({ code: "UNAUTHORIZED" });

    const db = await getDb();
    if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });

    try {
      await db.update(schema.apiRoutes).set(input).where(eq(schema.apiRoutes.id, input.id));

      await logOperation(userId, "UPDATE", "api_route", String(input.id), input);

      return { success: true };
    } catch (error) {
      throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });
    }
  }),

  delete: publicProcedure
    .input(z.object({ id: z.number().int().positive() }))
    .mutation(async ({ input, ctx }) => {
      const userId = ctx.user?.id;
      if (!userId) throw new TRPCError({ code: "UNAUTHORIZED" });

      const db = await getDb();
      if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });

      try {
        await db.delete(schema.apiRoutes).where(eq(schema.apiRoutes.id, input.id));

        await logOperation(userId, "DELETE", "api_route", String(input.id));

        return { success: true };
      } catch (error) {
        throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });
      }
    }),

  deprecate: publicProcedure
    .input(z.object({ id: z.number().int().positive() }))
    .mutation(async ({ input, ctx }) => {
      const userId = ctx.user?.id;
      if (!userId) throw new TRPCError({ code: "UNAUTHORIZED" });

      const db = await getDb();
      if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });

      try {
        await db
          .update(schema.apiRoutes)
          .set({ isDeprecated: true, deprecatedAt: new Date() })
          .where(eq(schema.apiRoutes.id, input.id));

        await logOperation(userId, "UPDATE", "api_route", String(input.id), { deprecated: true });

        return { success: true };
      } catch (error) {
        throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });
      }
    }),
});

/**
 * API Versions Router
 */
const versionsRouter = router({
  list: publicProcedure.query(async ({ ctx }) => {
    const db = await getDb();
    if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });

    const versions = await db
      .select()
      .from(schema.apiVersions)
      .orderBy(desc(schema.apiVersions.createdAt));

    return formatResponse(versions);
  }),

  create: publicProcedure.input(CreateApiVersionSchema).mutation(async ({ input, ctx }) => {
    const userId = ctx.user?.id;
    if (!userId) throw new TRPCError({ code: "UNAUTHORIZED" });

    const db = await getDb();
    if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });

    try {
      const result = await db.insert(schema.apiVersions).values({
        name: input.name,
        version: input.version,
        description: input.description,
        createdBy: userId,
      });

      await logOperation(userId, "CREATE", "api_version", String(result.insertId), {
        name: input.name,
        version: input.version,
      });

      return { id: result.insertId, success: true };
    } catch (error) {
      throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });
    }
  }),

  update: publicProcedure.input(UpdateApiVersionSchema).mutation(async ({ input, ctx }) => {
    const userId = ctx.user?.id;
    if (!userId) throw new TRPCError({ code: "UNAUTHORIZED" });

    const db = await getDb();
    if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });

    try {
      await db.update(schema.apiVersions).set(input).where(eq(schema.apiVersions.id, input.id));

      await logOperation(userId, "UPDATE", "api_version", String(input.id), input);

      return { success: true };
    } catch (error) {
      throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });
    }
  }),

  delete: publicProcedure
    .input(z.object({ id: z.number().int().positive() }))
    .mutation(async ({ input, ctx }) => {
      const userId = ctx.user?.id;
      if (!userId) throw new TRPCError({ code: "UNAUTHORIZED" });

      const db = await getDb();
      if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });

      try {
        await db.delete(schema.apiVersions).where(eq(schema.apiVersions.id, input.id));

        await logOperation(userId, "DELETE", "api_version", String(input.id));

        return { success: true };
      } catch (error) {
        throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });
      }
    }),
});

/**
 * Webhooks Router
 */
const webhooksRouter = router({
  list: publicProcedure.input(ListWebhooksSchema).query(async ({ input, ctx }) => {
    const db = await getDb();
    if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });

    const { limit, offset } = parsePagination(input.limit, input.offset);

    const webhooks = await db
      .select()
      .from(schema.webhooks)
      .where(eq(schema.webhooks.integrationId, input.integrationId))
      .limit(limit)
      .offset(offset)
      .orderBy(desc(schema.webhooks.createdAt));

    const totalResult = await db
      .select({ count: schema.webhooks.id })
      .from(schema.webhooks)
      .where(eq(schema.webhooks.integrationId, input.integrationId));

    const total = totalResult[0]?.count || 0;

    return formatResponse(webhooks, generatePaginationMeta(limit, offset, total));
  }),

  create: publicProcedure.input(CreateWebhookSchema).mutation(async ({ input, ctx }) => {
    const userId = ctx.user?.id;
    if (!userId) throw new TRPCError({ code: "UNAUTHORIZED" });

    const db = await getDb();
    if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });

    try {
      const secret = generateWebhookSecret();

      const result = await db.insert(schema.webhooks).values({
        integrationId: input.integrationId,
        name: input.name,
        description: input.description,
        targetUrl: input.targetUrl,
        secret,
        events: input.events,
        maxRetries: input.maxRetries,
        retryBackoff: input.retryBackoff,
        timeout: input.timeout,
        createdBy: userId,
      });

      await logOperation(userId, "CREATE", "webhook", String(result.insertId), {
        name: input.name,
        targetUrl: input.targetUrl,
        events: input.events,
      });

      return { id: result.insertId, secret, success: true };
    } catch (error) {
      throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });
    }
  }),

  update: publicProcedure.input(UpdateWebhookSchema).mutation(async ({ input, ctx }) => {
    const userId = ctx.user?.id;
    if (!userId) throw new TRPCError({ code: "UNAUTHORIZED" });

    const db = await getDb();
    if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });

    try {
      await db.update(schema.webhooks).set(input).where(eq(schema.webhooks.id, input.id));

      await logOperation(userId, "UPDATE", "webhook", String(input.id), input);

      return { success: true };
    } catch (error) {
      throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });
    }
  }),

  delete: publicProcedure
    .input(z.object({ id: z.number().int().positive() }))
    .mutation(async ({ input, ctx }) => {
      const userId = ctx.user?.id;
      if (!userId) throw new TRPCError({ code: "UNAUTHORIZED" });

      const db = await getDb();
      if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });

      try {
        await db.delete(schema.webhooks).where(eq(schema.webhooks.id, input.id));

        await logOperation(userId, "DELETE", "webhook", String(input.id));

        return { success: true };
      } catch (error) {
        throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });
      }
    }),

  test: publicProcedure.input(TestWebhookSchema).mutation(async ({ input, ctx }) => {
    const userId = ctx.user?.id;
    if (!userId) throw new TRPCError({ code: "UNAUTHORIZED" });

    const db = await getDb();
    if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });

    try {
      // Create webhook event
      const eventResult = await db.insert(schema.webhookEvents).values({
        webhookId: input.webhookId,
        eventType: input.eventType,
        payload: input.payload,
      });

      // Create delivery record
      await db.insert(schema.webhookDeliveries).values({
        webhookEventId: eventResult.insertId,
        webhookId: input.webhookId,
        status: "pending",
      });

      await logOperation(userId, "TEST", "webhook", String(input.webhookId), {
        eventType: input.eventType,
      });

      return { success: true, eventId: eventResult.insertId };
    } catch (error) {
      throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });
    }
  }),

  getDeliveries: publicProcedure
    .input(
      z.object({
        webhookId: z.number().int().positive(),
        limit: z.number().int().default(50),
        offset: z.number().int().default(0),
      })
    )
    .query(async ({ input, ctx }) => {
      const db = await getDb();
      if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });

      const { limit, offset } = parsePagination(input.limit, input.offset);

      const deliveries = await db
        .select()
        .from(schema.webhookDeliveries)
        .where(eq(schema.webhookDeliveries.webhookId, input.webhookId))
        .limit(limit)
        .offset(offset)
        .orderBy(desc(schema.webhookDeliveries.createdAt));

      const totalResult = await db
        .select({ count: schema.webhookDeliveries.id })
        .from(schema.webhookDeliveries)
        .where(eq(schema.webhookDeliveries.webhookId, input.webhookId));

      const total = totalResult[0]?.count || 0;

      return formatResponse(deliveries, generatePaginationMeta(limit, offset, total));
    }),
});

/**
 * Integrations Router
 */
const integrationsRouter = router({
  list: publicProcedure.input(ListIntegrationsSchema).query(async ({ input, ctx }) => {
    const userId = ctx.user?.id;
    if (!userId) throw new TRPCError({ code: "UNAUTHORIZED" });

    const db = await getDb();
    if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });

    const { limit, offset } = parsePagination(input.limit, input.offset);

    let query = db.select().from(schema.integrations).where(eq(schema.integrations.ownerId, userId));

    if (input.type) {
      query = query.where(eq(schema.integrations.integrationType, input.type));
    }

    const integrations = await query
      .limit(limit)
      .offset(offset)
      .orderBy(desc(schema.integrations.createdAt));

    return formatResponse(integrations);
  }),

  create: publicProcedure.input(CreateIntegrationSchema).mutation(async ({ input, ctx }) => {
    const userId = ctx.user?.id;
    if (!userId) throw new TRPCError({ code: "UNAUTHORIZED" });

    const db = await getDb();
    if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });

    try {
      const result = await db.insert(schema.integrations).values({
        name: input.name,
        description: input.description,
        type: input.type,
        integrationType: input.integrationType,
        config: input.config,
        credentials: input.credentials,
        ownerId: userId,
        createdBy: userId,
      });

      await logOperation(userId, "CREATE", "integration", String(result.insertId), {
        name: input.name,
        type: input.type,
      });

      return { id: result.insertId, success: true };
    } catch (error) {
      throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });
    }
  }),

  update: publicProcedure.input(UpdateIntegrationSchema).mutation(async ({ input, ctx }) => {
    const userId = ctx.user?.id;
    if (!userId) throw new TRPCError({ code: "UNAUTHORIZED" });

    const db = await getDb();
    if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });

    try {
      await db.update(schema.integrations).set(input).where(eq(schema.integrations.id, input.id));

      await logOperation(userId, "UPDATE", "integration", String(input.id), input);

      return { success: true };
    } catch (error) {
      throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });
    }
  }),

  delete: publicProcedure
    .input(z.object({ id: z.number().int().positive() }))
    .mutation(async ({ input, ctx }) => {
      const userId = ctx.user?.id;
      if (!userId) throw new TRPCError({ code: "UNAUTHORIZED" });

      const db = await getDb();
      if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });

      try {
        await db.delete(schema.integrations).where(eq(schema.integrations.id, input.id));

        await logOperation(userId, "DELETE", "integration", String(input.id));

        return { success: true };
      } catch (error) {
        throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });
      }
    }),

  healthCheck: publicProcedure
    .input(z.object({ id: z.number().int().positive() }))
    .mutation(async ({ input, ctx }) => {
      const userId = ctx.user?.id;
      if (!userId) throw new TRPCError({ code: "UNAUTHORIZED" });

      const db = await getDb();
      if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });

      try {
        const status = "healthy";

        await db
          .update(schema.integrations)
          .set({ lastHealthCheck: new Date(), lastHealthStatus: status })
          .where(eq(schema.integrations.id, input.id));

        return { success: true, status };
      } catch (error) {
        throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });
      }
    }),
});

/**
 * OAuth Router
 */
const oauthRouter = router({
  clients: router({
    list: publicProcedure.input(ListOAuthClientsSchema).query(async ({ input, ctx }) => {
      const userId = ctx.user?.id;
      if (!userId) throw new TRPCError({ code: "UNAUTHORIZED" });

      const db = await getDb();
      if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });

      const { limit, offset } = parsePagination(input.limit, input.offset);

      const clients = await db
        .select()
        .from(schema.oauthClients)
        .where(eq(schema.oauthClients.ownerId, userId))
        .limit(limit)
        .offset(offset)
        .orderBy(desc(schema.oauthClients.createdAt));

      return formatResponse(clients);
    }),

    create: publicProcedure.input(CreateOAuthClientSchema).mutation(async ({ input, ctx }) => {
      const userId = ctx.user?.id;
      if (!userId) throw new TRPCError({ code: "UNAUTHORIZED" });

      const db = await getDb();
      if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });

      try {
        const clientId = generateClientId();
        const clientSecret = generateClientSecret();

        const result = await db.insert(schema.oauthClients).values({
          clientId,
          clientSecret,
          name: input.name,
          description: input.description,
          redirectUris: input.redirectUris,
          grantTypes: input.grantTypes,
          scopes: input.scopes,
          ownerId: userId,
          createdBy: userId,
        });

        await logOperation(userId, "CREATE", "oauth_client", String(result.insertId), {
          name: input.name,
        });

        return { id: result.insertId, clientId, clientSecret, success: true };
      } catch (error) {
        throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });
      }
    }),

    update: publicProcedure.input(UpdateOAuthClientSchema).mutation(async ({ input, ctx }) => {
      const userId = ctx.user?.id;
      if (!userId) throw new TRPCError({ code: "UNAUTHORIZED" });

      const db = await getDb();
      if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });

      try {
        await db.update(schema.oauthClients).set(input).where(eq(schema.oauthClients.id, input.id));

        await logOperation(userId, "UPDATE", "oauth_client", String(input.id), input);

        return { success: true };
      } catch (error) {
        throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });
      }
    }),

    delete: publicProcedure
      .input(z.object({ id: z.number().int().positive() }))
      .mutation(async ({ input, ctx }) => {
        const userId = ctx.user?.id;
        if (!userId) throw new TRPCError({ code: "UNAUTHORIZED" });

        const db = await getDb();
        if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });

        try {
          await db.delete(schema.oauthClients).where(eq(schema.oauthClients.id, input.id));

          await logOperation(userId, "DELETE", "oauth_client", String(input.id));

          return { success: true };
        } catch (error) {
          throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });
        }
      }),
  }),

  authorize: publicProcedure.input(AuthorizeOAuthSchema).mutation(async ({ input, ctx }) => {
    const db = await getDb();
    if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });

    try {
      const client = await db
        .select()
        .from(schema.oauthClients)
        .where(eq(schema.oauthClients.clientId, input.clientId))
        .limit(1);

      if (!client || client.length === 0) {
        throw new TRPCError({ code: "NOT_FOUND", message: "OAuth client not found" });
      }

      if (!client[0].redirectUris.includes(input.redirectUri)) {
        throw new TRPCError({ code: "FORBIDDEN", message: "Invalid redirect URI" });
      }

      return {
        success: true,
        code: `auth_code_${Date.now()}`,
        state: input.state,
      };
    } catch (error) {
      throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });
    }
  }),

  token: publicProcedure.input(TokenExchangeSchema).mutation(async ({ input, ctx }) => {
    const db = await getDb();
    if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });

    try {
      const client = await db
        .select()
        .from(schema.oauthClients)
        .where(eq(schema.oauthClients.clientId, input.clientId))
        .limit(1);

      if (!client || client.length === 0) {
        throw new TRPCError({ code: "NOT_FOUND", message: "OAuth client not found" });
      }

      if (client[0].clientSecret !== input.clientSecret) {
        throw new TRPCError({ code: "FORBIDDEN", message: "Invalid client secret" });
      }

      const { accessToken, expiresAt } = createOAuthToken(
        { clientId: input.clientId, grantType: input.grantType, scopes: input.scope?.split(" ") || [] },
        3600
      );

      await db.insert(schema.oauthTokens).values({
        oauthClientId: client[0].id,
        accessToken,
        tokenType: "Bearer",
        expiresAt,
        grantType: input.grantType,
        scopes: input.scope?.split(" ") || [],
      });

      return {
        accessToken,
        tokenType: "Bearer",
        expiresIn: 3600,
      };
    } catch (error) {
      throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });
    }
  }),

  revoke: publicProcedure.input(RevokeOAuthSchema).mutation(async ({ input, ctx }) => {
    const db = await getDb();
    if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });

    try {
      const client = await db
        .select()
        .from(schema.oauthClients)
        .where(eq(schema.oauthClients.clientId, input.clientId))
        .limit(1);

      if (!client || client.length === 0) {
        throw new TRPCError({ code: "NOT_FOUND" });
      }

      if (client[0].clientSecret !== input.clientSecret) {
        throw new TRPCError({ code: "FORBIDDEN" });
      }

      // Delete token (would need to implement cascade delete or manual deletion)
      return { success: true };
    } catch (error) {
      throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });
    }
  }),
});

/**
 * Rate Limits Router
 */
const rateLimitsRouter = router({
  set: publicProcedure.input(SetRateLimitSchema).mutation(async ({ input, ctx }) => {
    const userId = ctx.user?.id;
    if (!userId) throw new TRPCError({ code: "UNAUTHORIZED" });

    const db = await getDb();
    if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });

    try {
      const result = await db.insert(schema.rateLimits).values({
        integrationId: input.integrationId,
        oauthClientId: input.oauthClientId,
        requestsPerSecond: input.requestsPerSecond,
        requestsPerMinute: input.requestsPerMinute,
        requestsPerHour: input.requestsPerHour,
        requestsPerDay: input.requestsPerDay,
        burstSize: input.burstSize,
        createdBy: userId,
      });

      await logOperation(userId, "CREATE", "rate_limit", String(result.insertId), input);

      return { id: result.insertId, success: true };
    } catch (error) {
      throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });
    }
  }),

  check: publicProcedure.input(CheckRateLimitSchema).query(async ({ input, ctx }) => {
    const db = await getDb();
    if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });

    try {
      const limits = await db
        .select()
        .from(schema.rateLimits)
        .where(
          input.integrationId
            ? eq(schema.rateLimits.integrationId, input.integrationId)
            : eq(schema.rateLimits.oauthClientId, input.oauthClientId!)
        )
        .limit(1);

      if (!limits || limits.length === 0) {
        return {
          allowed: true,
          remaining: 1000,
          resetAt: new Date(Date.now() + 60000),
        };
      }

      return {
        allowed: true,
        remaining: limits[0].requestsPerSecond,
        resetAt: new Date(Date.now() + 1000),
      };
    } catch (error) {
      throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });
    }
  }),
});

/**
 * Analytics Router
 */
const analyticsRouter = router({
  list: publicProcedure.input(ListAnalyticsSchema).query(async ({ input, ctx }) => {
    const db = await getDb();
    if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });

    const { limit, offset } = parsePagination(input.limit, input.offset);

    const analytics = await db
      .select()
      .from(schema.apiAnalytics)
      .limit(limit)
      .offset(offset)
      .orderBy(desc(schema.apiAnalytics.timestamp));

    return formatResponse(analytics);
  }),

  summary: publicProcedure
    .input(
      z.object({
        integrationId: z.number().int().optional(),
        startDate: z.string().datetime().optional(),
        endDate: z.string().datetime().optional(),
      })
    )
    .query(async ({ input, ctx }) => {
      const db = await getDb();
      if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });

      return {
        totalRequests: 0,
        successRate: 0,
        averageResponseTime: 0,
        topEndpoints: [],
      };
    }),
});

/**
 * Audit Router
 */
const auditRouter = router({
  logs: publicProcedure.input(ListAuditLogsSchema).query(async ({ input, ctx }) => {
    const userId = ctx.user?.id;
    if (!userId) throw new TRPCError({ code: "UNAUTHORIZED" });

    const db = await getDb();
    if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });

    const { limit, offset } = parsePagination(input.limit, input.offset);

    const logs = await db
      .select()
      .from(schema.auditLog)
      .limit(limit)
      .offset(offset)
      .orderBy(desc(schema.auditLog.timestamp));

    return formatResponse(logs);
  }),

  details: publicProcedure
    .input(z.object({ id: z.number().int().positive() }))
    .query(async ({ input, ctx }) => {
      const db = await getDb();
      if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });

      const log = await db
        .select()
        .from(schema.auditLog)
        .where(eq(schema.auditLog.id, BigInt(input.id)))
        .limit(1);

      if (!log || log.length === 0) {
        throw new TRPCError({ code: "NOT_FOUND" });
      }

      return formatResponse(log[0]);
    }),
});

/**
 * Root Router
 */
export const appRouter = router({
  health: publicProcedure.query(() => ({
    status: "ok",
    service: "API & Integration Gateway",
    timestamp: new Date().toISOString(),
  })),

  routes: routesRouter,
  versions: versionsRouter,
  webhooks: webhooksRouter,
  integrations: integrationsRouter,
  oauth: oauthRouter,
  rateLimits: rateLimitsRouter,
  analytics: analyticsRouter,
  audit: auditRouter,
});

export type AppRouter = typeof appRouter;
