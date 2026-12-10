import express from "express";
import { getDb } from "@/db/client";
import { oauthClients, identityUsers } from "@/db/schema";
import { eq, and } from "drizzle-orm";
import {
  createAuthorizationCode,
  exchangeAuthorizationCode,
  authenticatePassword,
  isSessionValid,
} from "@/services/auth";
import { createAccessToken, createIdToken, verifyToken } from "@/services/token";
import { getUserPermissions, getUserRoles } from "@/services/user";
import { userHasMfaEnabled } from "@/services/mfa";
import crypto from "crypto";

const router = express.Router();

/**
 * GET /.well-known/openid-configuration
 * OIDC Discovery endpoint
 */
router.get("/.well-known/openid-configuration", (req, res) => {
  const issuer = process.env.IDENTITY_ISSUER || "https://identity.quadritech.dev";

  res.json({
    issuer,
    authorization_endpoint: `${issuer}/oidc/authorize`,
    token_endpoint: `${issuer}/oidc/token`,
    userinfo_endpoint: `${issuer}/oidc/userinfo`,
    logout_endpoint: `${issuer}/oidc/logout`,
    revocation_endpoint: `${issuer}/oidc/revoke`,
    jwks_uri: `${issuer}/oidc/jwks`,
    scopes_supported: ["openid", "profile", "email", "phone", "address", "offline_access"],
    response_types_supported: ["code", "id_token", "token", "id_token token", "code id_token", "code token", "code id_token token"],
    grant_types_supported: ["authorization_code", "refresh_token", "implicit", "hybrid"],
    subject_types_supported: ["public"],
    id_token_signing_alg_values_supported: ["HS256"],
    response_modes_supported: ["query", "fragment", "form_post"],
    token_endpoint_auth_methods_supported: ["client_secret_basic", "client_secret_post"],
    code_challenge_methods_supported: ["S256", "plain"],
    request_parameter_supported: false,
    request_uri_parameter_supported: false,
    claims_supported: [
      "sub",
      "aud",
      "email",
      "email_verified",
      "name",
      "given_name",
      "family_name",
      "picture",
      "locale",
      "updated_at",
    ],
    claim_types_supported: ["normal"],
    service_documentation: `${issuer}/docs`,
  });
});

/**
 * GET /oidc/authorize
 * Authorization endpoint - initiates OAuth2/OIDC flow
 */
router.get("/oidc/authorize", async (req, res) => {
  try {
    const {
      client_id,
      redirect_uri,
      response_type = "code",
      scope = "openid profile email",
      state,
      nonce,
      prompt,
      max_age,
      ui_locales,
      id_token_hint,
      login_hint,
      acr_values,
      code_challenge,
      code_challenge_method,
    } = req.query as Record<string, string>;

    // Validate client
    const db = getDb();
    const [client] = await db
      .select()
      .from(oauthClients)
      .where(and(eq(oauthClients.id, client_id), eq(oauthClients.isActive, true)))
      .limit(1);

    if (!client) {
      return res.status(400).json({ error: "invalid_client" });
    }

    // Validate redirect URI
    if (!client.redirectUris.includes(redirect_uri)) {
      return res.status(400).json({ error: "invalid_redirect_uri" });
    }

    // Check response type
    if (!client.responseTypes.includes(response_type)) {
      return res.status(400).json({ error: "unsupported_response_type" });
    }

    // Check scopes
    const requestedScopes = scope.split(" ");
    const validScopes = requestedScopes.every((s) =>
      client.allowedScopes.includes(s)
    );
    if (!validScopes) {
      return res.status(400).json({ error: "invalid_scope" });
    }

    // Check if user is authenticated
    const sessionId = req.cookies.session_id;
    const isAuthenticated = sessionId && (await isSessionValid(sessionId));

    if (!isAuthenticated || prompt === "login") {
      // Redirect to login
      const params = new URLSearchParams({
        client_id,
        redirect_uri,
        response_type,
        scope,
        ...(state && { state }),
        ...(nonce && { nonce }),
        ...(code_challenge && { code_challenge }),
        ...(code_challenge_method && { code_challenge_method }),
      });

      return res.redirect(`/login?${params.toString()}`);
    }

    // Extract user ID from session
    // In a real implementation, you'd fetch this from the session store
    const userId = parseInt(req.cookies.user_id || "0");
    if (!userId) {
      const params = new URLSearchParams({
        client_id,
        redirect_uri,
        response_type,
        scope,
        ...(state && { state }),
        ...(nonce && { nonce }),
      });
      return res.redirect(`/login?${params.toString()}`);
    }

    // Check if MFA is required
    const user = await (async () => {
      const result = await db
        .select()
        .from(identityUsers)
        .where(eq(identityUsers.id, userId))
        .limit(1);
      return result[0];
    })();

    if (!user) {
      return res.status(400).json({ error: "invalid_request" });
    }

    const hasMfa = await userHasMfaEnabled(userId);
    if (hasMfa && !req.cookies.mfa_verified) {
      // Redirect to MFA verification
      const params = new URLSearchParams({
        client_id,
        redirect_uri,
        response_type,
        scope,
        ...(state && { state }),
        ...(nonce && { nonce }),
      });
      return res.redirect(`/mfa?${params.toString()}`);
    }

    // Authorization granted, generate authorization code
    const code = await createAuthorizationCode(
      userId,
      client_id,
      redirect_uri,
      scope,
      nonce,
      code_challenge,
      code_challenge_method as "S256" | "plain"
    );

    const responseParams = new URLSearchParams({
      code,
      ...(state && { state }),
    });

    res.redirect(`${redirect_uri}?${responseParams.toString()}`);
  } catch (error) {
    console.error("Authorization error:", error);
    res.status(400).json({ error: "server_error" });
  }
});

/**
 * POST /oidc/token
 * Token endpoint - exchanges code for tokens
 */
router.post("/oidc/token", async (req, res) => {
  try {
    const {
      grant_type,
      code,
      client_id,
      client_secret,
      redirect_uri,
      refresh_token,
      code_verifier,
      username,
      password,
      scope = "openid profile email",
    } = req.body;

    // Validate client authentication
    const db = getDb();
    const [client] = await db
      .select()
      .from(oauthClients)
      .where(and(eq(oauthClients.id, client_id), eq(oauthClients.isActive, true)))
      .limit(1);

    if (!client) {
      return res.status(401).json({ error: "invalid_client" });
    }

    // Verify client secret
    const bcrypt = require("bcryptjs");
    const isValidSecret = await bcrypt.compare(client_secret, client.clientSecret);
    if (!isValidSecret) {
      return res.status(401).json({ error: "invalid_client" });
    }

    // Handle different grant types
    if (grant_type === "authorization_code") {
      const tokens = await exchangeAuthorizationCode(
        code,
        client_id,
        redirect_uri,
        code_verifier
      );

      return res.json({
        access_token: tokens.accessToken,
        refresh_token: tokens.refreshToken,
        id_token: tokens.idToken,
        token_type: tokens.tokenType,
        expires_in: tokens.expiresIn,
      });
    }

    if (grant_type === "refresh_token") {
      // Verify refresh token and issue new access token
      const payload = await verifyToken(refresh_token);

      if (payload.type !== "refresh") {
        return res.status(400).json({ error: "invalid_grant" });
      }

      const userId = parseInt(payload.sub);
      const accessToken = await createAccessToken(userId, client_id, scope, 3600);

      return res.json({
        access_token: accessToken,
        token_type: "Bearer",
        expires_in: 3600,
      });
    }

    if (grant_type === "password") {
      // Resource Owner Password Credentials flow (not recommended)
      if (!client.grantTypes.includes("password")) {
        return res.status(400).json({ error: "unsupported_grant_type" });
      }

      const { user } = await authenticatePassword(
        username,
        password,
        req.ip || "unknown",
        req.headers["user-agent"] || "unknown"
      );

      const accessToken = await createAccessToken(user.id, client_id, scope, 3600);
      const refreshToken = await createAccessToken(user.id, client_id, scope, 604800);
      const idToken = await createIdToken(user.id, client_id, undefined, 3600);

      return res.json({
        access_token: accessToken,
        refresh_token: refreshToken,
        id_token: idToken,
        token_type: "Bearer",
        expires_in: 3600,
      });
    }

    res.status(400).json({ error: "unsupported_grant_type" });
  } catch (error) {
    console.error("Token error:", error);
    res.status(400).json({ error: "invalid_request" });
  }
});

/**
 * GET /oidc/userinfo
 * UserInfo endpoint - returns authenticated user's profile
 */
router.get("/oidc/userinfo", async (req, res) => {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      return res.status(401).json({ error: "unauthorized" });
    }

    const token = authHeader.substring(7);
    const payload = await verifyToken(token);

    const db = getDb();
    const [user] = await db
      .select()
      .from(identityUsers)
      .where(eq(identityUsers.id, parseInt(payload.sub)))
      .limit(1);

    if (!user) {
      return res.status(401).json({ error: "unauthorized" });
    }

    res.json({
      sub: user.id.toString(),
      email: user.email,
      email_verified: user.emailVerified,
      name: user.displayName,
      given_name: user.givenName,
      family_name: user.familyName,
      picture: user.picture,
      locale: user.locale,
      updated_at: Math.floor(user.updatedAt.getTime() / 1000),
    });
  } catch (error) {
    console.error("UserInfo error:", error);
    res.status(401).json({ error: "unauthorized" });
  }
});

/**
 * GET /oidc/logout
 * Logout endpoint
 */
router.get("/oidc/logout", (req, res) => {
  const { id_token_hint, post_logout_redirect_uri } = req.query as Record<
    string,
    string
  >;

  // Clear session cookies
  res.clearCookie("session_id");
  res.clearCookie("user_id");
  res.clearCookie("mfa_verified");

  // Redirect to post_logout_redirect_uri if provided, otherwise to home
  const redirectUri = post_logout_redirect_uri || "/";
  res.redirect(redirectUri);
});

/**
 * POST /oidc/revoke
 * Token revocation endpoint
 */
router.post("/oidc/revoke", async (req, res) => {
  try {
    const { token, client_id, client_secret } = req.body;

    // Verify client
    const db = getDb();
    const [client] = await db
      .select()
      .from(oauthClients)
      .where(eq(oauthClients.id, client_id))
      .limit(1);

    if (!client) {
      return res.status(401).json({ error: "invalid_client" });
    }

    // Verify client secret
    const bcrypt = require("bcryptjs");
    const isValidSecret = await bcrypt.compare(client_secret, client.clientSecret);
    if (!isValidSecret) {
      return res.status(401).json({ error: "invalid_client" });
    }

    // Revoke token (in production, actually revoke the token)
    // For now, just acknowledge

    res.status(200).end();
  } catch (error) {
    console.error("Revoke error:", error);
    res.status(400).json({ error: "invalid_request" });
  }
});

/**
 * GET /oidc/jwks
 * JSON Web Key Set endpoint
 */
router.get("/oidc/jwks", (req, res) => {
  // In production, return your actual signing key public key
  res.json({
    keys: [
      {
        kty: "oct",
        kid: "dev-key",
        use: "sig",
        alg: "HS256",
        k: Buffer.from(
          process.env.JWT_SECRET || "dev-secret-change-in-production"
        ).toString("base64"),
      },
    ],
  });
});

export default router;
