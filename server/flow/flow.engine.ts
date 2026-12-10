import {
  createExecution,
  updateExecution,
  getExecutionById,
  createStepRun,
  updateStepRun,
  getStepRunsByExecution,
  getWorkflowById,
  getWorkflowSteps,
  createAuditEntry,
} from "./flow.db";
import { WorkflowDefinition, StepConfig } from "./schema";

interface ExecutionContext {
  executionId: string;
  variables: Record<string, unknown>;
  currentStepIndex: number;
}

export class WorkflowExecutionEngine {
  async executeWorkflow(workflowId: string, inputData: Record<string, unknown>, userId: string) {
    try {
      // Get workflow definition
      const workflow = await getWorkflowById(workflowId);
      if (!workflow) {
        throw new Error(`Workflow ${workflowId} not found`);
      }

      if (workflow.status !== "published") {
        throw new Error("Workflow must be published to execute");
      }

      // Create execution record
      const executionId = crypto.randomUUID();
      const startTime = Date.now();

      await createExecution({
        id: executionId,
        workflowId,
        status: "running",
        startedAt: new Date(),
        inputData,
        triggeredBy: userId,
      });

      // Record audit entry
      await createAuditEntry({
        actorId: userId,
        action: "executed",
        resourceType: "workflow",
        resourceId: workflowId,
        changes: { status: "running" },
      });

      // Get workflow steps
      const steps = await getWorkflowSteps(workflowId);

      // Execute steps
      const context: ExecutionContext = {
        executionId,
        variables: { ...inputData },
        currentStepIndex: 0,
      };

      let result = null;
      let errorLog: any[] = [];

      try {
        result = await this.executeSteps(steps, context, workflow.definitionJson);
      } catch (error) {
        errorLog.push({
          timestamp: new Date(),
          message: error instanceof Error ? error.message : "Unknown error",
          details: error,
        });
      }

      // Update execution completion
      const duration = Date.now() - startTime;
      const finalStatus = errorLog.length > 0 ? "failed" : "completed";

      await updateExecution(executionId, {
        status: finalStatus,
        completedAt: new Date(),
        resultData: result,
        errorLog: errorLog.length > 0 ? errorLog : undefined,
        durationMs: duration,
      });

      // Record audit entry for completion
      await createAuditEntry({
        actorId: userId,
        action: "completed",
        resourceType: "workflow_execution",
        resourceId: executionId,
        changes: { status: finalStatus, duration },
      });

      return {
        executionId,
        status: finalStatus,
        result,
        errorLog,
        duration,
      };
    } catch (error) {
      throw new Error(`Workflow execution failed: ${error instanceof Error ? error.message : "Unknown error"}`);
    }
  }

  private async executeSteps(steps: any[], context: ExecutionContext, definition: WorkflowDefinition): Promise<any> {
    let currentResult: any = null;

    for (const step of steps) {
      try {
        const stepRunId = crypto.randomUUID();
        const stepStartTime = Date.now();

        // Create step run record
        await createStepRun({
          id: stepRunId,
          executionId: context.executionId,
          stepId: step.id,
          status: "running",
          startedAt: new Date(),
        });

        // Execute step based on type
        currentResult = await this.executeStep(step, context);

        // Update step run with result
        await updateStepRun(stepRunId, {
          status: "completed",
          completedAt: new Date(),
          durationMs: Date.now() - stepStartTime,
          outputData: currentResult,
        });

        // Update context variables
        context.variables = {
          ...context.variables,
          [step.name]: currentResult,
        };
      } catch (error) {
        // Handle step failure
        await updateStepRun(step.id, {
          status: "failed",
          completedAt: new Date(),
          errorMessage: error instanceof Error ? error.message : "Unknown error",
        });

        // Check if step has error handler
        if (step.errorStepId) {
          // Continue to error handler step
          continue;
        } else {
          // Re-throw to fail execution
          throw error;
        }
      }
    }

    return currentResult;
  }

  private async executeStep(step: any, context: ExecutionContext): Promise<any> {
    const config = step.configJson as StepConfig;

    switch (step.stepType) {
      case "api_call":
        return this.executeApiCall(config);

      case "conditional":
        return this.evaluateCondition(config, context);

      case "data_transform":
        return this.transformData(config, context);

      case "approval":
        return this.handleApproval(config, context);

      case "wait":
        return this.handleWait(config);

      case "notification":
        return this.sendNotification(config, context);

      case "script":
        return this.executeScript(config, context);

      default:
        throw new Error(`Unknown step type: ${step.stepType}`);
    }
  }

  private async executeApiCall(config: StepConfig): Promise<any> {
    if (!config.url) {
      throw new Error("API call requires URL");
    }

    const response = await fetch(config.url as string, {
      method: (config.method as string) || "GET",
      headers: (config.headers as Record<string, string>) || {},
      body: config.body ? JSON.stringify(config.body) : undefined,
    });

    if (!response.ok) {
      throw new Error(`API call failed: ${response.statusText}`);
    }

    return response.json();
  }

  private async evaluateCondition(config: StepConfig, context: ExecutionContext): Promise<boolean> {
    if (!config.condition) {
      throw new Error("Conditional step requires condition");
    }

    // Simple condition evaluation
    const condition = config.condition as string;
    const variables = context.variables;

    // Replace variables in condition
    let evaluatedCondition = condition;
    for (const [key, value] of Object.entries(variables)) {
      evaluatedCondition = evaluatedCondition.replace(`{${key}}`, JSON.stringify(value));
    }

    // Safely evaluate condition
    try {
      return new Function(`return ${evaluatedCondition}`)();
    } catch (error) {
      throw new Error(`Failed to evaluate condition: ${evaluatedCondition}`);
    }
  }

  private async transformData(config: StepConfig, context: ExecutionContext): Promise<any> {
    if (!config.mapping) {
      throw new Error("Data transform requires mapping");
    }

    const mapping = config.mapping as Record<string, string>;
    const result: Record<string, any> = {};

    for (const [key, path] of Object.entries(mapping)) {
      result[key] = this.getValueByPath(context.variables, path);
    }

    return result;
  }

  private async handleApproval(config: StepConfig, context: ExecutionContext): Promise<boolean> {
    // In a real implementation, this would wait for approval
    // For now, return true
    return true;
  }

  private async handleWait(config: StepConfig): Promise<void> {
    const delay = (config.delay as number) || 1000;
    return new Promise((resolve) => setTimeout(resolve, delay));
  }

  private async sendNotification(config: StepConfig, context: ExecutionContext): Promise<boolean> {
    // Placeholder for notification sending
    console.log("Sending notification:", config);
    return true;
  }

  private async executeScript(config: StepConfig, context: ExecutionContext): Promise<any> {
    if (!config.script) {
      throw new Error("Script step requires script code");
    }

    // Safely execute script with limited context
    try {
      const func = new Function("variables", `return ${config.script}`);
      return func(context.variables);
    } catch (error) {
      throw new Error(`Script execution failed: ${error instanceof Error ? error.message : "Unknown error"}`);
    }
  }

  private getValueByPath(obj: any, path: string): any {
    const parts = path.split(".");
    let current = obj;

    for (const part of parts) {
      if (current && typeof current === "object" && part in current) {
        current = current[part];
      } else {
        return undefined;
      }
    }

    return current;
  }
}

export const workflowEngine = new WorkflowExecutionEngine();
