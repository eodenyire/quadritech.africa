import {
  mysqlTable,
  varchar,
  int,
  text,
  timestamp,
  boolean,
  json,
  decimal,
  enum as mysqlEnum,
  bigint,
  index,
  primaryKey,
} from "drizzle-orm/mysql-core";
import { relations } from "drizzle-orm";

// 1. Devices table - Core device registry
export const devices = mysqlTable(
  "devices",
  {
    id: varchar("id", { length: 36 }).primaryKey(),
    deviceName: varchar("device_name", { length: 255 }).notNull(),
    deviceType: mysqlEnum("device_type", [
      "workstation",
      "laptop",
      "server",
      "mobile",
      "iot",
      "other",
    ]).notNull(),
    osType: mysqlEnum("os_type", [
      "windows",
      "macos",
      "linux",
      "ios",
      "android",
      "other",
    ]).notNull(),
    osVersion: varchar("os_version", { length: 100 }),
    manufacturer: varchar("manufacturer", { length: 255 }),
    model: varchar("model", { length: 255 }),
    serialNumber: varchar("serial_number", { length: 255 }).unique(),
    macAddress: varchar("mac_address", { length: 17 }),
    ipAddress: varchar("ip_address", { length: 45 }),
    hostname: varchar("hostname", { length: 255 }),
    agentVersion: varchar("agent_version", { length: 50 }),
    status: mysqlEnum("status", [
      "active",
      "inactive",
      "offline",
      "quarantined",
      "decommissioned",
    ]).notNull().default("inactive"),
    lastHeartbeat: timestamp("last_heartbeat"),
    registeredAt: timestamp("registered_at").defaultNow(),
    lastModifiedAt: timestamp("last_modified_at").defaultNow().onUpdateNow(),
    tags: json("tags").$type<string[]>(),
    metadata: json("metadata").$type<Record<string, any>>(),
  },
  (table) => ({
    statusIdx: index("devices_status_idx").on(table.status),
    typeIdx: index("devices_type_idx").on(table.deviceType),
    lastHeartbeatIdx: index("devices_heartbeat_idx").on(table.lastHeartbeat),
  })
);

// 2. Device Groups table - Organizational grouping
export const deviceGroups = mysqlTable(
  "device_groups",
  {
    id: varchar("id", { length: 36 }).primaryKey(),
    name: varchar("name", { length: 255 }).notNull(),
    description: text("description"),
    parentGroupId: varchar("parent_group_id", { length: 36 }),
    organizationId: varchar("organization_id", { length: 36 }),
    createdAt: timestamp("created_at").defaultNow(),
    updatedAt: timestamp("updated_at").defaultNow().onUpdateNow(),
  },
  (table) => ({
    parentGroupIdx: index("groups_parent_idx").on(table.parentGroupId),
    orgIdx: index("groups_org_idx").on(table.organizationId),
  })
);

// 3. Device Group Membership
export const deviceGroupMembers = mysqlTable(
  "device_group_members",
  {
    groupId: varchar("group_id", { length: 36 }).notNull(),
    deviceId: varchar("device_id", { length: 36 }).notNull(),
    addedAt: timestamp("added_at").defaultNow(),
  },
  (table) => ({
    pk: primaryKey({ columns: [table.groupId, table.deviceId] }),
    groupIdx: index("members_group_idx").on(table.groupId),
    deviceIdx: index("members_device_idx").on(table.deviceId),
  })
);

// 4. Device Telemetry table - Real-time device metrics
export const deviceTelemetry = mysqlTable(
  "device_telemetry",
  {
    id: varchar("id", { length: 36 }).primaryKey(),
    deviceId: varchar("device_id", { length: 36 }).notNull(),
    cpuUsage: decimal("cpu_usage", { precision: 5, scale: 2 }),
    memoryUsage: decimal("memory_usage", { precision: 5, scale: 2 }),
    diskUsage: decimal("disk_usage", { precision: 5, scale: 2 }),
    networkIn: bigint("network_in"),
    networkOut: bigint("network_out"),
    temperatureCelsius: decimal("temperature_celsius", { precision: 5, scale: 2 }),
    uptime: bigint("uptime"), // milliseconds
    activeProcesses: int("active_processes"),
    openConnections: int("open_connections"),
    customMetrics: json("custom_metrics").$type<Record<string, any>>(),
    collectedAt: timestamp("collected_at").defaultNow(),
    createdAt: timestamp("created_at").defaultNow(),
  },
  (table) => ({
    deviceIdIdx: index("telemetry_device_idx").on(table.deviceId),
    collectedIdx: index("telemetry_collected_idx").on(table.collectedAt),
  })
);

// 5. Device Health table - Aggregated health status
export const deviceHealth = mysqlTable(
  "device_health",
  {
    id: varchar("id", { length: 36 }).primaryKey(),
    deviceId: varchar("device_id", { length: 36 }).notNull().unique(),
    healthScore: decimal("health_score", { precision: 5, scale: 2 }),
    cpuHealthStatus: mysqlEnum("cpu_health_status", [
      "healthy",
      "warning",
      "critical",
    ]).default("healthy"),
    memoryHealthStatus: mysqlEnum("memory_health_status", [
      "healthy",
      "warning",
      "critical",
    ]).default("healthy"),
    diskHealthStatus: mysqlEnum("disk_health_status", [
      "healthy",
      "warning",
      "critical",
    ]).default("healthy"),
    networkHealthStatus: mysqlEnum("network_health_status", [
      "healthy",
      "warning",
      "critical",
    ]).default("healthy"),
    lastAssessment: timestamp("last_assessment"),
    issues: json("issues").$type<string[]>(),
    recommendations: json("recommendations").$type<string[]>(),
    updatedAt: timestamp("updated_at").defaultNow().onUpdateNow(),
  },
  (table) => ({
    deviceIdIdx: index("health_device_idx").on(table.deviceId),
  })
);

// 6. Software Packages table - Installed software tracking
export const softwarePackages = mysqlTable(
  "software_packages",
  {
    id: varchar("id", { length: 36 }).primaryKey(),
    name: varchar("name", { length: 255 }).notNull(),
    vendor: varchar("vendor", { length: 255 }),
    version: varchar("version", { length: 100 }).notNull(),
    installPath: varchar("install_path", { length: 500 }),
    size: bigint("size"), // bytes
    installDate: timestamp("install_date"),
    lastUpdated: timestamp("last_updated"),
    licenseStatus: mysqlEnum("license_status", [
      "licensed",
      "unlicensed",
      "expired",
      "unknown",
    ]).default("unknown"),
    licenseExpiration: timestamp("license_expiration"),
    createdAt: timestamp("created_at").defaultNow(),
  },
  (table) => ({
    nameIdx: index("software_name_idx").on(table.name),
    vendorIdx: index("software_vendor_idx").on(table.vendor),
  })
);

// 7. Device Software Inventory
export const deviceSoftwareInventory = mysqlTable(
  "device_software_inventory",
  {
    id: varchar("id", { length: 36 }).primaryKey(),
    deviceId: varchar("device_id", { length: 36 }).notNull(),
    packageId: varchar("package_id", { length: 36 }).notNull(),
    installedVersion: varchar("installed_version", { length: 100 }).notNull(),
    installDate: timestamp("install_date"),
    lastDetected: timestamp("last_detected").defaultNow(),
  },
  (table) => ({
    pk: primaryKey({ columns: [table.deviceId, table.packageId] }),
    deviceIdx: index("inventory_device_idx").on(table.deviceId),
    packageIdx: index("inventory_package_idx").on(table.packageId),
  })
);

// 8. Software Deployments table
export const softwareDeployments = mysqlTable(
  "software_deployments",
  {
    id: varchar("id", { length: 36 }).primaryKey(),
    name: varchar("name", { length: 255 }).notNull(),
    packageId: varchar("package_id", { length: 36 }).notNull(),
    targetGroupId: varchar("target_group_id", { length: 36 }).notNull(),
    deploymentType: mysqlEnum("deployment_type", [
      "immediate",
      "scheduled",
      "staged",
    ]).notNull(),
    scheduleTime: timestamp("schedule_time"),
    priority: mysqlEnum("priority", ["low", "normal", "high", "critical"]).default("normal"),
    status: mysqlEnum("deployment_status", [
      "draft",
      "pending",
      "in_progress",
      "completed",
      "failed",
      "cancelled",
    ]).notNull().default("draft"),
    totalDevices: int("total_devices").default(0),
    successCount: int("success_count").default(0),
    failureCount: int("failure_count").default(0),
    pendingCount: int("pending_count").default(0),
    createdBy: varchar("created_by", { length: 36 }),
    createdAt: timestamp("created_at").defaultNow(),
    startedAt: timestamp("started_at"),
    completedAt: timestamp("completed_at"),
    metadata: json("metadata").$type<Record<string, any>>(),
  },
  (table) => ({
    statusIdx: index("deployment_status_idx").on(table.status),
    groupIdx: index("deployment_group_idx").on(table.targetGroupId),
    createdIdx: index("deployment_created_idx").on(table.createdAt),
  })
);

// 9. Deployment Tracking
export const deploymentTracking = mysqlTable(
  "deployment_tracking",
  {
    id: varchar("id", { length: 36 }).primaryKey(),
    deploymentId: varchar("deployment_id", { length: 36 }).notNull(),
    deviceId: varchar("device_id", { length: 36 }).notNull(),
    status: mysqlEnum("tracking_status", [
      "pending",
      "in_progress",
      "completed",
      "failed",
      "skipped",
    ]).notNull().default("pending"),
    errorMessage: text("error_message"),
    startedAt: timestamp("started_at"),
    completedAt: timestamp("completed_at"),
    attempts: int("attempts").default(0),
    maxAttempts: int("max_attempts").default(3),
  },
  (table) => ({
    pk: primaryKey({ columns: [table.deploymentId, table.deviceId] }),
    deploymentIdx: index("tracking_deployment_idx").on(table.deploymentId),
    deviceIdx: index("tracking_device_idx").on(table.deviceId),
    statusIdx: index("tracking_status_idx").on(table.status),
  })
);

// 10. Compliance Policies table
export const compliancePolicies = mysqlTable(
  "compliance_policies",
  {
    id: varchar("id", { length: 36 }).primaryKey(),
    name: varchar("name", { length: 255 }).notNull(),
    description: text("description"),
    policyType: mysqlEnum("policy_type", [
      "security",
      "configuration",
      "software",
      "licensing",
      "audit",
    ]).notNull(),
    frameworkId: varchar("framework_id", { length: 36 }),
    targetGroupIds: json("target_group_ids").$type<string[]>(),
    enabled: boolean("enabled").default(true),
    enforceMode: mysqlEnum("enforce_mode", ["audit", "enforce", "disabled"]).default("audit"),
    rules: json("rules").$type<Record<string, any>[]>().notNull(),
    remediationEnabled: boolean("remediation_enabled").default(false),
    remediationAction: text("remediation_action"),
    createdBy: varchar("created_by", { length: 36 }),
    createdAt: timestamp("created_at").defaultNow(),
    updatedAt: timestamp("updated_at").defaultNow().onUpdateNow(),
  },
  (table) => ({
    typeIdx: index("policy_type_idx").on(table.policyType),
    enabledIdx: index("policy_enabled_idx").on(table.enabled),
  })
);

// 11. Compliance Status table - Per-device compliance tracking
export const complianceStatus = mysqlTable(
  "compliance_status",
  {
    id: varchar("id", { length: 36 }).primaryKey(),
    deviceId: varchar("device_id", { length: 36 }).notNull(),
    policyId: varchar("policy_id", { length: 36 }).notNull(),
    status: mysqlEnum("compliance_status", [
      "compliant",
      "non_compliant",
      "unknown",
      "pending",
    ]).notNull(),
    failedRules: json("failed_rules").$type<string[]>(),
    lastChecked: timestamp("last_checked"),
    nextCheck: timestamp("next_check"),
    remediationApplied: boolean("remediation_applied").default(false),
    remediationDate: timestamp("remediation_date"),
    evidence: json("evidence").$type<Record<string, any>>(),
    updatedAt: timestamp("updated_at").defaultNow().onUpdateNow(),
  },
  (table) => ({
    pk: primaryKey({ columns: [table.deviceId, table.policyId] }),
    deviceIdx: index("status_device_idx").on(table.deviceId),
    policyIdx: index("status_policy_idx").on(table.policyId),
    statusIdx: index("status_compliance_idx").on(table.status),
  })
);

// 12. Remote Actions table
export const remoteActions = mysqlTable(
  "remote_actions",
  {
    id: varchar("id", { length: 36 }).primaryKey(),
    deviceId: varchar("device_id", { length: 36 }).notNull(),
    actionType: mysqlEnum("action_type", [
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
    ]).notNull(),
    command: text("command"),
    priority: mysqlEnum("action_priority", ["low", "normal", "high", "urgent"]).default("normal"),
    status: mysqlEnum("action_status", [
      "pending",
      "queued",
      "in_progress",
      "completed",
      "failed",
      "cancelled",
      "timeout",
    ]).notNull().default("pending"),
    result: json("result").$type<Record<string, any>>(),
    errorDetails: text("error_details"),
    createdBy: varchar("created_by", { length: 36 }),
    createdAt: timestamp("created_at").defaultNow(),
    executedAt: timestamp("executed_at"),
    completedAt: timestamp("completed_at"),
    timeout: int("timeout").default(300000), // milliseconds
  },
  (table) => ({
    deviceIdx: index("actions_device_idx").on(table.deviceId),
    statusIdx: index("actions_status_idx").on(table.status),
    createdIdx: index("actions_created_idx").on(table.createdAt),
  })
);

// 13. Audit Log table - Comprehensive activity tracking
export const auditLog = mysqlTable(
  "audit_log",
  {
    id: varchar("id", { length: 36 }).primaryKey(),
    userId: varchar("user_id", { length: 36 }),
    organizationId: varchar("organization_id", { length: 36 }),
    resourceType: mysqlEnum("resource_type", [
      "device",
      "group",
      "policy",
      "deployment",
      "action",
      "user",
    ]).notNull(),
    resourceId: varchar("resource_id", { length: 36 }).notNull(),
    action: mysqlEnum("audit_action", [
      "create",
      "read",
      "update",
      "delete",
      "deploy",
      "execute",
      "enforce",
      "approve",
      "reject",
    ]).notNull(),
    timestamp: timestamp("timestamp").defaultNow(),
    ipAddress: varchar("ip_address", { length: 45 }),
    userAgent: text("user_agent"),
    changes: json("changes").$type<Record<string, any>>(),
    result: mysqlEnum("audit_result", ["success", "failure", "partial"]).default("success"),
    resultDetails: text("result_details"),
    metadata: json("metadata").$type<Record<string, any>>(),
  },
  (table) => ({
    userIdx: index("audit_user_idx").on(table.userId),
    resourceIdx: index("audit_resource_idx").on(table.resourceType, table.resourceId),
    timestampIdx: index("audit_timestamp_idx").on(table.timestamp),
  })
);

// 14. Incidents & Alerts table
export const incidents = mysqlTable(
  "incidents",
  {
    id: varchar("id", { length: 36 }).primaryKey(),
    deviceId: varchar("device_id", { length: 36 }),
    policyId: varchar("policy_id", { length: 36 }),
    severity: mysqlEnum("severity", [
      "info",
      "warning",
      "error",
      "critical",
    ]).notNull(),
    type: mysqlEnum("incident_type", [
      "compliance_violation",
      "health_degradation",
      "security_alert",
      "deployment_failure",
      "agent_offline",
    ]).notNull(),
    title: varchar("title", { length: 500 }).notNull(),
    description: text("description"),
    status: mysqlEnum("incident_status", [
      "open",
      "investigating",
      "in_remediation",
      "resolved",
      "closed",
    ]).notNull().default("open"),
    createdAt: timestamp("created_at").defaultNow(),
    updatedAt: timestamp("updated_at").defaultNow().onUpdateNow(),
    resolvedAt: timestamp("resolved_at"),
    assignedTo: varchar("assigned_to", { length: 36 }),
  },
  (table) => ({
    deviceIdx: index("incidents_device_idx").on(table.deviceId),
    severityIdx: index("incidents_severity_idx").on(table.severity),
    statusIdx: index("incidents_status_idx").on(table.status),
    createdIdx: index("incidents_created_idx").on(table.createdAt),
  })
);

// Relations
export const devicesRelations = relations(devices, ({ many, one }) => ({
  telemetry: many(deviceTelemetry),
  health: one(deviceHealth, {
    fields: [devices.id],
    references: [deviceHealth.deviceId],
  }),
  groups: many(deviceGroupMembers),
  deployments: many(deploymentTracking),
  compliance: many(complianceStatus),
  remoteActions: many(remoteActions),
  incidents: many(incidents),
}));

export const deviceGroupsRelations = relations(deviceGroups, ({ many }) => ({
  members: many(deviceGroupMembers),
  policies: many(compliancePolicies),
}));

export const deviceGroupMembersRelations = relations(
  deviceGroupMembers,
  ({ one }) => ({
    group: one(deviceGroups, {
      fields: [deviceGroupMembers.groupId],
      references: [deviceGroups.id],
    }),
    device: one(devices, {
      fields: [deviceGroupMembers.deviceId],
      references: [devices.id],
    }),
  })
);

export const softwareDeploymentsRelations = relations(
  softwareDeployments,
  ({ many }) => ({
    tracking: many(deploymentTracking),
  })
);

export const deploymentTrackingRelations = relations(
  deploymentTracking,
  ({ one }) => ({
    deployment: one(softwareDeployments, {
      fields: [deploymentTracking.deploymentId],
      references: [softwareDeployments.id],
    }),
    device: one(devices, {
      fields: [deploymentTracking.deviceId],
      references: [devices.id],
    }),
  })
);

export const complianceStatusRelations = relations(
  complianceStatus,
  ({ one }) => ({
    device: one(devices, {
      fields: [complianceStatus.deviceId],
      references: [devices.id],
    }),
    policy: one(compliancePolicies, {
      fields: [complianceStatus.policyId],
      references: [compliancePolicies.id],
    }),
  })
);
