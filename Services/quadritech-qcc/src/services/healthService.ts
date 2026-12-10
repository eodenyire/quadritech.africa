import { getDB } from "../db/client";
import { product_health, products } from "../db/schema";
import { eq } from "drizzle-orm";
import axios from "axios";
import { nanoid } from "nanoid";

/**
 * Health Service
 * 
 * Aggregates health status from all 12 Quadritech services.
 * QCC performs periodic health checks without direct DB access - only HTTP calls to /health endpoints.
 */

export interface HealthCheckResult {
  product_id: string;
  status: "healthy" | "degraded" | "unhealthy" | "unknown";
  response_time_ms: number;
  error_rate: number;
  uptime_percentage: number;
  last_check: Date;
  metadata?: Record<string, unknown>;
}

/**
 * Perform health check on a single product
 */
export async function checkProductHealth(
  product_id: string
): Promise<HealthCheckResult> {
  const db = await getDB();

  const product = await db
    .select()
    .from(products)
    .where(eq(products.id, product_id))
    .limit(1);

  if (!product.length || !product[0].health_check_url) {
    return {
      product_id,
      status: "unknown",
      response_time_ms: 0,
      error_rate: 0,
      uptime_percentage: 0,
      last_check: new Date(),
    };
  }

  try {
    const startTime = Date.now();
    const response = await axios.get(product[0].health_check_url, {
      timeout: 5000,
    });
    const responseTime = Date.now() - startTime;

    const health: HealthCheckResult = {
      product_id,
      status: response.data.status === "ok" ? "healthy" : "degraded",
      response_time_ms: responseTime,
      error_rate: response.data.error_rate || 0,
      uptime_percentage: response.data.uptime || 100,
      last_check: new Date(),
      metadata: response.data,
    };

    // Store health check
    const existing = await db
      .select()
      .from(product_health)
      .where(eq(product_health.product_id, product_id))
      .limit(1);

    if (existing.length > 0) {
      await db
        .update(product_health)
        .set({
          status: health.status,
          response_time_ms: health.response_time_ms,
          error_rate: health.error_rate.toString(),
          uptime_percentage: health.uptime_percentage.toString(),
          last_check_at: health.last_check,
          next_check_at: new Date(Date.now() + 60000), // 1 minute
        })
        .where(eq(product_health.product_id, product_id));
    } else {
      await db.insert(product_health).values({
        id: nanoid(),
        product_id,
        status: health.status,
        response_time_ms: health.response_time_ms,
        error_rate: health.error_rate.toString(),
        uptime_percentage: health.uptime_percentage.toString(),
        last_check_at: health.last_check,
        next_check_at: new Date(Date.now() + 60000),
      });
    }

    return health;
  } catch (error) {
    console.error(`Health check failed for ${product_id}:`, error);

    const health: HealthCheckResult = {
      product_id,
      status: "unhealthy",
      response_time_ms: 5000,
      error_rate: 1,
      uptime_percentage: 0,
      last_check: new Date(),
      metadata: {
        error: error instanceof Error ? error.message : "Unknown error",
      },
    };

    // Update status
    const existing = await db
      .select()
      .from(product_health)
      .where(eq(product_health.product_id, product_id))
      .limit(1);

    if (existing.length > 0) {
      await db
        .update(product_health)
        .set({
          status: "unhealthy",
          error_rate: "1",
          uptime_percentage: "0",
          last_check_at: health.last_check,
          next_check_at: new Date(Date.now() + 30000), // Retry in 30s
        })
        .where(eq(product_health.product_id, product_id));
    } else {
      await db.insert(product_health).values({
        id: nanoid(),
        product_id,
        status: "unhealthy",
        response_time_ms: 5000,
        error_rate: "1",
        uptime_percentage: "0",
        last_check_at: health.last_check,
        next_check_at: new Date(Date.now() + 30000),
      });
    }

    return health;
  }
}

/**
 * Perform health checks on all products
 */
export async function checkAllProductHealth(): Promise<HealthCheckResult[]> {
  const db = await getDB();

  const allProducts = await db.select().from(products);

  const checks = await Promise.all(
    allProducts.map((p) => checkProductHealth(p.id))
  );

  return checks;
}

/**
 * Get current health status of a product
 */
export async function getProductHealthStatus(product_id: string) {
  const db = await getDB();

  const health = await db
    .select()
    .from(product_health)
    .where(eq(product_health.product_id, product_id))
    .limit(1);

  if (!health.length) {
    return {
      product_id,
      status: "unknown",
      response_time_ms: 0,
      error_rate: 0,
      uptime_percentage: 0,
    };
  }

  return {
    product_id,
    status: health[0].status,
    response_time_ms: health[0].response_time_ms,
    error_rate: parseFloat(health[0].error_rate || "0"),
    uptime_percentage: parseFloat(health[0].uptime_percentage || "0"),
    last_check: health[0].last_check_at,
  };
}

/**
 * Get health dashboard for all products
 */
export async function getHealthDashboard() {
  const db = await getDB();

  const allHealth = await db.select().from(product_health);

  const summary = {
    total: allHealth.length,
    healthy: allHealth.filter((h) => h.status === "healthy").length,
    degraded: allHealth.filter((h) => h.status === "degraded").length,
    unhealthy: allHealth.filter((h) => h.status === "unhealthy").length,
    unknown: allHealth.filter((h) => h.status === "unknown").length,
    average_response_time: Math.round(
      allHealth.reduce((sum, h) => sum + (h.response_time_ms || 0), 0) /
        allHealth.length
    ),
    services: allHealth.map((h) => ({
      product_id: h.product_id,
      status: h.status,
      response_time_ms: h.response_time_ms,
      uptime: parseFloat(h.uptime_percentage || "0"),
    })),
  };

  return summary;
}
