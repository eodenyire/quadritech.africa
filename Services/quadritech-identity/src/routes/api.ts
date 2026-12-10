import express from "express";
import { z } from "zod";
import {
  createUser,
  getUserById,
  updateUser,
  changePassword,
  getUserPermissions,
  searchUsers,
  listUsers,
  assignRoleToUser,
  revokeRoleFromUser,
} from "@/services/user";
import {
  authenticatePassword,
  invalidateSession,
  requestPasswordReset,
  resetPasswordWithToken,
} from "@/services/auth";
import {
  registerTotpDevice,
  verifyTotpDevice,
  verifyTotpCode,
  getUserMfaDevices,
  removeMfaDevice,
} from "@/services/mfa";
import { isSessionValid, updateSessionActivity } from "@/services/auth";

const router = express.Router();

// Middleware: Verify session
const requireAuth = async (
  req: express.Request,
  res: express.Response,
  next: express.NextFunction
) => {
  const sessionId = req.cookies.session_id;
  const userId = req.cookies.user_id;

  if (!sessionId || !userId) {
    return res.status(401).json({ error: "Unauthorized" });
  }

  if (!(await isSessionValid(sessionId))) {
    return res.status(401).json({ error: "Session expired" });
  }

  await updateSessionActivity(sessionId);

  req.user = {
    id: parseInt(userId),
    sessionId,
  };

  next();
};

declare global {
  namespace Express {
    interface Request {
      user?: { id: number; sessionId: string };
    }
  }
}

// Middleware: Verify permission
const requirePermission = (permission: string) => {
  return async (
    req: express.Request,
    res: express.Response,
    next: express.NextFunction
  ) => {
    if (!req.user) {
      return res.status(401).json({ error: "Unauthorized" });
    }

    const permissions = await getUserPermissions(req.user.id);
    if (!permissions.includes(permission)) {
      return res.status(403).json({ error: "Forbidden" });
    }

    next();
  };
};

/**
 * POST /api/auth/login
 * Authenticate with username/email and password
 */
router.post(
  "/api/auth/login",
  async (req: express.Request, res: express.Response) => {
    try {
      const { username, password } = req.body;

      if (!username || !password) {
        return res
          .status(400)
          .json({ error: "Username and password required" });
      }

      const { user, sessionId } = await authenticatePassword(
        username,
        password,
        req.ip || "unknown",
        req.headers["user-agent"] || "unknown"
      );

      res.cookie("session_id", sessionId, {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        sameSite: "strict",
        maxAge: 24 * 60 * 60 * 1000,
      });

      res.cookie("user_id", user.id.toString(), {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        sameSite: "strict",
      });

      res.json({
        user: {
          id: user.id,
          username: user.username,
          email: user.email,
          displayName: user.displayName,
        },
      });
    } catch (error) {
      console.error("Login error:", error);
      res.status(401).json({
        error:
          error instanceof Error ? error.message : "Authentication failed",
      });
    }
  }
);

/**
 * POST /api/auth/logout
 * Logout (invalidate session)
 */
router.post("/api/auth/logout", requireAuth, async (req, res) => {
  try {
    if (req.user) {
      await invalidateSession(req.user.sessionId);
    }

    res.clearCookie("session_id");
    res.clearCookie("user_id");
    res.clearCookie("mfa_verified");

    res.json({ message: "Logged out" });
  } catch (error) {
    console.error("Logout error:", error);
    res.status(500).json({ error: "Logout failed" });
  }
});

/**
 * POST /api/auth/password-reset/request
 * Request password reset
 */
router.post("/api/auth/password-reset/request", async (req, res) => {
  try {
    const { email } = req.body;

    if (!email) {
      return res.status(400).json({ error: "Email required" });
    }

    const token = await requestPasswordReset(email);

    // In production, send email with reset link
    console.log(`Password reset token for ${email}: ${token}`);

    res.json({
      message: "Password reset email sent",
      token, // For demo purposes; don't expose in production
    });
  } catch (error) {
    // Don't leak whether email exists
    res.json({ message: "If email exists, password reset sent" });
  }
});

/**
 * POST /api/auth/password-reset/verify
 * Reset password with token
 */
router.post("/api/auth/password-reset/verify", async (req, res) => {
  try {
    const { token, password } = req.body;

    if (!token || !password) {
      return res
        .status(400)
        .json({ error: "Token and password required" });
    }

    await resetPasswordWithToken(token, password);

    res.json({ message: "Password reset successfully" });
  } catch (error) {
    console.error("Password reset error:", error);
    res.status(400).json({
      error:
        error instanceof Error ? error.message : "Password reset failed",
    });
  }
});

/**
 * POST /api/auth/password-change
 * Change password (authenticated)
 */
router.post("/api/auth/password-change", requireAuth, async (req, res) => {
  try {
    const { oldPassword, newPassword } = req.body;

    if (!req.user) {
      return res.status(401).json({ error: "Unauthorized" });
    }

    if (!oldPassword || !newPassword) {
      return res
        .status(400)
        .json({ error: "Old and new passwords required" });
    }

    await changePassword(req.user.id, oldPassword, newPassword, req.user.id);

    res.json({ message: "Password changed" });
  } catch (error) {
    console.error("Password change error:", error);
    res.status(400).json({
      error:
        error instanceof Error ? error.message : "Password change failed",
    });
  }
});

/**
 * GET /api/users/me
 * Get current user profile
 */
router.get("/api/users/me", requireAuth, async (req, res) => {
  try {
    if (!req.user) {
      return res.status(401).json({ error: "Unauthorized" });
    }

    const user = await getUserById(req.user.id);

    if (!user) {
      return res.status(404).json({ error: "User not found" });
    }

    res.json({
      id: user.id,
      username: user.username,
      email: user.email,
      displayName: user.displayName,
      givenName: user.givenName,
      familyName: user.familyName,
      picture: user.picture,
      userType: user.userType,
    });
  } catch (error) {
    console.error("Get user error:", error);
    res.status(500).json({ error: "Failed to get user" });
  }
});

/**
 * PUT /api/users/me
 * Update current user profile
 */
router.put("/api/users/me", requireAuth, async (req, res) => {
  try {
    if (!req.user) {
      return res.status(401).json({ error: "Unauthorized" });
    }

    const { displayName, givenName, familyName, picture, locale, timezone } =
      req.body;

    const updated = await updateUser(req.user.id, {
      displayName,
      givenName,
      familyName,
      picture,
      locale,
      timezone,
    });

    res.json({
      id: updated.id,
      username: updated.username,
      email: updated.email,
      displayName: updated.displayName,
    });
  } catch (error) {
    console.error("Update user error:", error);
    res.status(500).json({ error: "Failed to update user" });
  }
});

/**
 * GET /api/users (admin)
 * List users
 */
router.get(
  "/api/users",
  requireAuth,
  requirePermission("identity:user:read"),
  async (req, res) => {
    try {
      const { limit = "20", offset = "0", status } = req.query;

      const users = await listUsers(
        parseInt(limit as string),
        parseInt(offset as string),
        status as string
      );

      res.json({ users });
    } catch (error) {
      console.error("List users error:", error);
      res.status(500).json({ error: "Failed to list users" });
    }
  }
);

/**
 * GET /api/users/search
 */
router.get("/api/users/search", requireAuth, async (req, res) => {
  try {
    const { q = "", limit = "20", offset = "0" } = req.query;

    const users = await searchUsers(
      q as string,
      parseInt(limit as string),
      parseInt(offset as string)
    );

    res.json({ users });
  } catch (error) {
    console.error("Search users error:", error);
    res.status(500).json({ error: "Failed to search users" });
  }
});

/**
 * POST /api/users (admin)
 * Create user
 */
router.post(
  "/api/users",
  requireAuth,
  requirePermission("identity:user:write"),
  async (req, res) => {
    try {
      const {
        username,
        email,
        password,
        displayName,
        givenName,
        familyName,
        userType = "customer",
      } = req.body;

      if (!username || !email) {
        return res
          .status(400)
          .json({ error: "Username and email required" });
      }

      const user = await createUser(
        {
          username,
          email,
          passwordHash: password,
          displayName,
          givenName,
          familyName,
          userType: userType as any,
          status: "active",
          emailVerified: false,
        },
        req.user?.id
      );

      res.status(201).json({
        id: user.id,
        username: user.username,
        email: user.email,
        displayName: user.displayName,
      });
    } catch (error) {
      console.error("Create user error:", error);
      res.status(400).json({
        error: error instanceof Error ? error.message : "Failed to create user",
      });
    }
  }
);

/**
 * GET /api/mfa/devices
 * Get user's MFA devices
 */
router.get("/api/mfa/devices", requireAuth, async (req, res) => {
  try {
    if (!req.user) {
      return res.status(401).json({ error: "Unauthorized" });
    }

    const devices = await getUserMfaDevices(req.user.id);

    res.json({
      devices: devices.map((d) => ({
        id: d.id,
        deviceType: d.deviceType,
        nickname: d.nickname,
        verified: d.verified,
        createdAt: d.createdAt,
      })),
    });
  } catch (error) {
    console.error("Get MFA devices error:", error);
    res.status(500).json({ error: "Failed to get MFA devices" });
  }
});

/**
 * POST /api/mfa/totp/register
 * Register TOTP device
 */
router.post("/api/mfa/totp/register", requireAuth, async (req, res) => {
  try {
    if (!req.user) {
      return res.status(401).json({ error: "Unauthorized" });
    }

    const { nickname = "My Authenticator" } = req.body;

    const { secret, qrCode, backupCodes } = await registerTotpDevice(
      req.user.id,
      nickname
    );

    res.json({
      secret,
      qrCode,
      backupCodes,
      message: "Save your backup codes in a secure location",
    });
  } catch (error) {
    console.error("Register TOTP error:", error);
    res.status(500).json({ error: "Failed to register TOTP device" });
  }
});

/**
 * POST /api/mfa/totp/verify
 * Verify TOTP device
 */
router.post("/api/mfa/totp/verify", requireAuth, async (req, res) => {
  try {
    if (!req.user) {
      return res.status(401).json({ error: "Unauthorized" });
    }

    const { deviceId, code } = req.body;

    if (!deviceId || !code) {
      return res.status(400).json({ error: "Device ID and code required" });
    }

    await verifyTotpDevice(req.user.id, deviceId, code);

    res.json({ message: "TOTP device verified" });
  } catch (error) {
    console.error("Verify TOTP error:", error);
    res.status(400).json({
      error:
        error instanceof Error ? error.message : "Failed to verify TOTP device",
    });
  }
});

/**
 * DELETE /api/mfa/devices/:deviceId
 * Remove MFA device
 */
router.delete("/api/mfa/devices/:deviceId", requireAuth, async (req, res) => {
  try {
    if (!req.user) {
      return res.status(401).json({ error: "Unauthorized" });
    }

    const { deviceId } = req.params;

    await removeMfaDevice(req.user.id, parseInt(deviceId), req.user.id);

    res.json({ message: "MFA device removed" });
  } catch (error) {
    console.error("Remove MFA device error:", error);
    res.status(500).json({ error: "Failed to remove MFA device" });
  }
});

export default router;
