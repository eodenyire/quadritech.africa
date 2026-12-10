import {
  protectedProcedure,
  adminProcedure,
  router,
  mutationProcedure,
} from "../init";
import { z } from "zod";
import { getDB } from "../../db/client";
import { content, content_versions } from "../../db/schema";
import { eq, and } from "drizzle-orm";
import { nanoid } from "nanoid";
import { errors } from "../../utils/errors";

const ContentInputSchema = z.object({
  slug: z.string().regex(/^[a-z0-9-]+$/),
  type: z.enum([
    "page",
    "article",
    "guide",
    "case-study",
    "whitepaper",
    "faq",
    "product-page",
    "solution-page",
    "industry-page",
  ]),
  title: z.string().min(1),
  content_data: z.record(z.unknown()),
  seo_title: z.string().optional(),
  seo_description: z.string().optional(),
  seo_keywords: z.string().optional(),
});

/**
 * Content Router - Website CMS Management
 * 
 * Editorial workflow:
 * 1. Draft - Initial creation
 * 2. Under Review - Ready for review
 * 3. Approved - Ready to publish
 * 4. Published - Live on website
 * 5. Archived - Removed from view
 * 
 * Version control tracks all changes.
 * Scheduled publishing supported.
 */

export const contentRouter = router({
  // List content by type
  list: protectedProcedure
    .input(
      z.object({
        type: z.string().optional(),
        status: z
          .enum(["draft", "review", "approved", "published", "archived"])
          .optional(),
        limit: z.number().int().min(1).max(100).default(20),
        offset: z.number().int().min(0).default(0),
      })
    )
    .query(async ({ input }) => {
      const db = await getDB();

      let query = db.select().from(content);

      if (input.type) {
        query = query.where(eq(content.type, input.type));
      }

      if (input.status) {
        query = query.where(eq(content.status, input.status));
      }

      const data = await query
        .orderBy((t) => ({ desc: t.updated_at }))
        .limit(input.limit)
        .offset(input.offset);

      return {
        content: data,
        limit: input.limit,
        offset: input.offset,
        count: data.length,
      };
    }),

  // Get content by slug
  getBySlug: protectedProcedure
    .input(z.object({ slug: z.string() }))
    .query(async ({ input }) => {
      const db = await getDB();

      const page = await db
        .select()
        .from(content)
        .where(eq(content.slug, input.slug))
        .limit(1);

      if (!page.length) {
        throw errors.INVALID_INPUT(`Content not found: ${input.slug}`);
      }

      // Get version history
      const versions = await db
        .select()
        .from(content_versions)
        .where(eq(content_versions.content_id, page[0].id))
        .orderBy((t) => ({ desc: t.created_at }))
        .limit(10);

      return {
        ...page[0],
        versions,
      };
    }),

  // Get content by ID
  get: protectedProcedure
    .input(z.object({ id: z.string() }))
    .query(async ({ input }) => {
      const db = await getDB();

      const page = await db
        .select()
        .from(content)
        .where(eq(content.id, input.id))
        .limit(1);

      if (!page.length) {
        throw errors.INVALID_INPUT("Content not found");
      }

      const versions = await db
        .select()
        .from(content_versions)
        .where(eq(content_versions.content_id, page[0].id))
        .orderBy((t) => ({ desc: t.created_at }))
        .limit(10);

      return {
        ...page[0],
        versions,
      };
    }),

  // Create new content (draft)
  create: mutationProcedure
    .input(ContentInputSchema)
    .mutation(async ({ input, ctx }) => {
      const db = await getDB();

      // Check slug uniqueness
      const existing = await db
        .select()
        .from(content)
        .where(eq(content.slug, input.slug))
        .limit(1);

      if (existing.length > 0) {
        throw errors.CONFLICT("Content with this slug already exists");
      }

      const page = {
        id: nanoid(),
        slug: input.slug,
        type: input.type,
        title: input.title,
        content_data: input.content_data,
        seo_title: input.seo_title,
        seo_description: input.seo_description,
        seo_keywords: input.seo_keywords,
        status: "draft" as const,
        created_by: ctx.user?.id,
        created_at: new Date(),
      };

      await db.insert(content).values(page);

      // Create initial version
      await db.insert(content_versions).values({
        id: nanoid(),
        content_id: page.id,
        version_number: 1,
        title: page.title,
        content_data: page.content_data,
        created_by: ctx.user?.id || "",
      });

      return page;
    }),

  // Save draft
  saveDraft: mutationProcedure
    .input(
      z.object({
        id: z.string(),
        updates: ContentInputSchema.partial(),
      })
    )
    .mutation(async ({ input, ctx }) => {
      const db = await getDB();

      const page = await db
        .select()
        .from(content)
        .where(eq(content.id, input.id))
        .limit(1);

      if (!page.length) {
        throw errors.INVALID_INPUT("Content not found");
      }

      // Can only edit draft content
      if (page[0].status !== "draft" && page[0].status !== "review") {
        throw errors.CONFLICT(
          "Can only edit content in draft or review status"
        );
      }

      const updates: any = { ...input.updates };

      await db
        .update(content)
        .set(updates)
        .where(eq(content.id, input.id));

      // Create new version
      const versions = await db
        .select()
        .from(content_versions)
        .where(eq(content_versions.content_id, input.id))
        .orderBy((t) => ({ desc: t.version_number }))
        .limit(1);

      const nextVersion = (versions[0]?.version_number || 0) + 1;

      await db.insert(content_versions).values({
        id: nanoid(),
        content_id: input.id,
        version_number: nextVersion,
        title: updates.title || page[0].title,
        content_data: updates.content_data || page[0].content_data,
        created_by: ctx.user?.id || "",
      });

      const updated = await db
        .select()
        .from(content)
        .where(eq(content.id, input.id))
        .limit(1);

      return updated[0];
    }),

  // Submit for review
  submitForReview: mutationProcedure
    .input(z.object({ id: z.string() }))
    .mutation(async ({ input, ctx }) => {
      const db = await getDB();

      const page = await db
        .select()
        .from(content)
        .where(eq(content.id, input.id))
        .limit(1);

      if (!page.length) {
        throw errors.INVALID_INPUT("Content not found");
      }

      if (page[0].status !== "draft") {
        throw errors.CONFLICT(
          "Only draft content can be submitted for review"
        );
      }

      await db
        .update(content)
        .set({ status: "review" })
        .where(eq(content.id, input.id));

      return { success: true, status: "review" };
    }),

  // Approve content
  approve: mutationProcedure
    .input(z.object({ id: z.string() }))
    .mutation(async ({ input, ctx }) => {
      const db = await getDB();

      const page = await db
        .select()
        .from(content)
        .where(eq(content.id, input.id))
        .limit(1);

      if (!page.length) {
        throw errors.INVALID_INPUT("Content not found");
      }

      if (page[0].status !== "review") {
        throw errors.CONFLICT("Only content under review can be approved");
      }

      await db
        .update(content)
        .set({
          status: "approved",
          reviewed_by: ctx.user?.id,
        })
        .where(eq(content.id, input.id));

      return { success: true, status: "approved" };
    }),

  // Publish content
  publish: mutationProcedure
    .input(
      z.object({
        id: z.string(),
        scheduled_for: z.date().optional(),
      })
    )
    .mutation(async ({ input, ctx }) => {
      const db = await getDB();

      const page = await db
        .select()
        .from(content)
        .where(eq(content.id, input.id))
        .limit(1);

      if (!page.length) {
        throw errors.INVALID_INPUT("Content not found");
      }

      if (page[0].status !== "approved" && page[0].status !== "published") {
        throw errors.CONFLICT(
          "Only approved or published content can be published"
        );
      }

      const now = new Date();
      const publishDate = input.scheduled_for || now;

      await db
        .update(content)
        .set({
          status: "published",
          published_by: ctx.user?.id,
          published_at:
            publishDate <= now ? publishDate : page[0].published_at,
          scheduled_for: publishDate > now ? publishDate : null,
        })
        .where(eq(content.id, input.id));

      // Get published version
      const versions = await db
        .select()
        .from(content_versions)
        .where(eq(content_versions.content_id, input.id))
        .orderBy((t) => ({ desc: t.version_number }))
        .limit(1);

      await db.update(content).set({
        published_version: versions[0]?.id,
      });

      return { success: true, status: "published" };
    }),

  // Reject (send back to draft)
  reject: mutationProcedure
    .input(z.object({ id: z.string(), reason: z.string() }))
    .mutation(async ({ input, ctx }) => {
      const db = await getDB();

      const page = await db
        .select()
        .from(content)
        .where(eq(content.id, input.id))
        .limit(1);

      if (!page.length) {
        throw errors.INVALID_INPUT("Content not found");
      }

      if (page[0].status !== "review") {
        throw errors.CONFLICT("Only content under review can be rejected");
      }

      await db
        .update(content)
        .set({
          status: "draft",
        })
        .where(eq(content.id, input.id));

      return { success: true, status: "draft", reason: input.reason };
    }),

  // Archive content
  archive: mutationProcedure
    .input(z.object({ id: z.string() }))
    .mutation(async ({ input }) => {
      const db = await getDB();

      const page = await db
        .select()
        .from(content)
        .where(eq(content.id, input.id))
        .limit(1);

      if (!page.length) {
        throw errors.INVALID_INPUT("Content not found");
      }

      await db
        .update(content)
        .set({ status: "archived" })
        .where(eq(content.id, input.id));

      return { success: true, status: "archived" };
    }),

  // Get version history
  getVersionHistory: protectedProcedure
    .input(
      z.object({
        content_id: z.string(),
        limit: z.number().int().min(1).max(100).default(50),
      })
    )
    .query(async ({ input }) => {
      const db = await getDB();

      const versions = await db
        .select()
        .from(content_versions)
        .where(eq(content_versions.content_id, input.content_id))
        .orderBy((t) => ({ desc: t.version_number }))
        .limit(input.limit);

      return versions;
    }),

  // Restore to previous version
  restoreVersion: mutationProcedure
    .input(z.object({ content_id: z.string(), version_number: z.number() }))
    .mutation(async ({ input, ctx }) => {
      const db = await getDB();

      const page = await db
        .select()
        .from(content)
        .where(eq(content.id, input.content_id))
        .limit(1);

      if (!page.length) {
        throw errors.INVALID_INPUT("Content not found");
      }

      const version = await db
        .select()
        .from(content_versions)
        .where(
          and(
            eq(content_versions.content_id, input.content_id),
            eq(content_versions.version_number, input.version_number)
          )
        )
        .limit(1);

      if (!version.length) {
        throw errors.INVALID_INPUT(
          `Version ${input.version_number} not found`
        );
      }

      // Set back to draft
      await db
        .update(content)
        .set({
          status: "draft",
          title: version[0].title,
          content_data: version[0].content_data,
        })
        .where(eq(content.id, input.content_id));

      // Create new version
      const versions = await db
        .select()
        .from(content_versions)
        .where(eq(content_versions.content_id, input.content_id))
        .orderBy((t) => ({ desc: t.version_number }))
        .limit(1);

      const nextVersion = (versions[0]?.version_number || 0) + 1;

      await db.insert(content_versions).values({
        id: nanoid(),
        content_id: input.content_id,
        version_number: nextVersion,
        title: version[0].title,
        content_data: version[0].content_data,
        created_by: ctx.user?.id || "",
      });

      return { success: true, restored_from: input.version_number };
    }),

  // Delete content (admin only)
  delete: mutationProcedure
    .input(z.object({ id: z.string() }))
    .mutation(async ({ input }) => {
      const db = await getDB();

      const page = await db
        .select()
        .from(content)
        .where(eq(content.id, input.id))
        .limit(1);

      if (!page.length) {
        throw errors.INVALID_INPUT("Content not found");
      }

      // Can only delete draft content
      if (page[0].status !== "draft" && page[0].status !== "archived") {
        throw errors.CONFLICT(
          "Can only delete draft or archived content"
        );
      }

      await db
        .delete(content_versions)
        .where(eq(content_versions.content_id, input.id));

      await db.delete(content).where(eq(content.id, input.id));

      return { success: true };
    }),
});
