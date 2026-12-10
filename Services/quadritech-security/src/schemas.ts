import { z } from "zod";

export const Severity = z.enum(["critical", "high", "medium", "low"]);
export type Severity = z.infer<typeof Severity>;

export const RiskLevel = z.enum(["critical", "high", "medium", "low"]);
export type RiskLevel = z.infer<typeof RiskLevel>;

// Policy Schemas
export const CreateSecurityPolicySchema = z.object({
  workspaceId: z.number().int().positive(),
  name: z.string().min(1).max(255),
  description: z.string().optional(),
  policyType: z.string().min(1).max(100),
  rules: z.record(z.unknown()),
  enforcementLevel: z.enum(["required", "recommended", "optional"]).default("recommended"),
});

export type CreateSecurityPolicy = z.infer<typeof CreateSecurityPolicySchema>;

// Vulnerability Schemas
export const CreateVulnerabilitySchema = z.object({
  workspaceId: z.number().int().positive(),
  title: z.string().min(1).max(500),
  severity: Severity,
  affectedComponent: z.string().min(1).max(255),
  cveId: z.string().optional(),
  description: z.string().optional(),
  remediationPlan: z.string().optional(),
});

export type CreateVulnerability = z.infer<typeof CreateVulnerabilitySchema>;

export const UpdateVulnerabilitySchema = z.object({
  id: z.number().int().positive(),
  status: z.enum(["open", "in_progress", "remediated", "accepted"]).optional(),
  remediationPlan: z.string().optional(),
});

export type UpdateVulnerability = z.infer<typeof UpdateVulnerabilitySchema>;

// Risk Assessment Schemas
export const CreateRiskAssessmentSchema = z.object({
  workspaceId: z.number().int().positive(),
  title: z.string().min(1).max(500),
  riskLevel: RiskLevel,
  probability: z.number().int().min(1).max(10),
  impact: z.number().int().min(1).max(10),
  mitigationSteps: z.array(z.string()),
  ownerId: z.number().int().positive(),
});

export type CreateRiskAssessment = z.infer<typeof CreateRiskAssessmentSchema>;

// Framework Schemas
export const CreateFrameworkSchema = z.object({
  name: z.string().min(1).max(255),
  standardName: z.string().min(1).max(255),
  description: z.string().optional(),
  requirements: z.array(z.string()),
});

export type CreateFramework = z.infer<typeof CreateFrameworkSchema>;

// Access Review Schemas
export const CreateAccessReviewSchema = z.object({
  workspaceId: z.number().int().positive(),
  reviewType: z.string().min(1).max(100),
  scope: z.string().min(1).max(255),
  findings: z.record(z.unknown()).optional(),
  recommendedActions: z.array(z.string()).optional(),
});

export type CreateAccessReview = z.infer<typeof CreateAccessReviewSchema>;

// Encryption Key Schemas
export const CreateEncryptionKeySchema = z.object({
  workspaceId: z.number().int().positive(),
  keyName: z.string().min(1).max(255),
  keyType: z.string().min(1).max(100),
  rotationSchedule: z.string().min(1).max(100),
});

export type CreateEncryptionKey = z.infer<typeof CreateEncryptionKeySchema>;
