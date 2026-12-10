import { z } from 'zod';

// Cloud Provider Schemas
export const CloudProviderSchema = z.object({
  id: z.string().cuid(),
  name: z.string().min(1).max(100),
  code: z.string().min(2).max(20).toUpperCase(),
  apiEndpoint: z.string().url(),
  documentationUrl: z.string().url().optional(),
  supportedRegions: z.array(z.string()).default([]),
  serviceCategories: z.array(z.string()).default([]),
  createdAt: z.date(),
  updatedAt: z.date(),
});

export const CreateCloudProviderSchema = CloudProviderSchema.omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const UpdateCloudProviderSchema = CreateCloudProviderSchema.partial();

// Cloud Account Schemas
export const CloudAccountSchema = z.object({
  id: z.string().cuid(),
  providerId: z.string().cuid(),
  accountName: z.string().min(1).max(100),
  accountId: z.string().min(1).max(100),
  region: z.string().default('us-east-1'),
  status: z.enum(['active', 'inactive', 'suspended']).default('active'),
  isDefault: z.boolean().default(false),
  lastSync: z.date().nullable().optional(),
  syncInterval: z.number().int().positive().default(3600),
  metadata: z.record(z.any()).optional(),
  createdAt: z.date(),
  updatedAt: z.date(),
  createdBy: z.string().optional(),
});

export const CreateCloudAccountSchema = z.object({
  providerId: z.string().cuid(),
  accountName: z.string().min(1).max(100),
  accountId: z.string().min(1).max(100),
  accessKey: z.string().min(1),
  secretKey: z.string().min(1),
  region: z.string().default('us-east-1'),
  status: z.enum(['active', 'inactive', 'suspended']).optional(),
  syncInterval: z.number().int().positive().optional(),
  metadata: z.record(z.any()).optional(),
  createdBy: z.string().optional(),
});

export const UpdateCloudAccountSchema = CreateCloudAccountSchema.partial();

export const ConnectCloudAccountSchema = z.object({
  providerId: z.string().cuid(),
  accountName: z.string().min(1).max(100),
  accountId: z.string().min(1).max(100),
  accessKey: z.string().min(1),
  secretKey: z.string().min(1),
  region: z.string().default('us-east-1'),
});

// Cloud Region Schemas
export const CloudRegionSchema = z.object({
  id: z.string().cuid(),
  providerId: z.string().cuid(),
  regionCode: z.string().min(1).max(50),
  regionName: z.string().min(1).max(100),
  country: z.string().optional(),
  latitude: z.number().optional(),
  longitude: z.number().optional(),
  isAvailable: z.boolean().default(true),
  costMultiplier: z.number().positive().default(1.0),
  createdAt: z.date(),
  updatedAt: z.date(),
});

// Resource Schemas
export const ResourceSchema = z.object({
  id: z.string().cuid(),
  accountId: z.string().cuid(),
  regionId: z.string().cuid(),
  groupId: z.string().cuid().nullable().optional(),
  resourceId: z.string(),
  resourceType: z.string(),
  resourceName: z.string(),
  status: z.enum(['running', 'stopped', 'terminated', 'failed']).default('running'),
  configuration: z.record(z.any()),
  tags: z.record(z.string()).optional(),
  estimatedCost: z.number().nonnegative().default(0),
  actualCost: z.number().nonnegative().default(0),
  createdAt: z.date(),
  updatedAt: z.date(),
  lastSyncAt: z.date().nullable().optional(),
});

export const CreateResourceSchema = z.object({
  accountId: z.string().cuid(),
  regionId: z.string().cuid(),
  groupId: z.string().cuid().optional(),
  resourceId: z.string(),
  resourceType: z.string().min(1),
  resourceName: z.string().min(1),
  status: z.enum(['running', 'stopped', 'terminated', 'failed']).optional(),
  configuration: z.record(z.any()),
  tags: z.record(z.string()).optional(),
});

export const UpdateResourceSchema = CreateResourceSchema.partial().omit({
  accountId: true,
  regionId: true,
});

export const TerminateResourceSchema = z.object({
  resourceId: z.string().cuid(),
  force: z.boolean().default(false),
  reason: z.string().optional(),
});

// Resource Group Schemas
export const ResourceGroupSchema = z.object({
  id: z.string().cuid(),
  accountId: z.string().cuid(),
  groupName: z.string().min(1).max(100),
  description: z.string().optional(),
  environment: z.enum(['production', 'staging', 'development']).default('production'),
  tags: z.record(z.string()).optional(),
  createdAt: z.date(),
  updatedAt: z.date(),
});

export const CreateResourceGroupSchema = z.object({
  accountId: z.string().cuid(),
  groupName: z.string().min(1).max(100),
  description: z.string().optional(),
  environment: z.enum(['production', 'staging', 'development']).optional(),
  tags: z.record(z.string()).optional(),
});

export const UpdateResourceGroupSchema = CreateResourceGroupSchema.partial().omit({
  accountId: true,
});

// Resource Cost Schemas
export const ResourceCostSchema = z.object({
  id: z.string().cuid(),
  accountId: z.string().cuid(),
  resourceId: z.string().cuid().nullable().optional(),
  costDate: z.date(),
  computeCost: z.number().nonnegative().default(0),
  storageCost: z.number().nonnegative().default(0),
  networkCost: z.number().nonnegative().default(0),
  databaseCost: z.number().nonnegative().default(0),
  otherCost: z.number().nonnegative().default(0),
  totalCost: z.number().nonnegative().default(0),
  currency: z.string().default('USD'),
  costBreakdown: z.record(z.any()).optional(),
  createdAt: z.date(),
  updatedAt: z.date(),
});

export const CreateResourceCostSchema = z.object({
  accountId: z.string().cuid(),
  resourceId: z.string().cuid().optional(),
  costDate: z.date(),
  computeCost: z.number().nonnegative().optional(),
  storageCost: z.number().nonnegative().optional(),
  networkCost: z.number().nonnegative().optional(),
  databaseCost: z.number().nonnegative().optional(),
  otherCost: z.number().nonnegative().optional(),
  currency: z.string().optional(),
  costBreakdown: z.record(z.any()).optional(),
});

export const CostTrackingFilterSchema = z.object({
  accountId: z.string().cuid(),
  startDate: z.date(),
  endDate: z.date(),
  resourceType: z.string().optional(),
  groupBy: z.enum(['day', 'week', 'month']).default('day'),
});

// Infrastructure Template Schemas
export const InfrastructureTemplateSchema = z.object({
  id: z.string().cuid(),
  providerId: z.string().cuid(),
  templateName: z.string().min(1).max(100),
  description: z.string().optional(),
  templateType: z.string(),
  version: z.string().default('1.0.0'),
  templateContent: z.string().min(1),
  parameters: z.record(z.any()),
  outputs: z.record(z.any()).optional(),
  isPublic: z.boolean().default(false),
  tags: z.array(z.string()).default([]),
  createdAt: z.date(),
  updatedAt: z.date(),
  createdBy: z.string().optional(),
});

export const CreateInfrastructureTemplateSchema = z.object({
  providerId: z.string().cuid(),
  templateName: z.string().min(1).max(100),
  description: z.string().optional(),
  templateType: z.string().min(1),
  version: z.string().default('1.0.0'),
  templateContent: z.string().min(1),
  parameters: z.record(z.any()),
  outputs: z.record(z.any()).optional(),
  isPublic: z.boolean().optional(),
  tags: z.array(z.string()).optional(),
  createdBy: z.string().optional(),
});

export const UpdateInfrastructureTemplateSchema = CreateInfrastructureTemplateSchema.partial().omit({
  providerId: true,
});

// Deployment Schemas
export const DeploymentSchema = z.object({
  id: z.string().cuid(),
  accountId: z.string().cuid(),
  templateId: z.string().cuid(),
  deploymentName: z.string().min(1).max(100),
  status: z.enum(['pending', 'in_progress', 'completed', 'failed', 'rolled_back']).default('pending'),
  parameters: z.record(z.any()),
  outputs: z.record(z.any()).optional(),
  errorMessage: z.string().optional(),
  startedAt: z.date().nullable().optional(),
  completedAt: z.date().nullable().optional(),
  duration: z.number().int().optional(),
  createdAt: z.date(),
  updatedAt: z.date(),
  createdBy: z.string().optional(),
});

export const CreateDeploymentSchema = z.object({
  accountId: z.string().cuid(),
  templateId: z.string().cuid(),
  deploymentName: z.string().min(1).max(100),
  parameters: z.record(z.any()),
  createdBy: z.string().optional(),
});

export const MonitorDeploymentSchema = z.object({
  deploymentId: z.string().cuid(),
});

export const UpdateDeploymentStatusSchema = z.object({
  status: z.enum(['pending', 'in_progress', 'completed', 'failed', 'rolled_back']),
  outputs: z.record(z.any()).optional(),
  errorMessage: z.string().optional(),
  duration: z.number().int().optional(),
});

// Disaster Recovery Schemas
export const DisasterRecoverySchema = z.object({
  id: z.string().cuid(),
  accountId: z.string().cuid(),
  strategyName: z.string().min(1).max(100),
  recoveryStrategy: z.enum(['rpo_rto', 'pilot_light', 'warm_standby', 'multi_site']),
  primaryRegion: z.string(),
  secondaryRegion: z.string().optional(),
  backupFrequency: z.number().int().positive(),
  backupRetention: z.number().int().positive(),
  rpoMinutes: z.number().int().positive(),
  rtoMinutes: z.number().int().positive(),
  status: z.enum(['configured', 'testing', 'active', 'failed']).default('configured'),
  lastTestDate: z.date().nullable().optional(),
  lastSuccessfulTest: z.date().nullable().optional(),
  configuration: z.record(z.any()).optional(),
  createdAt: z.date(),
  updatedAt: z.date(),
});

export const ConfigureDisasterRecoverySchema = z.object({
  accountId: z.string().cuid(),
  strategyName: z.string().min(1).max(100),
  recoveryStrategy: z.enum(['rpo_rto', 'pilot_light', 'warm_standby', 'multi_site']),
  primaryRegion: z.string(),
  secondaryRegion: z.string().optional(),
  backupFrequency: z.number().int().positive().optional(),
  backupRetention: z.number().int().positive().optional(),
  rpoMinutes: z.number().int().positive(),
  rtoMinutes: z.number().int().positive(),
  configuration: z.record(z.any()).optional(),
});

export const TestDisasterRecoverySchema = z.object({
  drId: z.string().cuid(),
  testType: z.enum(['backup', 'restore', 'failover']).default('backup'),
});

// Cost Optimization Rule Schemas
export const CostOptimizationRuleSchema = z.object({
  id: z.string().cuid(),
  accountId: z.string().cuid(),
  ruleName: z.string().min(1).max(100),
  ruleType: z.string(),
  resourceType: z.string().optional(),
  conditions: z.record(z.any()),
  actions: z.record(z.any()),
  isEnabled: z.boolean().default(true),
  estimatedSavings: z.number().nonnegative().default(0),
  actualSavings: z.number().nonnegative().default(0),
  createdAt: z.date(),
  updatedAt: z.date(),
});

export const CreateCostOptimizationRuleSchema = z.object({
  accountId: z.string().cuid(),
  ruleName: z.string().min(1).max(100),
  ruleType: z.string().min(1),
  resourceType: z.string().optional(),
  conditions: z.record(z.any()),
  actions: z.record(z.any()),
  isEnabled: z.boolean().optional(),
});

export const UpdateCostOptimizationRuleSchema = CreateCostOptimizationRuleSchema.partial().omit({
  accountId: true,
});

// Cloud Audit Log Schemas
export const CloudAuditLogSchema = z.object({
  id: z.string().cuid(),
  accountId: z.string().cuid(),
  action: z.string(),
  resourceType: z.string(),
  resourceId: z.string().optional(),
  userId: z.string().optional(),
  username: z.string().optional(),
  changes: z.record(z.any()).optional(),
  metadata: z.record(z.any()).optional(),
  ipAddress: z.string().optional(),
  userAgent: z.string().optional(),
  status: z.enum(['success', 'failure']).default('success'),
  errorMessage: z.string().optional(),
  createdAt: z.date(),
});

export const CreateCloudAuditLogSchema = z.object({
  accountId: z.string().cuid(),
  action: z.string(),
  resourceType: z.string(),
  resourceId: z.string().optional(),
  userId: z.string().optional(),
  username: z.string().optional(),
  changes: z.record(z.any()).optional(),
  metadata: z.record(z.any()).optional(),
  ipAddress: z.string().optional(),
  userAgent: z.string().optional(),
  status: z.enum(['success', 'failure']).optional(),
  errorMessage: z.string().optional(),
});

export const AuditLogFilterSchema = z.object({
  accountId: z.string().cuid(),
  action: z.string().optional(),
  resourceType: z.string().optional(),
  userId: z.string().optional(),
  startDate: z.date().optional(),
  endDate: z.date().optional(),
  limit: z.number().int().positive().default(100),
  offset: z.number().int().nonnegative().default(0),
});

// Query & Filter Schemas
export const ListResourcesFilterSchema = z.object({
  accountId: z.string().cuid(),
  resourceType: z.string().optional(),
  status: z.enum(['running', 'stopped', 'terminated', 'failed']).optional(),
  groupId: z.string().cuid().optional(),
  limit: z.number().int().positive().default(50),
  offset: z.number().int().nonnegative().default(0),
});

export const ListDeploymentsFilterSchema = z.object({
  accountId: z.string().cuid(),
  status: z.enum(['pending', 'in_progress', 'completed', 'failed', 'rolled_back']).optional(),
  limit: z.number().int().positive().default(50),
  offset: z.number().int().nonnegative().default(0),
});

export const OptimizeCostSchema = z.object({
  accountId: z.string().cuid(),
  ruleId: z.string().cuid().optional(),
  dryRun: z.boolean().default(false),
});
