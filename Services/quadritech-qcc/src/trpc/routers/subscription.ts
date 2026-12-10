import { protectedProcedure, adminProcedure, router, mutationProcedure } from "../init";
import { z } from "zod";
import { getDB } from "../../db/client";
import { subscriptions, tenants } from "../../db/schema";
import { eq, and } from "drizzle-orm";
import { nanoid } from "nanoid";
import { errors } from "../../utils/errors";

const SubscriptionInputSchema = z.object({
  plan_id: z.string(),
  dimensions: z.record(z.number()),
  monthly_cost: z.string().or(z.number()),
  billing_cycle_start: z.date().or(z.string()),
  billing_cycle_end: z.date().or(z.string()),
});

export const subscriptionRouter = router({
  // List subscriptions for tenant
  listForTenant: protectedProcedure
    .input(z.object({ tenant_id: z.string() }))
    .query(async ({ input, ctx }) => {
      const db = await getDB();

      // Check permissions
      if (
        !ctx.user?.roles.includes("admin") &&
        ctx.user?.tenant_id !== input.tenant_id
      ) {
        throw errors.PERMISSION_DENIED("subscription");
      }

      const subs = await db
        .select()
        .from(subscriptions)
        .where(eq(subscriptions.tenant_id, input.tenant_id));

      return subs;
    }),

  // Get subscription by ID
  get: protectedProcedure
    .input(z.object({ id: z.string() }))
    .query(async ({ input, ctx }) => {
      const db = await getDB();

      const sub = await db
        .select()
        .from(subscriptions)
        .where(eq(subscriptions.id, input.id))
        .limit(1);

      if (!sub.length) {
        throw errors.SUBSCRIPTION_NOT_FOUND(input.id);
      }

      // Check permissions
      if (
        !ctx.user?.roles.includes("admin") &&
        ctx.user?.tenant_id !== sub[0].tenant_id
      ) {
        throw errors.PERMISSION_DENIED("subscription");
      }

      return sub[0];
    }),

  // Create subscription
  create: mutationProcedure
    .input(
      z.object({
        tenant_id: z.string(),
        subscription: SubscriptionInputSchema,
      })
    )
    .mutation(async ({ input, ctx }) => {
      const db = await getDB();

      // Check permissions
      if (
        !ctx.user?.roles.includes("admin") &&
        ctx.user?.tenant_id !== input.tenant_id
      ) {
        throw errors.PERMISSION_DENIED("subscription");
      }

      // Verify tenant exists
      const tenant = await db
        .select()
        .from(tenants)
        .where(eq(tenants.id, input.tenant_id))
        .limit(1);

      if (!tenant.length) {
        throw errors.TENANT_NOT_FOUND(input.tenant_id);
      }

      const subscription = {
        id: nanoid(),
        tenant_id: input.tenant_id,
        plan_id: input.subscription.plan_id,
        dimensions: input.subscription.dimensions,
        monthly_cost: input.subscription.monthly_cost.toString(),
        billing_cycle_start: new Date(input.subscription.billing_cycle_start),
        billing_cycle_end: new Date(input.subscription.billing_cycle_end),
        status: "active" as const,
      };

      await db.insert(subscriptions).values(subscription);

      return subscription;
    }),

  // Update subscription
  update: mutationProcedure
    .input(
      z.object({
        id: z.string(),
        updates: SubscriptionInputSchema.partial(),
      })
    )
    .mutation(async ({ input, ctx }) => {
      const db = await getDB();

      const sub = await db
        .select()
        .from(subscriptions)
        .where(eq(subscriptions.id, input.id))
        .limit(1);

      if (!sub.length) {
        throw errors.SUBSCRIPTION_NOT_FOUND(input.id);
      }

      // Check permissions
      if (
        !ctx.user?.roles.includes("admin") &&
        ctx.user?.tenant_id !== sub[0].tenant_id
      ) {
        throw errors.PERMISSION_DENIED("subscription");
      }

      const updates: any = { ...input.updates };
      if (updates.monthly_cost)
        updates.monthly_cost = updates.monthly_cost.toString();
      if (updates.billing_cycle_start)
        updates.billing_cycle_start = new Date(
          updates.billing_cycle_start
        );
      if (updates.billing_cycle_end)
        updates.billing_cycle_end = new Date(updates.billing_cycle_end);

      await db
        .update(subscriptions)
        .set(updates)
        .where(eq(subscriptions.id, input.id));

      const updated = await db
        .select()
        .from(subscriptions)
        .where(eq(subscriptions.id, input.id))
        .limit(1);

      return updated[0];
    }),

  // Cancel subscription
  cancel: mutationProcedure
    .input(z.object({ id: z.string(), reason: z.string() }))
    .mutation(async ({ input, ctx }) => {
      const db = await getDB();

      const sub = await db
        .select()
        .from(subscriptions)
        .where(eq(subscriptions.id, input.id))
        .limit(1);

      if (!sub.length) {
        throw errors.SUBSCRIPTION_NOT_FOUND(input.id);
      }

      // Check permissions
      if (
        !ctx.user?.roles.includes("admin") &&
        ctx.user?.tenant_id !== sub[0].tenant_id
      ) {
        throw errors.PERMISSION_DENIED("subscription");
      }

      await db
        .update(subscriptions)
        .set({ status: "cancelled" })
        .where(eq(subscriptions.id, input.id));

      return { success: true, message: "Subscription cancelled" };
    }),

  // Upgrade subscription
  upgrade: mutationProcedure
    .input(
      z.object({
        id: z.string(),
        new_plan_id: z.string(),
        new_dimensions: z.record(z.number()),
        new_cost: z.string().or(z.number()),
      })
    )
    .mutation(async ({ input, ctx }) => {
      const db = await getDB();

      const sub = await db
        .select()
        .from(subscriptions)
        .where(eq(subscriptions.id, input.id))
        .limit(1);

      if (!sub.length) {
        throw errors.SUBSCRIPTION_NOT_FOUND(input.id);
      }

      // Check permissions
      if (
        !ctx.user?.roles.includes("admin") &&
        ctx.user?.tenant_id !== sub[0].tenant_id
      ) {
        throw errors.PERMISSION_DENIED("subscription");
      }

      await db
        .update(subscriptions)
        .set({
          plan_id: input.new_plan_id,
          dimensions: input.new_dimensions,
          monthly_cost: input.new_cost.toString(),
        })
        .where(eq(subscriptions.id, input.id));

      const updated = await db
        .select()
        .from(subscriptions)
        .where(eq(subscriptions.id, input.id))
        .limit(1);

      return updated[0];
    }),
});
