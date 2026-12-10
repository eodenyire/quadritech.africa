import { Router, Request, Response } from "express";
import { eq, desc } from "drizzle-orm";
import { getDb, schema } from "@/db";

/**
 * Middleware: Verify admin access
 */
async function requireAdmin(req: Request, res: Response, next: () => void) {
  const userRole = req.user?.role;
  if (!userRole || userRole !== "admin") {
    return res.status(403).json({ error: "Admin access required" });
  }
  next();
}

/**
 * Middleware: Require authentication
 */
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

  /**
   * GET /admin/ai/models - List all AI models
   */
  router.get("/models", async (req: Request, res: Response) => {
    try {
      const db = await getDb();
      if (!db) return res.status(503).json({ error: "Database unavailable" });

      const models = await db
        .select()
        .from(schema.aiModels)
        .orderBy(desc(schema.aiModels.createdAt));

      res.json(models);
    } catch (error) {
      console.error("Failed to list models:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  /**
   * POST /admin/ai/models - Add new model
   */
  router.post("/models", async (req: Request, res: Response) => {
    try {
      const db = await getDb();
      if (!db) return res.status(503).json({ error: "Database unavailable" });

      const { modelName, provider, capabilities, maxTokens, costPer1kTokens } = req.body;

      if (!modelName || !provider || !maxTokens || costPer1kTokens === undefined) {
        return res.status(400).json({ error: "Missing required fields" });
      }

      const result = await db.insert(schema.aiModels).values({
        modelName,
        provider,
        capabilities: capabilities || [],
        maxTokens,
        costPer1kTokens,
        createdBy: req.user?.id,
      });

      res.status(201).json({ id: result.insertId, modelName });
    } catch (error) {
      console.error("Failed to create model:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  /**
   * GET /admin/ai/conversations - List all conversations
   */
  router.get("/conversations", async (req: Request, res: Response) => {
    try {
      const db = await getDb();
      if (!db) return res.status(503).json({ error: "Database unavailable" });

      const limit = Math.min(parseInt(req.query.limit as string) || 20, 100);
      const offset = parseInt(req.query.offset as string) || 0;

      const conversations = await db
        .select()
        .from(schema.aiConversations)
        .limit(limit)
        .offset(offset)
        .orderBy(desc(schema.aiConversations.createdAt));

      res.json({ data: conversations, pagination: { limit, offset } });
    } catch (error) {
      console.error("Failed to list conversations:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  /**
   * GET /admin/ai/usage - Usage analytics
   */
  router.get("/usage", async (req: Request, res: Response) => {
    try {
      const db = await getDb();
      if (!db) return res.status(503).json({ error: "Database unavailable" });

      const workspaceId = req.query.workspaceId
        ? parseInt(req.query.workspaceId as string)
        : undefined;

      let query = db.select().from(schema.aiUsageAnalytics);

      if (workspaceId) {
        query = query.where(eq(schema.aiUsageAnalytics.workspaceId, workspaceId));
      }

      const usage = await query
        .orderBy(desc(schema.aiUsageAnalytics.date))
        .limit(90);

      res.json(usage);
    } catch (error) {
      console.error("Failed to get usage:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  /**
   * GET /admin/ai/templates - List all prompt templates
   */
  router.get("/templates", async (req: Request, res: Response) => {
    try {
      const db = await getDb();
      if (!db) return res.status(503).json({ error: "Database unavailable" });

      const limit = Math.min(parseInt(req.query.limit as string) || 20, 100);
      const offset = parseInt(req.query.offset as string) || 0;

      const templates = await db
        .select()
        .from(schema.promptTemplates)
        .limit(limit)
        .offset(offset)
        .orderBy(desc(schema.promptTemplates.createdAt));

      res.json({ data: templates, pagination: { limit, offset } });
    } catch (error) {
      console.error("Failed to list templates:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  /**
   * POST /admin/ai/templates - Create template
   */
  router.post("/templates", async (req: Request, res: Response) => {
    try {
      const db = await getDb();
      if (!db) return res.status(503).json({ error: "Database unavailable" });

      const { templateName, category, content, variables } = req.body;

      if (!templateName || !category || !content) {
        return res.status(400).json({ error: "Missing required fields" });
      }

      const result = await db.insert(schema.promptTemplates).values({
        templateName,
        category,
        content,
        variables: variables || [],
        createdBy: req.user?.id,
      });

      res.status(201).json({ id: result.insertId, templateName });
    } catch (error) {
      console.error("Failed to create template:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  /**
   * GET /admin/ai/knowledge - Knowledge base entries
   */
  router.get("/knowledge", async (req: Request, res: Response) => {
    try {
      const db = await getDb();
      if (!db) return res.status(503).json({ error: "Database unavailable" });

      const workspaceId = req.query.workspaceId
        ? parseInt(req.query.workspaceId as string)
        : undefined;

      let query = db.select().from(schema.knowledgeBase);

      if (workspaceId) {
        query = query.where(eq(schema.knowledgeBase.workspaceId, workspaceId));
      }

      const entries = await query.orderBy(desc(schema.knowledgeBase.createdAt));

      res.json(entries);
    } catch (error) {
      console.error("Failed to get knowledge base:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  /**
   * GET /admin/ai/audit - Audit log
   */
  router.get("/audit", async (req: Request, res: Response) => {
    try {
      const db = await getDb();
      if (!db) return res.status(503).json({ error: "Database unavailable" });

      const limit = Math.min(parseInt(req.query.limit as string) || 50, 500);
      const offset = parseInt(req.query.offset as string) || 0;

      const logs = await db
        .select()
        .from(schema.aiAuditLog)
        .limit(limit)
        .offset(offset)
        .orderBy(desc(schema.aiAuditLog.timestamp));

      res.json({ data: logs, pagination: { limit, offset } });
    } catch (error) {
      console.error("Failed to get audit log:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  /**
   * GET /admin/ai/health - Health check
   */
  router.get("/health", (req: Request, res: Response) => {
    res.json({ status: "healthy", timestamp: new Date().toISOString() });
  });

  return router;
};
