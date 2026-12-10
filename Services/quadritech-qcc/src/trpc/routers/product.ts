import {
  protectedProcedure,
  adminProcedure,
  router,
  mutationProcedure,
} from "../init";
import { z } from "zod";
import { getDB } from "../../db/client";
import { products, product_versions } from "../../db/schema";
import { eq } from "drizzle-orm";
import { nanoid } from "nanoid";
import { errors } from "../../utils/errors";

const ProductInputSchema = z.object({
  code: z.string().regex(/^[A-Z]+$/),
  name: z.string().min(1),
  short_description: z.string().optional(),
  long_description: z.string().optional(),
  division: z.string(),
  category: z.string(),
  public_url: z.string().url().optional(),
  demo_url: z.string().url().optional(),
  docs_url: z.string().url().optional(),
  icon_url: z.string().url().optional(),
  product_owner_id: z.string().optional(),
  health_check_url: z.string().url().optional(),
  api_base_url: z.string().url().optional(),
  certifications: z.array(z.string()).optional(),
  integrations: z.array(z.string()).optional(),
});

export const productRouter = router({
  // List all products
  list: protectedProcedure
    .input(
      z.object({
        status: z
          .enum(["available", "beta", "deprecated"])
          .optional(),
        limit: z.number().int().min(1).max(100).default(50),
      })
    )
    .query(async ({ input }) => {
      const db = await getDB();

      let query = db.select().from(products);

      if (input.status) {
        query = query.where(eq(products.status, input.status));
      }

      const data = await query.limit(input.limit);
      return data;
    }),

  // Get product by ID
  get: protectedProcedure
    .input(z.object({ id: z.string() }))
    .query(async ({ input }) => {
      const db = await getDB();

      const product = await db
        .select()
        .from(products)
        .where(eq(products.id, input.id))
        .limit(1);

      if (!product.length) {
        throw errors.PRODUCT_NOT_FOUND(input.id);
      }

      // Get current version
      const version = await db
        .select()
        .from(product_versions)
        .where(eq(product_versions.product_id, input.id))
        .orderBy((t) => ({ desc: t.created_at }))
        .limit(1);

      return {
        ...product[0],
        current_version: version[0] || null,
      };
    }),

  // Get product by code
  byCode: protectedProcedure
    .input(z.object({ code: z.string() }))
    .query(async ({ input }) => {
      const db = await getDB();

      const product = await db
        .select()
        .from(products)
        .where(eq(products.code, input.code))
        .limit(1);

      if (!product.length) {
        throw errors.PRODUCT_NOT_FOUND(input.code);
      }

      const version = await db
        .select()
        .from(product_versions)
        .where(eq(product_versions.product_id, product[0].id))
        .orderBy((t) => ({ desc: t.created_at }))
        .limit(1);

      return {
        ...product[0],
        current_version: version[0] || null,
      };
    }),

  // Create product (admin only)
  create: mutationProcedure
    .input(ProductInputSchema)
    .mutation(async ({ input, ctx }) => {
      const db = await getDB();

      // Check if code already exists
      const existing = await db
        .select()
        .from(products)
        .where(eq(products.code, input.code))
        .limit(1);

      if (existing.length > 0) {
        throw errors.CONFLICT("Product with this code already exists");
      }

      const product = {
        id: input.code, // Use code as ID for simplicity
        code: input.code,
        name: input.name,
        short_description: input.short_description,
        long_description: input.long_description,
        division: input.division,
        category: input.category,
        version: "1.0.0",
        status: "beta" as const,
        public_url: input.public_url,
        demo_url: input.demo_url,
        docs_url: input.docs_url,
        icon_url: input.icon_url,
        product_owner_id: input.product_owner_id,
        health_check_url: input.health_check_url,
        api_base_url: input.api_base_url,
        certifications: input.certifications,
        integrations: input.integrations,
        metadata: {
          created_by: ctx.user?.id,
          created_at: new Date().toISOString(),
        },
      };

      await db.insert(products).values(product);

      return product;
    }),

  // Update product
  update: mutationProcedure
    .input(
      z.object({
        id: z.string(),
        updates: ProductInputSchema.partial(),
      })
    )
    .mutation(async ({ input }) => {
      const db = await getDB();

      const product = await db
        .select()
        .from(products)
        .where(eq(products.id, input.id))
        .limit(1);

      if (!product.length) {
        throw errors.PRODUCT_NOT_FOUND(input.id);
      }

      await db
        .update(products)
        .set(input.updates)
        .where(eq(products.id, input.id));

      const updated = await db
        .select()
        .from(products)
        .where(eq(products.id, input.id))
        .limit(1);

      return updated[0];
    }),

  // Publish product version
  publishVersion: mutationProcedure
    .input(
      z.object({
        product_id: z.string(),
        version: z.string(),
        changes: z.string(),
      })
    )
    .mutation(async ({ input, ctx }) => {
      const db = await getDB();

      const product = await db
        .select()
        .from(products)
        .where(eq(products.id, input.product_id))
        .limit(1);

      if (!product.length) {
        throw errors.PRODUCT_NOT_FOUND(input.product_id);
      }

      // Create version record
      const version = {
        id: nanoid(),
        product_id: input.product_id,
        version: input.version,
        name: `${product[0].name} ${input.version}`,
        description: input.changes,
        changes: input.changes,
        status: "published" as const,
        published_by: ctx.user?.id,
        published_at: new Date(),
      };

      await db.insert(product_versions).values(version);

      // Update product published version
      await db
        .update(products)
        .set({
          version: input.version,
          published_version: input.version,
          published_at: new Date(),
        })
        .where(eq(products.id, input.product_id));

      return version;
    }),

  // List product versions
  listVersions: protectedProcedure
    .input(z.object({ product_id: z.string() }))
    .query(async ({ input }) => {
      const db = await getDB();

      const versions = await db
        .select()
        .from(product_versions)
        .where(eq(product_versions.product_id, input.product_id))
        .orderBy((t) => ({ desc: t.created_at }));

      return versions;
    }),

  // Update product status
  updateStatus: mutationProcedure
    .input(
      z.object({
        id: z.string(),
        status: z.enum(["available", "beta", "deprecated"]),
      })
    )
    .mutation(async ({ input }) => {
      const db = await getDB();

      const product = await db
        .select()
        .from(products)
        .where(eq(products.id, input.id))
        .limit(1);

      if (!product.length) {
        throw errors.PRODUCT_NOT_FOUND(input.id);
      }

      await db
        .update(products)
        .set({ status: input.status })
        .where(eq(products.id, input.id));

      return { success: true, status: input.status };
    }),
});
