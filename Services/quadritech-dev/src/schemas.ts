import { z } from "zod";

export const CreateApiProductSchema = z.object({
  name: z.string().min(1).max(255),
  description: z.string().optional(),
  baseUrl: z.string().url(),
  version: z.string().default("1.0.0"),
});

export type CreateApiProduct = z.infer<typeof CreateApiProductSchema>;

export const CreateDeveloperAppSchema = z.object({
  appName: z.string().min(1).max(255),
  description: z.string().optional(),
});

export type CreateDeveloperApp = z.infer<typeof CreateDeveloperAppSchema>;

export const UpdateAppTierSchema = z.object({
  appId: z.number().int().positive(),
  tier: z.string().min(1).max(100),
});

export type UpdateAppTier = z.infer<typeof UpdateAppTierSchema>;

export const ListDocsSchema = z.object({
  productId: z.number().int().positive(),
  limit: z.number().int().default(20),
});

export type ListDocs = z.infer<typeof ListDocsSchema>;

export const ListSdksSchema = z.object({
  language: z.string().optional(),
  limit: z.number().int().default(50),
});

export type ListSdks = z.infer<typeof ListSdksSchema>;

export const ListVersionsSchema = z.object({
  productId: z.number().int().positive(),
});

export type ListVersions = z.infer<typeof ListVersionsSchema>;

export const CreateOAuthAppSchema = z.object({
  appName: z.string().min(1).max(255),
  redirectUris: z.array(z.string().url()),
  scopes: z.array(z.string()),
});

export type CreateOAuthApp = z.infer<typeof CreateOAuthAppSchema>;
