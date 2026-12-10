import { describe, expect, it } from "vitest";
import type { TrpcContext } from "../_core/context";
import { appRouter } from "../routers";
import { WORKSPACE_IDENTITY_UNAVAILABLE } from "./access";

const baseContext: TrpcContext = {
  req: {} as TrpcContext["req"],
  res: {} as TrpcContext["res"],
  user: null,
  workspaceIdentity: null,
};

describe("Workspace tRPC boundary", () => {
  it("returns only closed readiness to a public caller", async () => {
    const caller = appRouter.createCaller(baseContext);
    await expect(caller.workspace.readiness()).resolves.toEqual({
      identityConfigured: false,
      access: "closed",
      reason: "identity_not_ready",
    });
  });

  it("rejects a session request without a validated Identity principal", async () => {
    const caller = appRouter.createCaller(baseContext);
    await expect(caller.workspace.session()).rejects.toMatchObject({
      code: "UNAUTHORIZED",
      message: WORKSPACE_IDENTITY_UNAVAILABLE,
    });
  });

  it("does not treat the existing Manus global admin role as Workspace Identity", async () => {
    const caller = appRouter.createCaller({
      ...baseContext,
      user: {
        id: 1,
        openId: "manus-user-1",
        name: "Review Admin",
        email: "admin@example.test",
        loginMethod: "manus",
        role: "admin",
        createdAt: new Date(0),
        updatedAt: new Date(0),
        lastSignedIn: new Date(0),
      },
    });
    await expect(caller.workspace.session()).rejects.toMatchObject({
      code: "UNAUTHORIZED",
      message: WORKSPACE_IDENTITY_UNAVAILABLE,
    });
  });
});
