import { router } from './init';
import { agentsRouter } from './routers/agents';
import { tasksRouter } from './routers/tasks';
import { communicationsRouter } from './routers/communications';
import { knowledgeRouter } from './routers/knowledge';
import { memoryRouter } from './routers/memory';
import { modelsRouter } from './routers/models';
import { metricsRouter } from './routers/metrics';
import { coordinationRouter } from './routers/coordination';

export const appRouter = router({
  agents: agentsRouter,
  tasks: tasksRouter,
  communications: communicationsRouter,
  knowledge: knowledgeRouter,
  memory: memoryRouter,
  models: modelsRouter,
  metrics: metricsRouter,
  coordination: coordinationRouter,
});

export type AppRouter = typeof appRouter;
