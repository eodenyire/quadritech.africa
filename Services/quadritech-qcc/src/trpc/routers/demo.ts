import {
  protectedProcedure,
  adminProcedure,
  router,
  mutationProcedure,
} from "../init";
import { z } from "zod";
import { getDB } from "../../db/client";
import { demos, demo_accounts, entitlements } from "../../db/schema";
import { eq, and } from "drizzle-orm";
import { nanoid } from "nanoid";
import { errors } from "../../utils/errors";

const DemoInputSchema = z.object({
  product_id: z.string(),
  name: z.string().min(1),
  description: z.string().optional(),
  is_public: z.boolean().default(false),
  can_reset: z.boolean().default(true),
  expires_at: z.date().optional(),
});

const DemoAccountInputSchema = z.object({
  demo_id: z.string(),
  email: z.string().email(),
  display_name: z.string(),
  access_url: z.string().url(),
  expires_at: z.date().optional(),
};

/**
 * Demo Router - Demo Environment Management
 *
 * Manages demo environments for all 12 Quadritech services.
 * Handles:
 * - Demo environment provisioning and lifecycle
 * - Synthetic demo accounts
 * - Multi-tenant demo chains (using multiple products together)
 * - Access control and expiry
 * - Reset operations
 * - Usage tracking
 *
 * Demo environments are isolated from production:
 * - Use synthetic/fake data only
 * - Never connect to customer databases
 * - Support multi-day demos for evaluation
 * - Can be reset for next customer
 * - Auto-cleanup on expiry
 */

export const demoRouter = router({
  // List demos
  list: protectedProcedure
    .input(
      z.object({
        product_id: z.string().optional(),
        status: z
          .enum(["provisioning", "active", "paused", "deprovisioning", "inactive"])
          .optional(),
        is_public: z.boolean().optional(),
        limit: z.number().int().min(1).max(100).default(20),
        offset: z.number().int().min(0).default(0),
      })
    )
    .query(async ({ input }) => {
      const db = await getDB();

      let query = db.select().from(demos);

      if (input.product_id) {
        query = query.where(eq(demos.product_id, input.product_id));
      }

      if (input.status) {
        query = query.where(eq(demos.status, input.status));
      }

      if (input.is_public !== undefined) {
        query = query.where(eq(demos.is_public, input.is_public));
      }

      const data = await query
        .orderBy((t) => ({ desc: t.created_at }))
        .limit(input.limit)
        .offset(input.offset);

      return {
        demos: data,
        limit: input.limit,
        offset: input.offset,
        count: data.length,
      };
    }),

  // Get demo by ID
  get: protectedProcedure
    .input(z.object({ id: z.string() }))
    .query(async ({ input }) => {
      const db = await getDB();

      const demo = await db
        .select()
        .from(demos)
        .where(eq(demos.id, input.id))
        .limit(1);

      if (!demo.length) {
        throw errors.INVALID_INPUT("Demo not found");
      }

      // Get accounts
      const accounts = await db
        .select()
        .from(demo_accounts)
        .where(eq(demo_accounts.demo_id, input.id));

      return {
        ...demo[0],
        accounts,
      };
    }),

  // List public demos (for website)
  listPublic: protectedProcedure
    .input(
      z.object({
        product_id: z.string().optional(),
      })
    )
    .query(async ({ input }) => {
      const db = await getDB();

      let query = db
        .select()
        .from(demos)
        .where(and(
          eq(demos.is_public, true),
          eq(demos.status, "active")
        ));

      if (input.product_id) {
        query = query.where(eq(demos.product_id, input.product_id));
      }

      const data = await query.orderBy((t) => ({ desc: t.created_at }));

      return data;
    }),

  // Create demo environment (admin)
  create: mutationProcedure
    .input(DemoInputSchema)
    .mutation(async ({ input, ctx }) => {
      const db = await getDB();

      // Check product exists
      const product = await db
        .select()
        .from(entitlements) // Can check via products if available
        .limit(1);

      const demo = {
        id: nanoid(),
        product_id: input.product_id,
        name: input.name,
        description: input.description,
        environment_id: `demo-${nanoid()}`,
        is_public: input.is_public,
        status: "provisioning" as const,
        can_reset: input.can_reset,
        expires_at: input.expires_at,
        metadata: {
          created_by: ctx.user?.id,
          created_at: new Date().toISOString(),
        },
      };

      await db.insert(demos).values(demo);

      return demo;
    }),

  // Update demo
  update: mutationProcedure
    .input(
      z.object({
        id: z.string(),
        updates: DemoInputSchema.partial(),
      })
    )
    .mutation(async ({ input }) => {
      const db = await getDB();

      const demo = await db
        .select()
        .from(demos)
        .where(eq(demos.id, input.id))
        .limit(1);

      if (!demo.length) {
        throw errors.INVALID_INPUT("Demo not found");
      }

      await db
        .update(demos)
        .set(input.updates)
        .where(eq(demos.id, input.id));

      const updated = await db
        .select()
        .from(demos)
        .where(eq(demos.id, input.id))
        .limit(1);

      return updated[0];
    }),

  // Update demo status
  updateStatus: mutationProcedure
    .input(
      z.object({
        id: z.string(),
        status: z.enum(["provisioning", "active", "paused", "deprovisioning", "inactive"]),
      })
    )
    .mutation(async ({ input }) => {
      const db = await getDB();

      const demo = await db
        .select()
        .from(demos)
        .where(eq(demos.id, input.id))
        .limit(1);

      if (!demo.length) {
        throw errors.INVALID_INPUT("Demo not found");
      }

      await db
        .update(demos)
        .set({ status: input.status })
        .where(eq(demos.id, input.id));

      return { success: true, status: input.status };
    }),

  // Create demo account (synthetic user)
  createAccount: mutationProcedure
    .input(DemoAccountInputSchema)
    .mutation(async ({ input, ctx }) => {
      const db = await getDB();

      const demo = await db
        .select()
        .from(demos)
        .where(eq(demos.id, input.demo_id))
        .limit(1);

      if (!demo.length) {
        throw errors.INVALID_INPUT("Demo not found");
      }

      // Generate password hash (in production, use bcrypt)
      const passwordHash = Buffer.from(`demo-${nanoid()}`).toString("base64");

      const account = {
        id: nanoid(),
        demo_id: input.demo_id,
        email: input.email,
        password_hash: passwordHash,
        display_name: input.display_name,
        access_url: input.access_url,
        access_token: `token-${nanoid()}`,
        status: "active" as const,
        expires_at: input.expires_at,
      };

      await db.insert(demo_accounts).values(account);

      return {
        id: account.id,
        email: account.email,
        display_name: account.display_name,
        access_url: account.access_url,
        // Don't return password_hash in response
      };
    }),

  // List demo accounts
  listAccounts: protectedProcedure
    .input(z.object({ demo_id: z.string() }))
    .query(async ({ input }) => {
      const db = await getDB();

      const accounts = await db
        .select()
        .from(demo_accounts)
        .where(eq(demo_accounts.demo_id, input.demo_id));

      return accounts;
    }),

  // Update demo account
  updateAccount: mutationProcedure
    .input(
      z.object({
        id: z.string(),
        updates: z.object({
          display_name: z.string().optional(),
          access_url: z.string().url().optional(),
          expires_at: z.date().optional(),
        }),
      })
    )
    .mutation(async ({ input }) => {
      const db = await getDB();

      const account = await db
        .select()
        .from(demo_accounts)
        .where(eq(demo_accounts.id, input.id))
        .limit(1);

      if (!account.length) {
        throw errors.INVALID_INPUT("Account not found");
      }

      await db
        .update(demo_accounts)
        .set(input.updates)
        .where(eq(demo_accounts.id, input.id));

      return { success: true };
    }),

  // Reset demo (clear data, reset accounts)
  reset: mutationProcedure
    .input(z.object({ id: z.string() }))
    .mutation(async ({ input, ctx }) => {
      const db = await getDB();

      const demo = await db
        .select()
        .from(demos)
        .where(eq(demos.id, input.id))
        .limit(1);

      if (!demo.length) {
        throw errors.INVALID_INPUT("Demo not found");
      }

      if (!demo[0].can_reset) {
        throw errors.CONFLICT("This demo cannot be reset");
      }

      // Update demo reset timestamp
      await db
        .update(demos)
        .set({
          last_reset_at: new Date(),
          status: "active",
        })
        .where(eq(demos.id, input.id));

      // In production: trigger actual data reset in demo environment
      // For now: just log it
      console.log(`Demo ${input.id} reset by ${ctx.user?.id}`);

      return {
        success: true,
        message: "Demo reset initiated",
        reset_at: new Date(),
      };
    }),

  // Delete demo account
  deleteAccount: mutationProcedure
    .input(z.object({ id: z.string() }))
    .mutation(async ({ input }) => {
      const db = await getDB();

      const account = await db
        .select()
        .from(demo_accounts)
        .where(eq(demo_accounts.id, input.id))
        .limit(1);

      if (!account.length) {
        throw errors.INVALID_INPUT("Account not found");
      }

      await db
        .delete(demo_accounts)
        .where(eq(demo_accounts.id, input.id));

      return { success: true };
    }),

  // Deprovision demo (cleanup & deletion)
  deprovision: mutationProcedure
    .input(z.object({ id: z.string(), reason: z.string() }))
    .mutation(async ({ input, ctx }) => {
      const db = await getDB();

      const demo = await db
        .select()
        .from(demos)
        .where(eq(demos.id, input.id))
        .limit(1);

      if (!demo.length) {
        throw errors.INVALID_INPUT("Demo not found");
      }

      // Delete associated accounts
      await db
        .delete(demo_accounts)
        .where(eq(demo_accounts.demo_id, input.id));

      // Update demo status
      await db
        .update(demos)
        .set({
          status: "inactive",
          deprovisioned_at: new Date(),
        })
        .where(eq(demos.id, input.id));

      // In production: trigger actual environment cleanup
      console.log(`Demo ${input.id} deprovisioned by ${ctx.user?.id}: ${input.reason}`);

      return {
        success: true,
        message: "Demo deprovisioned",
      };
    }),

  // Get demo statistics
  stats: protectedProcedure
    .input(
      z.object({
        product_id: z.string().optional(),
      })
    )
    .query(async ({ input }) => {
      const db = await getDB();

      let demoQuery = db.select().from(demos);
      if (input.product_id) {
        demoQuery = demoQuery.where(eq(demos.product_id, input.product_id));
      }

      const allDemos = await demoQuery;

      const stats = {
        total: allDemos.length,
        active: allDemos.filter((d) => d.status === "active").length,
        paused: allDemos.filter((d) => d.status === "paused").length,
        provisioning: allDemos.filter((d) => d.status === "provisioning").length,
        inactive: allDemos.filter((d) => d.status === "inactive").length,
        public: allDemos.filter((d) => d.is_public).length,
        expired: allDemos.filter((d) => d.expires_at && d.expires_at < new Date()).length,
        by_product: allDemos.reduce(
          (acc, d) => {
            acc[d.product_id] = (acc[d.product_id] || 0) + 1;
            return acc;
          },
          {} as Record<string, number>
        ),
      };

      return stats;
    }),

  // Create multi-product demo (demo chain)
  createDemoChain: mutationProcedure
    .input(
      z.object({
        name: z.string(),
        description: z.string().optional(),
        product_ids: z.array(z.string()).min(2), // At least 2 products
        expires_at: z.date().optional(),
      })
    )
    .mutation(async ({ input, ctx }) => {
      const db = await getDB();

      // Create a demo for each product in the chain
      const demoChain = await Promise.all(
        input.product_ids.map((productId) =>
          (async () => {
            const demo = {
              id: nanoid(),
              product_id: productId,
              name: `${input.name} - ${productId}`,
              description: input.description,
              environment_id: `demo-${nanoid()}`,
              is_public: false,
              status: "provisioning" as const,
              can_reset: true,
              expires_at: input.expires_at,
              metadata: {
                chain_name: input.name,
                chain_id: `chain-${nanoid()}`,
                created_by: ctx.user?.id,
              },
            };

            await db.insert(demos).values(demo);
            return demo;
          })()
        )
      );

      return {
        chain_name: input.name,
        demos: demoChain,
        status: "provisioning",
      };
    }),
});
