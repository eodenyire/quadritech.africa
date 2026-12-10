import { describe, expect, it } from "vitest";
import { TRPCError } from "@trpc/server";
import {
  assertWorkspaceRole,
  assertWorkspaceTenant,
  getWorkspaceReadiness,
  requireWorkspaceIdentity,
  WORKSPACE_IDENTITY_UNAVAILABLE,
  type WorkspaceIdentity,
} from "./access";

const identity: WorkspaceIdentity = {
  issuer: "https://identity.example.test",
  subject: "subject-001",
  tenantId: "tenant-a",
  roles: ["tenant_admin", "member"],
};

function expectCode(operation: () => unknown, code: TRPCError["code"]) {
  try {
    operation();
    throw new Error(`Expected a ${code} error`);
  } catch (error) {
    expect(error).toBeInstanceOf(TRPCError);
    expect((error as TRPCError).code).toBe(code);
  }
}

describe("Workspace Identity boundary", () => {
  it("denies missing Identity principals with an explicit unavailable state", () => {
    expectCode(() => requireWorkspaceIdentity(null), "UNAUTHORIZED");
    expect(() => requireWorkspaceIdentity(null)).toThrow(WORKSPACE_IDENTITY_UNAVAILABLE);
  });

  it("rejects incomplete normalized principals", () => {
    expectCode(() => requireWorkspaceIdentity({ ...identity, subject: " " }), "UNAUTHORIZED");
    expectCode(() => requireWorkspaceIdentity({ ...identity, issuer: "" }), "UNAUTHORIZED");
    expectCode(() => requireWorkspaceIdentity({ ...identity, tenantId: "" }), "UNAUTHORIZED");
  });

  it("accepts a complete principal supplied by the future trusted adapter", () => {
    expect(requireWorkspaceIdentity(identity)).toEqual(identity);
  });
});

describe("Workspace tenant and role authorization", () => {
  it("permits the active tenant and rejects a different tenant", () => {
    expect(assertWorkspaceTenant(identity, "tenant-a")).toEqual(identity);
    expectCode(() => assertWorkspaceTenant(identity, "tenant-b"), "FORBIDDEN");
    expectCode(() => assertWorkspaceTenant(identity, ""), "FORBIDDEN");
  });

  it("permits explicitly assigned roles and rejects missing roles", () => {
    expect(assertWorkspaceRole(identity, ["tenant_admin"])).toEqual(identity);
    expectCode(() => assertWorkspaceRole(identity, ["platform_operator"]), "FORBIDDEN");
    expectCode(() => assertWorkspaceRole(identity, []), "FORBIDDEN");
  });

  it("reports Workspace closed until the Identity integration is implemented", () => {
    expect(getWorkspaceReadiness()).toEqual({
      identityConfigured: false,
      access: "closed",
      reason: "identity_not_ready",
    });
  });
});
