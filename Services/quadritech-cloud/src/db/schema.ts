import {
  pgTable,
  text,
  serial,
  varchar,
  timestamp,
  boolean,
  decimal,
  integer,
  json,
  uniqueIndex,
  primaryKey,
  foreignKey,
  index,
} from 'drizzle-orm/pg-core';
import { relations } from 'drizzle-orm';

// Cloud Providers Table
export const cloudProviders = pgTable(
  'cloud_providers',
  {
    id: serial('id').primaryKey(),
    providerId: varchar('provider_id', { length: 50 }).unique().notNull(),
    name: varchar('name', { length: 100 }).notNull(),
    description: text('description'),
    apiEndpoint: varchar('api_endpoint', { length: 255 }).notNull(),
    authType: varchar('auth_type', { length: 50 }).notNull(), // oauth, apikey, certificate
    isActive: boolean('is_active').default(true),
    supportedRegions: json('supported_regions').$type<string[]>(),
    metadata: json('metadata').$type<Record<string, any>>(),
    createdAt: timestamp('created_at').defaultNow(),
    updatedAt: timestamp('updated_at').defaultNow(),
  },
  (table) => ({
    providerIdIdx: uniqueIndex('provider_id_idx').on(table.providerId),
  })
);

// Cloud Accounts Table
export const cloudAccounts = pgTable(
  'cloud_accounts',
  {
    id: serial('id').primaryKey(),
    accountId: varchar('account_id', { length: 100 }).unique().notNull(),
    providerId: serial('provider_id').notNull(),
    accountName: varchar('account_name', { length: 255 }).notNull(),
    accountEmail: varchar('account_email', { length: 255 }),
    region: varchar('region', { length: 50 }).default('us-east-1'),
    credentials: json('credentials').$type<Record<string, any>>().notNull(),
    organizationId: varchar('organization_id', { length: 100 }),
    isActive: boolean('is_active').default(true),
    lastSyncedAt: timestamp('last_synced_at'),
    metadata: json('metadata').$type<Record<string, any>>(),
    createdAt: timestamp('created_at').defaultNow(),
    updatedAt: timestamp('updated_at').defaultNow(),
  },
  (table) => ({
    accountIdIdx: uniqueIndex('account_id_idx').on(table.accountId),
    providerIdFk: foreignKey({
      columns: [table.providerId],
      foreignColumns: [cloudProviders.id],
    }),
  })
);

// Cloud Regions Table
export const cloudRegions = pgTable(
  'cloud_regions',
  {
    id: serial('id').primaryKey(),
    regionCode: varchar('region_code', { length: 50 }).notNull(),
    providerId: serial('provider_id').notNull(),
    regionName: varchar('region_name', { length: 255 }).notNull(),
    country: varchar('country', { length: 100 }),
    latitude: decimal('latitude', { precision: 10, scale: 8 }),
    longitude: decimal('longitude', { precision: 11, scale: 8 }),
    isAvailable: boolean('is_available').default(true),
    costFactor: decimal('cost_factor', { precision: 5, scale: 2 }).default('1.0'),
    metadata: json('metadata').$type<Record<string, any>>(),
    createdAt: timestamp('created_at').defaultNow(),
  },
  (table) => ({
    regionCodeIdx: uniqueIndex('region_code_idx').on(table.regionCode, table.providerId),
    providerIdFk: foreignKey({
      columns: [table.providerId],
      foreignColumns: [cloudProviders.id],
    }),
  })
);

// Resource Groups Table
export const resourceGroups = pgTable(
  'resource_groups',
  {
    id: serial('id').primaryKey(),
    groupId: varchar('group_id', { length: 100 }).unique().notNull(),
    accountId: serial('account_id').notNull(),
    groupName: varchar('group_name', { length: 255 }).notNull(),
    description: text('description'),
    tags: json('tags').$type<Record<string, string>>(),
    isActive: boolean('is_active').default(true),
    createdAt: timestamp('created_at').defaultNow(),
    updatedAt: timestamp('updated_at').defaultNow(),
  },
  (table) => ({
    groupIdIdx: uniqueIndex('group_id_idx').on(table.groupId),
    accountIdFk: foreignKey({
      columns: [table.accountId],
      foreignColumns: [cloudAccounts.id],
    }),
  })
);

// Resources Table
export const resources = pgTable(
  'resources',
  {
    id: serial('id').primaryKey(),
    resourceId: varchar('resource_id', { length: 255 }).unique().notNull(),
    accountId: serial('account_id').notNull(),
    groupId: serial('group_id'),
    resourceType: varchar('resource_type', { length: 100 }).notNull(), // ec2, s3, lambda, rds, etc.
    resourceName: varchar('resource_name', { length: 255 }).notNull(),
    region: varchar('region', { length: 50 }).notNull(),
    state: varchar('state', { length: 50 }).default('running'), // running, stopped, terminated
    specifications: json('specifications').$type<Record<string, any>>(),
    tags: json('tags').$type<Record<string, string>>(),
    costPerMonth: decimal('cost_per_month', { precision: 12, scale: 2 }).default('0.00'),
    lastModified: timestamp('last_modified'),
    metadata: json('metadata').$type<Record<string, any>>(),
    createdAt: timestamp('created_at').defaultNow(),
    updatedAt: timestamp('updated_at').defaultNow(),
  },
  (table) => ({
    resourceIdIdx: uniqueIndex('resource_id_idx').on(table.resourceId),
    accountIdFk: foreignKey({
      columns: [table.accountId],
      foreignColumns: [cloudAccounts.id],
    }),
    groupIdFk: foreignKey({
      columns: [table.groupId],
      foreignColumns: [resourceGroups.id],
    }),
    resourceTypeIdx: index('resource_type_idx').on(table.resourceType),
  })
);

// Resource Costs Table
export const resourceCosts = pgTable(
  'resource_costs',
  {
    id: serial('id').primaryKey(),
    resourceId: serial('resource_id').notNull(),
    accountId: serial('account_id').notNull(),
    date: timestamp('date').notNull(),
    hourly: decimal('hourly', { precision: 12, scale: 4 }).default('0.0000'),
    daily: decimal('daily', { precision: 12, scale: 4 }).default('0.0000'),
    monthly: decimal('monthly', { precision: 12, scale: 2 }).default('0.00'),
    currency: varchar('currency', { length: 10 }).default('USD'),
    region: varchar('region', { length: 50 }),
    metadata: json('metadata').$type<Record<string, any>>(),
    createdAt: timestamp('created_at').defaultNow(),
  },
  (table) => ({
    resourceIdFk: foreignKey({
      columns: [table.resourceId],
      foreignColumns: [resources.id],
    }),
    accountIdFk: foreignKey({
      columns: [table.accountId],
      foreignColumns: [cloudAccounts.id],
    }),
    dateIdx: index('cost_date_idx').on(table.date),
  })
);

// Infrastructure Templates Table
export const infrastructureTemplates = pgTable(
  'infrastructure_templates',
  {
    id: serial('id').primaryKey(),
    templateId: varchar('template_id', { length: 100 }).unique().notNull(),
    templateName: varchar('template_name', { length: 255 }).notNull(),
    description: text('description'),
    category: varchar('category', { length: 100 }).notNull(), // web, database, storage, networking
    providerId: serial('provider_id').notNull(),
    templateConfig: json('template_config').$type<Record<string, any>>().notNull(),
    parameters: json('parameters').$type<Record<string, any>>(),
    tags: json('tags').$type<Record<string, string>>(),
    isPublic: boolean('is_public').default(false),
    createdBy: varchar('created_by', { length: 100 }),
    createdAt: timestamp('created_at').defaultNow(),
    updatedAt: timestamp('updated_at').defaultNow(),
  },
  (table) => ({
    templateIdIdx: uniqueIndex('template_id_idx').on(table.templateId),
    providerIdFk: foreignKey({
      columns: [table.providerId],
      foreignColumns: [cloudProviders.id],
    }),
    categoryIdx: index('template_category_idx').on(table.category),
  })
);

// Deployments Table
export const deployments = pgTable(
  'deployments',
  {
    id: serial('id').primaryKey(),
    deploymentId: varchar('deployment_id', { length: 100 }).unique().notNull(),
    accountId: serial('account_id').notNull(),
    templateId: serial('template_id'),
    deploymentName: varchar('deployment_name', { length: 255 }).notNull(),
    status: varchar('status', { length: 50 }).default('pending'), // pending, in_progress, completed, failed, rolled_back
    deploymentConfig: json('deployment_config').$type<Record<string, any>>(),
    deployedResources: json('deployed_resources').$type<string[]>(),
    stackId: varchar('stack_id', { length: 255 }),
    deployedBy: varchar('deployed_by', { length: 100 }),
    region: varchar('region', { length: 50 }),
    estimatedCost: decimal('estimated_cost', { precision: 12, scale: 2 }).default('0.00'),
    actualCost: decimal('actual_cost', { precision: 12, scale: 2 }),
    errorMessage: text('error_message'),
    metadata: json('metadata').$type<Record<string, any>>(),
    startedAt: timestamp('started_at'),
    completedAt: timestamp('completed_at'),
    createdAt: timestamp('created_at').defaultNow(),
    updatedAt: timestamp('updated_at').defaultNow(),
  },
  (table) => ({
    deploymentIdIdx: uniqueIndex('deployment_id_idx').on(table.deploymentId),
    accountIdFk: foreignKey({
      columns: [table.accountId],
      foreignColumns: [cloudAccounts.id],
    }),
    templateIdFk: foreignKey({
      columns: [table.templateId],
      foreignColumns: [infrastructureTemplates.id],
    }),
    statusIdx: index('deployment_status_idx').on(table.status),
  })
);

// Disaster Recovery Plans Table
export const disasterRecovery = pgTable(
  'disaster_recovery',
  {
    id: serial('id').primaryKey(),
    planId: varchar('plan_id', { length: 100 }).unique().notNull(),
    accountId: serial('account_id').notNull(),
    planName: varchar('plan_name', { length: 255 }).notNull(),
    description: text('description'),
    planType: varchar('plan_type', { length: 50 }).notNull(), // backup, replication, failover
    primaryRegion: varchar('primary_region', { length: 50 }).notNull(),
    recoveryRegion: varchar('recovery_region', { length: 50 }).notNull(),
    rtoMinutes: integer('rto_minutes'), // Recovery Time Objective
    rpoMinutes: integer('rpo_minutes'), // Recovery Point Objective
    resourceIds: json('resource_ids').$type<string[]>(),
    isActive: boolean('is_active').default(true),
    lastTestedAt: timestamp('last_tested_at'),
    lastExecutedAt: timestamp('last_executed_at'),
    metadata: json('metadata').$type<Record<string, any>>(),
    createdAt: timestamp('created_at').defaultNow(),
    updatedAt: timestamp('updated_at').defaultNow(),
  },
  (table) => ({
    planIdIdx: uniqueIndex('dr_plan_id_idx').on(table.planId),
    accountIdFk: foreignKey({
      columns: [table.accountId],
      foreignColumns: [cloudAccounts.id],
    }),
  })
);

// Cost Optimization Rules Table
export const costOptimizationRules = pgTable(
  'cost_optimization_rules',
  {
    id: serial('id').primaryKey(),
    ruleId: varchar('rule_id', { length: 100 }).unique().notNull(),
    accountId: serial('account_id').notNull(),
    ruleName: varchar('rule_name', { length: 255 }).notNull(),
    description: text('description'),
    ruleType: varchar('rule_type', { length: 100 }).notNull(), // right_sizing, auto_scaling, reserved_instances, spot_instances, unused_resource
    condition: json('condition').$type<Record<string, any>>().notNull(),
    action: varchar('action', { length: 255 }).notNull(),
    isEnabled: boolean('is_enabled').default(true),
    estimatedMonthlySavings: decimal('estimated_monthly_savings', { precision: 12, scale: 2 }).default('0.00'),
    potentialMonthlySavings: decimal('potential_monthly_savings', { precision: 12, scale: 2 }).default('0.00'),
    lastEvaluatedAt: timestamp('last_evaluated_at'),
    metadata: json('metadata').$type<Record<string, any>>(),
    createdAt: timestamp('created_at').defaultNow(),
    updatedAt: timestamp('updated_at').defaultNow(),
  },
  (table) => ({
    ruleIdIdx: uniqueIndex('rule_id_idx').on(table.ruleId),
    accountIdFk: foreignKey({
      columns: [table.accountId],
      foreignColumns: [cloudAccounts.id],
    }),
  })
);

// Cloud Audit Log Table
export const cloudAuditLog = pgTable(
  'cloud_audit_log',
  {
    id: serial('id').primaryKey(),
    auditId: varchar('audit_id', { length: 100 }).unique().notNull(),
    accountId: serial('account_id'),
    action: varchar('action', { length: 255 }).notNull(),
    resourceType: varchar('resource_type', { length: 100 }),
    resourceId: varchar('resource_id', { length: 255 }),
    actor: varchar('actor', { length: 255 }).notNull(),
    actorType: varchar('actor_type', { length: 50 }).notNull(), // user, system, api
    status: varchar('status', { length: 50 }).notNull(), // success, failure, warning
    details: json('details').$type<Record<string, any>>(),
    changes: json('changes').$type<Record<string, any>>(),
    ipAddress: varchar('ip_address', { length: 50 }),
    userAgent: text('user_agent'),
    errorMessage: text('error_message'),
    metadata: json('metadata').$type<Record<string, any>>(),
    timestamp: timestamp('timestamp').defaultNow(),
  },
  (table) => ({
    auditIdIdx: uniqueIndex('audit_id_idx').on(table.auditId),
    accountIdFk: foreignKey({
      columns: [table.accountId],
      foreignColumns: [cloudAccounts.id],
    }),
    timestampIdx: index('audit_timestamp_idx').on(table.timestamp),
    actionIdx: index('audit_action_idx').on(table.action),
  })
);

// Relations
export const cloudProvidersRelations = relations(cloudProviders, ({ many }) => ({
  accounts: many(cloudAccounts),
  regions: many(cloudRegions),
  templates: many(infrastructureTemplates),
}));

export const cloudAccountsRelations = relations(cloudAccounts, ({ one, many }) => ({
  provider: one(cloudProviders, {
    fields: [cloudAccounts.providerId],
    references: [cloudProviders.id],
  }),
  resourceGroups: many(resourceGroups),
  resources: many(resources),
  resourceCosts: many(resourceCosts),
  deployments: many(deployments),
  disasterRecovery: many(disasterRecovery),
  costOptimizationRules: many(costOptimizationRules),
  auditLogs: many(cloudAuditLog),
}));

export const cloudRegionsRelations = relations(cloudRegions, ({ one }) => ({
  provider: one(cloudProviders, {
    fields: [cloudRegions.providerId],
    foreignColumns: [cloudProviders.id],
  }),
}));

export const resourceGroupsRelations = relations(resourceGroups, ({ one, many }) => ({
  account: one(cloudAccounts, {
    fields: [resourceGroups.accountId],
    references: [cloudAccounts.id],
  }),
  resources: many(resources),
}));

export const resourcesRelations = relations(resources, ({ one, many }) => ({
  account: one(cloudAccounts, {
    fields: [resources.accountId],
    references: [cloudAccounts.id],
  }),
  group: one(resourceGroups, {
    fields: [resources.groupId],
    references: [resourceGroups.id],
  }),
  costs: many(resourceCosts),
}));

export const resourceCostsRelations = relations(resourceCosts, ({ one }) => ({
  resource: one(resources, {
    fields: [resourceCosts.resourceId],
    references: [resources.id],
  }),
  account: one(cloudAccounts, {
    fields: [resourceCosts.accountId],
    references: [cloudAccounts.id],
  }),
}));

export const infrastructureTemplatesRelations = relations(
  infrastructureTemplates,
  ({ one, many }) => ({
    provider: one(cloudProviders, {
      fields: [infrastructureTemplates.providerId],
      references: [cloudProviders.id],
    }),
    deployments: many(deployments),
  })
);

export const deploymentsRelations = relations(deployments, ({ one }) => ({
  account: one(cloudAccounts, {
    fields: [deployments.accountId],
    references: [cloudAccounts.id],
  }),
  template: one(infrastructureTemplates, {
    fields: [deployments.templateId],
    references: [infrastructureTemplates.id],
  }),
}));

export const disasterRecoveryRelations = relations(disasterRecovery, ({ one }) => ({
  account: one(cloudAccounts, {
    fields: [disasterRecovery.accountId],
    references: [cloudAccounts.id],
  }),
}));

export const costOptimizationRulesRelations = relations(
  costOptimizationRules,
  ({ one }) => ({
    account: one(cloudAccounts, {
      fields: [costOptimizationRules.accountId],
      references: [cloudAccounts.id],
    }),
  })
);

export const cloudAuditLogRelations = relations(cloudAuditLog, ({ one }) => ({
  account: one(cloudAccounts, {
    fields: [cloudAuditLog.accountId],
    references: [cloudAccounts.id],
  }),
}));
