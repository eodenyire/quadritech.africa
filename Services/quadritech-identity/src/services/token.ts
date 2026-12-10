import { SignJWT, jwtVerify, errors as joseErrors } from "jose";
import { getDb } from "@/db/client";
import { tokens, identityUsers } from "@/db/schema";
import { hashToken, generateToken } from "@/crypto";
import { eq, and } from "drizzle-orm";
import { nanoid } from "nanoid";

const ISSUER = process.env.IDENTITY_ISSUER || "https://identity.quadritech.dev";
const SECRET = new TextEncoder().encode(
  process.env.JWT_SECRET || "dev-secret-change-in-production"
);

interface TokenPayload {
  sub: string; // user ID
  aud?: string; // audience (client ID)
  scope?: string;
  iat?: number;
  exp?: number;
  iss?: string;
}

/**
 * Create an access token (JWT)
 */
export async function createAccessToken(
  userId: number,
  clientId: string,
  scope: string = "openid profile email",
  expiresInSeconds: number = 3600
): Promise<string> {
  const now = Math.floor(Date.now() / 1000);
  const expiresAt = now + expiresInSeconds;

  const token = await new SignJWT({
    sub: userId.toString(),
    aud: clientId,
    scope,
    type: "access",
  })
    .setProtectedHeader({ alg: "HS256", typ: "JWT" })
    .setIssuer(ISSUER)
    .setIssuedAt(now)
    .setExpirationTime(expiresAt)
    .sign(SECRET);

  // Store token reference in database
  const db = getDb();
  const tokenHash = hashToken(token);
  const tokenId = nanoid();

  await db.insert(tokens).values({
    id: tokenId,
    userId,
    clientId,
    tokenType: "access",
    scope,
    tokenHash,
    expiresAt: new Date(expiresAt * 1000),
  });

  return token;
}

/**
 * Create a refresh token
 */
export async function createRefreshToken(
  userId: number,
  clientId: string,
  scope: string = "openid profile email",
  expiresInSeconds: number = 604800 // 7 days
): Promise<string> {
  const now = Math.floor(Date.now() / 1000);
  const expiresAt = now + expiresInSeconds;

  const token = await new SignJWT({
    sub: userId.toString(),
    aud: clientId,
    scope,
    type: "refresh",
  })
    .setProtectedHeader({ alg: "HS256", typ: "JWT" })
    .setIssuer(ISSUER)
    .setIssuedAt(now)
    .setExpirationTime(expiresAt)
    .sign(SECRET);

  // Store token reference
  const db = getDb();
  const tokenHash = hashToken(token);
  const tokenId = nanoid();

  await db.insert(tokens).values({
    id: tokenId,
    userId,
    clientId,
    tokenType: "refresh",
    scope,
    tokenHash,
    expiresAt: new Date(expiresAt * 1000),
  });

  return token;
}

/**
 * Create an ID token (OIDC)
 */
export async function createIdToken(
  userId: number,
  clientId: string,
  nonce?: string,
  expiresInSeconds: number = 3600
): Promise<string> {
  const db = getDb();

  // Fetch user data for token claims
  const [user] = await db
    .select()
    .from(identityUsers)
    .where(eq(identityUsers.id, userId))
    .limit(1);

  if (!user) {
    throw new Error("User not found");
  }

  const now = Math.floor(Date.now() / 1000);
  const expiresAt = now + expiresInSeconds;

  const claims: Record<string, unknown> = {
    sub: userId.toString(),
    aud: clientId,
    type: "id",
    email: user.email,
    email_verified: user.emailVerified,
    name: user.displayName || `${user.givenName || ""} ${user.familyName || ""}`.trim(),
    given_name: user.givenName,
    family_name: user.familyName,
    picture: user.picture,
    locale: user.locale,
    updated_at: Math.floor(user.updatedAt.getTime() / 1000),
  };

  if (nonce) {
    claims.nonce = nonce;
  }

  const token = await new SignJWT(claims)
    .setProtectedHeader({ alg: "HS256", typ: "JWT" })
    .setIssuer(ISSUER)
    .setIssuedAt(now)
    .setExpirationTime(expiresAt)
    .sign(SECRET);

  return token;
}

/**
 * Verify and decode a JWT
 */
export async function verifyToken(token: string): Promise<TokenPayload> {
  try {
    const verified = await jwtVerify(token, SECRET, {
      issuer: ISSUER,
    });
    return verified.payload as TokenPayload;
  } catch (error) {
    if (error instanceof joseErrors.JWTExpired) {
      throw new Error("Token expired");
    }
    if (error instanceof joseErrors.JWTInvalid) {
      throw new Error("Invalid token");
    }
    throw error;
  }
}

/**
 * Revoke a token
 */
export async function revokeToken(tokenHash: string): Promise<void> {
  const db = getDb();
  await db
    .update(tokens)
    .set({ revokedAt: new Date() })
    .where(eq(tokens.tokenHash, tokenHash));
}

/**
 * Check if a token is revoked
 */
export async function isTokenRevoked(tokenHash: string): Promise<boolean> {
  const db = getDb();
  const result = await db
    .select()
    .from(tokens)
    .where(and(eq(tokens.tokenHash, tokenHash), eq(tokens.revokedAt, null)))
    .limit(1);

  return result.length === 0;
}

/**
 * Revoke all tokens for a user (logout)
 */
export async function revokeUserTokens(userId: number): Promise<void> {
  const db = getDb();
  await db
    .update(tokens)
    .set({ revokedAt: new Date() })
    .where(eq(tokens.userId, userId));
}
