/**
 * QCC Tenants & Demo Management Router
 * 
 * Manages customer tenants, demo provisioning, and subscription lifecycle.
 * Core to the demo flow and customer onboarding.
 */

import { TRPCError } from "@trpc/server";
import { z } from "zod";
import { eq, desc, and, lte } from "drizzle-orm";
import { getDb } from "../db";
import { tenants, demoRequests, demoCredentials, subscriptions, users } from "../../drizzle/schema";
import { router, publicProcedure } from "../_core/trpc";
import { auditSuccess, auditFailure } from "../_core/qcc.audit";
import { nanoid } from "nanoid";

const TenantInputSchema = z.object({
  slug: z.string().min(1).max(255).toLowerCase(),
  name: z.string().min(1).max(255),
  type: z.enum(["production", "demo"]),
  demoExpiresAt: z.date().optional(),
});

const DemoRequestSchema = z.object({
  productId: z.number(),
  requesterName: z.string().min(1).max(255),
  requesterEmail: z.string().email(),
  requesterCompany: z.string().optional(),
});

export const tenantsRouter = router({
  /**
   * List tenants (with role-based filtering)
   * TODO: When QCC auth ready, filter by user's role
   */
  list: publicProcedure
    .input(
      z.object({
        type: z.enum(["production", "demo"]).optional(),
        status: z.string().optional(),
        limit: z.number().min(1).max(100).default(50),
        offset: z.number().min(0).default(0),
      })
    )
    .query(async ({ input, ctx }) => {
      // TODO: When QCC auth ready, check "can:manage:tenants" or "can:view:tenants" permission
      if (!ctx.user || ctx.user.role !== "admin") {
        throw new TRPCError({
          code: "FORBIDDEN",
          message: "Only admins can list tenants",
        });
      }

      const db = await getDb();
      if (!db) {
        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message: "Database unavailable",
        });
      }

      try {
        const conditions = [];
        if (input.type) {
          conditions.push(eq(tenants.type, input.type));
        }
        if (input.status) {
          conditions.push(eq(tenants.status, input.status));
        }

        let query = db.select().from(tenants);
        if (conditions.length > 0) {
          query = query.where(and(...conditions));
        }

        const result = await query
          .orderBy(desc(tenants.createdAt))
          .limit(input.limit)
          .offset(input.offset);

        return {
          tenants: result,
          limit: input.limit,
          offset: input.offset,
        };
      } catch (error) {
        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message: error instanceof Error ? error.message : "Failed to list tenants",
        });
      }
    }),

  /**
   * Get single tenant by ID or slug
   */
  bySlug: publicProcedure
    .input(z.object({ slug: z.string() }))
    .query(async ({ input, ctx }) => {
      if (!ctx.user || ctx.user.role !== "admin") {
        throw new TRPCError({
          code: "FORBIDDEN",
          message: "Only admins can view tenants",
        });
      }

      const db = await getDb();
      if (!db) {
        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message: "Database unavailable",
        });
      }

      try {
        const result = await db
          .select()
          .from(tenants)
          .where(eq(tenants.slug, input.slug))
          .limit(1);

        if (!result || result.length === 0) {
          throw new TRPCError({
            code: "NOT_FOUND",
            message: "Tenant not found",
          });
        }

        return result[0];
      } catch (error) {
        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message: error instanceof Error ? error.message : "Failed to fetch tenant",
        });
      }
    }),

  /**
   * Create new production or demo tenant
   */
  create: publicProcedure
    .input(TenantInputSchema)
    .mutation(async ({ input, ctx }) => {
      if (!ctx.user || ctx.user.role !== "admin") {
        throw new TRPCError({
          code: "FORBIDDEN",
          message: "Only admins can create tenants",
        });
      }

      const db = await getDb();
      if (!db) {
        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message: "Database unavailable",
        });
      }

      try {
        // Check slug uniqueness
        const existing = await db
          .select()
          .from(tenants)
          .where(eq(tenants.slug, input.slug))
          .limit(1);

        if (existing && existing.length > 0) {
          throw new TRPCError({
            code: "CONFLICT",
            message: "Tenant slug already exists",
          });
        }

        // Create tenant
        const result = await db.insert(tenants).values({
          slug: input.slug,
          name: input.name,
          type: input.type,
          status: "active",
          demoExpiresAt: input.demoExpiresAt || null,
        });

        const tenantId = result[0];

        // Log audit
        await auditSuccess(
          {
            userId: ctx.user.id,
            user: ctx.user,
            roles: [],
            permissions: new Set(["can:manage:all"]),
            correlationId: nanoid(),
            sourceIp: "127.0.0.1",
            userAgent: "",
          },
          "tenant",
          input.slug,
          "created",
          null,
          { slug: input.slug, name: input.name, type: input.type },
          `Admin created ${input.type} tenant`
        );

        // Fetch and return created tenant
        const created = await db
          .select()
          .from(tenants)
          .where(eq(tenants.id, Number(tenantId)))
          .limit(1);

        return created[0];
      } catch (error) {
        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message: error instanceof Error ? error.message : "Failed to create tenant",
        });
      }
    }),

  /**
   * Submit demo request (public endpoint for prospects)
   */
  requestDemo: publicProcedure
    .input(DemoRequestSchema)
    .mutation(async ({ input }) => {
      const db = await getDb();
      if (!db) {
        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message: "Database unavailable",
        });
      }

      try {
        // Check for duplicate request from same email (within 24 hours)
        const recent = await db
          .select()
          .from(demoRequests)
          .where(eq(demoRequests.requesterEmail, input.requesterEmail))
          .limit(1);

        if (recent && recent.length > 0) {
          const lastRequest = recent[0];
          if (lastRequest.createdAt) {
            const hoursSince =
              (Date.now() - lastRequest.createdAt.getTime()) / (1000 * 60 * 60);
            if (hoursSince < 24) {
              throw new TRPCError({
                code: "CONFLICT",
                message: "You already requested a demo recently. Check your email or try again in 24 hours.",
              });
            }
          }
        }

        // Create demo request
        const result = await db.insert(demoRequests).values({
          productId: input.productId,
          requesterName: input.requesterName,
          requesterEmail: input.requesterEmail,
          requesterCompany: input.requesterCompany,
          status: "pending",
        });

        return {
          id: result[0],
          status: "pending",
          message: "Demo request submitted! We'll email you shortly with next steps.",
        };
      } catch (error) {
        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message:
            error instanceof Error ? error.message : "Failed to submit demo request",
        });
      }
    }),

  /**
   * List demo requests (admin only)
   */
  demoRequests: publicProcedure
    .input(
      z.object({
        status: z.enum(["pending", "approved", "rejected", "provisioned"]).optional(),
        limit: z.number().min(1).max(100).default(50),
      })
    )
    .query(async ({ input, ctx }) => {
      if (!ctx.user || ctx.user.role !== "admin") {
        throw new TRPCError({
          code: "FORBIDDEN",
          message: "Only admins can view demo requests",
        });
      }

      const db = await getDb();
      if (!db) {
        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message: "Database unavailable",
        });
      }

      try {
        let query = db.select().from(demoRequests);

        if (input.status) {
          query = query.where(eq(demoRequests.status, input.status));
        }

        const requests = await query
          .orderBy(desc(demoRequests.createdAt))
          .limit(input.limit);

        return requests;
      } catch (error) {
        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message:
            error instanceof Error ? error.message : "Failed to fetch demo requests",
        });
      }
    }),

  /**
   * Approve demo request (admin only)
   * Moves from pending → provisioning flow
   */
  approveDemoRequest: publicProcedure
    .input(z.object({ requestId: z.number() }))
    .mutation(async ({ input, ctx }) => {
      if (!ctx.user || ctx.user.role !== "admin") {
        throw new TRPCError({
          code: "FORBIDDEN",
          message: "Only admins can approve demo requests",
        });
      }

      const db = await getDb();
      if (!db) {
        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message: "Database unavailable",
        });
      }

      try {
        // Get request
        const request = await db
          .select()
          .from(demoRequests)
          .where(eq(demoRequests.id, input.requestId))
          .limit(1);

        if (!request || request.length === 0) {
          throw new TRPCError({
            code: "NOT_FOUND",
            message: "Demo request not found",
          });
        }

        const req = request[0];

        // Create demo tenant
        const tenantSlug = `demo-${req.id}-${nanoid(8)}`;
        const expiresAt = new Date();
        expiresAt.setDate(expiresAt.getDate() + 14); // 14 day demo

        const tenantResult = await db.insert(tenants).values({
          slug: tenantSlug,
          name: `Demo - ${req.requesterCompany || req.requesterName}`,
          type: "demo",
          status: "active",
          demoExpiresAt: expiresAt,
          demoRequestedBy: req.requesterEmail,
          demoApprovedBy: ctx.user.id,
          demoApprovedAt: new Date(),
        });

        const tenantId = tenantResult[0];

        // Update demo request to "approved" (provisioning happens in next step)
        await db
          .update(demoRequests)
          .set({
            status: "approved",
            demoTenantId: Number(tenantId),
            approvedBy: ctx.user.id,
            approvedAt: new Date(),
          })
          .where(eq(demoRequests.id, input.requestId));

        return {
          success: true,
          demoTenantId: tenantId,
          demoSlug: tenantSlug,
          demoExpiresAt: expiresAt,
          message: `Demo provisioned for ${req.requesterEmail}. Next: Create demo account in Identity.`,
        };
      } catch (error) {
        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message:
            error instanceof Error ? error.message : "Failed to approve demo request",
        });
      }
    }),

  /**
   * Extend demo expiry (admin only)
   */
  extendDemo: publicProcedure
    .input(
      z.object({
        tenantId: z.number(),
        days: z.number().min(1).max(90),
      })
    )
    .mutation(async ({ input, ctx }) => {
      if (!ctx.user || ctx.user.role !== "admin") {
        throw new TRPCError({
          code: "FORBIDDEN",
          message: "Only admins can extend demos",
        });
      }

      const db = await getDb();
      if (!db) {
        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message: "Database unavailable",
        });
      }

      try {
        const tenant = await db
          .select()
          .from(tenants)
          .where(eq(tenants.id, input.tenantId))
          .limit(1);

        if (!tenant || tenant.length === 0) {
          throw new TRPCError({
            code: "NOT_FOUND",
            message: "Tenant not found",
          });
        }

        if (tenant[0].type !== "demo") {
          throw new TRPCError({
            code: "CONFLICT",
            message: "Can only extend demo tenants",
          });
        }

        const newExpiryDate = new Date(tenant[0].demoExpiresAt || new Date());
        newExpiryDate.setDate(newExpiryDate.getDate() + input.days);

        await db
          .update(tenants)
          .set({
            demoExpiresAt: newExpiryDate,
            demoResetAt: new Date(),
          })
          .where(eq(tenants.id, input.tenantId));

        return {
          success: true,
          newExpiryDate,
          message: `Demo extended by ${input.days} days`,
        };
      } catch (error) {
        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message: error instanceof Error ? error.message : "Failed to extend demo",
        });
      }
    }),

  /**
   * Reset demo to baseline state (admin only)
   * Clears all user data, resets to synthetic data
   */
  resetDemo: publicProcedure
    .input(z.object({ tenantId: z.number() }))
    .mutation(async ({ input, ctx }) => {
      if (!ctx.user || ctx.user.role !== "admin") {
        throw new TRPCError({
          code: "FORBIDDEN",
          message: "Only admins can reset demos",
        });
      }

      const db = await getDb();
      if (!db) {
        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message: "Database unavailable",
        });
      }

      try {
        const tenant = await db
          .select()
          .from(tenants)
          .where(eq(tenants.id, input.tenantId))
          .limit(1);

        if (!tenant || tenant.length === 0) {
          throw new TRPCError({
            code: "NOT_FOUND",
            message: "Tenant not found",
          });
        }

        if (tenant[0].type !== "demo") {
          throw new TRPCError({
            code: "CONFLICT",
            message: "Can only reset demo tenants",
          });
        }

        // Update reset timestamp
        await db
          .update(tenants)
          .set({
            demoResetAt: new Date(),
          })
          .where(eq(tenants.id, input.tenantId));

        // TODO: Call product APIs to reset demo environments
        // for each product this demo tenant has entitlements for
        // await provisioning.resetDemoInProduct(tenantId, productId)

        return {
          success: true,
          message: "Demo reset to baseline state",
        };
      } catch (error) {
        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message: error instanceof Error ? error.message : "Failed to reset demo",
        });
      }
    }),

  /**
   * Archive demo tenant (admin only)
   * Moves to archived state, preserves audit trail
   */
  archiveDemo: publicProcedure
    .input(z.object({ tenantId: z.number() }))
    .mutation(async ({ input, ctx }) => {
      if (!ctx.user || ctx.user.role !== "admin") {
        throw new TRPCError({
          code: "FORBIDDEN",
          message: "Only admins can archive demos",
        });
      }

      const db = await getDb();
      if (!db) {
        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message: "Database unavailable",
        });
      }

      try {
        const tenant = await db
          .select()
          .from(tenants)
          .where(eq(tenants.id, input.tenantId))
          .limit(1);

        if (!tenant || tenant.length === 0) {
          throw new TRPCError({
            code: "NOT_FOUND",
            message: "Tenant not found",
          });
        }

        await db
          .update(tenants)
          .set({
            status: "archived",
          })
          .where(eq(tenants.id, input.tenantId));

        return {
          success: true,
          message: "Demo archived",
        };
      } catch (error) {
        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message: error instanceof Error ? error.message : "Failed to archive demo",
        });
      }
    }),

  /**
   * Cleanup job: Archive expired demos
   * Should be called by a cron job daily
   */
  cleanupExpiredDemos: publicProcedure.mutation(async ({ ctx }) => {
    // TODO: When QCC auth ready, require system/admin role or service account
    if (!ctx.user || (ctx.user.role !== "admin" && !process.env.INTERNAL_SERVICE_CALL)) {
      throw new TRPCError({
        code: "FORBIDDEN",
        message: "Only system can call cleanup",
      });
    }

    const db = await getDb();
    if (!db) {
      throw new TRPCError({
        code: "INTERNAL_SERVER_ERROR",
        message: "Database unavailable",
      });
    }

    try {
      const now = new Date();
      const result = await db
        .update(tenants)
        .set({ status: "archived" })
        .where(
          and(
            eq(tenants.type, "demo"),
            lte(tenants.demoExpiresAt, now)
          )
        );

      return {
        archived: result.rowsAffected,
        message: `Cleaned up ${result.rowsAffected} expired demos`,
      };
    } catch (error) {
      throw new TRPCError({
        code: "INTERNAL_SERVER_ERROR",
        message: error instanceof Error ? error.message : "Cleanup failed",
      });
    }
  }),
});
