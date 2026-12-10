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
 * Security Policies — Organization security policies
 */
export const securityPolicies = mysqlTable(
  "sec_policies",
  {
    id: int("id").autoincrement().primaryKey(),
    workspaceId: int("workspaceId").notNull(),
    name: varchar("name", { length: 255 }).notNull(),
    description: text("description"),
    policyType: varchar("policyType", { length: 100 }).notNull(), // e.g., "password", "mfa", "data_access"
    rules: json("rules").$type<Record<string, unknown>>().notNull(),
    enforcementLevel: mysqlEnum("enforcementLevel", ["required", "recommended", "optional"]).default("recommended").notNull(),
    createdBy: int("createdBy").notNull(),
    createdAt: timestamp("createdAt").defaultNow().notNull(),
    updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
  },
  (table) => ({
    workspaceIdx: index("sec_policies_workspace_idx").on(table.workspaceId),
    typeIdx: index("sec_policies_type_idx").on(table.policyType),
  })
);

export type SecurityPolicy = typeof securityPolicies.$inferSelect;
export type InsertSecurityPolicy = typeof securityPolicies.$inferInsert;

/**
 * Compliance Frameworks — Standards mapping (SOC2, HIPAA, GDPR, etc.)
 */
export const complianceFrameworks = mysqlTable(
  "sec_compliance_frameworks",
  {
    id: int("id").autoincrement().primaryKey(),
    name: varchar("name", { length: 255 }).notNull().unique(),
    standardName: varchar("standardName", { length: 255 }).notNull(), // e.g., "SOC 2", "HIPAA", "GDPR"
    description: text("description"),
    requirements: json("requirements").$type<string[]>().notNull(),
    createdBy: int("createdBy").notNull(),
    createdAt: timestamp("createdAt").defaultNow().notNull(),
  },
  (table) => ({
    standardIdx: index("sec_compliance_frameworks_standard_idx").on(table.standardName),
  })
);

export type ComplianceFramework = typeof complianceFrameworks.$inferSelect;
export type InsertComplianceFramework = typeof complianceFrameworks.$inferInsert;

/**
 * Framework Mappings — Policy to requirement mappings
 */
export const frameworkMappings = mysqlTable(
  "sec_framework_mappings",
  {
    id: int("id").autoincrement().primaryKey(),
    frameworkId: int("frameworkId").notNull().references(() => complianceFrameworks.id),
    policyId: int("policyId").notNull().references(() => securityPolicies.id),
    requirementId: varchar("requirementId", { length: 255 }).notNull(),
    evidenceType: varchar("evidenceType", { length: 100 }).notNull(),
  },
  (table) => ({
    frameworkPolicyIdx: index("sec_framework_mappings_framework_policy_idx").on(
      table.frameworkId,
      table.policyId
    ),
  })
);

export type FrameworkMapping = typeof frameworkMappings.$inferSelect;
export type InsertFrameworkMapping = typeof frameworkMappings.$inferInsert;

/**
 * Vulnerabilities — Security vulnerabilities
 */
export const vulnerabilities = mysqlTable(
  "sec_vulnerabilities",
  {
    id: int("id").autoincrement().primaryKey(),
    workspaceId: int("workspaceId").notNull(),
    title: varchar("title", { length: 500 }).notNull(),
    severity: mysqlEnum("severity", ["critical", "high", "medium", "low"]).notNull(),
    cveId: varchar("cveId", { length: 50 }),
    description: text("description"),
    affectedComponent: varchar("affectedComponent", { length: 255 }).notNull(),
    discoveredBy: int("discoveredBy").notNull(),
    status: mysqlEnum("status", ["open", "in_progress", "remediated", "accepted"]).default("open").notNull(),
    remediationPlan: text("remediationPlan"),
    createdAt: timestamp("createdAt").defaultNow().notNull(),
    updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
  },
  (table) => ({
    workspaceIdx: index("sec_vulnerabilities_workspace_idx").on(table.workspaceId),
    severityIdx: index("sec_vulnerabilities_severity_idx").on(table.severity),
    statusIdx: index("sec_vulnerabilities_status_idx").on(table.status),
  })
);

export type Vulnerability = typeof vulnerabilities.$inferSelect;
export type InsertVulnerability = typeof vulnerabilities.$inferInsert;

/**
 * Vulnerability Tracking — Status change history
 */
export const vulnerabilityTracking = mysqlTable(
  "sec_vulnerability_tracking",
  {
    id: int("id").autoincrement().primaryKey(),
    vulnerabilityId: int("vulnerabilityId").notNull().references(() => vulnerabilities.id),
    statusChange: varchar("statusChange", { length: 100 }).notNull(),
    changedBy: int("changedBy").notNull(),
    timestamp: timestamp("timestamp").defaultNow().notNull(),
  },
  (table) => ({
    vulnerabilityIdx: index("sec_vulnerability_tracking_vulnerability_idx").on(table.vulnerabilityId),
  })
);

export type VulnerabilityTracking = typeof vulnerabilityTracking.$inferSelect;
export type InsertVulnerabilityTracking = typeof vulnerabilityTracking.$inferInsert;

/**
 * Risk Assessments — Risk analysis and mitigation
 */
export const riskAssessments = mysqlTable(
  "sec_risk_assessments",
  {
    id: int("id").autoincrement().primaryKey(),
    workspaceId: int("workspaceId").notNull(),
    title: varchar("title", { length: 500 }).notNull(),
    riskLevel: mysqlEnum("riskLevel", ["critical", "high", "medium", "low"]).notNull(),
    probability: int("probability").notNull(), // 1-10
    impact: int("impact").notNull(), // 1-10
    mitigationSteps: json("mitigationSteps").$type<string[]>().notNull(),
    ownerId: int("ownerId").notNull(),
    createdAt: timestamp("createdAt").defaultNow().notNull(),
    updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
  },
  (table) => ({
    workspaceIdx: index("sec_risk_assessments_workspace_idx").on(table.workspaceId),
    riskLevelIdx: index("sec_risk_assessments_risk_level_idx").on(table.riskLevel),
  })
);

export type RiskAssessment = typeof riskAssessments.$inferSelect;
export type InsertRiskAssessment = typeof riskAssessments.$inferInsert;

/**
 * Policy Violations — Detected policy violations
 */
export const policyViolations = mysqlTable(
  "sec_policy_violations",
  {
    id: int("id").autoincrement().primaryKey(),
    workspaceId: int("workspaceId").notNull(),
    policyId: int("policyId").notNull().references(() => securityPolicies.id),
    violatingEntity: varchar("violatingEntity", { length: 255 }).notNull(),
    violationType: varchar("violationType", { length: 100 }).notNull(),
    severity: mysqlEnum("severity", ["critical", "high", "medium", "low"]).notNull(),
    detectedAt: timestamp("detectedAt").defaultNow().notNull(),
    remediationStatus: mysqlEnum("remediationStatus", ["open", "in_progress", "resolved"]).default("open").notNull(),
  },
  (table) => ({
    workspaceIdx: index("sec_policy_violations_workspace_idx").on(table.workspaceId),
    policyIdx: index("sec_policy_violations_policy_idx").on(table.policyId),
    severityIdx: index("sec_policy_violations_severity_idx").on(table.severity),
  })
);

export type PolicyViolation = typeof policyViolations.$inferSelect;
export type InsertPolicyViolation = typeof policyViolations.$inferInsert;

/**
 * Access Reviews — Periodic access reviews
 */
export const accessReviews = mysqlTable(
  "sec_access_reviews",
  {
    id: int("id").autoincrement().primaryKey(),
    workspaceId: int("workspaceId").notNull(),
    reviewerId: int("reviewerId").notNull(),
    reviewType: varchar("reviewType", { length: 100 }).notNull(), // e.g., "quarterly", "ad_hoc"
    scope: varchar("scope", { length: 255 }).notNull(), // e.g., "admin_access", "data_access"
    findings: json("findings").$type<Record<string, unknown>>(),
    recommendedActions: json("recommendedActions").$type<string[]>(),
    completedAt: timestamp("completedAt"),
    createdAt: timestamp("createdAt").defaultNow().notNull(),
  },
  (table) => ({
    workspaceIdx: index("sec_access_reviews_workspace_idx").on(table.workspaceId),
    reviewerIdx: index("sec_access_reviews_reviewer_idx").on(table.reviewerId),
  })
);

export type AccessReview = typeof accessReviews.$inferSelect;
export type InsertAccessReview = typeof accessReviews.$inferInsert;

/**
 * Security Logs — Security events log
 */
export const securityLogs = mysqlTable(
  "sec_security_logs",
  {
    id: bigint("id", { mode: "bigint" }).autoincrement().primaryKey(),
    workspaceId: int("workspaceId").notNull(),
    eventType: varchar("eventType", { length: 100 }).notNull(),
    actorId: int("actorId"),
    resourceId: varchar("resourceId", { length: 255 }),
    action: varchar("action", { length: 100 }).notNull(),
    details: json("details").$type<Record<string, unknown>>(),
    timestamp: timestamp("timestamp").defaultNow().notNull(),
  },
  (table) => ({
    workspaceIdx: index("sec_security_logs_workspace_idx").on(table.workspaceId),
    eventTypeIdx: index("sec_security_logs_event_type_idx").on(table.eventType),
    timestampIdx: index("sec_security_logs_timestamp_idx").on(table.timestamp),
  })
);

export type SecurityLog = typeof securityLogs.$inferSelect;
export type InsertSecurityLog = typeof securityLogs.$inferInsert;

/**
 * Encryption Keys — Key management
 */
export const encryptionKeys = mysqlTable(
  "sec_encryption_keys",
  {
    id: int("id").autoincrement().primaryKey(),
    workspaceId: int("workspaceId").notNull(),
    keyName: varchar("keyName", { length: 255 }).notNull(),
    keyType: varchar("keyType", { length: 100 }).notNull(), // e.g., "AES-256", "RSA-2048"
    rotationSchedule: varchar("rotationSchedule", { length: 100 }).notNull(), // e.g., "quarterly", "annually"
    lastRotated: timestamp("lastRotated"),
    nextRotation: timestamp("nextRotation"),
    status: mysqlEnum("status", ["active", "retired", "compromised"]).default("active").notNull(),
    createdAt: timestamp("createdAt").defaultNow().notNull(),
  },
  (table) => ({
    workspaceIdx: index("sec_encryption_keys_workspace_idx").on(table.workspaceId),
    statusIdx: index("sec_encryption_keys_status_idx").on(table.status),
  })
);

export type EncryptionKey = typeof encryptionKeys.$inferSelect;
export type InsertEncryptionKey = typeof encryptionKeys.$inferInsert;

/**
 * Audit Control Mappings — Security controls to audit requirements
 */
export const auditControlMappings = mysqlTable(
  "sec_audit_control_mappings",
  {
    id: int("id").autoincrement().primaryKey(),
    workspaceId: int("workspaceId").notNull(),
    securityPolicyId: int("securityPolicyId").notNull(),
    auditRequirementId: varchar("auditRequirementId", { length: 255 }).notNull(),
    controlDescription: text("controlDescription"),
    testProcedure: text("testProcedure"),
    createdAt: timestamp("createdAt").defaultNow().notNull(),
  },
  (table) => ({
    workspaceIdx: index("sec_audit_control_mappings_workspace_idx").on(table.workspaceId),
  })
);

export type AuditControlMapping = typeof auditControlMappings.$inferSelect;
export type InsertAuditControlMapping = typeof auditControlMappings.$inferInsert;

/**
 * Security Audit Log — Compliance audit trail
 */
export const securityAuditLog = mysqlTable(
  "sec_audit_log",
  {
    id: bigint("id", { mode: "bigint" }).autoincrement().primaryKey(),
    workspaceId: int("workspaceId").notNull(),
    actorId: int("actorId").notNull(),
    action: varchar("action", { length: 100 }).notNull(),
    resourceType: varchar("resourceType", { length: 100 }).notNull(),
    resourceId: varchar("resourceId", { length: 255 }),
    changes: json("changes").$type<Record<string, { before: unknown; after: unknown }>>(),
    timestamp: timestamp("timestamp").defaultNow().notNull(),
  },
  (table) => ({
    workspaceIdx: index("sec_audit_log_workspace_idx").on(table.workspaceId),
    actorIdx: index("sec_audit_log_actor_idx").on(table.actorId),
    actionIdx: index("sec_audit_log_action_idx").on(table.action),
    timestampIdx: index("sec_audit_log_timestamp_idx").on(table.timestamp),
  })
);

export type SecurityAuditLog = typeof securityAuditLog.$inferSelect;
export type InsertSecurityAuditLog = typeof securityAuditLog.$inferInsert;
