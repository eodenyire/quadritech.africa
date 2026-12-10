/**
 * Seed database with demo data
 * Run with: npx tsx src/db/seed.ts
 */

import { getDb } from "./client";
import {
  identityUsers,
  roles,
  userRoles,
  oauthClients,
  identitySettings,
} from "./schema";
import { hashPassword } from "@/crypto";
import bcrypt from "bcryptjs";

async function seed() {
  const db = getDb();

  console.log("🌱 Seeding database...");

  try {
    // 1. Create system roles
    console.log("Creating roles...");

    const adminRole = await db
      .insert(roles)
      .values({
        name: "admin",
        description: "System administrator with full access",
        permissions: ["identity:*", "audit:*"],
        isSystemRole: true,
      })
      .$returningData()
      .then((r) => r[0]);

    const userRole = await db
      .insert(roles)
      .values({
        name: "user",
        description: "Regular user",
        permissions: ["identity:profile:read", "identity:profile:write"],
        isSystemRole: true,
      })
      .$returningData()
      .then((r) => r[0]);

    const viewerRole = await db
      .insert(roles)
      .values({
        name: "viewer",
        description: "Read-only access",
        permissions: ["identity:profile:read", "audit:read"],
        isSystemRole: true,
      })
      .$returningData()
      .then((r) => r[0]);

    console.log(
      `✓ Created 3 roles: admin (${adminRole.id}), user (${userRole.id}), viewer (${viewerRole.id})`
    );

    // 2. Create demo users
    console.log("Creating demo users...");

    const adminUser = await db
      .insert(identityUsers)
      .values({
        username: "admin",
        email: "admin@quadritech.dev",
        emailVerified: true,
        displayName: "Admin User",
        givenName: "Admin",
        familyName: "User",
        userType: "staff",
        status: "active",
        passwordHash: await hashPassword("admin123"),
        locale: "en-US",
        timezone: "UTC",
      })
      .$returningData()
      .then((r) => r[0]);

    const demoUser = await db
      .insert(identityUsers)
      .values({
        username: "demo",
        email: "demo@quadritech.dev",
        emailVerified: true,
        displayName: "Demo User",
        givenName: "Demo",
        familyName: "User",
        userType: "customer",
        status: "active",
        passwordHash: await hashPassword("demo123"),
        locale: "en-US",
        timezone: "UTC",
      })
      .$returningData()
      .then((r) => r[0]);

    const aiAgent = await db
      .insert(identityUsers)
      .values({
        username: "ai-assistant",
        email: "ai@quadritech.dev",
        emailVerified: true,
        displayName: "AI Assistant",
        userType: "ai_agent",
        status: "active",
        locale: "en-US",
        timezone: "UTC",
      })
      .$returningData()
      .then((r) => r[0]);

    console.log(
      `✓ Created 3 users: admin (${adminUser.id}), demo (${demoUser.id}), ai (${aiAgent.id})`
    );

    // 3. Assign roles to users
    console.log("Assigning roles...");

    await db.insert(userRoles).values({
      userId: adminUser.id,
      roleId: adminRole.id,
      grantedAt: new Date(),
    });

    await db.insert(userRoles).values({
      userId: demoUser.id,
      roleId: userRole.id,
      grantedAt: new Date(),
    });

    await db.insert(userRoles).values({
      userId: aiAgent.id,
      roleId: viewerRole.id,
      grantedAt: new Date(),
    });

    console.log("✓ Role assignments complete");

    // 4. Create OAuth client for Command Center
    console.log("Creating OAuth clients...");

    const qccClientSecret = await bcrypt.hash("qcc-secret-change-in-production", 12);

    const qccClient = await db
      .insert(oauthClients)
      .values({
        id: "qcc-client",
        clientName: "Quadritech Command Center",
        clientDescription: "Main admin console for Quadritech ecosystem",
        clientSecret: qccClientSecret,
        redirectUris: [
          "http://localhost:3000/auth/callback",
          "https://qcc.quadritech.dev/auth/callback",
        ],
        allowedScopes: ["openid", "profile", "email", "offline_access"],
        clientType: "confidential",
        grantTypes: ["authorization_code", "refresh_token"],
        responseTypes: ["code"],
        authenticationMethod: "client_secret_basic",
        createdBy: adminUser.id,
        isActive: true,
      })
      .$returningData()
      .then((r) => r[0]);

    console.log(`✓ Created OAuth client: ${qccClient.id}`);

    // 5. Create settings
    console.log("Creating settings...");

    await db.insert(identitySettings).values({
      key: "password_min_length",
      value: "8",
      valueType: "number",
      description: "Minimum password length",
      updatedBy: adminUser.id,
      updatedAt: new Date(),
    });

    await db.insert(identitySettings).values({
      key: "password_max_age_days",
      value: "90",
      valueType: "number",
      description: "Maximum password age in days",
      updatedBy: adminUser.id,
      updatedAt: new Date(),
    });

    await db.insert(identitySettings).values({
      key: "mfa_required_for_admin",
      value: "true",
      valueType: "boolean",
      description: "Require MFA for admin users",
      updatedBy: adminUser.id,
      updatedAt: new Date(),
    });

    console.log("✓ Settings created");

    console.log("\n✅ Database seeded successfully!\n");
    console.log("Demo credentials:");
    console.log("  Admin:    admin@quadritech.dev / admin123");
    console.log("  Demo:     demo@quadritech.dev / demo123");
    console.log("\nOAuth Client:");
    console.log("  Client ID: qcc-client");
    console.log("  Client Secret: qcc-secret-change-in-production");
  } catch (error) {
    console.error("❌ Seeding failed:", error);
    process.exit(1);
  }
}

seed();
