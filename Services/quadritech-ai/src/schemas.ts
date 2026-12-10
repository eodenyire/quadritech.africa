import { z } from "zod";

// Message Role
export const MessageRole = z.enum(["user", "assistant", "system"]);
export type MessageRole = z.infer<typeof MessageRole>;

// Rating
export const Rating = z.enum(["positive", "neutral", "negative"]);
export type Rating = z.infer<typeof Rating>;

// Provider
export const Provider = z.enum(["openai", "anthropic", "google", "local"]);
export type Provider = z.infer<typeof Provider>;

// Fine-Tuning Status
export const FineTuningStatus = z.enum(["queued", "training", "completed", "failed"]);
export type FineTuningStatus = z.infer<typeof FineTuningStatus>;

// AI Model Schema
export const CreateAiModelSchema = z.object({
  modelName: z.string().min(1).max(255),
  provider: Provider,
  capabilities: z.array(z.string()).default([]),
  maxTokens: z.number().int().positive(),
  costPer1kTokens: z.number().positive(),
});

export type CreateAiModel = z.infer<typeof CreateAiModelSchema>;

// Conversation Schema
export const CreateConversationSchema = z.object({
  title: z.string().min(1).max(500),
  modelId: z.number().int().positive(),
  workspaceId: z.number().int().positive(),
});

export type CreateConversation = z.infer<typeof CreateConversationSchema>;

// Message Schema
export const SendMessageSchema = z.object({
  conversationId: z.number().int().positive(),
  content: z.string().min(1),
  systemPrompt: z.string().optional(),
});

export type SendMessage = z.infer<typeof SendMessageSchema>;

// Prompt Template Schema
export const CreatePromptTemplateSchema = z.object({
  templateName: z.string().min(1).max(255),
  category: z.string().min(1).max(100),
  content: z.string().min(1),
  variables: z.array(z.string()).default([]),
  isPublic: z.boolean().default(false),
  sharedWithWorkspace: z.number().int().optional(),
});

export type CreatePromptTemplate = z.infer<typeof CreatePromptTemplateSchema>;

// Model Configuration Schema
export const UpdateModelConfigSchema = z.object({
  modelId: z.number().int().positive(),
  workspaceId: z.number().int().positive(),
  temperature: z.number().min(0).max(2).optional(),
  maxTokens: z.number().int().positive().optional(),
  topP: z.number().min(0).max(1).optional(),
  customInstructions: z.string().optional(),
});

export type UpdateModelConfig = z.infer<typeof UpdateModelConfigSchema>;

// Knowledge Base Schema
export const UploadKnowledgeSchema = z.object({
  workspaceId: z.number().int().positive(),
  documentName: z.string().min(1).max(500),
  content: z.string().min(1),
  sourceUrl: z.string().url().optional(),
});

export type UploadKnowledge = z.infer<typeof UploadKnowledgeSchema>;

// Rating Schema
export const RateMessageSchema = z.object({
  messageId: z.number().int().positive(),
  rating: Rating,
  feedbackText: z.string().optional(),
});

export type RateMessage = z.infer<typeof RateMessageSchema>;

// Conversation Statistics Query
export const StatsQuerySchema = z.object({
  workspaceId: z.number().int().positive(),
  timeRange: z.enum(["7d", "30d", "90d", "1y"]).default("30d"),
});

export type StatsQuery = z.infer<typeof StatsQuerySchema>;

// Audit Log Query
export const AuditLogQuerySchema = z.object({
  workspaceId: z.number().int().positive(),
  action: z.string().optional(),
  resourceType: z.string().optional(),
  limit: z.number().int().min(1).max(500).default(50),
  offset: z.number().int().min(0).default(0),
});

export type AuditLogQuery = z.infer<typeof AuditLogQuerySchema>;
