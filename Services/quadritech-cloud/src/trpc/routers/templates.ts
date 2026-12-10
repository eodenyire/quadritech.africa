import { z } from 'zod';
import { router, publicProcedure } from '../trpc';
import { db } from '../../db';
import { infrastructureTemplates } from '../../db/schema';
import {
  infrastructureTemplateCreateSchema,
  infrastructureTemplateUpdateSchema,
} from '../../schemas/validation';
import { eq } from 'drizzle-orm';
import { v4 as uuidv4 } from 'uuid';
import { auditLog } from '../../utils/audit';
import { TRPCError } from '@trpc/server';

export const templatesRouter = router({
  // Create a new infrastructure template
  create: publicProcedure
    .input(infrastructureTemplateCreateSchema)
    .mutation(async ({ input, ctx }) => {
      try {
        const template = await db
          .insert(infrastructureTemplates)
          .values({
            ...input,
            isPublic: false,
          })
          .returning();

        await auditLog({
          auditId: uuidv4(),
          action: 'CREATE_TEMPLATE',
          resourceType: 'InfrastructureTemplate',
          resourceId: input.templateId,
          actor: (ctx as any)?.userId || 'system',
          actorType: (ctx as any)?.userId ? 'user' : 'system',
          status: 'success',
          details: { templateName: input.templateName, category: input.category },
        });

        return template[0];
      } catch (error) {
        await auditLog({
          auditId: uuidv4(),
          action: 'CREATE_TEMPLATE',
          resourceType: 'InfrastructureTemplate',
          resourceId: input.templateId,
          actor: (ctx as any)?.userId || 'system',
          actorType: (ctx as any)?.userId ? 'user' : 'system',
          status: 'failure',
          errorMessage: error instanceof Error ? error.message : 'Unknown error',
        });
        throw new TRPCError({
          code: 'INTERNAL_SERVER_ERROR',
          message: 'Failed to create infrastructure template',
        });
      }
    }),

  // Get all templates
  listAll: publicProcedure.query(async () => {
    try {
      return await db.query.infrastructureTemplates.findMany({
        with: { provider: true, deployments: true },
      });
    } catch (error) {
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: 'Failed to fetch templates',
      });
    }
  }),

  // Get public templates
  listPublic: publicProcedure.query(async () => {
    try {
      return await db.query.infrastructureTemplates.findMany({
        where: (fields, { eq }) => eq(fields.isPublic, true),
        with: { provider: true },
      });
    } catch (error) {
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: 'Failed to fetch public templates',
      });
    }
  }),

  // Get templates by category
  listByCategory: publicProcedure
    .input(z.string())
    .query(async ({ input: category }) => {
      try {
        return await db.query.infrastructureTemplates.findMany({
          where: (fields, { eq }) => eq(fields.category, category),
          with: { provider: true },
        });
      } catch (error) {
        throw new TRPCError({
          code: 'INTERNAL_SERVER_ERROR',
          message: 'Failed to fetch templates by category',
        });
      }
    }),

  // Get templates by provider
  listByProvider: publicProcedure
    .input(z.number())
    .query(async ({ input: providerId }) => {
      try {
        return await db.query.infrastructureTemplates.findMany({
          where: (fields, { eq }) => eq(fields.providerId, providerId),
          with: { provider: true, deployments: true },
        });
      } catch (error) {
        throw new TRPCError({
          code: 'INTERNAL_SERVER_ERROR',
          message: 'Failed to fetch templates by provider',
        });
      }
    }),

  // Get template by ID
  getById: publicProcedure.input(z.number()).query(async ({ input: id }) => {
    try {
      const template = await db.query.infrastructureTemplates.findFirst({
        where: (fields, { eq }) => eq(fields.id, id),
        with: { provider: true, deployments: true },
      });

      if (!template) {
        throw new TRPCError({
          code: 'NOT_FOUND',
          message: 'Infrastructure template not found',
        });
      }

      return template;
    } catch (error) {
      if (error instanceof TRPCError) throw error;
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: 'Failed to fetch infrastructure template',
      });
    }
  }),

  // Get template by template ID
  getByTemplateId: publicProcedure
    .input(z.string())
    .query(async ({ input: templateId }) => {
      try {
        const template = await db.query.infrastructureTemplates.findFirst({
          where: (fields, { eq }) => eq(fields.templateId, templateId),
          with: { provider: true, deployments: true },
        });

        if (!template) {
          throw new TRPCError({
            code: 'NOT_FOUND',
            message: 'Infrastructure template not found',
          });
        }

        return template;
      } catch (error) {
        if (error instanceof TRPCError) throw error;
        throw new TRPCError({
          code: 'INTERNAL_SERVER_ERROR',
          message: 'Failed to fetch infrastructure template',
        });
      }
    }),

  // Update template
  update: publicProcedure
    .input(
      z.object({
        id: z.number(),
        data: infrastructureTemplateUpdateSchema,
      })
    )
    .mutation(async ({ input: { id, data }, ctx }) => {
      try {
        const updated = await db
          .update(infrastructureTemplates)
          .set({
            ...data,
            updatedAt: new Date(),
          })
          .where(eq(infrastructureTemplates.id, id))
          .returning();

        await auditLog({
          auditId: uuidv4(),
          action: 'UPDATE_TEMPLATE',
          resourceType: 'InfrastructureTemplate',
          resourceId: String(id),
          actor: (ctx as any)?.userId || 'system',
          actorType: (ctx as any)?.userId ? 'user' : 'system',
          status: 'success',
          changes: data,
        });

        return updated[0];
      } catch (error) {
        await auditLog({
          auditId: uuidv4(),
          action: 'UPDATE_TEMPLATE',
          resourceType: 'InfrastructureTemplate',
          resourceId: String(id),
          actor: (ctx as any)?.userId || 'system',
          actorType: (ctx as any)?.userId ? 'user' : 'system',
          status: 'failure',
          errorMessage: error instanceof Error ? error.message : 'Unknown error',
        });
        throw new TRPCError({
          code: 'INTERNAL_SERVER_ERROR',
          message: 'Failed to update infrastructure template',
        });
      }
    }),

  // Delete template
  delete: publicProcedure.input(z.number()).mutation(async ({ input: id, ctx }) => {
    try {
      const deleted = await db
        .delete(infrastructureTemplates)
        .where(eq(infrastructureTemplates.id, id))
        .returning();

      await auditLog({
        auditId: uuidv4(),
        action: 'DELETE_TEMPLATE',
        resourceType: 'InfrastructureTemplate',
        resourceId: String(id),
        actor: (ctx as any)?.userId || 'system',
        actorType: (ctx as any)?.userId ? 'user' : 'system',
        status: 'success',
      });

      return deleted[0];
    } catch (error) {
      await auditLog({
        auditId: uuidv4(),
        action: 'DELETE_TEMPLATE',
        resourceType: 'InfrastructureTemplate',
        resourceId: String(id),
        actor: (ctx as any)?.userId || 'system',
        actorType: (ctx as any)?.userId ? 'user' : 'system',
        status: 'failure',
        errorMessage: error instanceof Error ? error.message : 'Unknown error',
      });
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: 'Failed to delete infrastructure template',
      });
    }
  }),

  // Clone template
  clone: publicProcedure
    .input(
      z.object({
        id: z.number(),
        newTemplateName: z.string(),
      })
    )
    .mutation(async ({ input: { id, newTemplateName }, ctx }) => {
      try {
        const original = await db.query.infrastructureTemplates.findFirst({
          where: (fields, { eq }) => eq(fields.id, id),
        });

        if (!original) {
          throw new TRPCError({
            code: 'NOT_FOUND',
            message: 'Template not found',
          });
        }

        const cloned = await db
          .insert(infrastructureTemplates)
          .values({
            templateId: `${original.templateId}-clone-${uuidv4().slice(0, 8)}`,
            templateName: newTemplateName,
            description: `Clone of ${original.templateName}`,
            category: original.category,
            providerId: original.providerId,
            templateConfig: original.templateConfig,
            parameters: original.parameters,
            tags: original.tags,
            isPublic: false,
            createdBy: (ctx as any)?.userId || 'system',
          })
          .returning();

        await auditLog({
          auditId: uuidv4(),
          action: 'CLONE_TEMPLATE',
          resourceType: 'InfrastructureTemplate',
          resourceId: String(id),
          actor: (ctx as any)?.userId || 'system',
          actorType: (ctx as any)?.userId ? 'user' : 'system',
          status: 'success',
          details: { clonedTemplateId: cloned[0].id, newName: newTemplateName },
        });

        return cloned[0];
      } catch (error) {
        if (error instanceof TRPCError) throw error;
        throw new TRPCError({
          code: 'INTERNAL_SERVER_ERROR',
          message: 'Failed to clone template',
        });
      }
    }),

  // Publish template
  publish: publicProcedure
    .input(z.number())
    .mutation(async ({ input: id, ctx }) => {
      try {
        const updated = await db
          .update(infrastructureTemplates)
          .set({
            isPublic: true,
            updatedAt: new Date(),
          })
          .where(eq(infrastructureTemplates.id, id))
          .returning();

        await auditLog({
          auditId: uuidv4(),
          action: 'PUBLISH_TEMPLATE',
          resourceType: 'InfrastructureTemplate',
          resourceId: String(id),
          actor: (ctx as any)?.userId || 'system',
          actorType: (ctx as any)?.userId ? 'user' : 'system',
          status: 'success',
        });

        return updated[0];
      } catch (error) {
        throw new TRPCError({
          code: 'INTERNAL_SERVER_ERROR',
          message: 'Failed to publish template',
        });
      }
    }),
});
