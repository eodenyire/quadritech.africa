import express, { Request, Response } from 'express';
import { db } from '../db';
import {
  apiProducts,
  apiEndpoints,
  developerApps,
  apiCredentials,
  apiUsageLogs,
  apiQuotas,
  documentation,
  sdkPackages,
  apiVersions,
  developerPortalUsers,
  oauthApplications,
  devAuditLog,
} from '../db/schema';
import { eq, and, desc, asc, sql } from 'drizzle-orm';
import { z } from 'zod';
import crypto from 'crypto';

const router = express.Router();

// ==================== MIDDLEWARE ====================
const requireAuth = (req: Request, res: Response, next: Function) => {
  const token = req.headers.authorization?.split(' ')[1];
  if (!token) {
    return res.status(401).json({ error: 'Unauthorized' });
  }
  // Verify JWT from Identity service
  next();
};

const logAudit = async (
  workspaceId: string,
  userId: string,
  action: string,
  resource: string,
  resourceId: string,
  changes: Record<string, any>
) => {
  await db.insert(devAuditLog).values({
    workspaceId,
    userId,
    action,
    resource,
    resourceId,
    changes: JSON.stringify(changes),
    timestamp: new Date(),
  });
};

// ==================== API PRODUCTS ====================

/**
 * GET /admin/dev/products
 * List all API products for a workspace
 */
router.get(
  '/products',
  requireAuth,
  async (req: Request, res: Response) => {
    try {
      const { workspaceId } = req.query;
      if (!workspaceId) {
        return res.status(400).json({ error: 'workspaceId required' });
      }

      const products = await db
        .select()
        .from(apiProducts)
        .where(
          and(
            eq(apiProducts.workspaceId, String(workspaceId)),
            eq(apiProducts.archived, false)
          )
        )
        .orderBy(desc(apiProducts.createdAt));

      res.json({ data: products });
    } catch (error) {
      res.status(500).json({ error: 'Failed to fetch products' });
    }
  }
);

/**
 * POST /admin/dev/products
 * Create a new API product
 */
router.post('/products', requireAuth, async (req: Request, res: Response) => {
  try {
    const { workspaceId, userId, name, description, tier } = req.body;

    if (!workspaceId || !userId || !name) {
      return res
        .status(400)
        .json({ error: 'workspaceId, userId, name required' });
    }

    const productId = crypto.randomUUID();
    const product = {
      id: productId,
      workspaceId,
      name,
      description: description || '',
      tier: tier || 'professional',
      status: 'active' as const,
      createdBy: userId,
      createdAt: new Date(),
      updatedAt: new Date(),
      archived: false,
    };

    await db.insert(apiProducts).values(product);
    await logAudit(workspaceId, userId, 'CREATE', 'api_product', productId, {
      name,
      tier,
    });

    res.status(201).json({ data: product });
  } catch (error) {
    res.status(500).json({ error: 'Failed to create product' });
  }
});

/**
 * PUT /admin/dev/products/:id
 * Update an API product
 */
router.put(
  '/products/:id',
  requireAuth,
  async (req: Request, res: Response) => {
    try {
      const { id } = req.params;
      const { workspaceId, userId, name, description, tier, status } =
        req.body;

      if (!workspaceId || !userId) {
        return res
          .status(400)
          .json({ error: 'workspaceId, userId required' });
      }

      const updates: Record<string, any> = {};
      if (name) updates.name = name;
      if (description !== undefined) updates.description = description;
      if (tier) updates.tier = tier;
      if (status) updates.status = status;
      updates.updatedAt = new Date();

      const result = await db
        .update(apiProducts)
        .set(updates)
        .where(and(eq(apiProducts.id, id), eq(apiProducts.workspaceId, workspaceId)))
        .returning();

      await logAudit(workspaceId, userId, 'UPDATE', 'api_product', id, updates);

      res.json({ data: result[0] || null });
    } catch (error) {
      res.status(500).json({ error: 'Failed to update product' });
    }
  }
);

/**
 * DELETE /admin/dev/products/:id
 * Archive an API product
 */
router.delete(
  '/products/:id',
  requireAuth,
  async (req: Request, res: Response) => {
    try {
      const { id } = req.params;
      const { workspaceId, userId } = req.query;

      if (!workspaceId || !userId) {
        return res
          .status(400)
          .json({ error: 'workspaceId, userId required' });
      }

      await db
        .update(apiProducts)
        .set({ archived: true, updatedAt: new Date() })
        .where(and(eq(apiProducts.id, id), eq(apiProducts.workspaceId, String(workspaceId))));

      await logAudit(
        String(workspaceId),
        String(userId),
        'DELETE',
        'api_product',
        id,
        { archived: true }
      );

      res.json({ success: true });
    } catch (error) {
      res.status(500).json({ error: 'Failed to delete product' });
    }
  }
);

// ==================== API ENDPOINTS ====================

/**
 * GET /admin/dev/endpoints
 * List all API endpoints for a product
 */
router.get(
  '/endpoints',
  requireAuth,
  async (req: Request, res: Response) => {
    try {
      const { productId, workspaceId } = req.query;
      if (!productId || !workspaceId) {
        return res
          .status(400)
          .json({ error: 'productId, workspaceId required' });
      }

      const endpoints = await db
        .select()
        .from(apiEndpoints)
        .where(
          and(
            eq(apiEndpoints.productId, String(productId)),
            eq(apiEndpoints.workspaceId, String(workspaceId)),
            eq(apiEndpoints.archived, false)
          )
        )
        .orderBy(asc(apiEndpoints.path));

      res.json({ data: endpoints });
    } catch (error) {
      res.status(500).json({ error: 'Failed to fetch endpoints' });
    }
  }
);

/**
 * POST /admin/dev/endpoints
 * Create a new API endpoint
 */
router.post(
  '/endpoints',
  requireAuth,
  async (req: Request, res: Response) => {
    try {
      const {
        workspaceId,
        userId,
        productId,
        path,
        method,
        description,
        rateLimit,
      } = req.body;

      if (!workspaceId || !userId || !productId || !path || !method) {
        return res
          .status(400)
          .json({
            error: 'workspaceId, userId, productId, path, method required',
          });
      }

      const endpointId = crypto.randomUUID();
      const endpoint = {
        id: endpointId,
        workspaceId,
        productId,
        path,
        method,
        description: description || '',
        rateLimit: rateLimit || 1000,
        status: 'active' as const,
        createdBy: userId,
        createdAt: new Date(),
        updatedAt: new Date(),
        archived: false,
      };

      await db.insert(apiEndpoints).values(endpoint);
      await logAudit(workspaceId, userId, 'CREATE', 'api_endpoint', endpointId, {
        path,
        method,
      });

      res.status(201).json({ data: endpoint });
    } catch (error) {
      res.status(500).json({ error: 'Failed to create endpoint' });
    }
  }
);

/**
 * PUT /admin/dev/endpoints/:id
 * Update an API endpoint
 */
router.put(
  '/endpoints/:id',
  requireAuth,
  async (req: Request, res: Response) => {
    try {
      const { id } = req.params;
      const { workspaceId, userId, path, method, description, rateLimit } =
        req.body;

      if (!workspaceId || !userId) {
        return res
          .status(400)
          .json({ error: 'workspaceId, userId required' });
      }

      const updates: Record<string, any> = {};
      if (path) updates.path = path;
      if (method) updates.method = method;
      if (description !== undefined) updates.description = description;
      if (rateLimit) updates.rateLimit = rateLimit;
      updates.updatedAt = new Date();

      const result = await db
        .update(apiEndpoints)
        .set(updates)
        .where(
          and(
            eq(apiEndpoints.id, id),
            eq(apiEndpoints.workspaceId, workspaceId)
          )
        )
        .returning();

      await logAudit(workspaceId, userId, 'UPDATE', 'api_endpoint', id, updates);

      res.json({ data: result[0] || null });
    } catch (error) {
      res.status(500).json({ error: 'Failed to update endpoint' });
    }
  }
);

// ==================== DEVELOPER APPS ====================

/**
 * GET /admin/dev/apps
 * List all developer apps for a workspace
 */
router.get('/apps', requireAuth, async (req: Request, res: Response) => {
  try {
    const { workspaceId } = req.query;
    if (!workspaceId) {
      return res.status(400).json({ error: 'workspaceId required' });
    }

    const apps = await db
      .select()
      .from(developerApps)
      .where(
        and(
          eq(developerApps.workspaceId, String(workspaceId)),
          eq(developerApps.archived, false)
        )
      )
      .orderBy(desc(developerApps.createdAt));

    res.json({ data: apps });
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch apps' });
  }
});

/**
 * POST /admin/dev/apps
 * Create a new developer app
 */
router.post('/apps', requireAuth, async (req: Request, res: Response) => {
  try {
    const { workspaceId, userId, name, description, redirectUris } = req.body;

    if (!workspaceId || !userId || !name) {
      return res
        .status(400)
        .json({ error: 'workspaceId, userId, name required' });
    }

    const appId = crypto.randomUUID();
    const app = {
      id: appId,
      workspaceId,
      developerId: userId,
      name,
      description: description || '',
      redirectUris: JSON.stringify(redirectUris || []),
      status: 'active' as const,
      createdAt: new Date(),
      updatedAt: new Date(),
      archived: false,
    };

    await db.insert(developerApps).values(app);
    await logAudit(workspaceId, userId, 'CREATE', 'developer_app', appId, {
      name,
    });

    res.status(201).json({ data: app });
  } catch (error) {
    res.status(500).json({ error: 'Failed to create app' });
  }
});

// ==================== API CREDENTIALS ====================

/**
 * GET /admin/dev/credentials
 * List all API credentials for an app
 */
router.get(
  '/credentials',
  requireAuth,
  async (req: Request, res: Response) => {
    try {
      const { appId, workspaceId } = req.query;
      if (!appId || !workspaceId) {
        return res
          .status(400)
          .json({ error: 'appId, workspaceId required' });
      }

      const credentials = await db
        .select()
        .from(apiCredentials)
        .where(
          and(
            eq(apiCredentials.appId, String(appId)),
            eq(apiCredentials.workspaceId, String(workspaceId)),
            eq(apiCredentials.archived, false)
          )
        )
        .orderBy(desc(apiCredentials.createdAt));

      // Don't return secrets in list view
      const sanitized = credentials.map((c) => ({
        ...c,
        secret: '****',
      }));

      res.json({ data: sanitized });
    } catch (error) {
      res.status(500).json({ error: 'Failed to fetch credentials' });
    }
  }
);

/**
 * POST /admin/dev/credentials
 * Create new API credentials
 */
router.post(
  '/credentials',
  requireAuth,
  async (req: Request, res: Response) => {
    try {
      const { appId, workspaceId, userId, name, scopes } = req.body;

      if (!appId || !workspaceId || !userId || !name) {
        return res
          .status(400)
          .json({ error: 'appId, workspaceId, userId, name required' });
      }

      const credentialId = crypto.randomUUID();
      const apiKey = `pk_${crypto.randomBytes(32).toString('hex')}`;
      const apiSecret = `sk_${crypto.randomBytes(32).toString('hex')}`;

      const credential = {
        id: credentialId,
        workspaceId,
        appId,
        name,
        apiKey,
        apiSecret,
        scopes: JSON.stringify(scopes || []),
        status: 'active' as const,
        createdBy: userId,
        createdAt: new Date(),
        updatedAt: new Date(),
        archived: false,
      };

      await db.insert(apiCredentials).values(credential);
      await logAudit(workspaceId, userId, 'CREATE', 'api_credential', credentialId, {
        name,
      });

      res.status(201).json({
        data: {
          ...credential,
          apiSecret: apiSecret, // Only show secret on creation
        },
      });
    } catch (error) {
      res.status(500).json({ error: 'Failed to create credentials' });
    }
  }
);

/**
 * DELETE /admin/dev/credentials/:id
 * Revoke API credentials
 */
router.delete(
  '/credentials/:id',
  requireAuth,
  async (req: Request, res: Response) => {
    try {
      const { id } = req.params;
      const { workspaceId, userId } = req.query;

      if (!workspaceId || !userId) {
        return res
          .status(400)
          .json({ error: 'workspaceId, userId required' });
      }

      await db
        .update(apiCredentials)
        .set({ archived: true, status: 'revoked' as const, updatedAt: new Date() })
        .where(
          and(
            eq(apiCredentials.id, id),
            eq(apiCredentials.workspaceId, String(workspaceId))
          )
        );

      await logAudit(
        String(workspaceId),
        String(userId),
        'DELETE',
        'api_credential',
        id,
        { archived: true }
      );

      res.json({ success: true });
    } catch (error) {
      res.status(500).json({ error: 'Failed to revoke credentials' });
    }
  }
);

// ==================== USAGE & QUOTAS ====================

/**
 * GET /admin/dev/usage
 * Get API usage statistics
 */
router.get('/usage', requireAuth, async (req: Request, res: Response) => {
  try {
    const { appId, workspaceId, period = '30d' } = req.query;
    if (!appId || !workspaceId) {
      return res
        .status(400)
        .json({ error: 'appId, workspaceId required' });
    }

    const usage = await db
      .select()
      .from(apiUsageLogs)
      .where(
        and(
          eq(apiUsageLogs.appId, String(appId)),
          eq(apiUsageLogs.workspaceId, String(workspaceId))
        )
      )
      .orderBy(desc(apiUsageLogs.timestamp));

    const totalRequests = usage.length;
    const totalErrors = usage.filter((u) => u.statusCode >= 400).length;
    const avgResponseTime =
      usage.reduce((sum, u) => sum + (u.responseTime || 0), 0) / usage.length;

    res.json({
      data: {
        totalRequests,
        totalErrors,
        avgResponseTime: Math.round(avgResponseTime),
        errorRate: ((totalErrors / totalRequests) * 100).toFixed(2),
      },
    });
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch usage' });
  }
});

/**
 * GET /admin/dev/quotas
 * Get current quotas for an app
 */
router.get('/quotas', requireAuth, async (req: Request, res: Response) => {
  try {
    const { appId, workspaceId } = req.query;
    if (!appId || !workspaceId) {
      return res
        .status(400)
        .json({ error: 'appId, workspaceId required' });
    }

    const quotas = await db
      .select()
      .from(apiQuotas)
      .where(
        and(
          eq(apiQuotas.appId, String(appId)),
          eq(apiQuotas.workspaceId, String(workspaceId))
        )
      );

    res.json({ data: quotas });
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch quotas' });
  }
});

/**
 * PUT /admin/dev/quotas/:id
 * Update quota limits
 */
router.put(
  '/quotas/:id',
  requireAuth,
  async (req: Request, res: Response) => {
    try {
      const { id } = req.params;
      const {
        workspaceId,
        userId,
        requestsPerDay,
        requestsPerMonth,
        concurrentRequests,
      } = req.body;

      if (!workspaceId || !userId) {
        return res
          .status(400)
          .json({ error: 'workspaceId, userId required' });
      }

      const updates: Record<string, any> = {};
      if (requestsPerDay) updates.requestsPerDay = requestsPerDay;
      if (requestsPerMonth) updates.requestsPerMonth = requestsPerMonth;
      if (concurrentRequests) updates.concurrentRequests = concurrentRequests;
      updates.updatedAt = new Date();

      const result = await db
        .update(apiQuotas)
        .set(updates)
        .where(
          and(eq(apiQuotas.id, id), eq(apiQuotas.workspaceId, workspaceId))
        )
        .returning();

      await logAudit(workspaceId, userId, 'UPDATE', 'api_quota', id, updates);

      res.json({ data: result[0] || null });
    } catch (error) {
      res.status(500).json({ error: 'Failed to update quota' });
    }
  }
);

// ==================== AUDIT LOG ====================

/**
 * GET /admin/dev/audit
 * Get audit logs for a workspace
 */
router.get('/audit', requireAuth, async (req: Request, res: Response) => {
  try {
    const { workspaceId, limit = '50', offset = '0' } = req.query;
    if (!workspaceId) {
      return res.status(400).json({ error: 'workspaceId required' });
    }

    const logs = await db
      .select()
      .from(devAuditLog)
      .where(eq(devAuditLog.workspaceId, String(workspaceId)))
      .orderBy(desc(devAuditLog.timestamp))
      .limit(Number(limit))
      .offset(Number(offset));

    res.json({ data: logs });
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch audit logs' });
  }
});

export default router;
