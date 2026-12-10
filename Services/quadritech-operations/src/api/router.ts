import { router } from "./trpc";
import { workflowsRouter } from "./routers/workflows";
import { incidentsRouter } from "./routers/incidents";
import { automationsRouter } from "./routers/automations";
import { checksRouter } from "./routers/checks";
import { metricsRouter } from "./routers/metrics";
import { alertsRouter } from "./routers/alerts";
import { auditRouter } from "./routers/audit";

export const appRouter = router({
  workflows: workflowsRouter,
  incidents: incidentsRouter,
  automations: automationsRouter,
  checks: checksRouter,
  metrics: metricsRouter,
  alerts: alertsRouter,
  audit: auditRouter,
});

export type AppRouter = typeof appRouter;
