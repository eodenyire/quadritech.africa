import { Router, Request, Response } from "express";
import {
  listWorkflows,
  getWorkflowById,
  createWorkflow,
  updateWorkflow,
  getExecutionsByWorkflow,
  getExecutionById,
  listAutomationRules,
  getTriggersByWorkflow,
  getAnalytics,
  listStepTemplates,
  getAuditLog,
} from "./flow.db";
import { workflowEngine } from "./flow.engine";
import { CreateWorkflowInput, UpdateWorkflowInput } from "./flow.validation";

export const createFlowAdminRouter = (): Router => {
  const router = Router();

  // Health check
  router.get("/health", (req: Request, res: Response) => {
    res.json({
      status: "healthy",
      service: "flow",
      timestamp: new Date(),
    });
  });

  // Workflows endpoints
  router.get("/workflows", async (req: Request, res: Response) => {
    try {
      const { workspaceId, status, search, limit = "50", offset = "0" } = req.query;

      if (!workspaceId) {
        return res.status(400).json({ error: "workspaceId is required" });
      }

      const workflows = await listWorkflows(workspaceId as string, {
        status: status as string,
        search: search as string,
        limit: parseInt(limit as string),
        offset: parseInt(offset as string),
      });

      res.json(workflows);
    } catch (error) {
      res.status(500).json({ error: error instanceof Error ? error.message : "Unknown error" });
    }
  });

  router.post("/workflows", async (req: Request, res: Response) => {
    try {
      const { name, description, workspaceId, definitionJson, createdBy } = req.body;

      if (!name || !workspaceId || !definitionJson) {
        return res.status(400).json({ error: "Missing required fields" });
      }

      const result = await createWorkflow({
        name,
        description,
        workspaceId,
        definitionJson,
        createdBy,
      });

      res.status(201).json(result);
    } catch (error) {
      res.status(500).json({ error: error instanceof Error ? error.message : "Unknown error" });
    }
  });

  router.get("/workflows/:id", async (req: Request, res: Response) => {
    try {
      const workflow = await getWorkflowById(req.params.id);

      if (!workflow) {
        return res.status(404).json({ error: "Workflow not found" });
      }

      res.json(workflow);
    } catch (error) {
      res.status(500).json({ error: error instanceof Error ? error.message : "Unknown error" });
    }
  });

  router.put("/workflows/:id", async (req: Request, res: Response) => {
    try {
      const { name, description, definitionJson, status } = req.body;

      await updateWorkflow(req.params.id, {
        name,
        description,
        definitionJson,
        status,
      });

      const updated = await getWorkflowById(req.params.id);
      res.json(updated);
    } catch (error) {
      res.status(500).json({ error: error instanceof Error ? error.message : "Unknown error" });
    }
  });

  // Executions endpoints
  router.get("/executions", async (req: Request, res: Response) => {
    try {
      const { workflowId, status, limit = "50", offset = "0" } = req.query;

      if (!workflowId) {
        return res.status(400).json({ error: "workflowId is required" });
      }

      const executions = await getExecutionsByWorkflow(workflowId as string, {
        status: status as string,
        limit: parseInt(limit as string),
        offset: parseInt(offset as string),
      });

      res.json(executions);
    } catch (error) {
      res.status(500).json({ error: error instanceof Error ? error.message : "Unknown error" });
    }
  });

  router.get("/executions/:id", async (req: Request, res: Response) => {
    try {
      const execution = await getExecutionById(req.params.id);

      if (!execution) {
        return res.status(404).json({ error: "Execution not found" });
      }

      res.json(execution);
    } catch (error) {
      res.status(500).json({ error: error instanceof Error ? error.message : "Unknown error" });
    }
  });

  router.post("/workflows/:id/execute", async (req: Request, res: Response) => {
    try {
      const { inputData, userId } = req.body;

      if (!userId) {
        return res.status(400).json({ error: "userId is required" });
      }

      const result = await workflowEngine.executeWorkflow(req.params.id, inputData || {}, userId);

      res.json(result);
    } catch (error) {
      res.status(500).json({ error: error instanceof Error ? error.message : "Unknown error" });
    }
  });

  // Automations endpoints
  router.get("/automations", async (req: Request, res: Response) => {
    try {
      const { workspaceId, isEnabled, limit = "50", offset = "0" } = req.query;

      if (!workspaceId) {
        return res.status(400).json({ error: "workspaceId is required" });
      }

      const automations = await listAutomationRules(workspaceId as string, {
        isEnabled: isEnabled === "true",
        limit: parseInt(limit as string),
        offset: parseInt(offset as string),
      });

      res.json(automations);
    } catch (error) {
      res.status(500).json({ error: error instanceof Error ? error.message : "Unknown error" });
    }
  });

  // Triggers endpoints
  router.get("/triggers", async (req: Request, res: Response) => {
    try {
      const { workflowId } = req.query;

      if (!workflowId) {
        return res.status(400).json({ error: "workflowId is required" });
      }

      const triggers = await getTriggersByWorkflow(workflowId as string);

      res.json(triggers);
    } catch (error) {
      res.status(500).json({ error: error instanceof Error ? error.message : "Unknown error" });
    }
  });

  // Analytics endpoints
  router.get("/analytics", async (req: Request, res: Response) => {
    try {
      const { workflowId, startDate, endDate } = req.query;

      if (!workflowId) {
        return res.status(400).json({ error: "workflowId is required" });
      }

      const analytics = await getAnalytics(workflowId as string, {
        startDate: startDate ? new Date(startDate as string) : undefined,
        endDate: endDate ? new Date(endDate as string) : undefined,
      });

      res.json(analytics);
    } catch (error) {
      res.status(500).json({ error: error instanceof Error ? error.message : "Unknown error" });
    }
  });

  // Templates endpoints
  router.get("/templates", async (req: Request, res: Response) => {
    try {
      const { category, limit = "50", offset = "0" } = req.query;

      const templates = await listStepTemplates({
        category: category as string,
        limit: parseInt(limit as string),
        offset: parseInt(offset as string),
      });

      res.json(templates);
    } catch (error) {
      res.status(500).json({ error: error instanceof Error ? error.message : "Unknown error" });
    }
  });

  // Audit Log endpoints
  router.get("/audit", async (req: Request, res: Response) => {
    try {
      const { resourceType, resourceId, startDate, endDate, limit = "50", offset = "0" } = req.query;

      const auditLog = await getAuditLog({
        resourceType: resourceType as string,
        resourceId: resourceId as string,
        startDate: startDate ? new Date(startDate as string) : undefined,
        endDate: endDate ? new Date(endDate as string) : undefined,
        limit: parseInt(limit as string),
        offset: parseInt(offset as string),
      });

      res.json(auditLog);
    } catch (error) {
      res.status(500).json({ error: error instanceof Error ? error.message : "Unknown error" });
    }
  });

  return router;
};
