import {
  int,
  json,
  mysqlEnum,
  mysqlTable,
  text,
  timestamp,
  varchar,
  bigint,
  boolean,
  decimal,
  index,
} from "drizzle-orm/mysql-core";

/**
 * AI Models — Available LLM models for the platform
 */
export const aiModels = mysqlTable(
  "ai_models",
  {
    id: int("id").autoincrement().primaryKey(),
    modelName: varchar("modelName", { length: 255 }).notNull().unique(),
    provider: mysqlEnum("provider", ["openai", "anthropic", "google", "local"]).notNull(),
    capabilities: json("capabilities").$type<string[]>().default([]).notNull(),
    maxTokens: int("maxTokens").notNull(),
    costPer1kTokens: decimal("costPer1kTokens", { precision: 10, scale: 6 }).notNull(),
    isActive: boolean("isActive").default(true).notNull(),
    createdBy: int("createdBy").notNull(),
    createdAt: timestamp("createdAt").defaultNow().notNull(),
    updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
  },
  (table) => ({
    providerIdx: index("ai_models_provider_idx").on(table.provider),
    activeIdx: index("ai_models_active_idx").on(table.isActive),
  })
);

export type AiModel = typeof aiModels.$inferSelect;
export type InsertAiModel = typeof aiModels.$inferInsert;

/**
 * AI Conversations — User conversations with AI
 */
export const aiConversations = mysqlTable(
  "ai_conversations",
  {
    id: int("id").autoincrement().primaryKey(),
    userId: int("userId").notNull(),
    workspaceId: int("workspaceId").notNull(),
    title: varchar("title", { length: 500 }).notNull(),
    modelId: int("modelId").notNull().references(() => aiModels.id),
    messageCount: int("messageCount").default(0).notNull(),
    totalTokensUsed: int("totalTokensUsed").default(0).notNull(),
    totalCost: decimal("totalCost", { precision: 15, scale: 8 }).default("0").notNull(),
    archived: boolean("archived").default(false).notNull(),
    createdAt: timestamp("createdAt").defaultNow().notNull(),
    updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
  },
  (table) => ({
    userIdx: index("ai_conversations_user_idx").on(table.userId),
    workspaceIdx: index("ai_conversations_workspace_idx").on(table.workspaceId),
    modelIdx: index("ai_conversations_model_idx").on(table.modelId),
    archivedIdx: index("ai_conversations_archived_idx").on(table.archived),
  })
);

export type AiConversation = typeof aiConversations.$inferSelect;
export type InsertAiConversation = typeof aiConversations.$inferInsert;

/**
 * AI Messages — Individual messages in conversations
 */
export const aiMessages = mysqlTable(
  "ai_messages",
  {
    id: bigint("id", { mode: "bigint" }).autoincrement().primaryKey(),
    conversationId: int("conversationId").notNull().references(() => aiConversations.id),
    role: mysqlEnum("role", ["user", "assistant", "system"]).notNull(),
    content: text("content").notNull(),
    tokensUsed: int("tokensUsed").default(0).notNull(),
    responseTimes: int("responseTimes").default(0).notNull(), // milliseconds
    metadata: json("metadata").$type<Record<string, unknown>>(),
    createdAt: timestamp("createdAt").defaultNow().notNull(),
  },
  (table) => ({
    conversationIdx: index("ai_messages_conversation_idx").on(table.conversationId),
    roleIdx: index("ai_messages_role_idx").on(table.role),
  })
);

export type AiMessage = typeof aiMessages.$inferSelect;
export type InsertAiMessage = typeof aiMessages.$inferInsert;

/**
 * Prompt Templates — Reusable prompt templates
 */
export const promptTemplates = mysqlTable(
  "prompt_templates",
  {
    id: int("id").autoincrement().primaryKey(),
    templateName: varchar("templateName", { length: 255 }).notNull(),
    category: varchar("category", { length: 100 }).notNull(),
    content: text("content").notNull(),
    variables: json("variables").$type<string[]>().default([]).notNull(),
    createdBy: int("createdBy").notNull(),
    sharedWithWorkspace: int("sharedWithWorkspace"),
    isPublic: boolean("isPublic").default(false).notNull(),
    createdAt: timestamp("createdAt").defaultNow().notNull(),
    updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
  },
  (table) => ({
    categoryIdx: index("prompt_templates_category_idx").on(table.category),
    createdByIdx: index("prompt_templates_created_by_idx").on(table.createdBy),
    publicIdx: index("prompt_templates_public_idx").on(table.isPublic),
  })
);

export type PromptTemplate = typeof promptTemplates.$inferSelect;
export type InsertPromptTemplate = typeof promptTemplates.$inferInsert;

/**
 * Prompt Versions — Version history for prompt templates
 */
export const promptVersions = mysqlTable(
  "prompt_versions",
  {
    id: int("id").autoincrement().primaryKey(),
    templateId: int("templateId").notNull().references(() => promptTemplates.id),
    versionNumber: int("versionNumber").notNull(),
    content: text("content").notNull(),
    createdBy: int("createdBy").notNull(),
    createdAt: timestamp("createdAt").defaultNow().notNull(),
  },
  (table) => ({
    templateIdx: index("prompt_versions_template_idx").on(table.templateId),
  })
);

export type PromptVersion = typeof promptVersions.$inferSelect;
export type InsertPromptVersion = typeof promptVersions.$inferInsert;

/**
 * Model Configurations — Workspace-specific model settings
 */
export const modelConfigurations = mysqlTable(
  "model_configurations",
  {
    id: int("id").autoincrement().primaryKey(),
    modelId: int("modelId").notNull().references(() => aiModels.id),
    workspaceId: int("workspaceId").notNull(),
    temperature: decimal("temperature", { precision: 3, scale: 2 }).default("0.7").notNull(),
    maxTokens: int("maxTokens").default(2000).notNull(),
    topP: decimal("topP", { precision: 3, scale: 2 }).default("1").notNull(),
    customInstructions: text("customInstructions"),
    createdAt: timestamp("createdAt").defaultNow().notNull(),
    updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
  },
  (table) => ({
    modelWorkspaceIdx: index("model_configurations_model_workspace_idx").on(
      table.modelId,
      table.workspaceId
    ),
  })
);

export type ModelConfiguration = typeof modelConfigurations.$inferSelect;
export type InsertModelConfiguration = typeof modelConfigurations.$inferInsert;

/**
 * Knowledge Base — Documents and knowledge for RAG
 */
export const knowledgeBase = mysqlTable(
  "knowledge_base",
  {
    id: int("id").autoincrement().primaryKey(),
    workspaceId: int("workspaceId").notNull(),
    documentName: varchar("documentName", { length: 500 }).notNull(),
    content: text("content").notNull(),
    embeddingVector: json("embeddingVector").$type<number[]>(),
    sourceUrl: varchar("sourceUrl", { length: 2048 }),
    uploadedBy: int("uploadedBy").notNull(),
    indexedAt: timestamp("indexedAt"),
    createdAt: timestamp("createdAt").defaultNow().notNull(),
    updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
  },
  (table) => ({
    workspaceIdx: index("knowledge_base_workspace_idx").on(table.workspaceId),
  })
);

export type KnowledgeBaseEntry = typeof knowledgeBase.$inferSelect;
export type InsertKnowledgeBaseEntry = typeof knowledgeBase.$inferInsert;

/**
 * Conversation Ratings — User ratings and feedback on AI responses
 */
export const conversationRatings = mysqlTable(
  "conversation_ratings",
  {
    id: int("id").autoincrement().primaryKey(),
    messageId: bigint("messageId", { mode: "bigint" }).notNull(),
    conversationId: int("conversationId").notNull().references(() => aiConversations.id),
    rating: mysqlEnum("rating", ["positive", "neutral", "negative"]).notNull(),
    feedbackText: text("feedbackText"),
    userId: int("userId").notNull(),
    createdAt: timestamp("createdAt").defaultNow().notNull(),
  },
  (table) => ({
    messageIdx: index("conversation_ratings_message_idx").on(table.messageId),
    conversationIdx: index("conversation_ratings_conversation_idx").on(table.conversationId),
  })
);

export type ConversationRating = typeof conversationRatings.$inferSelect;
export type InsertConversationRating = typeof conversationRatings.$inferInsert;

/**
 * Fine-Tuning Jobs — LLM fine-tuning job tracking
 */
export const fineTuningJobs = mysqlTable(
  "fine_tuning_jobs",
  {
    id: int("id").autoincrement().primaryKey(),
    modelId: int("modelId").notNull().references(() => aiModels.id),
    trainingDataId: int("trainingDataId"),
    status: mysqlEnum("status", ["queued", "training", "completed", "failed"]).default("queued").notNull(),
    createdBy: int("createdBy").notNull(),
    startedAt: timestamp("startedAt"),
    completedAt: timestamp("completedAt"),
    errorMessage: text("errorMessage"),
    createdAt: timestamp("createdAt").defaultNow().notNull(),
  },
  (table) => ({
    modelIdx: index("fine_tuning_jobs_model_idx").on(table.modelId),
    statusIdx: index("fine_tuning_jobs_status_idx").on(table.status),
  })
);

export type FineTuningJob = typeof fineTuningJobs.$inferSelect;
export type InsertFineTuningJob = typeof fineTuningJobs.$inferInsert;

/**
 * AI Usage Analytics — Aggregated usage by workspace and model
 */
export const aiUsageAnalytics = mysqlTable(
  "ai_usage_analytics",
  {
    id: int("id").autoincrement().primaryKey(),
    workspaceId: int("workspaceId").notNull(),
    modelId: int("modelId").notNull(),
    date: timestamp("date").notNull(),
    totalMessages: int("totalMessages").default(0).notNull(),
    totalTokens: int("totalTokens").default(0).notNull(),
    totalCost: decimal("totalCost", { precision: 15, scale: 8 }).default("0").notNull(),
    createdAt: timestamp("createdAt").defaultNow().notNull(),
  },
  (table) => ({
    workspaceModelDateIdx: index("ai_usage_analytics_workspace_model_date_idx").on(
      table.workspaceId,
      table.modelId,
      table.date
    ),
  })
);

export type AiUsageAnalytics = typeof aiUsageAnalytics.$inferSelect;
export type InsertAiUsageAnalytics = typeof aiUsageAnalytics.$inferInsert;

/**
 * AI Audit Log — Complete audit trail of all AI interactions
 */
export const aiAuditLog = mysqlTable(
  "ai_audit_log",
  {
    id: bigint("id", { mode: "bigint" }).autoincrement().primaryKey(),
    userId: int("userId").notNull(),
    action: varchar("action", { length: 100 }).notNull(),
    resourceType: varchar("resourceType", { length: 100 }).notNull(),
    resourceId: varchar("resourceId", { length: 255 }),
    tokensUsed: int("tokensUsed").default(0).notNull(),
    cost: decimal("cost", { precision: 15, scale: 8 }).default("0").notNull(),
    metadata: json("metadata").$type<Record<string, unknown>>(),
    ipAddress: varchar("ipAddress", { length: 45 }),
    userAgent: text("userAgent"),
    timestamp: timestamp("timestamp").defaultNow().notNull(),
  },
  (table) => ({
    userIdx: index("ai_audit_log_user_idx").on(table.userId),
    actionIdx: index("ai_audit_log_action_idx").on(table.action),
    timestampIdx: index("ai_audit_log_timestamp_idx").on(table.timestamp),
  })
);

export type AiAuditLog = typeof aiAuditLog.$inferSelect;
export type InsertAiAuditLog = typeof aiAuditLog.$inferInsert;
