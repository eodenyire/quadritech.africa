import { Router, Request, Response } from "express";
import { eq, and, desc } from "drizzle-orm";
import { getDb } from "@server/db";
import {
  workspaces,
  workspaceMembers,
  resourceAllocations,
  workspaceAuditLog,
  projects,
} from "./schema";
import { generateSlug } from "./utils";

/**
 * Middleware: Verify admin access
 */
async function requireAdmin(req: Request, res: Response, next: () => void) {
  const userId = req.user?.id;
  const userRole = req.user?.role;

  if (!userId || userRole !== "admin") {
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

  // All admin routes require authentication
  router.use(requireAuth);
  router.use(requireAdmin);

  /**
   * GET /admin/workspaces - List all workspaces
   */
  router.get("/workspaces", async (req: Request, res: Response) => {
    try {
      const db = await getDb();
      if (!db) {
        return res.status(503).json({ error: "Database unavailable" });
      }

      const limit = Math.min(parseInt(req.query.limit as string) || 20, 100);
      const offset = parseInt(req.query.offset as string) || 0;
      const archived = req.query.archived === "true";

      const query = db
        .select({
          id: workspaces.id,
          name: workspaces.name,
          slug: workspaces.slug,
          description: workspaces.description,
          archived: workspaces.archived,
          ownerId: workspaces.ownerId,
          createdAt: workspaces.createdAt,
          updatedAt: workspaces.updatedAt,
        })
        .from(workspaces)
        .limit(limit)
        .offset(offset);

      if (archived !== undefined) {
        // Filter is handled via input - this is a simplified example
      }

      const allWorkspaces = await query;

      res.json({
        data: allWorkspaces,
        pagination: { limit, offset, total: allWorkspaces.length },
      });
    } catch (error) {
      console.error("Failed to list workspaces:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  /**
   * GET /admin/workspaces/:id - Get workspace details
   */
  router.get("/workspaces/:id", async (req: Request, res: Response) => {
    try {
      const db = await getDb();
      if (!db) {
        return res.status(503).json({ error: "Database unavailable" });
      }

      const workspaceId = parseInt(req.params.id);
      if (isNaN(workspaceId)) {
        return res.status(400).json({ error: "Invalid workspace ID" });
      }

      const workspace = await db
        .select()
        .from(workspaces)
        .where(eq(workspaces.id, workspaceId))
        .limit(1);

      if (!workspace || workspace.length === 0) {
        return res.status(404).json({ error: "Workspace not found" });
      }

      const memberCount = await db
        .select()
        .from(workspaceMembers)
        .where(eq(workspaceMembers.workspaceId, workspaceId));

      const projectCount = await db
        .select()
        .from(projects)
        .where(eq(projects.workspaceId, workspaceId));

      res.json({
        ...workspace[0],
        memberCount: memberCount.length,
        projectCount: projectCount.length,
      });
    } catch (error) {
      console.error("Failed to get workspace:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  /**
   * POST /admin/workspaces - Create workspace
   */
  router.post("/workspaces", async (req: Request, res: Response) => {
    try {
      const db = await getDb();
      if (!db) {
        return res.status(503).json({ error: "Database unavailable" });
      }

      const { name, description, ownerId, settings } = req.body;

      if (!name || !ownerId) {
        return res.status(400).json({ error: "Missing required fields: name, ownerId" });
      }

      const slug = generateSlug(name);

      const result = await db.insert(workspaces).values({
        name,
        slug,
        description: description || null,
        ownerId,
        settings: settings || {},
      });

      res.status(201).json({
        id: result.insertId,
        name,
        slug,
      });
    } catch (error) {
      console.error("Failed to create workspace:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  /**
   * PUT /admin/workspaces/:id - Update workspace
   */
  router.put("/workspaces/:id", async (req: Request, res: Response) => {
    try {
      const db = await getDb();
      if (!db) {
        return res.status(503).json({ error: "Database unavailable" });
      }

      const workspaceId = parseInt(req.params.id);
      if (isNaN(workspaceId)) {
        return res.status(400).json({ error: "Invalid workspace ID" });
      }

      const { name, description, settings } = req.body;

      await db.update(workspaces).set({
        name: name || undefined,
        description: description !== undefined ? description : undefined,
        settings: settings || undefined,
        updatedAt: new Date(),
      });

      res.json({ success: true });
    } catch (error) {
      console.error("Failed to update workspace:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  /**
   * DELETE /admin/workspaces/:id - Archive workspace
   */
  router.delete("/workspaces/:id", async (req: Request, res: Response) => {
    try {
      const db = await getDb();
      if (!db) {
        return res.status(503).json({ error: "Database unavailable" });
      }

      const workspaceId = parseInt(req.params.id);
      if (isNaN(workspaceId)) {
        return res.status(400).json({ error: "Invalid workspace ID" });
      }

      await db.update(workspaces).set({ archived: true }).where(eq(workspaces.id, workspaceId));

      res.json({ success: true });
    } catch (error) {
      console.error("Failed to delete workspace:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  /**
   * GET /admin/workspaces/:id/members - List workspace members
   */
  router.get("/workspaces/:id/members", async (req: Request, res: Response) => {
    try {
      const db = await getDb();
      if (!db) {
        return res.status(503).json({ error: "Database unavailable" });
      }

      const workspaceId = parseInt(req.params.id);
      if (isNaN(workspaceId)) {
        return res.status(400).json({ error: "Invalid workspace ID" });
      }

      const limit = Math.min(parseInt(req.query.limit as string) || 20, 100);
      const offset = parseInt(req.query.offset as string) || 0;

      const members = await db
        .select()
        .from(workspaceMembers)
        .where(eq(workspaceMembers.workspaceId, workspaceId))
        .limit(limit)
        .offset(offset);

      res.json({
        data: members,
        pagination: { limit, offset, total: members.length },
      });
    } catch (error) {
      console.error("Failed to list members:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  /**
   * POST /admin/workspaces/:id/members - Add member to workspace
   */
  router.post("/workspaces/:id/members", async (req: Request, res: Response) => {
    try {
      const db = await getDb();
      if (!db) {
        return res.status(503).json({ error: "Database unavailable" });
      }

      const workspaceId = parseInt(req.params.id);
      const { userId, role } = req.body;

      if (isNaN(workspaceId) || !userId || !role) {
        return res.status(400).json({ error: "Missing required fields: userId, role" });
      }

      await db.insert(workspaceMembers).values({
        workspaceId,
        userId,
        role,
        invitedBy: req.user?.id,
      });

      res.status(201).json({ success: true });
    } catch (error) {
      console.error("Failed to add member:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  /**
   * GET /admin/workspaces/:id/audit - Get audit log
   */
  router.get("/workspaces/:id/audit", async (req: Request, res: Response) => {
    try {
      const db = await getDb();
      if (!db) {
        return res.status(503).json({ error: "Database unavailable" });
      }

      const workspaceId = parseInt(req.params.id);
      if (isNaN(workspaceId)) {
        return res.status(400).json({ error: "Invalid workspace ID" });
      }

      const limit = Math.min(parseInt(req.query.limit as string) || 50, 500);
      const offset = parseInt(req.query.offset as string) || 0;
      const action = req.query.action as string | undefined;
      const resourceType = req.query.resourceType as string | undefined;

      let query = db
        .select()
        .from(workspaceAuditLog)
        .where(eq(workspaceAuditLog.workspaceId, workspaceId));

      if (action) {
        query = query.where(eq(workspaceAuditLog.action, action));
      }
      if (resourceType) {
        query = query.where(eq(workspaceAuditLog.resourceType, resourceType));
      }

      const logs = await query
        .orderBy(desc(workspaceAuditLog.timestamp))
        .limit(limit)
        .offset(offset);

      res.json({
        data: logs,
        pagination: { limit, offset, total: logs.length },
      });
    } catch (error) {
      console.error("Failed to get audit log:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  /**
   * GET /admin/workspaces/:id/resources - Get resource allocation summary
   */
  router.get("/workspaces/:id/resources", async (req: Request, res: Response) => {
    try {
      const db = await getDb();
      if (!db) {
        return res.status(503).json({ error: "Database unavailable" });
      }

      const workspaceId = parseInt(req.params.id);
      if (isNaN(workspaceId)) {
        return res.status(400).json({ error: "Invalid workspace ID" });
      }

      const resources = await db
        .select()
        .from(resourceAllocations)
        .where(eq(resourceAllocations.workspaceId, workspaceId));

      const summary = resources.map((r) => ({
        ...r,
        usagePercentage: Math.round((parseFloat(String(r.quantityUsed)) / parseFloat(String(r.quantityAllocated))) * 100),
      }));

      res.json(summary);
    } catch (error) {
      console.error("Failed to get resources:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  /**
   * GET /admin/health - Health check endpoint
   */
  router.get("/health", (req: Request, res: Response) => {
    res.json({ status: "healthy" });
  });

  /**
   * GET /admin/stats - Get platform statistics
   */
  router.get("/stats", async (req: Request, res: Response) => {
    try {
      const db = await getDb();
      if (!db) {
        return res.status(503).json({ error: "Database unavailable" });
      }

      const workspaceCount = await db.select().from(workspaces);
      const totalMembers = await db.select().from(workspaceMembers);
      const totalProjects = await db.select().from(projects);

      res.json({
        workspaces: workspaceCount.length,
        members: totalMembers.length,
        projects: totalProjects.length,
        timestamp: new Date().toISOString(),
      });
    } catch (error) {
      console.error("Failed to get stats:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  return router;
};
