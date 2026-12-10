import { getDB } from "../db/client";
import { entitlements } from "../db/schema";
import { eq, and, gt } from "drizzle-orm";
import { nanoid } from "nanoid";

/**
 * Entitlement Service
 * 
 * Manages which products (from 12-service ecosystem) are available to which tenants.
 * This is the authorization layer for product access.
 */

export interface EntitlementCheckOptions {
  tenant_id: string;
  product_id: string;
  min_tier?: string;
}

/**
 * Check if tenant has access to product
 */
export async function checkEntitlement({
  tenant_id,
  product_id,
  min_tier,
}: EntitlementCheckOptions): Promise<boolean> {
  const db = await getDB();

  const entitlement = await db
    .select()
    .from(entitlements)
    .where(
      and(
        eq(entitlements.tenant_id, tenant_id),
        eq(entitlements.product_id, product_id),
        eq(entitlements.status, "active"),
        gt(entitlements.valid_until, new Date())
      )
    )
    .limit(1);

  if (!entitlement.length) return false;

  // Check tier requirement
  if (min_tier) {
    const tierHierarchy: Record<string, number> = {
      free: 0,
      starter: 1,
      professional: 2,
      enterprise: 3,
    };

    const tenantTier = tierHierarchy[entitlement[0].tier] || 0;
    const minTier = tierHierarchy[min_tier] || 0;

    return tenantTier >= minTier;
  }

  return true;
}

/**
 * Grant product entitlement to tenant
 */
export async function grantEntitlement({
  tenant_id,
  product_id,
  tier = "free",
  valid_from = new Date(),
  valid_until,
}: {
  tenant_id: string;
  product_id: string;
  tier?: string;
  valid_from?: Date;
  valid_until?: Date;
}) {
  const db = await getDB();

  // Set default expiry to 1 year
  const expiryDate =
    valid_until || new Date(valid_from.getTime() + 365 * 24 * 60 * 60 * 1000);

  const entitlement = {
    id: nanoid(),
    tenant_id,
    product_id,
    tier,
    status: "active" as const,
    valid_from,
    valid_until: expiryDate,
  };

  await db.insert(entitlements).values(entitlement);

  return entitlement;
}

/**
 * Revoke product entitlement
 */
export async function revokeEntitlement({
  tenant_id,
  product_id,
}: {
  tenant_id: string;
  product_id: string;
}) {
  const db = await getDB();

  await db
    .update(entitlements)
    .set({ status: "revoked" })
    .where(
      and(
        eq(entitlements.tenant_id, tenant_id),
        eq(entitlements.product_id, product_id)
      )
    );

  return { success: true };
}

/**
 * List tenant entitlements
 */
export async function listTenantEntitlements(tenant_id: string) {
  const db = await getDB();

  const ents = await db
    .select()
    .from(entitlements)
    .where(eq(entitlements.tenant_id, tenant_id));

  return ents;
}

/**
 * List product entitlements (which tenants have access)
 */
export async function listProductEntitlements(product_id: string) {
  const db = await getDB();

  const ents = await db
    .select()
    .from(entitlements)
    .where(
      and(
        eq(entitlements.product_id, product_id),
        eq(entitlements.status, "active")
      )
    );

  return ents;
}
