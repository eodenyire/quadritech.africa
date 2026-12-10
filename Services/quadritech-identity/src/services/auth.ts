import { getDb } from "@/db/client";
import {
  identityUsers,
  sessions,
  authorizationCodes,
  passwordResetTokens,
  emailVerificationTokens,
} from "@/db/schema";
import { verifyPassword, generateToken, hashToken } from "@/crypto";
import {
  createAccessToken,
  createRefreshToken,
  createIdToken,
  verifyToken,
} from "./token";
import { eq, and, gt } from "drizzle-orm";
import { nanoid } from "nanoid";
import type { Session } from "@/db/schema";

const SESSION_IDLE_TIMEOUT = 30 * 60 * 1000; // 30 minutes
const SESSION_ABSOLUTE_TIMEOUT = 24 * 60 * 60 * 1000; // 24 hours

/**
 * Authenticate user with username/email and password
 */
export async function authenticatePassword(
  usernameOrEmail: string,
  password: string,
  ipAddress: string,
  userAgent: string
): Promise<{ user: typeof identityUsers.$inferSelect; sessionId: string }> {
  const db = getDb();
  const lowerValue = usernameOrEmail.toLowerCase();

  // Find user
  const [user] = await db
    .select()
    .from(identityUsers)
    .where(
      (sql) =>
        sql`LOWER(${identityUsers.username}) = ${lowerValue} OR LOWER(${identityUsers.email}) = ${lowerValue}`
    )
    .limit(1);

  if (!user) {
    throw new Error("Invalid credentials");
  }

  // Check if account is locked
  if (user.lockedUntil && user.lockedUntil > new Date()) {
    throw new Error("Account is locked");
  }

  // Check if account is active
  if (user.status !== "active") {
    throw new Error("Account is not active");
  }

  // Verify password
  if (!user.passwordHash) {
    throw new Error("Password authentication not available for this user");
  }

  const isValid = await verifyPassword(password, user.passwordHash);
  if (!isValid) {
    // Increment failed attempts
    const newAttempts = (user.loginAttempts || 0) + 1;

    if (newAttempts >= 5) {
      await (await db)
        .update(identityUsers)
        .set({
          loginAttempts: newAttempts,
          lockedUntil: new Date(Date.now() + 15 * 60 * 1000),
        })
        .where(eq(identityUsers.id, user.id));

      throw new Error("Too many failed attempts. Account locked for 15 minutes.");
    } else {
      await db
        .update(identityUsers)
        .set({ loginAttempts: newAttempts })
        .where(eq(identityUsers.id, user.id));
    }

    throw new Error("Invalid credentials");
  }

  // Reset login attempts
  await db
    .update(identityUsers)
    .set({
      loginAttempts: 0,
      lastLoginAt: new Date(),
      lastLoginIp: ipAddress,
    })
    .where(eq(identityUsers.id, user.id));

  // Create session
  const sessionId = nanoid();
  const expiresAt = new Date(Date.now() + SESSION_ABSOLUTE_TIMEOUT);

  await db.insert(sessions).values({
    id: sessionId,
    userId: user.id,
    ipAddress,
    userAgent,
    expiresAt,
    lastActivityAt: new Date(),
  });

  return { user, sessionId };
}

/**
 * Create a session
 */
export async function createSession(
  userId: number,
  ipAddress: string,
  userAgent: string,
  deviceName?: string,
  clientId?: string
): Promise<Session> {
  const db = getDb();
  const sessionId = nanoid();
  const expiresAt = new Date(Date.now() + SESSION_ABSOLUTE_TIMEOUT);

  const [session] = await db
    .insert(sessions)
    .values({
      id: sessionId,
      userId,
      ipAddress,
      userAgent,
      deviceName,
      clientId,
      expiresAt,
      lastActivityAt: new Date(),
    })
    .$returningData();

  return session;
}

/**
 * Get session
 */
export async function getSession(sessionId: string): Promise<Session | null> {
  const db = getDb();

  const [session] = await db
    .select()
    .from(sessions)
    .where(and(eq(sessions.id, sessionId), eq(sessions.isActive, true)))
    .limit(1);

  return session || null;
}

/**
 * Check session validity (timeout, idle timeout)
 */
export async function isSessionValid(sessionId: string): Promise<boolean> {
  const session = await getSession(sessionId);

  if (!session) {
    return false;
  }

  const now = new Date();

  // Check absolute timeout
  if (session.expiresAt < now) {
    return false;
  }

  // Check idle timeout
  const idleThreshold = new Date(Date.now() - SESSION_IDLE_TIMEOUT);
  if (session.lastActivityAt < idleThreshold) {
    // Session is idle, invalidate it
    const db = getDb();
    await db
      .update(sessions)
      .set({ isActive: false })
      .where(eq(sessions.id, sessionId));

    return false;
  }

  return true;
}

/**
 * Update session activity (refresh idle timeout)
 */
export async function updateSessionActivity(sessionId: string): Promise<void> {
  const db = getDb();

  await db
    .update(sessions)
    .set({ lastActivityAt: new Date() })
    .where(eq(sessions.id, sessionId));
}

/**
 * Invalidate session (logout)
 */
export async function invalidateSession(sessionId: string): Promise<void> {
  const db = getDb();

  await db
    .update(sessions)
    .set({ isActive: false })
    .where(eq(sessions.id, sessionId));
}

/**
 * Create authorization code (for OAuth/OIDC flow)
 */
export async function createAuthorizationCode(
  userId: number,
  clientId: string,
  redirectUri: string,
  scope: string,
  nonce?: string,
  codeChallenge?: string,
  codeChallengeMethod?: "S256" | "plain"
): Promise<string> {
  const db = getDb();
  const code = generateToken(32);
  const codeHash = hashToken(code);
  const codeId = nanoid();
  const expiresAt = new Date(Date.now() + 10 * 60 * 1000); // 10 minutes

  await db.insert(authorizationCodes).values({
    id: codeId,
    userId,
    clientId,
    codeHash,
    redirectUri,
    scope,
    nonce,
    codeChallenge,
    codeChallengeMethod,
    expiresAt,
  });

  return code;
}

/**
 * Exchange authorization code for tokens
 */
export async function exchangeAuthorizationCode(
  code: string,
  clientId: string,
  redirectUri: string,
  codeVerifier?: string
): Promise<{
  accessToken: string;
  refreshToken: string;
  idToken: string;
  expiresIn: number;
  tokenType: string;
}> {
  const db = getDb();
  const codeHash = hashToken(code);

  // Find the authorization code
  const [authCode] = await db
    .select()
    .from(authorizationCodes)
    .where(
      and(
        eq(authorizationCodes.codeHash, codeHash),
        eq(authorizationCodes.clientId, clientId),
        eq(authorizationCodes.redirectUri, redirectUri),
        gt(authorizationCodes.expiresAt, new Date())
      )
    )
    .limit(1);

  if (!authCode) {
    throw new Error("Invalid authorization code");
  }

  // Verify PKCE if used
  if (authCode.codeChallenge && codeVerifier) {
    if (authCode.codeChallengeMethod === "S256") {
      const crypto = require("crypto");
      const hash = crypto
        .createHash("sha256")
        .update(codeVerifier)
        .digest("base64")
        .replace(/\+/g, "-")
        .replace(/\//g, "_")
        .replace(/=/g, "");

      if (hash !== authCode.codeChallenge) {
        throw new Error("Invalid code verifier");
      }
    } else if (authCode.codeChallengeMethod === "plain") {
      if (codeVerifier !== authCode.codeChallenge) {
        throw new Error("Invalid code verifier");
      }
    }
  }

  // Create tokens
  const accessToken = await createAccessToken(
    authCode.userId,
    clientId,
    authCode.scope,
    3600
  );

  const refreshToken = await createRefreshToken(
    authCode.userId,
    clientId,
    authCode.scope,
    604800
  );

  const idToken = await createIdToken(
    authCode.userId,
    clientId,
    authCode.nonce,
    3600
  );

  // Mark authorization code as used
  await db
    .update(authorizationCodes)
    .set({ usedAt: new Date() })
    .where(eq(authorizationCodes.id, authCode.id));

  return {
    accessToken,
    refreshToken,
    idToken,
    expiresIn: 3600,
    tokenType: "Bearer",
  };
}

/**
 * Request password reset
 */
export async function requestPasswordReset(email: string): Promise<string> {
  const db = getDb();

  const [user] = await db
    .select()
    .from(identityUsers)
    .where(eq(identityUsers.email, email.toLowerCase()))
    .limit(1);

  if (!user) {
    throw new Error("User not found");
  }

  const token = generateToken(32);
  const tokenHash = hashToken(token);
  const tokenId = nanoid();
  const expiresAt = new Date(Date.now() + 60 * 60 * 1000); // 1 hour

  await db.insert(passwordResetTokens).values({
    id: tokenId,
    userId: user.id,
    tokenHash,
    expiresAt,
  });

  return token;
}

/**
 * Reset password with token
 */
export async function resetPasswordWithToken(
  token: string,
  newPassword: string
): Promise<void> {
  const db = getDb();
  const tokenHash = hashToken(token);

  const [resetToken] = await db
    .select()
    .from(passwordResetTokens)
    .where(
      and(
        eq(passwordResetTokens.tokenHash, tokenHash),
        gt(passwordResetTokens.expiresAt, new Date())
      )
    )
    .limit(1);

  if (!resetToken) {
    throw new Error("Invalid or expired reset token");
  }

  if (resetToken.usedAt) {
    throw new Error("Reset token already used");
  }

  // Hash and set new password
  const bcrypt = require("bcryptjs");
  const passwordHash = await bcrypt.hash(newPassword, 12);

  await db
    .update(identityUsers)
    .set({
      passwordHash,
      passwordChangedAt: new Date(),
    })
    .where(eq(identityUsers.id, resetToken.userId));

  // Mark token as used
  await db
    .update(passwordResetTokens)
    .set({ usedAt: new Date() })
    .where(eq(passwordResetTokens.id, resetToken.id));
}

/**
 * Request email verification
 */
export async function requestEmailVerification(
  userId: number,
  email: string
): Promise<string> {
  const db = getDb();

  const token = generateToken(32);
  const tokenHash = hashToken(token);
  const tokenId = nanoid();
  const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000); // 24 hours

  await db.insert(emailVerificationTokens).values({
    id: tokenId,
    userId,
    email: email.toLowerCase(),
    tokenHash,
    expiresAt,
  });

  return token;
}

/**
 * Verify email with token
 */
export async function verifyEmailWithToken(token: string): Promise<void> {
  const db = getDb();
  const tokenHash = hashToken(token);

  const [verifyToken] = await db
    .select()
    .from(emailVerificationTokens)
    .where(
      and(
        eq(emailVerificationTokens.tokenHash, tokenHash),
        gt(emailVerificationTokens.expiresAt, new Date())
      )
    )
    .limit(1);

  if (!verifyToken) {
    throw new Error("Invalid or expired verification token");
  }

  if (verifyToken.verifiedAt) {
    throw new Error("Email already verified");
  }

  await db
    .update(identityUsers)
    .set({
      email: verifyToken.email,
      emailVerified: true,
    })
    .where(eq(identityUsers.id, verifyToken.userId));

  await db
    .update(emailVerificationTokens)
    .set({ verifiedAt: new Date() })
    .where(eq(emailVerificationTokens.id, verifyToken.id));
}
