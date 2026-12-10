import { z } from "zod";

// Device Schemas
export const deviceTypeEnum = z.enum([
  "workstation",
  "laptop",
  "server",
  "mobile",
  "iot",
  "other",
]);

export const osTypeEnum = z.enum([
  "windows",
  "macos",
  "linux",
  "ios",
  "android",
  "other",
]);

export const deviceStatusEnum = z.enum([
  "active",
  "inactive",
  "offline",
  "quarantined",
  "decommissioned",
]);

export const registerDeviceSchema = z.object({
  deviceName: z.string().min(1).max(255),
  deviceType: deviceTypeEnum,
  osType: osTypeEnum,
  osVersion: z.string().max(100).optional(),
  manufacturer: z.string().max(255).optional(),
  model: z.string().max(255).optional(),
  serialNumber: z.string().max(255).optional(),
  macAddress: z.string().max(17).optional(),
  ipAddress: z.string().ip().optional(),
  hostname: z.string().max(255).optional(),
  agentVersion: z.string().max(50).optional(),
  tags: z.array(z.string()).optional(),
  metadata: z.record(z.any()).optional(),
});

export const updateDeviceSchema = z.object({
  deviceName: z.string().min(1).max(255).optional(),
  osVersion: z.string().max(100).optional(),
  ipAddress: z.string().ip().optional(),
  hostname: z.string().max(255).optional(),
  agentVersion: z.string().max(50).optional(),
  status: deviceStatusEnum.optional(),
  tags: z.array(z.string()).optional(),
  metadata: z.record(z.any()).optional(),
});

export const deviceHeartbeatSchema = z.object({
  deviceId: z.string(),
  status: deviceStatusEnum,
  cpuUsage: z.number().min(0).max(100).optional(),
  memoryUsage: z.number().min(0).max(100).optional(),
  diskUsage: z.number().min(0).max(100).optional(),
  uptime: z.number().optional(),
});

// Device Group Schemas
export const createDeviceGroupSchema = z.object({
  name: z.string().min(1).max(255),
  description: z.string().optional(),
  parentGroupId: z.string().optional(),
  organizationId: z.string().optional(),
});

export const updateDeviceGroupSchema = z.object({
  name: z.string().min(1).max(255).optional(),
  description: z.string().optional(),
  parentGroupId: z.string().optional(),
});

export const addDeviceToGroupSchema = z.object({
  deviceIds: z.array(z.string()).min(1),
});

// Telemetry Schemas
export const telemetryDataSchema = z.object({
  deviceId: z.string(),
  cpuUsage: z.number().min(0).max(100).optional(),
  memoryUsage: z.number().min(0).max(100).optional(),
  diskUsage: z.number().min(0).max(100).optional(),
  networkIn: z.number().nonnegative().optional(),
  networkOut: z.number().nonnegative().optional(),
  temperatureCelsius: z.number().optional(),
  uptime: z.number().nonnegative().optional(),
  activeProcesses: z.number().nonnegative().optional(),
  openConnections: z.number().nonnegative().optional(),
  customMetrics: z.record(z.any()).optional(),
});

export const queryTelemetrySchema = z.object({
  deviceId: z.string(),
  startTime: z.string().datetime().optional(),
  endTime: z.string().datetime().optional(),
  limit: z.number().int().min(1).max(1000).default(100),
  offset: z.number().int().nonnegative().default(0),
});

// Health Schemas
export const healthStatusEnum = z.enum(["healthy", "warning", "critical"]);

export const checkHealthSchema = z.object({
  deviceId: z.string(),
});

export const updateHealthSchema = z.object({
  healthScore: z.number().min(0).max(100).optional(),
  cpuHealthStatus: healthStatusEnum.optional(),
  memoryHealthStatus: healthStatusEnum.optional(),
  diskHealthStatus: healthStatusEnum.optional(),
  networkHealthStatus: healthStatusEnum.optional(),
  issues: z.array(z.string()).optional(),
  recommendations: z.array(z.string()).optional(),
});

// Software Schemas
export const licenseStatusEnum = z.enum([
  "licensed",
  "unlicensed",
  "expired",
  "unknown",
]);

export const createSoftwarePackageSchema = z.object({
  name: z.string().min(1).max(255),
  vendor: z.string().max(255).optional(),
  version: z.string().min(1).max(100),
  installPath: z.string().max(500).optional(),
  size: z.number().nonnegative().optional(),
  installDate: z.string().datetime().optional(),
  licenseStatus: licenseStatusEnum.optional(),
  licenseExpiration: z.string().datetime().optional(),
});

export const deploymentTypeEnum = z.enum(["immediate", "scheduled", "staged"]);
export const deploymentStatusEnum = z.enum([
  "draft",
  "pending",
  "in_progress",
  "completed",
  "failed",
  "cancelled",
]);
export const priorityEnum = z.enum(["low", "normal", "high", "critical"]);

export const createDeploymentSchema = z.object({
  name: z.string().min(1).max(255),
  packageId: z.string(),
  targetGroupId: z.string(),
  deploymentType: deploymentTypeEnum,
  scheduleTime: z.string().datetime().optional(),
  priority: priorityEnum.optional(),
});

export const updateDeploymentSchema = z.object({
  status: deploymentStatusEnum.optional(),
  priority: priorityEnum.optional(),
});

// Compliance Schemas
export const policyTypeEnum = z.enum([
  "security",
  "configuration",
  "software",
  "licensing",
  "audit",
]);
export const enforceModeEnum = z.enum(["audit", "enforce", "disabled"]);
export const complianceStatusEnum = z.enum([
  "compliant",
  "non_compliant",
  "unknown",
  "pending",
]);

export const createCompliancePolicySchema = z.object({
  name: z.string().min(1).max(255),
  description: z.string().optional(),
  policyType: policyTypeEnum,
  frameworkId: z.string().optional(),
  targetGroupIds: z.array(z.string()).optional(),
  enforceMode: enforceModeEnum.default("audit"),
  rules: z.array(z.record(z.any())).min(1),
  remediationEnabled: z.boolean().optional(),
  remediationAction: z.string().optional(),
});

export const updateCompliancePolicySchema = z.object({
  name: z.string().min(1).max(255).optional(),
  description: z.string().optional(),
  enabled: z.boolean().optional(),
  enforceMode: enforceModeEnum.optional(),
  rules: z.array(z.record(z.any())).optional(),
  remediationEnabled: z.boolean().optional(),
  remediationAction: z.string().optional(),
});

export const checkComplianceSchema = z.object({
  deviceId: z.string(),
  policyId: z.string().optional(),
});

// Remote Action Schemas
export const actionTypeEnum = z.enum([
  "reboot",
  "shutdown",
  "sleep",
  "wake",
  "lock_screen",
  "run_command",
  "run_script",
  "collect_logs",
  "scan",
  "update",
  "other",
]);
export const actionStatusEnum = z.enum([
  "pending",
  "queued",
  "in_progress",
  "completed",
  "failed",
  "cancelled",
  "timeout",
]);
export const actionPriorityEnum = z.enum(["low", "normal", "high", "urgent"]);

export const executeRemoteActionSchema = z.object({
  deviceId: z.string(),
  actionType: actionTypeEnum,
  command: z.string().optional(),
  priority: actionPriorityEnum.optional(),
  timeout: z.number().positive().optional(),
});

export const updateRemoteActionSchema = z.object({
  status: actionStatusEnum.optional(),
  result: z.record(z.any()).optional(),
  errorDetails: z.string().optional(),
});

// Audit Log Schemas
export const resourceTypeEnum = z.enum([
  "device",
  "group",
  "policy",
  "deployment",
  "action",
  "user",
]);
export const auditActionEnum = z.enum([
  "create",
  "read",
  "update",
  "delete",
  "deploy",
  "execute",
  "enforce",
  "approve",
  "reject",
]);
export const auditResultEnum = z.enum(["success", "failure", "partial"]);

export const queryAuditLogSchema = z.object({
  userId: z.string().optional(),
  resourceType: resourceTypeEnum.optional(),
  resourceId: z.string().optional(),
  action: auditActionEnum.optional(),
  startTime: z.string().datetime().optional(),
  endTime: z.string().datetime().optional(),
  limit: z.number().int().min(1).max(1000).default(100),
  offset: z.number().int().nonnegative().default(0),
});

// Incident Schemas
export const severityEnum = z.enum(["info", "warning", "error", "critical"]);
export const incidentTypeEnum = z.enum([
  "compliance_violation",
  "health_degradation",
  "security_alert",
  "deployment_failure",
  "agent_offline",
]);
export const incidentStatusEnum = z.enum([
  "open",
  "investigating",
  "in_remediation",
  "resolved",
  "closed",
]);

export const createIncidentSchema = z.object({
  deviceId: z.string().optional(),
  policyId: z.string().optional(),
  severity: severityEnum,
  type: incidentTypeEnum,
  title: z.string().min(1).max(500),
  description: z.string().optional(),
});

export const updateIncidentSchema = z.object({
  status: incidentStatusEnum.optional(),
  assignedTo: z.string().optional(),
});

// Pagination Schema
export const paginationSchema = z.object({
  limit: z.number().int().min(1).max(1000).default(50),
  offset: z.number().int().nonnegative().default(0),
});

// List Query Schemas
export const listDevicesSchema = paginationSchema.extend({
  status: deviceStatusEnum.optional(),
  deviceType: deviceTypeEnum.optional(),
  groupId: z.string().optional(),
});

export const listDeploymentsSchema = paginationSchema.extend({
  status: deploymentStatusEnum.optional(),
  priority: priorityEnum.optional(),
});

export const listCompliancePoliciesSchema = paginationSchema.extend({
  policyType: policyTypeEnum.optional(),
  enabled: z.boolean().optional(),
});

export const listRemoteActionsSchema = paginationSchema.extend({
  status: actionStatusEnum.optional(),
  deviceId: z.string().optional(),
});

export const listIncidentsSchema = paginationSchema.extend({
  severity: severityEnum.optional(),
  status: incidentStatusEnum.optional(),
  deviceId: z.string().optional(),
});
