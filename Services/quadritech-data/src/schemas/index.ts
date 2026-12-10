import { z } from "zod";

// Data Source Schemas
export const DataSourceTypeSchema = z.enum([
  "database",
  "api",
  "s3",
  "kafka",
  "csv",
  "json",
]);

export const DataSourceSchema = z.object({
  id: z.string().uuid().optional(),
  name: z.string().min(1).max(255),
  type: DataSourceTypeSchema,
  description: z.string().optional(),
  connectionConfig: z.record(z.any()).nullable(),
  credentialsEncrypted: z.string(),
  isActive: z.boolean().default(true),
  lastTestedAt: z.date().optional(),
  createdAt: z.date().optional(),
  updatedAt: z.date().optional(),
});

export const CreateDataSourceSchema = DataSourceSchema.omit({
  id: true,
  createdAt: true,
  updatedAt: true,
  lastTestedAt: true,
});

export const UpdateDataSourceSchema = CreateDataSourceSchema.partial();

// Pipeline Schemas
export const PipelineStatusSchema = z.enum([
  "draft",
  "scheduled",
  "running",
  "paused",
  "failed",
]);

export const DataPipelineSchema = z.object({
  id: z.string().uuid().optional(),
  name: z.string().min(1).max(255),
  description: z.string().optional(),
  sourceId: z.string().uuid(),
  targetTableId: z.string().uuid().optional(),
  status: PipelineStatusSchema,
  transformationRules: z.record(z.any()).optional(),
  schedule: z.string().optional(), // Cron expression
  isActive: z.boolean().default(true),
  createdBy: z.string().uuid(),
  createdAt: z.date().optional(),
  updatedAt: z.date().optional(),
});

export const CreateDataPipelineSchema = DataPipelineSchema.omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const UpdateDataPipelineSchema = CreateDataPipelineSchema.partial();

// Pipeline Run Schemas
export const PipelineRunStatusSchema = z.enum([
  "pending",
  "running",
  "completed",
  "failed",
  "skipped",
]);

export const PipelineRunSchema = z.object({
  id: z.string().uuid().optional(),
  pipelineId: z.string().uuid(),
  status: PipelineRunStatusSchema,
  recordsProcessed: z.number().int().nonnegative().default(0),
  recordsFailed: z.number().int().nonnegative().default(0),
  errorMessage: z.string().optional(),
  startedAt: z.date().optional(),
  completedAt: z.date().optional(),
  duration: z.number().int().optional(),
  executionLog: z.record(z.any()).optional(),
  createdAt: z.date().optional(),
});

export const CreatePipelineRunSchema = PipelineRunSchema.omit({
  id: true,
  createdAt: true,
});

// Dashboard Schemas
export const DashboardSchema = z.object({
  id: z.string().uuid().optional(),
  name: z.string().min(1).max(255),
  description: z.string().optional(),
  layout: z.record(z.any()),
  refreshInterval: z.number().int().positive().default(300),
  isPublic: z.boolean().default(false),
  ownerId: z.string().uuid(),
  sharedWith: z.array(z.string().uuid()).optional(),
  createdAt: z.date().optional(),
  updatedAt: z.date().optional(),
});

export const CreateDashboardSchema = DashboardSchema.omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const UpdateDashboardSchema = CreateDashboardSchema.partial();

// Widget Schemas
export const WidgetTypeSchema = z.enum([
  "chart",
  "table",
  "metric",
  "gauge",
  "heatmap",
  "timeline",
]);

export const DashboardWidgetSchema = z.object({
  id: z.string().uuid().optional(),
  dashboardId: z.string().uuid(),
  name: z.string().min(1).max(255),
  type: WidgetTypeSchema,
  query: z.string().min(1),
  queryConfig: z.record(z.any()).optional(),
  widgetConfig: z.record(z.any()),
  position: z.object({ x: z.number(), y: z.number() }),
  size: z.object({ width: z.number(), height: z.number() }),
  cacheExpiry: z.number().int().nonnegative().default(300),
  createdAt: z.date().optional(),
  updatedAt: z.date().optional(),
});

export const CreateDashboardWidgetSchema = DashboardWidgetSchema.omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const UpdateDashboardWidgetSchema = CreateDashboardWidgetSchema.partial();

// Report Schemas
export const ReportFormatSchema = z.enum(["pdf", "excel", "powerpoint", "html"]);

export const ReportStatusSchema = z.enum([
  "draft",
  "generated",
  "scheduled",
  "archived",
]);

export const ReportSchema = z.object({
  id: z.string().uuid().optional(),
  name: z.string().min(1).max(255),
  description: z.string().optional(),
  dashboardId: z.string().uuid().optional(),
  templateId: z.string().uuid().optional(),
  format: ReportFormatSchema,
  status: ReportStatusSchema,
  generatedUrl: z.string().url().optional(),
  generatedAt: z.date().optional(),
  createdBy: z.string().uuid(),
  createdAt: z.date().optional(),
  updatedAt: z.date().optional(),
});

export const CreateReportSchema = ReportSchema.omit({
  id: true,
  createdAt: true,
  updatedAt: true,
  generatedAt: true,
});

export const UpdateReportSchema = CreateReportSchema.partial();

// Report Schedule Schemas
export const ReportScheduleSchema = z.object({
  id: z.string().uuid().optional(),
  reportId: z.string().uuid(),
  name: z.string().min(1).max(255),
  schedule: z.string().min(1), // Cron expression
  recipients: z.array(z.string().email()),
  isActive: z.boolean().default(true),
  lastExecutedAt: z.date().optional(),
  nextExecutedAt: z.date().optional(),
  executionCount: z.number().int().nonnegative().default(0),
  createdAt: z.date().optional(),
  updatedAt: z.date().optional(),
});

export const CreateReportScheduleSchema = ReportScheduleSchema.omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const UpdateReportScheduleSchema = CreateReportScheduleSchema.partial();

// Data Quality Metrics Schemas
export const MetricTypeSchema = z.enum([
  "null_count",
  "duplicate_count",
  "pattern_violation",
  "range_violation",
  "referential_integrity",
]);

export const QualityStatusSchema = z.enum(["pass", "warning", "fail"]);

export const DataQualityMetricSchema = z.object({
  id: z.string().uuid().optional(),
  tableId: z.string().uuid(),
  metricType: MetricTypeSchema,
  value: z.coerce.number(),
  threshold: z.coerce.number().optional(),
  status: QualityStatusSchema,
  details: z.record(z.any()).optional(),
  checkedAt: z.date(),
  createdAt: z.date().optional(),
});

export const CreateDataQualityMetricSchema = DataQualityMetricSchema.omit({
  id: true,
  createdAt: true,
});

// Transformation Rule Schemas
export const RuleTypeSchema = z.enum([
  "mapping",
  "filter",
  "aggregation",
  "join",
  "split",
  "merge",
]);

export const TransformationRuleSchema = z.object({
  id: z.string().uuid().optional(),
  name: z.string().min(1).max(255),
  description: z.string().optional(),
  ruleType: RuleTypeSchema,
  sourceField: z.string().optional(),
  targetField: z.string().optional(),
  transformation: z.record(z.any()),
  isActive: z.boolean().default(true),
  priority: z.number().int().default(0),
  createdAt: z.date().optional(),
  updatedAt: z.date().optional(),
});

export const CreateTransformationRuleSchema = TransformationRuleSchema.omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const UpdateTransformationRuleSchema = CreateTransformationRuleSchema.partial();

// Audit Log Schemas
export const AuditLogSchema = z.object({
  id: z.string().uuid().optional(),
  action: z.string().min(1).max(100),
  entityType: z.string().min(1).max(100),
  entityId: z.string().uuid(),
  userId: z.string().uuid(),
  changes: z.record(z.any()).optional(),
  metadata: z.record(z.any()).optional(),
  ipAddress: z.string().optional(),
  userAgent: z.string().optional(),
  createdAt: z.date().optional(),
});

export const CreateAuditLogSchema = AuditLogSchema.omit({
  id: true,
  createdAt: true,
});

// Query Execution Schema
export const QueryExecutionSchema = z.object({
  query: z.string().min(1),
  parameters: z.record(z.any()).optional(),
  useCache: z.boolean().default(true),
  cacheTtl: z.number().int().positive().optional(),
});

// Warehouse Table Schema
export const WarehouseTableSchema = z.object({
  id: z.string().uuid().optional(),
  name: z.string().min(1).max(255),
  description: z.string().optional(),
  schema: z.string().default("warehouse"),
  tableDefinition: z.array(
    z.object({
      name: z.string(),
      type: z.string(),
      nullable: z.boolean().default(true),
      primaryKey: z.boolean().default(false),
    })
  ),
  totalRecords: z.number().int().nonnegative().default(0),
  totalSize: z.coerce.number().default(0),
  lastRefreshedAt: z.date().optional(),
  isPublic: z.boolean().default(false),
  createdAt: z.date().optional(),
  updatedAt: z.date().optional(),
});

export const CreateWarehouseTableSchema = WarehouseTableSchema.omit({
  id: true,
  totalRecords: true,
  totalSize: true,
  createdAt: true,
  updatedAt: true,
});

export type DataSource = z.infer<typeof DataSourceSchema>;
export type CreateDataSource = z.infer<typeof CreateDataSourceSchema>;
export type DataPipeline = z.infer<typeof DataPipelineSchema>;
export type CreateDataPipeline = z.infer<typeof CreateDataPipelineSchema>;
export type DashboardWidget = z.infer<typeof DashboardWidgetSchema>;
export type CreateDashboardWidget = z.infer<typeof CreateDashboardWidgetSchema>;
export type Report = z.infer<typeof ReportSchema>;
export type CreateReport = z.infer<typeof CreateReportSchema>;
export type TransformationRule = z.infer<typeof TransformationRuleSchema>;
export type CreateTransformationRule = z.infer<typeof CreateTransformationRuleSchema>;
