import { z } from "zod";
import { TRPCError } from "@trpc/server";
import { eq, and, gte, lte, desc, limit } from "drizzle-orm";
import { getDatabase, schema } from "@/db/client";
import { router, workspaceProcedure, publicProcedure } from "../trpc";
import { QueryMetricsSchema, RecordMetricSchema } from "@/schemas/metrics";
import { logAudit } from "@/utils/audit";
import { logger } from "@/utils/logger";
import { v4 as uuidv4 } from "uuid";

export const metricsRouter = router({
  query: workspaceProcedure
    .input(QueryMetricsSchema)
    .query(async ({ ctx, input }) => {
      const db = getDatabase();
      const { user } = ctx;

      if (!user?.workspaceId) {
        throw new TRPCError({ code: "UNAUTHORIZED" });
      }

      const filters = [
        eq(schema.operationalMetrics.workspaceId, user.workspaceId),
        eq(schema.operationalMetrics.metricName, input.metricName),
        gte(
          schema.operationalMetrics.timestamp,
          new Date(input.startTime)
        ),
        lte(
          schema.operationalMetrics.timestamp,
          new Date(input.endTime)
        ),
      ];

      if (input.sourceService) {
        filters.push(
          eq(schema.operationalMetrics.sourceService, input.sourceService)
        );
      }

      const metrics = await db
        .select()
        .from(schema.operationalMetrics)
        .where(and(...filters))
        .orderBy(desc(schema.operationalMetrics.timestamp))
        .limit(input.limit);

      return metrics;
    }),

  record: publicProcedure
    .input(
      RecordMetricSchema.extend({
        workspaceId: z.string().uuid(),
      })
    )
    .mutation(async ({ input }) => {
      const db = getDatabase();

      const id = uuidv4();
      const timestamp = input.timestamp
        ? new Date(input.timestamp)
        : new Date();

      await db.insert(schema.operationalMetrics).values({
        id,
        workspaceId: input.workspaceId,
        metricName: input.metricName,
        value: input.value.toString(),
        unit: input.unit,
        timestamp,
        sourceService: input.sourceService,
        tags: input.tags,
      });

      logger.debug(
        {
          metricName: input.metricName,
          value: input.value,
          source: input.sourceService,
        },
        "Metric recorded"
      );

      return { id };
    }),

  recordBatch: publicProcedure
    .input(
      z.object({
        workspaceId: z.string().uuid(),
        metrics: z.array(RecordMetricSchema),
      })
    )
    .mutation(async ({ input }) => {
      const db = getDatabase();

      if (input.metrics.length === 0) {
        return { count: 0 };
      }

      const metricsData = input.metrics.map((m) => ({
        id: uuidv4(),
        workspaceId: input.workspaceId,
        metricName: m.metricName,
        value: m.value.toString(),
        unit: m.unit,
        timestamp: m.timestamp ? new Date(m.timestamp) : new Date(),
        sourceService: m.sourceService,
        tags: m.tags,
      }));

      await db.insert(schema.operationalMetrics).values(metricsData);

      logger.debug(
        { count: metricsData.length },
        "Batch metrics recorded"
      );

      return { count: metricsData.length };
    }),

  getLatest: workspaceProcedure
    .input(
      z.object({
        metricName: z.string(),
        limit: z.number().min(1).max(100).default(10),
      })
    )
    .query(async ({ ctx, input }) => {
      const db = getDatabase();
      const { user } = ctx;

      if (!user?.workspaceId) {
        throw new TRPCError({ code: "UNAUTHORIZED" });
      }

      const metrics = await db
        .select()
        .from(schema.operationalMetrics)
        .where(
          and(
            eq(schema.operationalMetrics.workspaceId, user.workspaceId),
            eq(schema.operationalMetrics.metricName, input.metricName)
          )
        )
        .orderBy(desc(schema.operationalMetrics.timestamp))
        .limit(input.limit);

      return metrics;
    }),

  listMetricNames: workspaceProcedure.query(async ({ ctx }) => {
    const db = getDatabase();
    const { user } = ctx;

    if (!user?.workspaceId) {
      throw new TRPCError({ code: "UNAUTHORIZED" });
    }

    // Get distinct metric names
    const result = await db
      .selectDistinct({ metricName: schema.operationalMetrics.metricName })
      .from(schema.operationalMetrics)
      .where(
        eq(schema.operationalMetrics.workspaceId, user.workspaceId)
      );

    return result.map((r) => r.metricName);
  }),

  aggregateMetrics: workspaceProcedure
    .input(
      z.object({
        metricName: z.string(),
        startTime: z.number().int(),
        endTime: z.number().int(),
        aggregation: z.enum(["avg", "sum", "min", "max", "count"]),
        interval: z.number().int().optional(), // seconds
      })
    )
    .query(async ({ ctx, input }) => {
      const db = getDatabase();
      const { user } = ctx;

      if (!user?.workspaceId) {
        throw new TRPCError({ code: "UNAUTHORIZED" });
      }

      // Note: Real aggregation would use database grouping and window functions
      // This is a simplified approach
      const metrics = await db
        .select()
        .from(schema.operationalMetrics)
        .where(
          and(
            eq(schema.operationalMetrics.workspaceId, user.workspaceId),
            eq(schema.operationalMetrics.metricName, input.metricName),
            gte(
              schema.operationalMetrics.timestamp,
              new Date(input.startTime)
            ),
            lte(
              schema.operationalMetrics.timestamp,
              new Date(input.endTime)
            )
          )
        );

      if (metrics.length === 0) {
        return [];
      }

      const values = metrics.map((m) => parseFloat(m.value as string));

      let result: number;
      switch (input.aggregation) {
        case "avg":
          result =
            values.reduce((a, b) => a + b, 0) / values.length;
          break;
        case "sum":
          result = values.reduce((a, b) => a + b, 0);
          break;
        case "min":
          result = Math.min(...values);
          break;
        case "max":
          result = Math.max(...values);
          break;
        case "count":
          result = values.length;
          break;
      }

      return [
        {
          metricName: input.metricName,
          aggregation: input.aggregation,
          value: result,
          count: values.length,
        },
      ];
    }),
});
