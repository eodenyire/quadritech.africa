import express, { Request, Response, NextFunction } from "express";
import { createHTTPServer } from "@trpc/server/adapters/standalone";
import { getEnv, validateEnv } from "@/env";
import { initializeDb } from "@/db/client";
import { appRouter } from "@/trpc/router";

// Validate environment
validateEnv();

const app = express();
const env = getEnv();

// Middleware
app.use(express.json({ limit: "10mb" }));
app.use(express.urlencoded({ extended: true, limit: "10mb" }));

// Request logging
app.use((req: Request, res: Response, next: NextFunction) => {
  const start = Date.now();
  res.on("finish", () => {
    const duration = Date.now() - start;
    console.log(`${req.method} ${req.path} ${res.statusCode} ${duration}ms`);
  });
  next();
});

// CORS
app.use((req: Request, res: Response, next: NextFunction) => {
  res.header("Access-Control-Allow-Origin", env.CORS_ORIGIN);
  res.header("Access-Control-Allow-Methods", "GET, POST, PUT, DELETE, OPTIONS");
  res.header("Access-Control-Allow-Headers", "Content-Type, Authorization");
  if (req.method === "OPTIONS") {
    res.sendStatus(200);
  } else {
    next();
  }
});

// Error handling middleware
app.use((err: any, req: Request, res: Response, next: NextFunction) => {
  console.error("Error:", err);

  if (err.name === "ZodError") {
    return res.status(400).json({
      error: "Validation error",
      details: err.errors,
    });
  }

  res.status(err.status || 500).json({
    error: err.message || "Internal server error",
  });
});

// Health check endpoint
app.get("/health", (req: Request, res: Response) => {
  res.json({
    status: "ok",
    service: "quadritech-endpoints",
    version: env.SERVICE_VERSION,
    timestamp: new Date().toISOString(),
  });
});

// Ready check endpoint
app.get("/ready", (req: Request, res: Response) => {
  res.json({
    ready: true,
    service: "quadritech-endpoints",
  });
});

// OpenAPI/Swagger documentation
app.get("/api-docs", (req: Request, res: Response) => {
  res.json({
    openapi: "3.0.0",
    info: {
      title: "Quadritech Endpoint & Device Management Service",
      version: "1.0.0",
      description:
        "Mobile Device Management (MDM), telemetry, compliance, and remote management API",
      contact: {
        name: "Quadritech",
        url: "https://quadritech.io",
      },
    },
    servers: [
      {
        url: `http://${env.HOSTNAME}:${env.PORT}`,
        description: "Development server",
      },
    ],
    tags: [
      { name: "devices", description: "Device management" },
      { name: "groups", description: "Device group management" },
      { name: "telemetry", description: "Device telemetry and metrics" },
      { name: "health", description: "Device health monitoring" },
      { name: "software", description: "Software deployment" },
      { name: "compliance", description: "Compliance policies and enforcement" },
      { name: "remote", description: "Remote actions execution" },
      { name: "audit", description: "Audit logging" },
      { name: "incidents", description: "Incident and alert management" },
    ],
    paths: {
      "/health": {
        get: {
          summary: "Health check",
          tags: ["health"],
          responses: {
            "200": {
              description: "Service is healthy",
            },
          },
        },
      },
      "/ready": {
        get: {
          summary: "Readiness check",
          tags: ["health"],
          responses: {
            "200": {
              description: "Service is ready",
            },
          },
        },
      },
      "/trpc/*": {
        post: {
          summary: "tRPC endpoint",
          description:
            "All tRPC procedures are accessible via POST to /trpc/[procedure-name]",
          tags: ["tRPC"],
        },
        get: {
          summary: "tRPC query endpoint",
          description:
            "tRPC queries are accessible via GET to /trpc/[procedure-name]?input=[input]",
          tags: ["tRPC"],
        },
      },
    },
    components: {
      schemas: {
        Device: {
          type: "object",
          properties: {
            id: { type: "string" },
            deviceName: { type: "string" },
            deviceType: {
              type: "string",
              enum: [
                "workstation",
                "laptop",
                "server",
                "mobile",
                "iot",
                "other",
              ],
            },
            osType: {
              type: "string",
              enum: ["windows", "macos", "linux", "ios", "android", "other"],
            },
            status: {
              type: "string",
              enum: ["active", "inactive", "offline", "quarantined", "decommissioned"],
            },
            lastHeartbeat: { type: "string", format: "date-time" },
          },
        },
        Telemetry: {
          type: "object",
          properties: {
            deviceId: { type: "string" },
            cpuUsage: { type: "number", minimum: 0, maximum: 100 },
            memoryUsage: { type: "number", minimum: 0, maximum: 100 },
            diskUsage: { type: "number", minimum: 0, maximum: 100 },
            temperature: { type: "number" },
            uptime: { type: "number" },
          },
        },
        Policy: {
          type: "object",
          properties: {
            id: { type: "string" },
            name: { type: "string" },
            policyType: {
              type: "string",
              enum: ["security", "configuration", "software", "licensing", "audit"],
            },
            enabled: { type: "boolean" },
            rules: { type: "array", items: { type: "object" } },
          },
        },
      },
    },
    x-endpoints: {
      devices: {
        "devices.list": "List all devices with filtering",
        "devices.get": "Get device by ID",
        "devices.register": "Register a new device",
        "devices.update": "Update device information",
        "devices.heartbeat": "Device heartbeat (status + telemetry)",
        "devices.decommission": "Decommission a device",
      },
      groups: {
        "groups.list": "List all device groups",
        "groups.get": "Get group by ID",
        "groups.create": "Create a new device group",
        "groups.update": "Update group information",
        "groups.addDevices": "Add devices to group",
        "groups.getMembers": "Get group members",
      },
      telemetry: {
        "telemetry.track": "Track device telemetry",
        "telemetry.query": "Query telemetry data with time range",
        "telemetry.getLatest": "Get latest telemetry for device",
      },
      health: {
        "health.check": "Check device health status",
        "health.monitor": "Get complete health monitoring data",
        "health.updateHealth": "Update health status",
      },
      software: {
        "software.deploy": "Create software deployment",
        "software.trackDeployment": "Track deployment progress",
        "software.updateDeploymentStatus": "Update deployment status",
        "software.listDeployments": "List deployments with filtering",
      },
      compliance: {
        "compliance.createPolicy": "Create compliance policy",
        "compliance.updatePolicy": "Update compliance policy",
        "compliance.listPolicies": "List compliance policies",
        "compliance.checkCompliance": "Check device compliance",
        "compliance.enforcePolicy": "Enforce policy on device",
      },
      remote: {
        "remote.execute": "Execute remote action on device",
        "remote.list": "List remote actions with filtering",
        "remote.get": "Get remote action by ID",
        "remote.update": "Update remote action status",
      },
      audit: {
        "audit.queryLogs": "Query audit logs",
        "audit.getLog": "Get audit log entry",
      },
      incidents: {
        "incidents.list": "List incidents/alerts",
        "incidents.create": "Create incident",
        "incidents.update": "Update incident",
        "incidents.get": "Get incident by ID",
      },
    },
  });
});

// Detailed API documentation
app.get("/api/docs", (req: Request, res: Response) => {
  res.json({
    service: "Quadritech Endpoint & Device Management Service",
    version: "1.0.0",
    port: env.PORT,
    description: "Complete MDM, telemetry, compliance, and remote management platform",
    capabilities: {
      deviceManagement: {
        description: "Register, track, and manage endpoints",
        endpoints: [
          "devices.list - List all devices",
          "devices.register - Register new device",
          "devices.update - Update device",
          "devices.heartbeat - Send heartbeat",
          "devices.decommission - Decommission device",
        ],
      },
      groupManagement: {
        description: "Organize devices into groups",
        endpoints: [
          "groups.create - Create group",
          "groups.addDevices - Add devices to group",
          "groups.getMembers - Get group members",
        ],
      },
      telemetry: {
        description: "Stream and analyze device metrics",
        endpoints: [
          "telemetry.track - Track metrics",
          "telemetry.query - Query historical data",
          "telemetry.getLatest - Get latest metrics",
        ],
      },
      health: {
        description: "Monitor device health and performance",
        endpoints: [
          "health.check - Check health status",
          "health.monitor - Get health details",
        ],
      },
      softwareManagement: {
        description: "Deploy and track software",
        endpoints: [
          "software.deploy - Create deployment",
          "software.trackDeployment - Track progress",
        ],
      },
      complianceEnforcement: {
        description: "Define and enforce compliance policies",
        endpoints: [
          "compliance.createPolicy - Create policy",
          "compliance.checkCompliance - Check compliance",
          "compliance.enforcePolicy - Enforce policy",
        ],
      },
      remoteManagement: {
        description: "Execute remote commands and actions",
        endpoints: [
          "remote.execute - Execute action",
          "remote.list - List actions",
        ],
      },
      auditingAndLogging: {
        description: "Comprehensive audit trail",
        endpoints: [
          "audit.queryLogs - Query logs",
        ],
      },
    },
    database: {
      tables: 14,
      description:
        "devices, device_groups, device_group_members, device_telemetry, device_health, software_packages, device_software_inventory, software_deployments, deployment_tracking, compliance_policies, compliance_status, remote_actions, audit_log, incidents",
    },
    configuration: {
      port: env.PORT,
      hostname: env.HOSTNAME,
      deviceHeartbeatInterval: `${env.DEVICE_HEARTBEAT_INTERVAL}ms`,
      deviceHeartbeatTimeout: `${env.DEVICE_HEARTBEAT_TIMEOUT}ms`,
      telemetryBatchSize: env.TELEMETRY_BATCH_SIZE,
      telemetryBatchTimeout: `${env.TELEMETRY_BATCH_TIMEOUT}ms`,
    },
  });
});

// Start server
async function start() {
  try {
    // Initialize database
    await initializeDb();
    console.log("✓ Database connected");

    // Create tRPC HTTP server
    const { listen } = createHTTPServer({
      router: appRouter,
      createContext: () => ({}),
    });

    app.listen(env.PORT, env.HOSTNAME, () => {
      console.log(`✓ Endpoint service running on http://${env.HOSTNAME}:${env.PORT}`);
      console.log(`✓ Health check: http://${env.HOSTNAME}:${env.PORT}/health`);
      console.log(`✓ API docs: http://${env.HOSTNAME}:${env.PORT}/api-docs`);
      console.log(`✓ tRPC endpoint: http://${env.HOSTNAME}:${env.PORT}/trpc`);
      console.log(`✓ Service version: ${env.SERVICE_VERSION}`);
    });
  } catch (error) {
    console.error("Failed to start server:", error);
    process.exit(1);
  }
}

start();

export default app;
