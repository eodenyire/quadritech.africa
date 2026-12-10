import { TRPCError } from "@trpc/server";
import { eq, and, desc } from "drizzle-orm";
import { z } from "zod";
import { publicProcedure, router } from "@server/_core/trpc";
import { getDb, schema } from "@/db";
import {
  CreateSecurityPolicySchema,
  CreateVulnerabilitySchema,
  UpdateVulnerabilitySchema,
  CreateRiskAssessmentSchema,
  CreateFrameworkSchema,
  CreateAccessReviewSchema,
  CreateEncryptionKeySchema,
} from "@/schemas";

async function logAuditEvent(
  workspaceId: number,
  actorId: number,
  action: string,
  resourceType: string,
  resourceId?: string,
  changes?: Record<string, { before: unknown; after: unknown }>,
  req?: any
) {
  const db = await getDb();
  if (!db) return;

  try {
    await db.insert(schema.securityAuditLog).values({
      workspaceId,
      actorId,
      action,
      resourceType,
      resourceId,
      changes,
    });
  } catch (error) {
    console.error("Failed to log audit event:", error);
  }
}

export const securityRouter = router({
  /**
   * Policies Router
   */
  policies: router({
    list: publicProcedure
      .input(z.object({ workspaceId: z.number().int().positive() }))
      .query(async ({ input, ctx }) => {
        const db = await getDb();
        if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });

        const policies = await db
          .select()
          .from(schema.securityPolicies)
          .where(eq(schema.securityPolicies.workspaceId, input.workspaceId));

        return policies;
      }),

    create: publicProcedure.input(CreateSecurityPolicySchema).mutation(async ({ input, ctx }) => {
      const userId = ctx.user?.id;
      if (!userId) throw new TRPCError({ code: "UNAUTHORIZED" });

      const db = await getDb();
      if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });

      try {
        const result = await db.insert(schema.securityPolicies).values({
          ...input,
          createdBy: userId,
        });

        await logAuditEvent(input.workspaceId, userId, "create_policy", "policy", String(result.insertId));

        return { id: result.insertId };
      } catch (error) {
        throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });
      }
    }),

    getDetails: publicProcedure
      .input(z.object({ id: z.number().int().positive() }))
      .query(async ({ input, ctx }) => {
        const db = await getDb();
        if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });

        const policy = await db
          .select()
          .from(schema.securityPolicies)
          .where(eq(schema.securityPolicies.id, input.id))
          .limit(1);

        if (!policy || policy.length === 0) throw new TRPCError({ code: "NOT_FOUND" });

        const violations = await db
          .select()
          .from(schema.policyViolations)
          .where(eq(schema.policyViolations.policyId, input.id));

        return { ...policy[0], violationCount: violations.length };
      }),
  }),

  /**
   * Vulnerabilities Router
   */
  vulnerabilities: router({
    list: publicProcedure
      .input(
        z.object({
          workspaceId: z.number().int().positive(),
          severity: z.enum(["critical", "high", "medium", "low"]).optional(),
          limit: z.number().int().default(50),
        })
      )
      .query(async ({ input, ctx }) => {
        const db = await getDb();
        if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });

        let query = db
          .select()
          .from(schema.vulnerabilities)
          .where(eq(schema.vulnerabilities.workspaceId, input.workspaceId));

        if (input.severity) {
          query = query.where(eq(schema.vulnerabilities.severity, input.severity));
        }

        const vulns = await query
          .orderBy(desc(schema.vulnerabilities.createdAt))
          .limit(input.limit);

        return vulns;
      }),

    create: publicProcedure.input(CreateVulnerabilitySchema).mutation(async ({ input, ctx }) => {
      const userId = ctx.user?.id;
      if (!userId) throw new TRPCError({ code: "UNAUTHORIZED" });

      const db = await getDb();
      if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });

      try {
        const result = await db.insert(schema.vulnerabilities).values({
          ...input,
          discoveredBy: userId,
        });

        const vulnId = result.insertId as number;

        await db.insert(schema.vulnerabilityTracking).values({
          vulnerabilityId: vulnId,
          statusChange: "created",
          changedBy: userId,
        });

        await logAuditEvent(input.workspaceId, userId, "create_vulnerability", "vulnerability", String(vulnId), undefined, {
          title: input.title,
          severity: input.severity,
        });

        return { id: vulnId };
      } catch (error) {
        throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });
      }
    }),

    update: publicProcedure.input(UpdateVulnerabilitySchema).mutation(async ({ input, ctx }) => {
      const userId = ctx.user?.id;
      if (!userId) throw new TRPCError({ code: "UNAUTHORIZED" });

      const db = await getDb();
      if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });

      try {
        const existing = await db
          .select()
          .from(schema.vulnerabilities)
          .where(eq(schema.vulnerabilities.id, input.id))
          .limit(1);

        if (!existing || existing.length === 0) throw new TRPCError({ code: "NOT_FOUND" });

        await db
          .update(schema.vulnerabilities)
          .set({
            status: input.status ?? existing[0].status,
            remediationPlan: input.remediationPlan ?? existing[0].remediationPlan,
            updatedAt: new Date(),
          })
          .where(eq(schema.vulnerabilities.id, input.id));

        if (input.status && input.status !== existing[0].status) {
          await db.insert(schema.vulnerabilityTracking).values({
            vulnerabilityId: input.id,
            statusChange: input.status,
            changedBy: userId,
          });
        }

        await logAuditEvent(existing[0].workspaceId, userId, "update_vulnerability", "vulnerability", String(input.id));

        return { success: true };
      } catch (error) {
        if (error instanceof TRPCError) throw error;
        throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });
      }
    }),

    getTimeline: publicProcedure
      .input(z.object({ id: z.number().int().positive() }))
      .query(async ({ input, ctx }) => {
        const db = await getDb();
        if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });

        const timeline = await db
          .select()
          .from(schema.vulnerabilityTracking)
          .where(eq(schema.vulnerabilityTracking.vulnerabilityId, input.id))
          .orderBy(desc(schema.vulnerabilityTracking.timestamp));

        return timeline;
      }),
  }),

  /**
   * Risk Assessments Router
   */
  risks: router({
    list: publicProcedure
      .input(
        z.object({
          workspaceId: z.number().int().positive(),
          riskLevel: z.enum(["critical", "high", "medium", "low"]).optional(),
        })
      )
      .query(async ({ input, ctx }) => {
        const db = await getDb();
        if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });

        let query = db
          .select()
          .from(schema.riskAssessments)
          .where(eq(schema.riskAssessments.workspaceId, input.workspaceId));

        if (input.riskLevel) {
          query = query.where(eq(schema.riskAssessments.riskLevel, input.riskLevel));
        }

        const risks = await query.orderBy(desc(schema.riskAssessments.createdAt));

        return risks;
      }),

    create: publicProcedure.input(CreateRiskAssessmentSchema).mutation(async ({ input, ctx }) => {
      const userId = ctx.user?.id;
      if (!userId) throw new TRPCError({ code: "UNAUTHORIZED" });

      const db = await getDb();
      if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });

      try {
        const result = await db.insert(schema.riskAssessments).values(input);

        await logAuditEvent(input.workspaceId, userId, "create_risk_assessment", "risk_assessment", String(result.insertId));

        return { id: result.insertId };
      } catch (error) {
        throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });
      }
    }),

    getMitigations: publicProcedure
      .input(z.object({ id: z.number().int().positive() }))
      .query(async ({ input, ctx }) => {
        const db = await getDb();
        if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });

        const risk = await db
          .select()
          .from(schema.riskAssessments)
          .where(eq(schema.riskAssessments.id, input.id))
          .limit(1);

        if (!risk || risk.length === 0) throw new TRPCError({ code: "NOT_FOUND" });

        return { mitigationSteps: risk[0].mitigationSteps };
      }),
  }),

  /**
   * Frameworks Router
   */
  frameworks: router({
    list: publicProcedure.query(async ({ ctx }) => {
      const db = await getDb();
      if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });

      const frameworks = await db
        .select()
        .from(schema.complianceFrameworks)
        .orderBy(desc(schema.complianceFrameworks.createdAt));

      return frameworks;
    }),

    create: publicProcedure.input(CreateFrameworkSchema).mutation(async ({ input, ctx }) => {
      const userId = ctx.user?.id;
      if (!userId) throw new TRPCError({ code: "UNAUTHORIZED" });

      const db = await getDb();
      if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });

      try {
        const result = await db.insert(schema.complianceFrameworks).values({
          ...input,
          createdBy: userId,
        });

        return { id: result.insertId };
      } catch (error) {
        throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });
      }
    }),

    getMapping: publicProcedure
      .input(z.object({ id: z.number().int().positive() }))
      .query(async ({ input, ctx }) => {
        const db = await getDb();
        if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });

        const mappings = await db
          .select()
          .from(schema.frameworkMappings)
          .where(eq(schema.frameworkMappings.frameworkId, input.id));

        return mappings;
      }),
  }),

  /**
   * Access Reviews Router
   */
  reviews: router({
    list: publicProcedure
      .input(
        z.object({
          workspaceId: z.number().int().positive(),
          limit: z.number().int().default(20),
        })
      )
      .query(async ({ input, ctx }) => {
        const db = await getDb();
        if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });

        const reviews = await db
          .select()
          .from(schema.accessReviews)
          .where(eq(schema.accessReviews.workspaceId, input.workspaceId))
          .orderBy(desc(schema.accessReviews.createdAt))
          .limit(input.limit);

        return reviews;
      }),

    create: publicProcedure.input(CreateAccessReviewSchema).mutation(async ({ input, ctx }) => {
      const userId = ctx.user?.id;
      if (!userId) throw new TRPCError({ code: "UNAUTHORIZED" });

      const db = await getDb();
      if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });

      try {
        const result = await db.insert(schema.accessReviews).values({
          ...input,
          reviewerId: userId,
        });

        await logAuditEvent(input.workspaceId, userId, "create_access_review", "access_review", String(result.insertId));

        return { id: result.insertId };
      } catch (error) {
        throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });
      }
    }),
  }),

  /**
   * Violations Router
   */
  violations: router({
    list: publicProcedure
      .input(z.object({ workspaceId: z.number().int().positive() }))
      .query(async ({ input, ctx }) => {
        const db = await getDb();
        if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });

        const violations = await db
          .select()
          .from(schema.policyViolations)
          .where(eq(schema.policyViolations.workspaceId, input.workspaceId))
          .orderBy(desc(schema.policyViolations.detectedAt));

        return violations;
      }),
  }),

  /**
   * Encryption Keys Router
   */
  keys: router({
    list: publicProcedure
      .input(z.object({ workspaceId: z.number().int().positive() }))
      .query(async ({ input, ctx }) => {
        const db = await getDb();
        if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });

        const keys = await db
          .select()
          .from(schema.encryptionKeys)
          .where(eq(schema.encryptionKeys.workspaceId, input.workspaceId));

        return keys;
      }),

    create: publicProcedure.input(CreateEncryptionKeySchema).mutation(async ({ input, ctx }) => {
      const userId = ctx.user?.id;
      if (!userId) throw new TRPCError({ code: "UNAUTHORIZED" });

      const db = await getDb();
      if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });

      try {
        const result = await db.insert(schema.encryptionKeys).values(input);

        await logAuditEvent(input.workspaceId, userId, "create_encryption_key", "encryption_key", String(result.insertId));

        return { id: result.insertId };
      } catch (error) {
        throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });
      }
    }),

    rotationStatus: publicProcedure
      .input(z.object({ id: z.number().int().positive() }))
      .query(async ({ input, ctx }) => {
        const db = await getDb();
        if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });

        const key = await db
          .select()
          .from(schema.encryptionKeys)
          .where(eq(schema.encryptionKeys.id, input.id))
          .limit(1);

        if (!key || key.length === 0) throw new TRPCError({ code: "NOT_FOUND" });

        return {
          lastRotated: key[0].lastRotated,
          nextRotation: key[0].nextRotation,
          rotationSchedule: key[0].rotationSchedule,
          status: key[0].status,
        };
      }),
  }),

  /**
   * Audit Log Router
   */
  audit: router({
    list: publicProcedure
      .input(
        z.object({
          workspaceId: z.number().int().positive(),
          limit: z.number().int().default(50),
          offset: z.number().int().default(0),
        })
      )
      .query(async ({ input, ctx }) => {
        const db = await getDb();
        if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });

        const logs = await db
          .select()
          .from(schema.securityAuditLog)
          .where(eq(schema.securityAuditLog.workspaceId, input.workspaceId))
          .orderBy(desc(schema.securityAuditLog.timestamp))
          .limit(input.limit)
          .offset(input.offset);

        return logs;
      }),
  }),
});
