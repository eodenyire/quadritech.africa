/**
 * QCC Product Registry Router
 * 
 * Manages the product registry used by:
 * - Public website for product pages
 * - QCC for product launcher and health monitoring
 * - Integrations for product discovery
 * 
 * Products flow: Draft → Review → Published → (optional) Archived
 */

import { TRPCError } from "@trpc/server";
import { z } from "zod";
import { eq, desc } from "drizzle-orm";
import { getDb } from "../db";
import { products, productHistory, users } from "../../drizzle/schema";
import { router, publicProcedure } from "../_core/trpc";
import { requirePermission, hasPermission } from "../_core/qcc.rbac";
import { auditSuccess, auditFailure } from "../_core/qcc.audit";
import type { QccIdentity } from "../_core/qcc.context";

// Validation schemas
const ProductInputSchema = z.object({
  slug: z.string().min(1).max(255),
  code: z.string().min(1).max(10),
  name: z.string().min(1).max(255),
  category: z.string().min(1).max(255),
  division: z.string().min(1).max(255),
  summary: z.string().min(1),
  description: z.string().min(1),
  capabilities: z.array(z.string()),
  icon: z.string().min(1).max(255),
  accentColor: z.string().min(1).max(50),
  relatedProducts: z.array(z.string()).optional(),
  publicUrl: z.string().url().optional().nullable(),
  demoUrl: z.string().url().optional().nullable(),
  documentationUrl: z.string().url().optional().nullable(),
  lifecycleStatus: z.enum([
    "available",
    "early-access",
    "preview",
    "in-development",
    "coming-soon",
  ]),
});

type ProductInput = z.infer<typeof ProductInputSchema>;

/**
 * Create a tRPC-aware QCC identity from context.
 * This bridges QCC auth (when available) with tRPC procedures.
 * For now, returns null since QCC OIDC isn't yet integrated.
 * TODO: Integrate QCC identity from context when OIDC ready
 */
function getQccIdentity(_ctx: any): QccIdentity | null {
  // Placeholder: Extract QccIdentity from tRPC context when available
  // For Phase 1, we'll stub this and add real identity in Phase 2
  return null;
}

export const productsRouter = router({
  /**
   * List all products (public endpoint)
   * Shows only published products to public, all products to authenticated admins
   */
  list: publicProcedure.query(async ({ ctx }) => {
    const db = await getDb();
    if (!db) {
      throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "Database unavailable" });
    }

    // For now, return published products only
    // TODO: When QCC auth is ready, return all products for authenticated admins
    const result = await db
      .select()
      .from(products)
      .where(eq(products.status, "published"))
      .orderBy(desc(products.createdAt));

    return result;
  }),

  /**
   * Get single product by slug (public)
   */
  bySlug: publicProcedure.input(z.object({ slug: z.string() })).query(async ({ input }) => {
    const db = await getDb();
    if (!db) {
      throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "Database unavailable" });
    }

    const result = await db
      .select()
      .from(products)
      .where(eq(products.slug, input.slug))
      .limit(1);

    if (!result || result.length === 0) {
      throw new TRPCError({ code: "NOT_FOUND", message: "Product not found" });
    }

    return result[0];
  }),

  /**
   * Create new product (admin only)
   * Creates draft product, audit logged
   */
  create: publicProcedure
    .input(ProductInputSchema)
    .mutation(async ({ input, ctx }) => {
      // TODO: When QCC auth ready, extract identity and check permissions
      // const qccIdentity = getQccIdentity(ctx);
      // requirePermission(qccIdentity, "can:manage:products", input.slug, "create");

      // For Phase 1, require website admin (temporary until QCC auth ready)
      if (!ctx.user || ctx.user.role !== "admin") {
        throw new TRPCError({
          code: "FORBIDDEN",
          message: "Only admins can create products",
        });
      }

      const db = await getDb();
      if (!db) {
        throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "Database unavailable" });
      }

      try {
        const before = null; // No before state for creation

        const result = await db.insert(products).values({
          ...input,
          relatedProducts: input.relatedProducts || [],
          status: "draft",
          version: 1,
          createdBy: ctx.user.id,
          ownerId: ctx.user.id,
        });

        // Log to product history
        const productId = result[0];
        const after = {
          slug: input.slug,
          name: input.name,
          status: "draft",
          version: 1,
        };

        await db.insert(productHistory).values({
          productId: Number(productId),
          version: 1,
          beforeState: before,
          afterState: after,
          action: "created",
          changedBy: ctx.user.id,
        });

        // Return created product
        const created = await db
          .select()
          .from(products)
          .where(eq(products.id, Number(productId)))
          .limit(1);

        return created[0];
      } catch (error) {
        // Audit failure
        // TODO: Audit when QCC identity available
        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message: error instanceof Error ? error.message : "Failed to create product",
        });
      }
    }),

  /**
   * Update product (admin only)
   */
  update: publicProcedure
    .input(
      z.object({
        id: z.number(),
        input: ProductInputSchema.partial(),
      })
    )
    .mutation(async ({ input, ctx }) => {
      if (!ctx.user || ctx.user.role !== "admin") {
        throw new TRPCError({
          code: "FORBIDDEN",
          message: "Only admins can update products",
        });
      }

      const db = await getDb();
      if (!db) {
        throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "Database unavailable" });
      }

      try {
        // Get current product
        const existing = await db
          .select()
          .from(products)
          .where(eq(products.id, input.id))
          .limit(1);

        if (!existing || existing.length === 0) {
          throw new TRPCError({ code: "NOT_FOUND", message: "Product not found" });
        }

        const before = existing[0];

        // Update product
        await db
          .update(products)
          .set({
            ...input.input,
            updatedAt: new Date(),
          })
          .where(eq(products.id, input.id));

        // Get updated product
        const updated = await db
          .select()
          .from(products)
          .where(eq(products.id, input.id))
          .limit(1);

        // Log to product history
        await db.insert(productHistory).values({
          productId: input.id,
          version: (before.version || 1) + 1,
          beforeState: {
            ...before,
            createdAt: before.createdAt?.toISOString(),
            updatedAt: before.updatedAt?.toISOString(),
          },
          afterState: {
            ...updated![0],
            createdAt: updated![0].createdAt?.toISOString(),
            updatedAt: updated![0].updatedAt?.toISOString(),
          },
          action: "updated",
          changedBy: ctx.user.id,
        });

        return updated![0];
      } catch (error) {
        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message: error instanceof Error ? error.message : "Failed to update product",
        });
      }
    }),

  /**
   * Publish product (admin only)
   * Moves from draft/review to published
   */
  publish: publicProcedure
    .input(z.object({ id: z.number() }))
    .mutation(async ({ input, ctx }) => {
      if (!ctx.user || ctx.user.role !== "admin") {
        throw new TRPCError({
          code: "FORBIDDEN",
          message: "Only admins can publish products",
        });
      }

      const db = await getDb();
      if (!db) {
        throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "Database unavailable" });
      }

      try {
        const existing = await db
          .select()
          .from(products)
          .where(eq(products.id, input.id))
          .limit(1);

        if (!existing || existing.length === 0) {
          throw new TRPCError({ code: "NOT_FOUND", message: "Product not found" });
        }

        const before = existing[0];

        // Publish product
        const now = new Date();
        await db
          .update(products)
          .set({
            status: "published",
            publishedAt: now,
            publishedBy: ctx.user.id,
            updatedAt: now,
          })
          .where(eq(products.id, input.id));

        const updated = await db
          .select()
          .from(products)
          .where(eq(products.id, input.id))
          .limit(1);

        // Log audit
        await db.insert(productHistory).values({
          productId: input.id,
          version: (before.version || 1) + 1,
          beforeState: { status: before.status },
          afterState: { status: "published" },
          action: "published",
          changedBy: ctx.user.id,
        });

        return updated![0];
      } catch (error) {
        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message: error instanceof Error ? error.message : "Failed to publish product",
        });
      }
    }),
});
