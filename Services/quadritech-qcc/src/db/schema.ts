import {
  mysqlTable,
  varchar,
  text,
  timestamp,
  boolean,
  int,
  decimal,
  json,
  uniqueIndex,
  primaryKey,
  index,
  tinyint,
} from "drizzle-orm/mysql-core";

// Tenants table - Customer tenants/organizations
export const tenants = mysqlTable(
  "tenants",
  {
    id: varchar("id", { length: 36 }).primaryKey(),
    name: varchar("name", { length: 255 }).notNull(),
    slug: varchar("slug", { length: 255 }).notNull(),
    description: text("description"),
    logo_url: varchar("logo_url", { length: 512 }),
    website: varchar("website", { length: 512 }),
    
    // Subscription and billing
    subscription_tier: varchar("subscription_tier", { length: 50 }).notNull().default("free"),
    billing_reference: varchar("billing_reference", { length: 255 }),
    contract_id: varchar("contract_id", { length: 255 }),
    
    // Lifecycle
    status: varchar("status", { length: 50 }).notNull().default("active"),
    lifecycle_state: varchar("lifecycle_state", { length: 50 }).notNull().default("trial"),
    
    // Data residency
    data_residency: varchar("data_residency", { length: 50 }).notNull().default("us-east-1"),
    
    // Metadata
    metadata: json("metadata").$type<Record<string, unknown>>(),
    
    // Timestamps
    created_at: timestamp("created_at").notNull().defaultNow(),
    updated_at: timestamp("updated_at").notNull().defaultNow().onUpdateNow(),
    suspended_at: timestamp("suspended_at"),
    offboarded_at: timestamp("offboarded_at"),
  },
  (table) => ({
    slugIdx: uniqueIndex("slug_idx").on(table.slug),
    statusIdx: index("status_idx").on(table.status),
  })
);

// Subscriptions table - Tenant subscriptions
export const subscriptions = mysqlTable(
  "subscriptions",
  {
    id: varchar("id", { length: 36 }).primaryKey(),
    tenant_id: varchar("tenant_id", { length: 36 }).notNull(),
    plan_id: varchar("plan_id", { length: 100 }).notNull(),
    
    // Plan dimensions
    dimensions: json("dimensions").$type<Record<string, number>>().notNull(),
    
    // Billing
    monthly_cost: decimal("monthly_cost", { precision: 10, scale: 2 }).notNull(),
    billing_cycle_start: timestamp("billing_cycle_start").notNull(),
    billing_cycle_end: timestamp("billing_cycle_end").notNull(),
    
    // Status
    status: varchar("status", { length: 50 }).notNull().default("active"),
    
    // Timestamps
    created_at: timestamp("created_at").notNull().defaultNow(),
    updated_at: timestamp("updated_at").notNull().defaultNow().onUpdateNow(),
  },
  (table) => ({
    tenantIdx: index("subscription_tenant_idx").on(table.tenant_id),
  })
);

// Product Registry table
export const products = mysqlTable(
  "products",
  {
    id: varchar("id", { length: 100 }).primaryKey(),
    code: varchar("code", { length: 100 }).notNull(),
    name: varchar("name", { length: 255 }).notNull(),
    short_description: varchar("short_description", { length: 500 }),
    long_description: text("long_description"),
    
    // Metadata
    division: varchar("division", { length: 100 }).notNull(),
    category: varchar("category", { length: 100 }).notNull(),
    version: varchar("version", { length: 50 }).notNull().default("1.0.0"),
    status: varchar("status", { length: 50 }).notNull().default("available"),
    
    // URLs
    public_url: varchar("public_url", { length: 512 }),
    demo_url: varchar("demo_url", { length: 512 }),
    docs_url: varchar("docs_url", { length: 512 }),
    
    // Visuals
    icon_url: varchar("icon_url", { length: 512 }),
    
    // Product ownership
    product_owner_id: varchar("product_owner_id", { length: 36 }),
    
    // APIs and integrations
    health_check_url: varchar("health_check_url", { length: 512 }),
    api_base_url: varchar("api_base_url", { length: 512 }),
    
    // Compliance
    certifications: json("certifications").$type<string[]>(),
    integrations: json("integrations").$type<string[]>(),
    
    // Versioning
    published_version: varchar("published_version", { length: 50 }),
    
    // Metadata
    metadata: json("metadata").$type<Record<string, unknown>>(),
    
    // Timestamps
    created_at: timestamp("created_at").notNull().defaultNow(),
    updated_at: timestamp("updated_at").notNull().defaultNow().onUpdateNow(),
    published_at: timestamp("published_at"),
  },
  (table) => ({
    codeIdx: uniqueIndex("product_code_idx").on(table.code),
    statusIdx: index("product_status_idx").on(table.status),
  })
);

// Product Versions table
export const product_versions = mysqlTable(
  "product_versions",
  {
    id: varchar("id", { length: 36 }).primaryKey(),
    product_id: varchar("product_id", { length: 100 }).notNull(),
    version: varchar("version", { length: 50 }).notNull(),
    
    // Version content
    name: varchar("name", { length: 255 }).notNull(),
    description: text("description"),
    changes: text("changes"),
    
    // Status
    status: varchar("status", { length: 50 }).notNull().default("draft"),
    
    // Publication
    published_by: varchar("published_by", { length: 36 }),
    
    // Metadata
    metadata: json("metadata").$type<Record<string, unknown>>(),
    
    // Timestamps
    created_at: timestamp("created_at").notNull().defaultNow(),
    updated_at: timestamp("updated_at").notNull().defaultNow().onUpdateNow(),
    published_at: timestamp("published_at"),
  },
  (table) => ({
    productIdx: index("product_version_product_idx").on(table.product_id),
  })
);

// Entitlements table - Product entitlements per tenant
export const entitlements = mysqlTable(
  "entitlements",
  {
    id: varchar("id", { length: 36 }).primaryKey(),
    tenant_id: varchar("tenant_id", { length: 36 }).notNull(),
    product_id: varchar("product_id", { length: 100 }).notNull(),
    
    // Entitlement details
    tier: varchar("tier", { length: 50 }).notNull().default("free"),
    status: varchar("status", { length: 50 }).notNull().default("active"),
    
    // Validity
    valid_from: timestamp("valid_from").notNull(),
    valid_until: timestamp("valid_until"),
    
    // Metadata
    metadata: json("metadata").$type<Record<string, unknown>>(),
    
    // Timestamps
    created_at: timestamp("created_at").notNull().defaultNow(),
    updated_at: timestamp("updated_at").notNull().defaultNow().onUpdateNow(),
  },
  (table) => ({
    tenantIdx: index("entitlement_tenant_idx").on(table.tenant_id),
    productIdx: index("entitlement_product_idx").on(table.product_id),
  })
);

// Content table - Website CMS content
export const content = mysqlTable(
  "content",
  {
    id: varchar("id", { length: 36 }).primaryKey(),
    slug: varchar("slug", { length: 255 }).notNull(),
    type: varchar("type", { length: 50 }).notNull(),
    
    // Content
    title: varchar("title", { length: 255 }).notNull(),
    content_data: json("content_data").$type<Record<string, unknown>>().notNull(),
    
    // SEO
    seo_title: varchar("seo_title", { length: 255 }),
    seo_description: varchar("seo_description", { length: 500 }),
    seo_keywords: varchar("seo_keywords", { length: 500 }),
    
    // Status
    status: varchar("status", { length: 50 }).notNull().default("draft"),
    published_version: varchar("published_version", { length: 36 }),
    
    // Workflow
    created_by: varchar("created_by", { length: 36 }).notNull(),
    reviewed_by: varchar("reviewed_by", { length: 36 }),
    published_by: varchar("published_by", { length: 36 }),
    
    // Metadata
    metadata: json("metadata").$type<Record<string, unknown>>(),
    
    // Timestamps
    created_at: timestamp("created_at").notNull().defaultNow(),
    updated_at: timestamp("updated_at").notNull().defaultNow().onUpdateNow(),
    published_at: timestamp("published_at"),
    scheduled_for: timestamp("scheduled_for"),
  },
  (table) => ({
    slugIdx: uniqueIndex("content_slug_idx").on(table.slug),
    typeIdx: index("content_type_idx").on(table.type),
    statusIdx: index("content_status_idx").on(table.status),
  })
);

// Content Versions table
export const content_versions = mysqlTable(
  "content_versions",
  {
    id: varchar("id", { length: 36 }).primaryKey(),
    content_id: varchar("content_id", { length: 36 }).notNull(),
    version_number: int("version_number").notNull(),
    
    // Content
    title: varchar("title", { length: 255 }).notNull(),
    content_data: json("content_data").$type<Record<string, unknown>>().notNull(),
    
    // Editor
    created_by: varchar("created_by", { length: 36 }).notNull(),
    
    // Timestamps
    created_at: timestamp("created_at").notNull().defaultNow(),
  },
  (table) => ({
    contentIdx: index("version_content_idx").on(table.content_id),
  })
);

// Demo Environments table
export const demos = mysqlTable(
  "demos",
  {
    id: varchar("id", { length: 36 }).primaryKey(),
    product_id: varchar("product_id", { length: 100 }).notNull(),
    name: varchar("name", { length: 255 }).notNull(),
    description: text("description"),
    
    // Environment
    environment_id: varchar("environment_id", { length: 255 }).notNull(),
    is_public: boolean("is_public").notNull().default(false),
    
    // Status
    status: varchar("status", { length: 50 }).notNull().default("provisioning"),
    
    // Lifecycle
    expires_at: timestamp("expires_at"),
    can_reset: boolean("can_reset").notNull().default(true),
    last_reset_at: timestamp("last_reset_at"),
    
    // Metadata
    metadata: json("metadata").$type<Record<string, unknown>>(),
    
    // Timestamps
    created_at: timestamp("created_at").notNull().defaultNow(),
    updated_at: timestamp("updated_at").notNull().defaultNow().onUpdateNow(),
    deprovisioned_at: timestamp("deprovisioned_at"),
  },
  (table) => ({
    productIdx: index("demo_product_idx").on(table.product_id),
    statusIdx: index("demo_status_idx").on(table.status),
  })
);

// Demo Accounts table
export const demo_accounts = mysqlTable(
  "demo_accounts",
  {
    id: varchar("id", { length: 36 }).primaryKey(),
    demo_id: varchar("demo_id", { length: 36 }).notNull(),
    
    // Account details (synthetic only)
    email: varchar("email", { length: 255 }).notNull(),
    password_hash: varchar("password_hash", { length: 255 }).notNull(),
    display_name: varchar("display_name", { length: 255 }),
    
    // Access
    access_url: varchar("access_url", { length: 512 }),
    access_token: varchar("access_token", { length: 512 }),
    
    // Status
    status: varchar("status", { length: 50 }).notNull().default("active"),
    expires_at: timestamp("expires_at"),
    
    // Timestamps
    created_at: timestamp("created_at").notNull().defaultNow(),
    updated_at: timestamp("updated_at").notNull().defaultNow().onUpdateNow(),
  },
  (table) => ({
    demoIdx: index("demo_account_demo_idx").on(table.demo_id),
  })
);

// Product Health table
export const product_health = mysqlTable(
  "product_health",
  {
    id: varchar("id", { length: 36 }).primaryKey(),
    product_id: varchar("product_id", { length: 100 }).notNull(),
    
    // Health metrics
    status: varchar("status", { length: 50 }).notNull().default("unknown"),
    response_time_ms: int("response_time_ms"),
    error_rate: decimal("error_rate", { precision: 5, scale: 2 }),
    uptime_percentage: decimal("uptime_percentage", { precision: 5, scale: 2 }),
    
    // Last check
    last_check_at: timestamp("last_check_at"),
    next_check_at: timestamp("next_check_at"),
    
    // Metadata
    metadata: json("metadata").$type<Record<string, unknown>>(),
    
    // Timestamps
    created_at: timestamp("created_at").notNull().defaultNow(),
    updated_at: timestamp("updated_at").notNull().defaultNow().onUpdateNow(),
  },
  (table) => ({
    productIdx: uniqueIndex("health_product_idx").on(table.product_id),
  })
);

// Integrations table
export const integrations = mysqlTable(
  "integrations",
  {
    id: varchar("id", { length: 36 }).primaryKey(),
    name: varchar("name", { length: 100 }).notNull(),
    provider: varchar("provider", { length: 100 }).notNull(),
    
    // Configuration
    config: json("config").$type<Record<string, unknown>>().notNull(),
    
    // Status
    status: varchar("status", { length: 50 }).notNull().default("inactive"),
    health_status: varchar("health_status", { length: 50 }).default("unknown"),
    
    // Last sync
    last_sync_at: timestamp("last_sync_at"),
    last_error: text("last_error"),
    
    // Metadata
    metadata: json("metadata").$type<Record<string, unknown>>(),
    
    // Timestamps
    created_at: timestamp("created_at").notNull().defaultNow(),
    updated_at: timestamp("updated_at").notNull().defaultNow().onUpdateNow(),
  },
  (table) => ({
    providerIdx: index("integration_provider_idx").on(table.provider),
  })
);

// Audit Log table - Immutable audit trail
export const audit_logs = mysqlTable(
  "audit_logs",
  {
    id: varchar("id", { length: 36 }).primaryKey(),
    
    // Actor
    actor_id: varchar("actor_id", { length: 36 }).notNull(),
    actor_email: varchar("actor_email", { length: 255 }).notNull(),
    
    // Action
    action: varchar("action", { length: 100 }).notNull(),
    resource_type: varchar("resource_type", { length: 100 }).notNull(),
    resource_id: varchar("resource_id", { length: 255 }).notNull(),
    
    // Changes
    before_state: json("before_state").$type<Record<string, unknown>>(),
    after_state: json("after_state").$type<Record<string, unknown>>(),
    
    // Context
    reason: text("reason"),
    correlation_id: varchar("correlation_id", { length: 36 }),
    source_ip: varchar("source_ip", { length: 50 }),
    user_agent: text("user_agent"),
    
    // Signature (for integrity)
    signature: varchar("signature", { length: 512 }),
    
    // Timestamps
    created_at: timestamp("created_at").notNull().defaultNow(),
  },
  (table) => ({
    actorIdx: index("audit_actor_idx").on(table.actor_id),
    resourceIdx: index("audit_resource_idx").on(table.resource_id),
    actionIdx: index("audit_action_idx").on(table.action),
  })
);

// Notifications table
export const notifications = mysqlTable(
  "notifications",
  {
    id: varchar("id", { length: 36 }).primaryKey(),
    
    // Recipient
    recipient_id: varchar("recipient_id", { length: 36 }).notNull(),
    recipient_email: varchar("recipient_email", { length: 255 }).notNull(),
    
    // Notification
    type: varchar("type", { length: 50 }).notNull(),
    title: varchar("title", { length: 255 }).notNull(),
    message: text("message").notNull(),
    
    // Channels
    channels: json("channels").$type<string[]>().notNull(),
    
    // Status
    status: varchar("status", { length: 50 }).notNull().default("pending"),
    read_at: timestamp("read_at"),
    
    // Related resource
    related_resource_type: varchar("related_resource_type", { length: 100 }),
    related_resource_id: varchar("related_resource_id", { length: 255 }),
    
    // Timestamps
    created_at: timestamp("created_at").notNull().defaultNow(),
    sent_at: timestamp("sent_at"),
  },
  (table) => ({
    recipientIdx: index("notification_recipient_idx").on(table.recipient_id),
    typeIdx: index("notification_type_idx").on(table.type),
  })
);

// Corporate Settings table
export const settings = mysqlTable(
  "settings",
  {
    id: varchar("id", { length: 36 }).primaryKey(),
    key: varchar("key", { length: 255 }).notNull(),
    value: json("value").$type<unknown>().notNull(),
    
    // Type
    type: varchar("type", { length: 50 }).notNull(),
    
    // Timestamps
    created_at: timestamp("created_at").notNull().defaultNow(),
    updated_at: timestamp("updated_at").notNull().defaultNow().onUpdateNow(),
  },
  (table) => ({
    keyIdx: uniqueIndex("setting_key_idx").on(table.key),
  })
);
