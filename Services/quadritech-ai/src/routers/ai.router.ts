import { TRPCError } from "@trpc/server";
import { eq, and, desc } from "drizzle-orm";
import { z } from "zod";
import { publicProcedure, router } from "@server/_core/trpc";
import { getDb, schema } from "@/db";
import {
  CreateConversationSchema,
  SendMessageSchema,
  CreatePromptTemplateSchema,
  UpdateModelConfigSchema,
  UploadKnowledgeSchema,
  RateMessageSchema,
  StatsQuerySchema,
  AuditLogQuerySchema,
} from "@/schemas";

/**
 * Log audit event
 */
async function logAuditEvent(
  userId: number,
  action: string,
  resourceType: string,
  resourceId: string | undefined,
  tokensUsed: number = 0,
  cost: number = 0,
  metadata?: Record<string, unknown>,
  req?: any
) {
  const db = await getDb();
  if (!db) return;

  try {
    await db.insert(schema.aiAuditLog).values({
      userId,
      action,
      resourceType,
      resourceId,
      tokensUsed,
      cost,
      metadata,
      ipAddress: req?.ip,
      userAgent: req?.get?.("user-agent"),
    });
  } catch (error) {
    console.error("Failed to log audit event:", error);
  }
}

export const aiRouter = router({
  /**
   * Models Router
   */
  models: router({
    /**
     * List available AI models
     */
    list: publicProcedure.query(async ({ ctx }) => {
      const db = await getDb();
      if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });

      const models = await db
        .select()
        .from(schema.aiModels)
        .where(eq(schema.aiModels.isActive, true));

      return models;
    }),

    /**
     * Get model capabilities
     */
    getCapabilities: publicProcedure
      .input(z.object({ id: z.number().int().positive() }))
      .query(async ({ input }) => {
        const db = await getDb();
        if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });

        const model = await db
          .select()
          .from(schema.aiModels)
          .where(eq(schema.aiModels.id, input.id))
          .limit(1);

        if (!model || model.length === 0) {
          throw new TRPCError({ code: "NOT_FOUND", message: "Model not found" });
        }

        return model[0];
      }),
  }),

  /**
   * Conversations Router
   */
  conversations: router({
    /**
     * List user's conversations
     */
    list: publicProcedure
      .input(
        z.object({
          workspaceId: z.number().int().positive(),
          archived: z.boolean().optional(),
          limit: z.number().int().min(1).max(100).default(20),
          offset: z.number().int().min(0).default(0),
        })
      )
      .query(async ({ input, ctx }) => {
        const userId = ctx.user?.id;
        if (!userId) throw new TRPCError({ code: "UNAUTHORIZED" });

        const db = await getDb();
        if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });

        const conversations = await db
          .select()
          .from(schema.aiConversations)
          .where(
            and(
              eq(schema.aiConversations.userId, userId),
              eq(schema.aiConversations.workspaceId, input.workspaceId),
              input.archived !== undefined
                ? eq(schema.aiConversations.archived, input.archived)
                : undefined
            )
          )
          .limit(input.limit)
          .offset(input.offset)
          .orderBy(desc(schema.aiConversations.updatedAt));

        return conversations;
      }),

    /**
     * Get conversation with messages
     */
    get: publicProcedure
      .input(z.object({ id: z.number().int().positive() }))
      .query(async ({ input, ctx }) => {
        const userId = ctx.user?.id;
        if (!userId) throw new TRPCError({ code: "UNAUTHORIZED" });

        const db = await getDb();
        if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });

        const conversation = await db
          .select()
          .from(schema.aiConversations)
          .where(eq(schema.aiConversations.id, input.id))
          .limit(1);

        if (!conversation || conversation.length === 0) {
          throw new TRPCError({ code: "NOT_FOUND" });
        }

        if (conversation[0].userId !== userId) {
          throw new TRPCError({ code: "FORBIDDEN" });
        }

        const messages = await db
          .select()
          .from(schema.aiMessages)
          .where(eq(schema.aiMessages.conversationId, input.id));

        return { ...conversation[0], messages };
      }),

    /**
     * Create new conversation
     */
    create: publicProcedure
      .input(CreateConversationSchema)
      .mutation(async ({ input, ctx }) => {
        const userId = ctx.user?.id;
        if (!userId) throw new TRPCError({ code: "UNAUTHORIZED" });

        const db = await getDb();
        if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });

        try {
          const result = await db.insert(schema.aiConversations).values({
            userId,
            workspaceId: input.workspaceId,
            title: input.title,
            modelId: input.modelId,
          });

          const conversationId = result.insertId as number;

          await logAuditEvent(
            userId,
            "create_conversation",
            "conversation",
            String(conversationId),
            0,
            0,
            { title: input.title }
          );

          return { id: conversationId, title: input.title };
        } catch (error) {
          throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });
        }
      }),

    /**
     * Archive conversation
     */
    archive: publicProcedure
      .input(z.object({ id: z.number().int().positive() }))
      .mutation(async ({ input, ctx }) => {
        const userId = ctx.user?.id;
        if (!userId) throw new TRPCError({ code: "UNAUTHORIZED" });

        const db = await getDb();
        if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });

        const conversation = await db
          .select()
          .from(schema.aiConversations)
          .where(eq(schema.aiConversations.id, input.id))
          .limit(1);

        if (!conversation || conversation.length === 0) {
          throw new TRPCError({ code: "NOT_FOUND" });
        }

        if (conversation[0].userId !== userId) {
          throw new TRPCError({ code: "FORBIDDEN" });
        }

        await db
          .update(schema.aiConversations)
          .set({ archived: true })
          .where(eq(schema.aiConversations.id, input.id));

        await logAuditEvent(userId, "archive_conversation", "conversation", String(input.id));

        return { success: true };
      }),
  }),

  /**
   * Messages Router
   */
  messages: router({
    /**
     * Send message to AI (simplified - real implementation integrates with LLM provider)
     */
    send: publicProcedure
      .input(SendMessageSchema)
      .mutation(async ({ input, ctx }) => {
        const userId = ctx.user?.id;
        if (!userId) throw new TRPCError({ code: "UNAUTHORIZED" });

        const db = await getDb();
        if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });

        try {
          // Verify conversation ownership
          const conversation = await db
            .select()
            .from(schema.aiConversations)
            .where(eq(schema.aiConversations.id, input.conversationId))
            .limit(1);

          if (!conversation || conversation.length === 0) {
            throw new TRPCError({ code: "NOT_FOUND" });
          }

          if (conversation[0].userId !== userId) {
            throw new TRPCError({ code: "FORBIDDEN" });
          }

          // Add user message
          const userMessageResult = await db.insert(schema.aiMessages).values({
            conversationId: input.conversationId,
            role: "user",
            content: input.content,
            tokensUsed: Math.ceil(input.content.length / 4), // Rough estimate
          });

          // Simulate AI response (real implementation calls LLM provider)
          const mockResponse = `I understand you're asking: "${input.content}". I'm an AI assistant ready to help!`;

          const assistantMessageResult = await db.insert(schema.aiMessages).values({
            conversationId: input.conversationId,
            role: "assistant",
            content: mockResponse,
            tokensUsed: Math.ceil(mockResponse.length / 4),
          });

          // Update conversation stats
          await db
            .update(schema.aiConversations)
            .set({
              messageCount: conversation[0].messageCount + 2,
              totalTokensUsed:
                conversation[0].totalTokensUsed +
                Math.ceil(input.content.length / 4) +
                Math.ceil(mockResponse.length / 4),
            })
            .where(eq(schema.aiConversations.id, input.conversationId));

          await logAuditEvent(
            userId,
            "send_message",
            "message",
            String(userMessageResult.insertId),
            Math.ceil(input.content.length / 4)
          );

          return {
            userMessage: { id: userMessageResult.insertId, role: "user", content: input.content },
            assistantMessage: { id: assistantMessageResult.insertId, role: "assistant", content: mockResponse },
          };
        } catch (error) {
          if (error instanceof TRPCError) throw error;
          throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });
        }
      }),

    /**
     * Rate message
     */
    rate: publicProcedure.input(RateMessageSchema).mutation(async ({ input, ctx }) => {
      const userId = ctx.user?.id;
      if (!userId) throw new TRPCError({ code: "UNAUTHORIZED" });

      const db = await getDb();
      if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });

      try {
        await db.insert(schema.conversationRatings).values({
          messageId: BigInt(input.messageId),
          conversationId: 0, // Would be fetched from message
          rating: input.rating,
          feedbackText: input.feedbackText,
          userId,
        });

        return { success: true };
      } catch (error) {
        throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });
      }
    }),
  }),

  /**
   * Templates Router
   */
  templates: router({
    /**
     * List prompt templates
     */
    list: publicProcedure
      .input(
        z.object({
          category: z.string().optional(),
          limit: z.number().int().min(1).max(100).default(20),
          offset: z.number().int().min(0).default(0),
        })
      )
      .query(async ({ input, ctx }) => {
        const db = await getDb();
        if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });

        let query = db.select().from(schema.promptTemplates);

        if (input.category) {
          query = query.where(eq(schema.promptTemplates.category, input.category));
        }

        const templates = await query
          .limit(input.limit)
          .offset(input.offset)
          .orderBy(desc(schema.promptTemplates.createdAt));

        return templates;
      }),

    /**
     * Create prompt template
     */
    create: publicProcedure
      .input(CreatePromptTemplateSchema)
      .mutation(async ({ input, ctx }) => {
        const userId = ctx.user?.id;
        if (!userId) throw new TRPCError({ code: "UNAUTHORIZED" });

        const db = await getDb();
        if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });

        try {
          const result = await db.insert(schema.promptTemplates).values({
            templateName: input.templateName,
            category: input.category,
            content: input.content,
            variables: input.variables,
            createdBy: userId,
            isPublic: input.isPublic,
            sharedWithWorkspace: input.sharedWithWorkspace,
          });

          await logAuditEvent(
            userId,
            "create_template",
            "template",
            String(result.insertId),
            0,
            0,
            { name: input.templateName }
          );

          return { id: result.insertId, ...input };
        } catch (error) {
          throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });
        }
      }),
  }),

  /**
   * Knowledge Base Router
   */
  knowledge: router({
    /**
     * Upload to knowledge base
     */
    upload: publicProcedure
      .input(UploadKnowledgeSchema)
      .mutation(async ({ input, ctx }) => {
        const userId = ctx.user?.id;
        if (!userId) throw new TRPCError({ code: "UNAUTHORIZED" });

        const db = await getDb();
        if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });

        try {
          const result = await db.insert(schema.knowledgeBase).values({
            workspaceId: input.workspaceId,
            documentName: input.documentName,
            content: input.content,
            sourceUrl: input.sourceUrl,
            uploadedBy: userId,
            indexedAt: new Date(),
          });

          await logAuditEvent(
            userId,
            "upload_knowledge",
            "knowledge",
            String(result.insertId),
            0,
            0,
            { document: input.documentName }
          );

          return { id: result.insertId, ...input };
        } catch (error) {
          throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });
        }
      }),

    /**
     * List knowledge base entries
     */
    list: publicProcedure
      .input(z.object({ workspaceId: z.number().int().positive() }))
      .query(async ({ input, ctx }) => {
        const db = await getDb();
        if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });

        const entries = await db
          .select()
          .from(schema.knowledgeBase)
          .where(eq(schema.knowledgeBase.workspaceId, input.workspaceId));

        return entries;
      }),
  }),

  /**
   * Usage Analytics Router
   */
  usage: router({
    /**
     * Get usage statistics
     */
    getStats: publicProcedure
      .input(StatsQuerySchema)
      .query(async ({ input, ctx }) => {
        const db = await getDb();
        if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });

        const stats = await db
          .select()
          .from(schema.aiUsageAnalytics)
          .where(eq(schema.aiUsageAnalytics.workspaceId, input.workspaceId))
          .orderBy(desc(schema.aiUsageAnalytics.date))
          .limit(30);

        return stats;
      }),
  }),

  /**
   * Audit Log Router
   */
  audit: router({
    /**
     * List audit log entries
     */
    list: publicProcedure.input(AuditLogQuerySchema).query(async ({ input, ctx }) => {
      const db = await getDb();
      if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });

      let query = db.select().from(schema.aiAuditLog);

      if (input.action) {
        query = query.where(eq(schema.aiAuditLog.action, input.action));
      }

      const logs = await query
        .orderBy(desc(schema.aiAuditLog.timestamp))
        .limit(input.limit)
        .offset(input.offset);

      return logs;
    }),
  }),
});
