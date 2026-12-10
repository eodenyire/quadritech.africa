/**
 * Products Router
 * tRPC procedures for product launcher (list products, launch product)
 */

import { z } from "zod";
import { TRPCError } from "@trpc/server";
import { protectedProcedure, router } from "../init";
import { generateToken } from "../../services/jwtService";
import { logProductLaunch } from "../../services/auditService";

/**
 * Product metadata for launcher
 * In Phase 2+, this will come from Product Registry
 */
const PRODUCT_REGISTRY = [
  {
    id: "prod-001",
    code: "quadritech-identity",
    name: "Identity Service",
    description: "Authentication & Authorization",
    icon: "🔐",
    status: "available",
    owner: "Platform Team",
    health: "healthy",
  },
  {
    id: "prod-002",
    code: "quadritech-workspace",
    name: "Workspace Service",
    description: "Team & Project Management",
    icon: "👥",
    status: "available",
    owner: "Workspace Team",
    health: "healthy",
  },
  {
    id: "prod-003",
    code: "quadritech-ai",
    name: "AI Service",
    description: "Machine Learning & AI Processing",
    icon: "🤖",
    status: "available",
    owner: "AI Team",
    health: "healthy",
  },
  {
    id: "prod-004",
    code: "quadritech-operations",
    name: "Operations Service",
    description: "Business Processes & Workflows",
    icon: "⚙️",
    status: "available",
    owner: "Operations Team",
    health: "healthy",
  },
  {
    id: "prod-005",
    code: "quadritech-security",
    name: "Security Service",
    description: "Compliance & Access Control",
    icon: "🛡️",
    status: "available",
    owner: "Security Team",
    health: "healthy",
  },
  {
    id: "prod-006",
    code: "quadritech-dev",
    name: "Developer Service",
    description: "Dev Tools & SDKs",
    icon: "👨‍💻",
    status: "available",
    owner: "Developer Platform Team",
    health: "healthy",
  },
  {
    id: "prod-007",
    code: "quadritech-flow",
    name: "Flow Service",
    description: "Automation & Orchestration",
    icon: "🔄",
    status: "available",
    owner: "Flow Team",
    health: "healthy",
  },
  {
    id: "prod-008",
    code: "quadritech-api",
    name: "API Service",
    description: "API Gateway & Management",
    icon: "🔌",
    status: "available",
    owner: "API Team",
    health: "healthy",
  },
  {
    id: "prod-009",
    code: "quadritech-cloud",
    name: "Cloud Service",
    description: "Infrastructure & Deployment",
    icon: "☁️",
    status: "available",
    owner: "Cloud Team",
    health: "healthy",
  },
  {
    id: "prod-010",
    code: "quadritech-data",
    name: "Data Service",
    description: "Data Management & Analytics",
    icon: "📊",
    status: "available",
    owner: "Data Team",
    health: "healthy",
  },
  {
    id: "prod-011",
    code: "quadritech-agents",
    name: "Agents Service",
    description: "Autonomous Agent Management",
    icon: "🦾",
    status: "available",
    owner: "AI Agents Team",
    health: "healthy",
  },
  {
    id: "prod-012",
    code: "quadritech-endpoints",
    name: "Endpoints Service",
    description: "Endpoint Protection",
    icon: "🔒",
    status: "available",
    owner: "Security Team",
    health: "healthy",
  },
];

/**
 * Check if user has permission to access a product
 */
function hasProductAccess(
  permissions: string[],
  productCode: string
): boolean {
  // Platform administrators have access to all products
  if (permissions.includes("admin")) {
    return true;
  }

  // Check for explicit product permissions
  if (permissions.includes("all_products")) {
    return true;
  }

  // Check for product-specific permission
  if (permissions.includes(`product.${productCode}`)) {
    return true;
  }

  // Product managers can access CMS and registry
  if (productCode === "cms" && permissions.includes("cms.write")) {
    return true;
  }
  if (productCode === "registry" && permissions.includes("registry.read")) {
    return true;
  }

  return false;
}

/**
 * Products Router
 */
export const productsRouter = router({
  /**
   * List all products (filtered by user permissions)
   */
  list: protectedProcedure.query(async ({ ctx }) => {
    if (!ctx.user) {
      throw new TRPCError({
        code: "UNAUTHORIZED",
        message: "Authentication required",
      });
    }

    // Filter products by user permissions
    const filtered = PRODUCT_REGISTRY.filter((product) =>
      hasProductAccess(ctx.user!.roles, product.code)
    );

    return {
      products: filtered.map((p) => ({
        id: p.id,
        code: p.code,
        name: p.name,
        description: p.description,
        icon: p.icon,
        status: p.status,
        owner: p.owner,
        health: p.health,
      })),
      total: filtered.length,
    };
  }),

  /**
   * Get single product details
   */
  get: protectedProcedure
    .input(
      z.object({
        code: z.string(),
      })
    )
    .query(async ({ input, ctx }) => {
      if (!ctx.user) {
        throw new TRPCError({
          code: "UNAUTHORIZED",
          message: "Authentication required",
        });
      }

      const product = PRODUCT_REGISTRY.find((p) => p.code === input.code);

      if (!product) {
        throw new TRPCError({
          code: "NOT_FOUND",
          message: `Product not found: ${input.code}`,
        });
      }

      // Check access
      if (!hasProductAccess(ctx.user.roles, product.code)) {
        throw new TRPCError({
          code: "FORBIDDEN",
          message: "Access denied to this product",
        });
      }

      return product;
    }),

  /**
   * Launch a product (SSO handoff)
   * Returns redirect URL with SSO token
   */
  launch: protectedProcedure
    .input(
      z.object({
        code: z.string(),
      })
    )
    .mutation(async ({ input, ctx }) => {
      if (!ctx.user) {
        throw new TRPCError({
          code: "UNAUTHORIZED",
          message: "Authentication required",
        });
      }

      const product = PRODUCT_REGISTRY.find((p) => p.code === input.code);

      if (!product) {
        throw new TRPCError({
          code: "NOT_FOUND",
          message: `Product not found: ${input.code}`,
        });
      }

      // Check access
      if (!hasProductAccess(ctx.user.roles, product.code)) {
        await logProductLaunch(ctx.user.id, product.code, {
          status: "failure",
          error: "Access denied",
          correlation_id: ctx.correlationId,
        });

        throw new TRPCError({
          code: "FORBIDDEN",
          message: "Access denied to this product",
        });
      }

      // Generate SSO token for the product
      // This token is used to authenticate with the product without re-entering credentials
      const { token: ssoToken } = await generateToken({
        sub: ctx.user.id,
        email: ctx.user.email,
        firstName: ctx.user.firstName,
        lastName: ctx.user.lastName,
        role: ctx.user.roles[0] || "user",
        permissions: ctx.user.roles,
      });

      // Log product launch
      await logProductLaunch(ctx.user.id, product.code, {
        status: "success",
        correlation_id: ctx.correlationId,
      });

      // Return redirect URL
      // In production, this would be the actual product's admin URL
      const redirectUrl = `/admin/${product.code}?token=${ssoToken}`;

      return {
        success: true,
        product: {
          code: product.code,
          name: product.name,
        },
        redirectUrl,
        ssoToken, // Also return token for client-side use if needed
      };
    }),

  /**
   * Get product health status
   */
  getHealth: protectedProcedure
    .input(
      z.object({
        code: z.string(),
      })
    )
    .query(async ({ input }) => {
      const product = PRODUCT_REGISTRY.find((p) => p.code === input.code);

      if (!product) {
        throw new TRPCError({
          code: "NOT_FOUND",
          message: `Product not found: ${input.code}`,
        });
      }

      return {
        code: product.code,
        name: product.name,
        status: product.status,
        health: product.health,
        lastChecked: new Date().toISOString(),
      };
    }),

  /**
   * Get all products health (dashboard view)
   */
  getHealthDashboard: protectedProcedure.query(async () => {
    return {
      products: PRODUCT_REGISTRY.map((p) => ({
        code: p.code,
        name: p.name,
        status: p.status,
        health: p.health,
        icon: p.icon,
      })),
      timestamp: new Date().toISOString(),
      totalProducts: PRODUCT_REGISTRY.length,
      healthyProducts: PRODUCT_REGISTRY.filter((p) => p.health === "healthy")
        .length,
      degradedProducts: PRODUCT_REGISTRY.filter((p) => p.health === "degraded")
        .length,
      downProducts: PRODUCT_REGISTRY.filter((p) => p.health === "down").length,
    };
  }),
});
