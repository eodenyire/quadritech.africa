import { TRPCError } from "@trpc/server";

/**
 * Normalized server-side principal contract for a future Quadritech Identity adapter.
 * This is not an Identity token/claim schema. Only a configured verifier may populate it.
 */
export type WorkspaceIdentity = Readonly<{
  issuer: string;
  subject: string;
  tenantId: string;
  roles: readonly string[];
}>;

export const WORKSPACE_IDENTITY_UNAVAILABLE =
  "Workspace access is unavailable because Quadritech Identity is not configured.";

/**
 * The current request context intentionally supplies null. Do not populate this from
 * Manus OAuth or from client-supplied headers/tenant IDs. A future Identity adapter
 * must validate the issuer, audience, signature, expiry, nonce/session and membership.
 */
export function requireWorkspaceIdentity(
  identity: WorkspaceIdentity | null | undefined,
): WorkspaceIdentity {
  if (
    !identity ||
    !identity.issuer.trim() ||
    !identity.subject.trim() ||
    !identity.tenantId.trim() ||
    !Array.isArray(identity.roles)
  ) {
    throw new TRPCError({ code: "UNAUTHORIZED", message: WORKSPACE_IDENTITY_UNAVAILABLE });
  }
  return identity;
}

/** A requested tenant must match the active tenant derived from validated membership. */
export function assertWorkspaceTenant(
  identity: WorkspaceIdentity | null | undefined,
  requestedTenantId: string,
): WorkspaceIdentity {
  const principal = requireWorkspaceIdentity(identity);
  if (!requestedTenantId || principal.tenantId !== requestedTenantId) {
    throw new TRPCError({ code: "FORBIDDEN", message: "Workspace tenant access denied." });
  }
  return principal;
}

/** Administrative privileges are evaluated only against the validated principal. */
export function assertWorkspaceRole(
  identity: WorkspaceIdentity | null | undefined,
  allowedRoles: readonly string[],
): WorkspaceIdentity {
  const principal = requireWorkspaceIdentity(identity);
  if (!allowedRoles.some(role => principal.roles.includes(role))) {
    throw new TRPCError({ code: "FORBIDDEN", message: "Workspace role access denied." });
  }
  return principal;
}

/** Safe readiness data for the public access-gate UI; it contains no user or tenant data. */
export function getWorkspaceReadiness() {
  return {
    identityConfigured: false as const,
    access: "closed" as const,
    reason: "identity_not_ready" as const,
  };
}
