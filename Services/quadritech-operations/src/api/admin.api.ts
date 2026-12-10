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

async function requireAuth(req: Request, res: Response, next: () => void) {
  const userId = req.user?.id;
  if (!userId) {
    return res.status(401).json({ error: "Authentication required" });
  }
  next();
}

export const createAdminRouter = (): Router => {
  const router = Router();

  router.use(requireAuth);
  router.use(requireAdmin);

  // GET /admin/operations/workflows
  router.get("/workflows", async (req: Request, res: Response) => {
    try {
      const db = await getDb();
      if (!db) return res.status(503).json({ error: "Database unavailable" });

      const workspaceId = req.query.workspaceId
        ? parseInt(req.query.workspaceId as string)
        : undefined;

      let query = db.select().from(schema.operationsWorkflows);

      if (workspaceId) {
        query = query.where(eq(schema.operationsWorkflows.workspaceId, workspaceId));
      }

      const workflows = await query.orderBy(desc(schema.operationsWorkflows.createdAt));
      res.json(workflows);
    } catch (error) {
      console.error("Failed to list workflows:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  // GET /admin/operations/incidents
  router.get("/incidents", async (req: Request, res: Response) => {
    try {
      const db = await getDb();
      if (!db) return res.status(503).json({ error: "Database unavailable" });

      const workspaceId = req.query.workspaceId
        ? parseInt(req.query.workspaceId as string)
        : undefined;
      const severity = req.query.severity as string | undefined;

      let query = db.select().from(schema.incidents);

      if (workspaceId) {
        query = query.where(eq(schema.incidents.workspaceId, workspaceId));
      }
      if (severity) {
        query = query.where(eq(schema.incidents.severity, severity));
      }

      const incidents = await query.orderBy(desc(schema.incidents.createdAt));
      res.json(incidents);
    } catch (error) {
      console.error("Failed to list incidents:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  // GET /admin/operations/automations
  router.get("/automations", async (req: Request, res: Response) => {
    try {
      const db = await getDb();
      if (!db) return res.status(503).json({ error: "Database unavailable" });

      const workspaceId = req.query.workspaceId
        ? parseInt(req.query.workspaceId as string)
        : undefined;

      let query = db.select().from(schema.automations);

      if (workspaceId) {
        query = query.where(eq(schema.automations.workspaceId, workspaceId));
      }

      const automations = await query;
      res.json(automations);
    } catch (error) {
      console.error("Failed to list automations:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  // GET /admin/operations/checks
  router.get("/checks", async (req: Request, res: Response) => {
    try {
      const db = await getDb();
      if (!db) return res.status(503).json({ error: "Database unavailable" });

      const workspaceId = req.query.workspaceId
        ? parseInt(req.query.workspaceId as string)
        : undefined;

      let query = db.select().from(schema.infrastructureChecks);

      if (workspaceId) {
        query = query.where(eq(schema.infrastructureChecks.workspaceId, workspaceId));
      }

      const checks = await query;
      res.json(checks);
    } catch (error) {
      console.error("Failed to list checks:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  // GET /admin/operations/metrics
  router.get("/metrics", async (req: Request, res: Response) => {
    try {
      const db = await getDb();
      if (!db) return res.status(503).json({ error: "Database unavailable" });

      const workspaceId = req.query.workspaceId
        ? parseInt(req.query.workspaceId as string)
        : undefined;

      let query = db.select().from(schema.operationalMetrics);

      if (workspaceId) {
        query = query.where(eq(schema.operationalMetrics.workspaceId, workspaceId));
      }

      const metrics = await query
        .orderBy(desc(schema.operationalMetrics.timestamp))
        .limit(100);
      res.json(metrics);
    } catch (error) {
      console.error("Failed to get metrics:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  // GET /admin/operations/alerts
  router.get("/alerts", async (req: Request, res: Response) => {
    try {
      const db = await getDb();
      if (!db) return res.status(503).json({ error: "Database unavailable" });

      const workspaceId = req.query.workspaceId
        ? parseInt(req.query.workspaceId as string)
        : undefined;

      let query = db.select().from(schema.alerts);

      if (workspaceId) {
        query = query.where(eq(schema.alerts.workspaceId, workspaceId));
      }

      const alerts = await query.orderBy(desc(schema.alerts.createdAt)).limit(50);
      res.json(alerts);
    } catch (error) {
      console.error("Failed to list alerts:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  // GET /admin/operations/audit
  router.get("/audit", async (req: Request, res: Response) => {
    try {
      const db = await getDb();
      if (!db) return res.status(503).json({ error: "Database unavailable" });

      const workspaceId = req.query.workspaceId
        ? parseInt(req.query.workspaceId as string)
        : undefined;

      let query = db.select().from(schema.operationsAuditLog);

      if (workspaceId) {
        query = query.where(eq(schema.operationsAuditLog.workspaceId, workspaceId));
      }

      const logs = await query
        .orderBy(desc(schema.operationsAuditLog.timestamp))
        .limit(100);
      res.json(logs);
    } catch (error) {
      console.error("Failed to get audit log:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  // GET /admin/operations/dashboard
  router.get("/dashboard", async (req: Request, res: Response) => {
    try {
      const db = await getDb();
      if (!db) return res.status(503).json({ error: "Database unavailable" });

      const workspaceId = req.query.workspaceId
        ? parseInt(req.query.workspaceId as string)
        : undefined;

      let incidentQuery = db.select().from(schema.incidents);
      let alertQuery = db.select().from(schema.alerts);
      let automationQuery = db.select().from(schema.automations);
      let checkQuery = db.select().from(schema.infrastructureChecks);

      if (workspaceId) {
        incidentQuery = incidentQuery.where(eq(schema.incidents.workspaceId, workspaceId));
        alertQuery = alertQuery.where(eq(schema.alerts.workspaceId, workspaceId));
        automationQuery = automationQuery.where(eq(schema.automations.workspaceId, workspaceId));
        checkQuery = checkQuery.where(eq(schema.infrastructureChecks.workspaceId, workspaceId));
      }

      const incidents = await incidentQuery;
      const alerts = await alertQuery;
      const automations = await automationQuery;
      const checks = await checkQuery;

      res.json({
        openIncidents: incidents.filter((i) => i.status !== "closed").length,
        criticalAlerts: alerts.filter((a) => a.severity === "critical").length,
        enabledAutomations: automations.filter((a) => a.enabled).length,
        healthyChecks: checks.filter((c) => c.status === "healthy").length,
        totalIncidents: incidents.length,
        totalAlerts: alerts.length,
        timestamp: new Date().toISOString(),
      });
    } catch (error) {
      console.error("Failed to get dashboard data:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  // GET /admin/operations/health
  router.get("/health", (req: Request, res: Response) => {
    res.json({ status: "healthy", timestamp: new Date().toISOString() });
  });

  return router;
};
