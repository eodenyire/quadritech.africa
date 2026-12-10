import { z } from 'zod';

// Cloud Provider Schemas
export const cloudProviderCreateSchema = z.object({
  providerId: z.string().min(3).max(50),
  name: z.string().min(1).max(100),
  description: z.string().optional(),
  apiEndpoint: z.string().url(),
  authType: z.enum(['oauth', 'apikey', 'certificate']),
  supportedRegions: z.array(z.string()).optional(),
  metadata: z.record(z.any()).optional(),
});

export const cloudProviderUpdateSchema = cloudProviderCreateSchema.partial();

export type CloudProviderCreate = z.infer<typeof cloudProviderCreateSchema>;
export type CloudProviderUpdate = z.infer<typeof cloudProviderUpdateSchema>;

// Cloud Account Schemas
export const cloudAccountCreateSchema = z.object({
  accountId: z.string().min(1).max(100),
  providerId: z.number().int().positive(),
  accountName: z.string().min(1).max(255),
  accountEmail: z.string().email().optional(),
  region: z.string().max(50).default('us-east-1'),
  credentials: z.record(z.any()),
  organizationId: z.string().optional(),
  metadata: z.record(z.any()).optional(),
});

export const cloudAccountUpdateSchema = cloudAccountCreateSchema.partial().omit({
  accountId: true,
});

export type CloudAccountCreate = z.infer<typeof cloudAccountCreateSchema>;
export type CloudAccountUpdate = z.infer<typeof cloudAccountUpdateSchema>;

// Cloud Region Schemas
export const cloudRegionCreateSchema = z.object({
  regionCode: z.string().min(1).max(50),
  providerId: z.number().int().positive(),
  regionName: z.string().min(1).max(255),
  country: z.string().max(100).optional(),
  latitude: z.string().transform((v) => parseFloat(v)).optional(),
  longitude: z.string().transform((v) => parseFloat(v)).optional(),
  costFactor: z.string().transform((v) => parseFloat(v)).default('1.0'),
  metadata: z.record(z.any()).optional(),
});

export const cloudRegionUpdateSchema = cloudRegionCreateSchema.partial();

export type CloudRegionCreate = z.infer<typeof cloudRegionCreateSchema>;
export type CloudRegionUpdate = z.infer<typeof cloudRegionUpdateSchema>;

// Resource Group Schemas
export const resourceGroupCreateSchema = z.object({
  groupId: z.string().min(1).max(100),
  accountId: z.number().int().positive(),
  groupName: z.string().min(1).max(255),
  description: z.string().optional(),
  tags: z.record(z.string()).optional(),
});

export const resourceGroupUpdateSchema = resourceGroupCreateSchema.partial().omit({
  groupId: true,
});

export type ResourceGroupCreate = z.infer<typeof resourceGroupCreateSchema>;
export type ResourceGroupUpdate = z.infer<typeof resourceGroupUpdateSchema>;

// Resource Schemas
export const resourceCreateSchema = z.object({
  resourceId: z.string().min(1).max(255),
  accountId: z.number().int().positive(),
  groupId: z.number().int().positive().optional(),
  resourceType: z.string().min(1).max(100),
  resourceName: z.string().min(1).max(255),
  region: z.string().min(1).max(50),
  state: z.string().max(50).default('running'),
  specifications: z.record(z.any()).optional(),
  tags: z.record(z.string()).optional(),
  costPerMonth: z.string().transform((v) => parseFloat(v)).default('0.00'),
});

export const resourceUpdateSchema = resourceCreateSchema.partial().omit({
  resourceId: true,
});

export type ResourceCreate = z.infer<typeof resourceCreateSchema>;
export type ResourceUpdate = z.infer<typeof resourceUpdateSchema>;

// Resource Cost Schemas
export const resourceCostCreateSchema = z.object({
  resourceId: z.number().int().positive(),
  accountId: z.number().int().positive(),
  date: z.date(),
  hourly: z.string().transform((v) => parseFloat(v)).default('0.0000'),
  daily: z.string().transform((v) => parseFloat(v)).default('0.0000'),
  monthly: z.string().transform((v) => parseFloat(v)).default('0.00'),
  currency: z.string().max(10).default('USD'),
  region: z.string().max(50).optional(),
  metadata: z.record(z.any()).optional(),
});

export const resourceCostUpdateSchema = resourceCostCreateSchema.partial();

export type ResourceCostCreate = z.infer<typeof resourceCostCreateSchema>;
export type ResourceCostUpdate = z.infer<typeof resourceCostUpdateSchema>;

// Infrastructure Template Schemas
export const infrastructureTemplateCreateSchema = z.object({
  templateId: z.string().min(1).max(100),
  templateName: z.string().min(1).max(255),
  description: z.string().optional(),
  category: z.string().min(1).max(100),
  providerId: z.number().int().positive(),
  templateConfig: z.record(z.any()),
  parameters: z.record(z.any()).optional(),
  tags: z.record(z.string()).optional(),
  createdBy: z.string().optional(),
});

export const infrastructureTemplateUpdateSchema = infrastructureTemplateCreateSchema
  .partial()
  .omit({ templateId: true });

export type InfrastructureTemplateCreate = z.infer<
  typeof infrastructureTemplateCreateSchema
>;
export type InfrastructureTemplateUpdate = z.infer<
  typeof infrastructureTemplateUpdateSchema
>;

// Deployment Schemas
export const deploymentCreateSchema = z.object({
  deploymentId: z.string().min(1).max(100),
  accountId: z.number().int().positive(),
  templateId: z.number().int().positive().optional(),
  deploymentName: z.string().min(1).max(255),
  deploymentConfig: z.record(z.any()).optional(),
  region: z.string().max(50).optional(),
  estimatedCost: z.string().transform((v) => parseFloat(v)).default('0.00'),
  deployedBy: z.string().optional(),
});

export const deploymentUpdateSchema = deploymentCreateSchema.partial().omit({
  deploymentId: true,
});

export type DeploymentCreate = z.infer<typeof deploymentCreateSchema>;
export type DeploymentUpdate = z.infer<typeof deploymentUpdateSchema>;

// Disaster Recovery Schemas
export const disasterRecoveryCreateSchema = z.object({
  planId: z.string().min(1).max(100),
  accountId: z.number().int().positive(),
  planName: z.string().min(1).max(255),
  description: z.string().optional(),
  planType: z.enum(['backup', 'replication', 'failover']),
  primaryRegion: z.string().min(1).max(50),
  recoveryRegion: z.string().min(1).max(50),
  rtoMinutes: z.number().int().positive().optional(),
  rpoMinutes: z.number().int().positive().optional(),
  resourceIds: z.array(z.string()).optional(),
});

export const disasterRecoveryUpdateSchema = disasterRecoveryCreateSchema
  .partial()
  .omit({ planId: true });

export type DisasterRecoveryCreate = z.infer<typeof disasterRecoveryCreateSchema>;
export type DisasterRecoveryUpdate = z.infer<typeof disasterRecoveryUpdateSchema>;

// Cost Optimization Rule Schemas
export const costOptimizationRuleCreateSchema = z.object({
  ruleId: z.string().min(1).max(100),
  accountId: z.number().int().positive(),
  ruleName: z.string().min(1).max(255),
  description: z.string().optional(),
  ruleType: z.enum([
    'right_sizing',
    'auto_scaling',
    'reserved_instances',
    'spot_instances',
    'unused_resource',
  ]),
  condition: z.record(z.any()),
  action: z.string().min(1).max(255),
  estimatedMonthlySavings: z.string().transform((v) => parseFloat(v)).default('0.00'),
});

export const costOptimizationRuleUpdateSchema = costOptimizationRuleCreateSchema
  .partial()
  .omit({ ruleId: true });

export type CostOptimizationRuleCreate = z.infer<
  typeof costOptimizationRuleCreateSchema
>;
export type CostOptimizationRuleUpdate = z.infer<
  typeof costOptimizationRuleUpdateSchema
>;

// Audit Log Schemas
export const auditLogCreateSchema = z.object({
  auditId: z.string().min(1).max(100),
  accountId: z.number().int().positive().optional(),
  action: z.string().min(1).max(255),
  resourceType: z.string().max(100).optional(),
  resourceId: z.string().max(255).optional(),
  actor: z.string().min(1).max(255),
  actorType: z.enum(['user', 'system', 'api']),
  status: z.enum(['success', 'failure', 'warning']),
  details: z.record(z.any()).optional(),
  changes: z.record(z.any()).optional(),
  ipAddress: z.string().ip().optional(),
  userAgent: z.string().optional(),
  errorMessage: z.string().optional(),
  metadata: z.record(z.any()).optional(),
});

export const auditLogQuerySchema = z.object({
  accountId: z.number().int().positive().optional(),
  action: z.string().optional(),
  actor: z.string().optional(),
  status: z.enum(['success', 'failure', 'warning']).optional(),
  startDate: z.date().optional(),
  endDate: z.date().optional(),
  limit: z.number().int().default(100),
  offset: z.number().int().default(0),
});

export type AuditLogCreate = z.infer<typeof auditLogCreateSchema>;
export type AuditLogQuery = z.infer<typeof auditLogQuerySchema>;

// Pagination Schemas
export const paginationSchema = z.object({
  limit: z.number().int().positive().default(10).optional(),
  offset: z.number().int().nonnegative().default(0).optional(),
});

export type Pagination = z.infer<typeof paginationSchema>;
