import { protectedProcedure, adminProcedure, router } from "../init";
import { z } from "zod";
import { getDB } from "../../db/client";
import { product_health, products } from "../../db/schema";
import { eq } from "drizzle-orm";
import { checkProductHealth, checkAllProductHealth, getHealthDashboard } from "../../services/healthService";

/**
 * Health Router - Service Health Aggregation
 *
 * Monitors all 12 Quadritech services via HTTP /health endpoints.
 * Performs periodic health checks without direct database access.
 */

export const healthRouter = router({
  // Get single product health
  getProductHealth: protectedProcedure
    .input(z.object({ product_id: z.string() }))
    .query(async ({ input }) => {
      return checkProductHealth(input.product_id);
    }),

  // Check all products health (admin only)
  checkAll: adminProcedure.query(async () => {
    return checkAllProductHealth();
  }),

  // Get health dashboard
  dashboard: protectedProcedure.query(async () => {
    return getHealthDashboard();
  }),

  // Get cached health status (no HTTP call)
  getCached: protectedProcedure
    .input(z.object({ product_id: z.string() }))
    .query(async ({ input }) => {
      const db = await getDB();

      const health = await db
        .select()
        .from(product_health)
        .where(eq(product_health.product_id, input.product_id))
        .limit(1);

      if (!health.length) {
        return {
          product_id: input.product_id,
          status: "unknown",
          response_time_ms: 0,
          error_rate: 0,
          uptime_percentage: 0,
          last_check_at: null,
        };
      }

      return {
        product_id: health[0].product_id,
        status: health[0].status,
        response_time_ms: health[0].response_time_ms,
        error_rate: parseFloat(health[0].error_rate || "0"),
        uptime_percentage: parseFloat(health[0].uptime_percentage || "0"),
        last_check_at: health[0].last_check_at,
      };
    }),

  // List all health statuses
  list: protectedProcedure
    .input(
      z.object({
        status: z.enum(["healthy", "degraded", "unhealthy", "unknown"]).optional(),
      })
    )
    .query(async ({ input }) => {
      const db = await getDB();

      let query = db.select().from(product_health);

      if (input.status) {
        query = query.where(eq(product_health.status, input.status));
      }

      const health = await query.orderBy((t) => ({ desc: t.updated_at }));

      return health.map((h) => ({
        product_id: h.product_id,
        status: h.status,
        response_time_ms: h.response_time_ms,
        error_rate: parseFloat(h.error_rate || "0"),
        uptime_percentage: parseFloat(h.uptime_percentage || "0"),
        last_check_at: h.last_check_at,
      }));
    }),

  // Health summary statistics
  summary: protectedProcedure.query(async () => {
    const db = await getDB();

    const all = await db.select().from(product_health);

    return {
      total_services: all.length,
      healthy: all.filter((h) => h.status === "healthy").length,
      degraded: all.filter((h) => h.status === "degraded").length,
      unhealthy: all.filter((h) => h.status === "unhealthy").length,
      unknown: all.filter((h) => h.status === "unknown").length,
      average_response_time_ms: Math.round(
        all.reduce((sum, h) => sum + (h.response_time_ms || 0), 0) / all.length
      ),
      overall_uptime: parseFloat(
        (
          all.reduce((sum, h) => sum + parseFloat(h.uptime_percentage || "0"), 0) /
          all.length
        ).toFixed(2)
      ),
      last_check: all.reduce(
        (latest, h) => (!latest || h.last_check_at > latest ? h.last_check_at : latest),
        null as Date | null
      ),
    };
  }),

  // Detailed service report
  serviceReport: protectedProcedure
    .input(z.object({ product_id: z.string() }))
    .query(async ({ input }) => {
      const db = await getDB();

      const product = await db
        .select()
        .from(products)
        .where(eq(products.id, input.product_id))
        .limit(1);

      const health = await db
        .select()
        .from(product_health)
        .where(eq(product_health.product_id, input.product_id))
        .limit(1);

      if (!product.length || !health.length) {
        return {
          product_id: input.product_id,
          name: "Unknown",
          status: "unknown",
          details: "Service not found",
        };
      }

      return {
        product_id: product[0].id,
        name: product[0].name,
        code: product[0].code,
        status: health[0].status,
        response_time_ms: health[0].response_time_ms,
        error_rate: parseFloat(health[0].error_rate || "0"),
        uptime_percentage: parseFloat(health[0].uptime_percentage || "0"),
        health_check_url: product[0].health_check_url,
        api_base_url: product[0].api_base_url,
        last_check_at: health[0].last_check_at,
        next_check_at: health[0].next_check_at,
        metadata: health[0].metadata,
      };
    }),
});
