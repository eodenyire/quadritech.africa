import { Router, Request, Response } from "express";
import { eq, desc } from "drizzle-orm";
import { getDb, schema } from "@/db";

async function requireAdmin(req: Request, res: Response, next: () => void) {
  const userRole = req.user?.role;
  if (!userRole || userRole !== "admin") {
    return res.status(403).json({ error: "Admin access required" });
  }
  next();
}

export const createAdminRouter = (): Router => {
  const router = Router();
  router.use((req, res, next) => {
    if (!req.user?.id) return res.status(401).json({ error: "Authentication required" });
    next();
  });
  router.use(requireAdmin);

  router.get("/policies", async (req: Request, res: Response) => {
    try {
      const db = await getDb();
      if (!db) return res.status(503).json({ error: "Database unavailable" });

      const workspaceId = req.query.workspaceId
        ? parseInt(req.query.workspaceId as string)
        : undefined;

      let query = db.select().from(schema.securityPolicies);
      if (workspaceId) {
        query = query.where(eq(schema.securityPolicies.workspaceId, workspaceId));
      }

      const policies = await query;
      res.json(policies);
    } catch (error) {
      console.error("Failed to list policies:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  router.get("/vulnerabilities", async (req: Request, res: Response) => {
    try {
      const db = await getDb();
      if (!db) return res.status(503).json({ error: "Database unavailable" });

      const workspaceId = req.query.workspaceId
        ? parseInt(req.query.workspaceId as string)
        : undefined;

      let query = db.select().from(schema.vulnerabilities);
      if (workspaceId) {
        query = query.where(eq(schema.vulnerabilities.workspaceId, workspaceId));
      }

      const vulns = await query.orderBy(desc(schema.vulnerabilities.createdAt));
      res.json(vulns);
    } catch (error) {
      console.error("Failed to list vulnerabilities:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  router.get("/risks", async (req: Request, res: Response) => {
    try {
      const db = await getDb();
      if (!db) return res.status(503).json({ error: "Database unavailable" });

      const workspaceId = req.query.workspaceId
        ? parseInt(req.query.workspaceId as string)
        : undefined;

      let query = db.select().from(schema.riskAssessments);
      if (workspaceId) {
        query = query.where(eq(schema.riskAssessments.workspaceId, workspaceId));
      }

      const risks = await query.orderBy(desc(schema.riskAssessments.createdAt));
      res.json(risks);
    } catch (error) {
      console.error("Failed to list risks:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  router.get("/frameworks", async (req: Request, res: Response) => {
    try {
      const db = await getDb();
      if (!db) return res.status(503).json({ error: "Database unavailable" });

      const frameworks = await db.select().from(schema.complianceFrameworks);
      res.json(frameworks);
    } catch (error) {
      console.error("Failed to list frameworks:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  router.get("/violations", async (req: Request, res: Response) => {
    try {
      const db = await getDb();
      if (!db) return res.status(503).json({ error: "Database unavailable" });

      const workspaceId = req.query.workspaceId
        ? parseInt(req.query.workspaceId as string)
        : undefined;

      let query = db.select().from(schema.policyViolations);
      if (workspaceId) {
        query = query.where(eq(schema.policyViolations.workspaceId, workspaceId));
      }

      const violations = await query.orderBy(desc(schema.policyViolations.detectedAt));
      res.json(violations);
    } catch (error) {
      console.error("Failed to list violations:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  router.get("/reviews", async (req: Request, res: Response) => {
    try {
      const db = await getDb();
      if (!db) return res.status(503).json({ error: "Database unavailable" });

      const workspaceId = req.query.workspaceId
        ? parseInt(req.query.workspaceId as string)
        : undefined;

      let query = db.select().from(schema.accessReviews);
      if (workspaceId) {
        query = query.where(eq(schema.accessReviews.workspaceId, workspaceId));
      }

      const reviews = await query.orderBy(desc(schema.accessReviews.createdAt));
      res.json(reviews);
    } catch (error) {
      console.error("Failed to list reviews:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  router.get("/audit", async (req: Request, res: Response) => {
    try {
      const db = await getDb();
      if (!db) return res.status(503).json({ error: "Database unavailable" });

      const workspaceId = req.query.workspaceId
        ? parseInt(req.query.workspaceId as string)
        : undefined;
      const limit = Math.min(parseInt(req.query.limit as string) || 100, 1000);

      let query = db.select().from(schema.securityAuditLog);
      if (workspaceId) {
        query = query.where(eq(schema.securityAuditLog.workspaceId, workspaceId));
      }

      const logs = await query
        .orderBy(desc(schema.securityAuditLog.timestamp))
        .limit(limit);
      res.json(logs);
    } catch (error) {
      console.error("Failed to get audit log:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  router.get("/compliance-status", async (req: Request, res: Response) => {
    try {
      const db = await getDb();
      if (!db) return res.status(503).json({ error: "Database unavailable" });

      const workspaceId = req.query.workspaceId
        ? parseInt(req.query.workspaceId as string)
        : undefined;

      let policyQuery = db.select().from(schema.securityPolicies);
      let vulnQuery = db.select().from(schema.vulnerabilities);
      let violationQuery = db.select().from(schema.policyViolations);

      if (workspaceId) {
        policyQuery = policyQuery.where(eq(schema.securityPolicies.workspaceId, workspaceId));
        vulnQuery = vulnQuery.where(eq(schema.vulnerabilities.workspaceId, workspaceId));
        violationQuery = violationQuery.where(eq(schema.policyViolations.workspaceId, workspaceId));
      }

      const policies = await policyQuery;
      const vulns = await vulnQuery;
      const violations = await violationQuery;

      res.json({
        totalPolicies: policies.length,
        totalVulnerabilities: vulns.length,
        criticalVulnerabilities: vulns.filter((v) => v.severity === "critical").length,
        openViolations: violations.filter((v) => v.remediationStatus === "open").length,
        complianceScore: Math.max(0, 100 - violations.filter((v) => v.severity === "critical").length * 10),
        timestamp: new Date().toISOString(),
      });
    } catch (error) {
      console.error("Failed to get compliance status:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  router.get("/health", (req: Request, res: Response) => {
    res.json({ status: "healthy", timestamp: new Date().toISOString() });
  });

  return router;
};
