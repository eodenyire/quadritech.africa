/**
 * Integration Guide: Adding WRK Service to Quadritech Platform
 *
 * This file documents how to integrate the Workspace (WRK) service
 * into the main Quadritech application.
 */

import { Router } from "express";
import { appRouter } from "@server/routers";
import { workspaceRouter } from "./workspace.router";
import { createAdminRouter } from "./admin.api";

/**
 * Step 1: Add tRPC router to main application
 *
 * In server/routers.ts:
 *
 * ```typescript
 * import { workspaceRouter } from "@services/quadritech-workspace/workspace.router";
 *
 * export const appRouter = router({
 *   // ... existing routers
 *   wrk: workspaceRouter,  // Add workspace router
 * });
 * ```
 */

/**
 * Step 2: Register REST admin API
 *
 * In server/_core/index.ts:
 *
 * ```typescript
 * import { createAdminRouter } from "@services/quadritech-workspace/admin.api";
 *
 * // Add to Express app after other middleware setup
 * const adminRouter = createAdminRouter();
 * app.use("/admin/workspaces", adminRouter);
 * ```
 */

/**
 * Step 3: Add database schema to migration
 *
 * In drizzle.config.ts, ensure the workspace schema is included:
 *
 * ```typescript
 * import { workspaces, workspaceMembers, ... } from "@services/quadritech-workspace/schema";
 *
 * // Then reference in schema configuration
 * ```
 *
 * Or configure Drizzle to use separate schema files:
 *
 * ```typescript
 * export default defineConfig({
 *   schema: ["./drizzle/schema.ts", "./Services/quadritech-workspace/schema.ts"],
 *   // ...
 * });
 * ```
 */

/**
 * Step 4: Add authentication middleware
 *
 * The workspace routers use the authenticated context from tRPC,
 * which should already validate JWT tokens from Quadritech Identity.
 *
 * Example middleware in server/_core/context.ts:
 *
 * ```typescript
 * import { jwtVerify } from "jose";
 *
 * async function getUserFromToken(req: Request) {
 *   const token = req.cookies[COOKIE_NAME];
 *   if (!token) return null;
 *
 *   try {
 *     const secret = new TextEncoder().encode(process.env.JWT_SECRET!);
 *     const verified = await jwtVerify(token, secret);
 *     return verified.payload as User;
 *   } catch {
 *     return null;
 *   }
 * }
 * ```
 */

/**
 * Step 5: Configure environment variables
 *
 * In .env or deployment config, add:
 *
 * ```
 * # Workspace Service
 * WRK_DATABASE_URL=mysql://user:password@localhost:3306/quadritech
 * WRK_ADMIN_USERS=1,2,3  # Comma-separated user IDs with admin access
 * WRK_INVITATION_BASE_URL=https://app.quadritech.local/workspaces
 * ```
 */

/**
 * Step 6: Run migrations
 *
 * ```bash
 * pnpm db:push
 * ```
 *
 * This will create all workspace tables in the database.
 */

/**
 * Step 7: Add UI routes
 *
 * In client routing (e.g., App.tsx or router configuration):
 *
 * ```typescript
 * import { WorkspaceList } from "@services/quadritech-workspace/WorkspaceList";
 * import { WorkspaceDetail } from "@services/quadritech-workspace/WorkspaceDetail";
 *
 * // Add routes
 * <Route path="/workspaces" component={WorkspaceList} />
 * <Route path="/workspaces/:id" component={WorkspaceDetail} />
 * <Route path="/workspaces/new" component={() => <WorkspaceForm />} />
 * ```
 */

/**
 * Authentication Flow
 *
 * 1. User logs in via Quadritech Identity
 * 2. Identity service issues JWT token
 * 3. Client includes JWT in Authorization header or as cookie
 * 4. tRPC middleware validates JWT token
 * 5. User ID and roles extracted from token claims
 * 6. Workspace operations enforce access control based on membership
 * 7. All actions logged to workspace_audit_log
 */

/**
 * Data Flow
 *
 * Client Request
 *   ↓
 * tRPC Router / REST API
 *   ↓
 * Authentication Middleware (validate JWT)
 *   ↓
 * Authorization Middleware (check workspace membership)
 *   ↓
 * Business Logic (create, update, delete)
 *   ↓
 * Database Operation
 *   ↓
 * Audit Log Entry
 *   ↓
 * Response to Client
 */

/**
 * Example API Usage
 *
 * tRPC Client:
 * ```typescript
 * const workspaces = await trpc.wrk.list.query();
 *
 * const newWorkspace = await trpc.wrk.create.mutate({
 *   name: "My Team",
 *   description: "Team workspace"
 * });
 *
 * await trpc.wrk.members.invite.mutate({
 *   workspaceId: 1,
 *   email: "user@example.com",
 *   role: "admin"
 * });
 * ```
 *
 * REST API:
 * ```bash
 * GET /admin/workspaces
 * GET /admin/workspaces/1
 * POST /admin/workspaces
 * PUT /admin/workspaces/1
 * DELETE /admin/workspaces/1
 * GET /admin/workspaces/1/members
 * GET /admin/workspaces/1/audit
 * GET /admin/workspaces/1/resources
 * ```
 */

/**
 * Testing
 *
 * Run test suite:
 * ```bash
 * pnpm test Services/quadritech-workspace
 * ```
 *
 * Manual testing endpoints:
 * - curl http://localhost:3000/admin/health
 * - curl http://localhost:3000/admin/stats
 * ```
 */

export { workspaceRouter, createAdminRouter };
