import { initTRPC } from "@trpc/server";
import { z } from "zod";
import { getDb } from "@/db/client";
import { nanoid } from "nanoid";
import { getEnv } from "@/env";
import {
  devices,
  deviceGroups,
  deviceGroupMembers,
  deviceTelemetry,
  deviceHealth,
  softwareDeployments,
  deploymentTracking,
  compliancePolicies,
  complianceStatus,
  remoteActions,
  auditLog,
  incidents,
  deviceSoftwareInventory,
} from "@/db/schema";
import { desc, eq, and, gte, lte, inArray, like } from "drizzle-orm";
import * as schemas from "@/schemas/index";

const t = initTRPC.create();

export const router = t.router;
export const publicProcedure = t.procedure;

// Middleware for audit logging
function createAuditLog(
  resourceType: string,
  resourceId: string,
  action: string,
  userId?: string,
  changes?: Record<string, any>,
  result: "success" | "failure" | "partial" = "success"
) {
  const db = getDb();
  return db.insert(auditLog).values({
    id: nanoid(),
    userId,
    resourceType: resourceType as any,
    resourceId,
    action: action as any,
    changes,
    result,
    metadata: {
      timestamp: new Date().toISOString(),
    },
  });
}

export const appRouter = router({
  // ========== DEVICE ENDPOINTS ==========
  devices: router({
    list: publicProcedure
      .input(schemas.listDevicesSchema)
      .query(async ({ input }) => {
        const db = getDb();
        const whereConditions = [];

        if (input.status) {
          whereConditions.push(eq(devices.status, input.status));
        }
        if (input.deviceType) {
          whereConditions.push(eq(devices.deviceType, input.deviceType));
        }

        const query = whereConditions.length
          ? db
              .select()
              .from(devices)
              .where(and(...whereConditions))
              .limit(input.limit)
              .offset(input.offset)
          : db
              .select()
              .from(devices)
              .limit(input.limit)
              .offset(input.offset);

        const result = await query;
        return {
          devices: result,
          total: result.length,
          limit: input.limit,
          offset: input.offset,
        };
      }),

    get: publicProcedure
      .input(z.object({ deviceId: z.string() }))
      .query(async ({ input }) => {
        const db = getDb();
        const device = await db
          .select()
          .from(devices)
          .where(eq(devices.id, input.deviceId))
          .limit(1);
        return device[0] || null;
      }),

    register: publicProcedure
      .input(schemas.registerDeviceSchema)
      .mutation(async ({ input }) => {
        const db = getDb();
        const deviceId = nanoid();

        await db.insert(devices).values({
          id: deviceId,
          ...input,
          status: "inactive",
        });

        await createAuditLog(
          "device",
          deviceId,
          "create",
          undefined,
          input,
          "success"
        );

        return {
          id: deviceId,
          message: "Device registered successfully",
        };
      }),

    update: publicProcedure
      .input(
        z.object({
          deviceId: z.string(),
          data: schemas.updateDeviceSchema,
        })
      )
      .mutation(async ({ input }) => {
        const db = getDb();

        await db
          .update(devices)
          .set(input.data)
          .where(eq(devices.id, input.deviceId));

        await createAuditLog(
          "device",
          input.deviceId,
          "update",
          undefined,
          input.data,
          "success"
        );

        return {
          message: "Device updated successfully",
        };
      }),

    heartbeat: publicProcedure
      .input(schemas.deviceHeartbeatSchema)
      .mutation(async ({ input }) => {
        const db = getDb();

        // Update device status
        await db
          .update(devices)
          .set({
            status: input.status,
            lastHeartbeat: new Date(),
          })
          .where(eq(devices.id, input.deviceId));

        // Record telemetry if available
        if (input.cpuUsage !== undefined) {
          const telemetryId = nanoid();
          await db.insert(deviceTelemetry).values({
            id: telemetryId,
            deviceId: input.deviceId,
            cpuUsage: input.cpuUsage.toString() as any,
            memoryUsage: input.memoryUsage?.toString() as any,
            diskUsage: input.diskUsage?.toString() as any,
            uptime: input.uptime,
          });
        }

        return { success: true };
      }),

    decommission: publicProcedure
      .input(z.object({ deviceId: z.string() }))
      .mutation(async ({ input }) => {
        const db = getDb();

        await db
          .update(devices)
          .set({ status: "decommissioned" })
          .where(eq(devices.id, input.deviceId));

        await createAuditLog(
          "device",
          input.deviceId,
          "delete",
          undefined,
          { status: "decommissioned" },
          "success"
        );

        return { message: "Device decommissioned" };
      }),
  }),

  // ========== DEVICE GROUP ENDPOINTS ==========
  groups: router({
    list: publicProcedure
      .input(schemas.paginationSchema)
      .query(async ({ input }) => {
        const db = getDb();
        const groups = await db
          .select()
          .from(deviceGroups)
          .limit(input.limit)
          .offset(input.offset);

        return {
          groups,
          total: groups.length,
          limit: input.limit,
          offset: input.offset,
        };
      }),

    get: publicProcedure
      .input(z.object({ groupId: z.string() }))
      .query(async ({ input }) => {
        const db = getDb();
        const group = await db
          .select()
          .from(deviceGroups)
          .where(eq(deviceGroups.id, input.groupId))
          .limit(1);
        return group[0] || null;
      }),

    create: publicProcedure
      .input(schemas.createDeviceGroupSchema)
      .mutation(async ({ input }) => {
        const db = getDb();
        const groupId = nanoid();

        await db.insert(deviceGroups).values({
          id: groupId,
          ...input,
        });

        await createAuditLog("group", groupId, "create", undefined, input);

        return { id: groupId, message: "Group created successfully" };
      }),

    update: publicProcedure
      .input(
        z.object({
          groupId: z.string(),
          data: schemas.updateDeviceGroupSchema,
        })
      )
      .mutation(async ({ input }) => {
        const db = getDb();

        await db
          .update(deviceGroups)
          .set(input.data)
          .where(eq(deviceGroups.id, input.groupId));

        await createAuditLog("group", input.groupId, "update", undefined, input.data);

        return { message: "Group updated successfully" };
      }),

    addDevices: publicProcedure
      .input(
        z.object({
          groupId: z.string(),
          deviceIds: z.array(z.string()),
        })
      )
      .mutation(async ({ input }) => {
        const db = getDb();

        const memberValues = input.deviceIds.map((deviceId) => ({
          groupId: input.groupId,
          deviceId,
        }));

        await db.insert(deviceGroupMembers).values(memberValues);

        return {
          message: `${input.deviceIds.length} devices added to group`,
        };
      }),

    getMembers: publicProcedure
      .input(
        z.object({
          groupId: z.string(),
          limit: z.number().default(100),
          offset: z.number().default(0),
        })
      )
      .query(async ({ input }) => {
        const db = getDb();

        const members = await db
          .select()
          .from(deviceGroupMembers)
          .where(eq(deviceGroupMembers.groupId, input.groupId))
          .limit(input.limit)
          .offset(input.offset);

        return { members, total: members.length };
      }),
  }),

  // ========== TELEMETRY ENDPOINTS ==========
  telemetry: router({
    track: publicProcedure
      .input(schemas.telemetryDataSchema)
      .mutation(async ({ input }) => {
        const db = getDb();
        const telemetryId = nanoid();

        await db.insert(deviceTelemetry).values({
          id: telemetryId,
          ...input,
          cpuUsage: input.cpuUsage?.toString() as any,
          memoryUsage: input.memoryUsage?.toString() as any,
          diskUsage: input.diskUsage?.toString() as any,
          temperatureCelsius: input.temperatureCelsius?.toString() as any,
        });

        return { id: telemetryId, success: true };
      }),

    query: publicProcedure
      .input(schemas.queryTelemetrySchema)
      .query(async ({ input }) => {
        const db = getDb();

        const whereConditions = [eq(deviceTelemetry.deviceId, input.deviceId)];

        if (input.startTime) {
          whereConditions.push(
            gte(deviceTelemetry.collectedAt, new Date(input.startTime))
          );
        }
        if (input.endTime) {
          whereConditions.push(
            lte(deviceTelemetry.collectedAt, new Date(input.endTime))
          );
        }

        const telemetry = await db
          .select()
          .from(deviceTelemetry)
          .where(and(...whereConditions))
          .orderBy(desc(deviceTelemetry.collectedAt))
          .limit(input.limit)
          .offset(input.offset);

        return { telemetry, total: telemetry.length };
      }),

    getLatest: publicProcedure
      .input(z.object({ deviceId: z.string() }))
      .query(async ({ input }) => {
        const db = getDb();

        const telemetry = await db
          .select()
          .from(deviceTelemetry)
          .where(eq(deviceTelemetry.deviceId, input.deviceId))
          .orderBy(desc(deviceTelemetry.collectedAt))
          .limit(1);

        return telemetry[0] || null;
      }),
  }),

  // ========== HEALTH ENDPOINTS ==========
  health: router({
    check: publicProcedure
      .input(schemas.checkHealthSchema)
      .query(async ({ input }) => {
        const db = getDb();

        const health = await db
          .select()
          .from(deviceHealth)
          .where(eq(deviceHealth.deviceId, input.deviceId))
          .limit(1);

        return health[0] || null;
      }),

    monitor: publicProcedure
      .input(z.object({ deviceId: z.string() }))
      .query(async ({ input }) => {
        const db = getDb();

        const device = await db
          .select()
          .from(devices)
          .where(eq(devices.id, input.deviceId))
          .limit(1);

        const health = await db
          .select()
          .from(deviceHealth)
          .where(eq(deviceHealth.deviceId, input.deviceId))
          .limit(1);

        const latestTelemetry = await db
          .select()
          .from(deviceTelemetry)
          .where(eq(deviceTelemetry.deviceId, input.deviceId))
          .orderBy(desc(deviceTelemetry.collectedAt))
          .limit(1);

        return {
          device: device[0],
          health: health[0],
          latestTelemetry: latestTelemetry[0],
        };
      }),

    updateHealth: publicProcedure
      .input(
        z.object({
          deviceId: z.string(),
          data: schemas.updateHealthSchema,
        })
      )
      .mutation(async ({ input }) => {
        const db = getDb();

        const existingHealth = await db
          .select()
          .from(deviceHealth)
          .where(eq(deviceHealth.deviceId, input.deviceId))
          .limit(1);

        if (existingHealth.length) {
          await db
            .update(deviceHealth)
            .set(input.data)
            .where(eq(deviceHealth.deviceId, input.deviceId));
        } else {
          await db.insert(deviceHealth).values({
            id: nanoid(),
            deviceId: input.deviceId,
            ...input.data,
          });
        }

        return { message: "Health updated successfully" };
      }),
  }),

  // ========== SOFTWARE DEPLOYMENT ENDPOINTS ==========
  software: router({
    deploy: publicProcedure
      .input(schemas.createDeploymentSchema)
      .mutation(async ({ input }) => {
        const db = getDb();
        const deploymentId = nanoid();

        await db.insert(softwareDeployments).values({
          id: deploymentId,
          ...input,
          status: "pending",
        });

        await createAuditLog("deployment", deploymentId, "deploy", undefined, input);

        return { id: deploymentId, message: "Deployment created" };
      }),

    trackDeployment: publicProcedure
      .input(
        z.object({
          deploymentId: z.string(),
          limit: z.number().default(100),
          offset: z.number().default(0),
        })
      )
      .query(async ({ input }) => {
        const db = getDb();

        const tracking = await db
          .select()
          .from(deploymentTracking)
          .where(eq(deploymentTracking.deploymentId, input.deploymentId))
          .limit(input.limit)
          .offset(input.offset);

        return { tracking, total: tracking.length };
      }),

    updateDeploymentStatus: publicProcedure
      .input(
        z.object({
          deploymentId: z.string(),
          data: schemas.updateDeploymentSchema,
        })
      )
      .mutation(async ({ input }) => {
        const db = getDb();

        await db
          .update(softwareDeployments)
          .set(input.data)
          .where(eq(softwareDeployments.id, input.deploymentId));

        await createAuditLog(
          "deployment",
          input.deploymentId,
          "update",
          undefined,
          input.data
        );

        return { message: "Deployment updated" };
      }),

    listDeployments: publicProcedure
      .input(schemas.listDeploymentsSchema)
      .query(async ({ input }) => {
        const db = getDb();

        const whereConditions = [];
        if (input.status) {
          whereConditions.push(eq(softwareDeployments.status, input.status));
        }
        if (input.priority) {
          whereConditions.push(eq(softwareDeployments.priority, input.priority));
        }

        const deployments = await (whereConditions.length
          ? db
              .select()
              .from(softwareDeployments)
              .where(and(...whereConditions))
              .limit(input.limit)
              .offset(input.offset)
          : db
              .select()
              .from(softwareDeployments)
              .limit(input.limit)
              .offset(input.offset));

        return {
          deployments,
          total: deployments.length,
          limit: input.limit,
          offset: input.offset,
        };
      }),
  }),

  // ========== COMPLIANCE ENDPOINTS ==========
  compliance: router({
    createPolicy: publicProcedure
      .input(schemas.createCompliancePolicySchema)
      .mutation(async ({ input }) => {
        const db = getDb();
        const policyId = nanoid();

        await db.insert(compliancePolicies).values({
          id: policyId,
          ...input,
        });

        await createAuditLog("policy", policyId, "create", undefined, input);

        return { id: policyId, message: "Policy created successfully" };
      }),

    updatePolicy: publicProcedure
      .input(
        z.object({
          policyId: z.string(),
          data: schemas.updateCompliancePolicySchema,
        })
      )
      .mutation(async ({ input }) => {
        const db = getDb();

        await db
          .update(compliancePolicies)
          .set(input.data)
          .where(eq(compliancePolicies.id, input.policyId));

        await createAuditLog(
          "policy",
          input.policyId,
          "update",
          undefined,
          input.data
        );

        return { message: "Policy updated successfully" };
      }),

    listPolicies: publicProcedure
      .input(schemas.listCompliancePoliciesSchema)
      .query(async ({ input }) => {
        const db = getDb();

        const whereConditions = [];
        if (input.policyType) {
          whereConditions.push(eq(compliancePolicies.policyType, input.policyType));
        }
        if (input.enabled !== undefined) {
          whereConditions.push(eq(compliancePolicies.enabled, input.enabled));
        }

        const policies = await (whereConditions.length
          ? db
              .select()
              .from(compliancePolicies)
              .where(and(...whereConditions))
              .limit(input.limit)
              .offset(input.offset)
          : db
              .select()
              .from(compliancePolicies)
              .limit(input.limit)
              .offset(input.offset));

        return {
          policies,
          total: policies.length,
          limit: input.limit,
          offset: input.offset,
        };
      }),

    checkCompliance: publicProcedure
      .input(schemas.checkComplianceSchema)
      .query(async ({ input }) => {
        const db = getDb();

        const whereConditions = [eq(complianceStatus.deviceId, input.deviceId)];
        if (input.policyId) {
          whereConditions.push(eq(complianceStatus.policyId, input.policyId));
        }

        const statuses = await db
          .select()
          .from(complianceStatus)
          .where(and(...whereConditions));

        return { statuses, total: statuses.length };
      }),

    enforcePolicy: publicProcedure
      .input(
        z.object({
          deviceId: z.string(),
          policyId: z.string(),
        })
      )
      .mutation(async ({ input }) => {
        const db = getDb();

        const statusId = nanoid();
        await db.insert(complianceStatus).values({
          id: statusId,
          deviceId: input.deviceId,
          policyId: input.policyId,
          status: "pending",
        });

        await createAuditLog(
          "policy",
          input.policyId,
          "enforce",
          undefined,
          { deviceId: input.deviceId }
        );

        return { id: statusId, message: "Policy enforcement initiated" };
      }),
  }),

  // ========== REMOTE ACTION ENDPOINTS ==========
  remote: router({
    execute: publicProcedure
      .input(schemas.executeRemoteActionSchema)
      .mutation(async ({ input }) => {
        const db = getDb();
        const actionId = nanoid();

        await db.insert(remoteActions).values({
          id: actionId,
          ...input,
          status: "pending",
        });

        await createAuditLog("action", actionId, "execute", undefined, input);

        return { id: actionId, message: "Remote action queued" };
      }),

    list: publicProcedure
      .input(schemas.listRemoteActionsSchema)
      .query(async ({ input }) => {
        const db = getDb();

        const whereConditions = [];
        if (input.status) {
          whereConditions.push(eq(remoteActions.status, input.status));
        }
        if (input.deviceId) {
          whereConditions.push(eq(remoteActions.deviceId, input.deviceId));
        }

        const actions = await (whereConditions.length
          ? db
              .select()
              .from(remoteActions)
              .where(and(...whereConditions))
              .limit(input.limit)
              .offset(input.offset)
          : db
              .select()
              .from(remoteActions)
              .limit(input.limit)
              .offset(input.offset));

        return {
          actions,
          total: actions.length,
          limit: input.limit,
          offset: input.offset,
        };
      }),

    get: publicProcedure
      .input(z.object({ actionId: z.string() }))
      .query(async ({ input }) => {
        const db = getDb();

        const action = await db
          .select()
          .from(remoteActions)
          .where(eq(remoteActions.id, input.actionId))
          .limit(1);

        return action[0] || null;
      }),

    update: publicProcedure
      .input(
        z.object({
          actionId: z.string(),
          data: schemas.updateRemoteActionSchema,
        })
      )
      .mutation(async ({ input }) => {
        const db = getDb();

        await db
          .update(remoteActions)
          .set(input.data)
          .where(eq(remoteActions.id, input.actionId));

        await createAuditLog("action", input.actionId, "update", undefined, input.data);

        return { message: "Action updated" };
      }),
  }),

  // ========== AUDIT LOG ENDPOINTS ==========
  audit: router({
    queryLogs: publicProcedure
      .input(schemas.queryAuditLogSchema)
      .query(async ({ input }) => {
        const db = getDb();

        const whereConditions = [];
        if (input.userId) {
          whereConditions.push(eq(auditLog.userId, input.userId));
        }
        if (input.resourceType) {
          whereConditions.push(eq(auditLog.resourceType, input.resourceType));
        }
        if (input.resourceId) {
          whereConditions.push(eq(auditLog.resourceId, input.resourceId));
        }
        if (input.action) {
          whereConditions.push(eq(auditLog.action, input.action));
        }
        if (input.startTime) {
          whereConditions.push(
            gte(auditLog.timestamp, new Date(input.startTime))
          );
        }
        if (input.endTime) {
          whereConditions.push(
            lte(auditLog.timestamp, new Date(input.endTime))
          );
        }

        const logs = await (whereConditions.length
          ? db
              .select()
              .from(auditLog)
              .where(and(...whereConditions))
              .orderBy(desc(auditLog.timestamp))
              .limit(input.limit)
              .offset(input.offset)
          : db
              .select()
              .from(auditLog)
              .orderBy(desc(auditLog.timestamp))
              .limit(input.limit)
              .offset(input.offset));

        return {
          logs,
          total: logs.length,
          limit: input.limit,
          offset: input.offset,
        };
      }),

    getLog: publicProcedure
      .input(z.object({ logId: z.string() }))
      .query(async ({ input }) => {
        const db = getDb();

        const log = await db
          .select()
          .from(auditLog)
          .where(eq(auditLog.id, input.logId))
          .limit(1);

        return log[0] || null;
      }),
  }),

  // ========== INCIDENT ENDPOINTS ==========
  incidents: router({
    list: publicProcedure
      .input(schemas.listIncidentsSchema)
      .query(async ({ input }) => {
        const db = getDb();

        const whereConditions = [];
        if (input.severity) {
          whereConditions.push(eq(incidents.severity, input.severity));
        }
        if (input.status) {
          whereConditions.push(eq(incidents.status, input.status));
        }
        if (input.deviceId) {
          whereConditions.push(eq(incidents.deviceId, input.deviceId));
        }

        const records = await (whereConditions.length
          ? db
              .select()
              .from(incidents)
              .where(and(...whereConditions))
              .orderBy(desc(incidents.createdAt))
              .limit(input.limit)
              .offset(input.offset)
          : db
              .select()
              .from(incidents)
              .orderBy(desc(incidents.createdAt))
              .limit(input.limit)
              .offset(input.offset));

        return {
          incidents: records,
          total: records.length,
          limit: input.limit,
          offset: input.offset,
        };
      }),

    create: publicProcedure
      .input(schemas.createIncidentSchema)
      .mutation(async ({ input }) => {
        const db = getDb();
        const incidentId = nanoid();

        await db.insert(incidents).values({
          id: incidentId,
          ...input,
          status: "open",
        });

        await createAuditLog("incident", incidentId, "create", undefined, input);

        return { id: incidentId, message: "Incident created" };
      }),

    update: publicProcedure
      .input(
        z.object({
          incidentId: z.string(),
          data: schemas.updateIncidentSchema,
        })
      )
      .mutation(async ({ input }) => {
        const db = getDb();

        await db
          .update(incidents)
          .set(input.data)
          .where(eq(incidents.id, input.incidentId));

        await createAuditLog(
          "incident",
          input.incidentId,
          "update",
          undefined,
          input.data
        );

        return { message: "Incident updated" };
      }),

    get: publicProcedure
      .input(z.object({ incidentId: z.string() }))
      .query(async ({ input }) => {
        const db = getDb();

        const incident = await db
          .select()
          .from(incidents)
          .where(eq(incidents.id, input.incidentId))
          .limit(1);

        return incident[0] || null;
      }),
  }),

  // ========== HEALTH CHECK ==========
  health: publicProcedure.query(() => {
    return {
      status: "ok",
      service: "quadritech-endpoints",
      timestamp: new Date().toISOString(),
      version: getEnv().SERVICE_VERSION,
    };
  }),
});

export type AppRouter = typeof appRouter;
