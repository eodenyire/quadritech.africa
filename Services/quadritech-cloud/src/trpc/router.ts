import { router } from './trpc';
import { providersRouter } from './routers/providers';
import { accountsRouter } from './routers/accounts';
import { resourcesRouter } from './routers/resources';
import { templatesRouter } from './routers/templates';
import { deploymentsRouter } from './routers/deployments';
import { costRouter } from './routers/cost';
import { drRouter } from './routers/dr';
import { monitoringRouter } from './routers/monitoring';

export const appRouter = router({
  providers: providersRouter,
  accounts: accountsRouter,
  resources: resourcesRouter,
  templates: templatesRouter,
  deployments: deploymentsRouter,
  cost: costRouter,
  dr: drRouter,
  monitoring: monitoringRouter,
});

export type AppRouter = typeof appRouter;
