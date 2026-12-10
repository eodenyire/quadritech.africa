import { protectedProcedure, adminProcedure, router, mutationProcedure } from "../init";
import { z } from "zod";
import { getDB } from "../../db/client";
import { tenants } from "../../db/schema";
import { eq, like } from "drizzle-orm";
import { nanoid } from "nanoid";
import { errors } from "../../utils/errors";

const TenantInputSchema = z.object({
  name: z.string().min(1, "Name required"),
  slug: z.string().min(1, "Slug required").regex(/^[a-z0-9-]+$/),
  description: z.string().optional(),
  logo_url: z.string().url().optional(),
  website: z.string().url().optional(),
  subscription_tier: z
    .enum(["free", "starter", "professional", "enterprise"])
    .default("free"),
  data_residency: z
    .enum(["us-east-1", "eu-west-1", "ap-southeast-1"])
    .default("us-east-1"),
  lifecycle_state: z
    .enum(["trial", "active", "suspended", "offboarded"])
    .default("trial"),
});

export const tenantRouter = router({
  // List all tenants (admin only)
  list: adminProcedure
    .input(
      z.object({
        limit: z.number().int().min(1).max(100).default(20),
        offset: z.number().int().min(0).default(0),
        status: z
          .enum(["active", "suspended", "offboarded"])
          .optional(),
      })
    )
    .query(async ({ input, ctx }) => {
      const db = await getDB();
      let query = db.select().from(tenants);

      if (input.status) {
        query = query.where(eq(tenants.status, input.status));
      }

      const data = await query
        .limit(input.limit)
        .offset(input.offset);

      return {
        tenants: data,
        limit: input.limit,
        offset: input.offset,
        total: data.length,
      };
    }),

  // Get tenant by ID
  get: protectedProcedure
    .input(z.object({ id: z.string() }))
    .query(async ({ input, ctx }) => {
      const db = await getDB();

      // Users can only view their own tenant unless admin
      if (!ctx.user?.roles.includes("admin") && ctx.user?.tenant_id !== input.id) {
        throw errors.PERMISSION_DENIED("tenant");
      }

      const tenant = await db
        .select()
        .from(tenants)
        .where(eq(tenants.id, input.id))
        .limit(1);

      if (!tenant.length) {
        throw errors.TENANT_NOT_FOUND(input.id);
      }

      return tenant[0];
    }),

  // Get tenant by slug
  bySlug: protectedProcedure
    .input(z.object({ slug: z.string() }))
    .query(async ({ input, ctx }) => {
      const db = await getDB();
      const tenant = await db
        .select()
        .from(tenants)
        .where(eq(tenants.slug, input.slug))
        .limit(1);

      if (!tenant.length) {
        throw errors.TENANT_NOT_FOUND(input.slug);
      }

      // Check permission
      if (
        !ctx.user?.roles.includes("admin") &&
        ctx.user?.tenant_id !== tenant[0].id
      ) {
        throw errors.PERMISSION_DENIED("tenant");
      }

      return tenant[0];
    }),

  // Create new tenant (admin only)
  create: mutationProcedure
    .input(TenantInputSchema)
    .mutation(async ({ input, ctx }) => {
      const db = await getDB();

      // Check if slug already exists
      const existing = await db
        .select()
        .from(tenants)
        .where(eq(tenants.slug, input.slug))
        .limit(1);

      if (existing.length > 0) {
        throw errors.CONFLICT("Tenant with this slug already exists");
      }

      const tenant = {
        id: nanoid(),
        name: input.name,
        slug: input.slug,
        description: input.description,
        logo_url: input.logo_url,
        website: input.website,
        subscription_tier: input.subscription_tier,
        data_residency: input.data_residency,
        lifecycle_state: input.lifecycle_state,
        status: "active" as const,
        metadata: {
          created_by: ctx.user?.id,
          created_at: new Date().toISOString(),
        },
      };

      await db.insert(tenants).values(tenant);

      return tenant;
    }),

  // Update tenant
  update: mutationProcedure
    .input(
      z.object({
        id: z.string(),
        updates: TenantInputSchema.partial(),
      })
    )
    .mutation(async ({ input, ctx }) => {
      const db = await getDB();

      // Check permissions
      if (
        !ctx.user?.roles.includes("admin") &&
        ctx.user?.tenant_id !== input.id
      ) {
        throw errors.PERMISSION_DENIED("tenant");
      }

      const tenant = await db
        .select()
        .from(tenants)
        .where(eq(tenants.id, input.id))
        .limit(1);

      if (!tenant.length) {
        throw errors.TENANT_NOT_FOUND(input.id);
      }

      // Check slug uniqueness if changing
      if (input.updates.slug && input.updates.slug !== tenant[0].slug) {
        const existing = await db
          .select()
          .from(tenants)
          .where(eq(tenants.slug, input.updates.slug))
          .limit(1);

        if (existing.length > 0) {
          throw errors.CONFLICT("Tenant with this slug already exists");
        }
      }

      await db
        .update(tenants)
        .set(input.updates)
        .where(eq(tenants.id, input.id));

      const updated = await db
        .select()
        .from(tenants)
        .where(eq(tenants.id, input.id))
        .limit(1);

      return updated[0];
    }),

  // Suspend tenant
  suspend: mutationProcedure
    .input(z.object({ id: z.string(), reason: z.string() }))
    .mutation(async ({ input, ctx }) => {
      const db = await getDB();

      const tenant = await db
        .select()
        .from(tenants)
        .where(eq(tenants.id, input.id))
        .limit(1);

      if (!tenant.length) {
        throw errors.TENANT_NOT_FOUND(input.id);
      }

      await db
        .update(tenants)
        .set({
          status: "suspended",
          suspended_at: new Date(),
        })
        .where(eq(tenants.id, input.id));

      return {
        success: true,
        message: "Tenant suspended",
      };
    }),

  // Offboard tenant
  offboard: mutationProcedure
    .input(z.object({ id: z.string(), reason: z.string() }))
    .mutation(async ({ input, ctx }) => {
      const db = await getDB();

      const tenant = await db
        .select()
        .from(tenants)
        .where(eq(tenants.id, input.id))
        .limit(1);

      if (!tenant.length) {
        throw errors.TENANT_NOT_FOUND(input.id);
      }

      await db
        .update(tenants)
        .set({
          status: "offboarded",
          lifecycle_state: "offboarded",
          offboarded_at: new Date(),
        })
        .where(eq(tenants.id, input.id));

      return {
        success: true,
        message: "Tenant offboarded",
      };
    }),
});
