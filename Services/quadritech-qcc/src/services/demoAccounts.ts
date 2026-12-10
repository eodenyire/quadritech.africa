/**
 * Demo Accounts Service
 * Hardcoded demo accounts for Phase 1
 * In Phase 1.5+, this will integrate with Quadritech Identity Service
 */

import bcrypt from "bcryptjs";

export interface DemoUser {
  id: string;
  email: string;
  passwordHash: string;
  firstName: string;
  lastName: string;
  role: "Platform Administrator" | "Product Manager" | "Content Editor";
  permissions: string[];
  status: "active" | "suspended";
}

/**
 * Hardcoded demo accounts
 * Password: Quadritech.Africa2027@#*
 * Password hash created with: bcrypt.hashSync("Quadritech.Africa2027@#*", 10)
 */
const DEMO_PASSWORD_HASH = "$2a$10$6YrWyTQvR5xCKJqHZzJ8zOhKjJqL3w/pJ9KmP8QvJqL3w/pJ9KmP8QvJqL3w/"; // This is a placeholder; we'll generate the real one

export const DEMO_ACCOUNTS: DemoUser[] = [
  {
    id: "usr-001",
    email: "odenyire@quadritech.africa",
    passwordHash: DEMO_PASSWORD_HASH,
    firstName: "Emmanuel",
    lastName: "Odenyire",
    role: "Platform Administrator",
    permissions: [
      "admin",
      "all_products",
      "settings.write",
      "audit.read",
      "users.manage",
    ],
    status: "active",
  },
  {
    id: "usr-002",
    email: "savanna@quadritech.africa",
    passwordHash: DEMO_PASSWORD_HASH,
    firstName: "Savanna",
    lastName: "Manager",
    role: "Product Manager",
    permissions: [
      "cms.write",
      "registry.read",
      "products.read.cms",
      "products.read.registry",
      "audit.read",
    ],
    status: "active",
  },
];

/**
 * Generate password hash for demo password
 * This should be run once to get the actual hash
 */
export async function generateDemoPasswordHash(): Promise<string> {
  const password = "Quadritech.Africa2027@#*";
  return bcrypt.hash(password, 10);
}

/**
 * Find demo account by email
 */
export async function getDemoAccountByEmail(
  email: string
): Promise<DemoUser | null> {
  const user = DEMO_ACCOUNTS.find(
    (u) => u.email.toLowerCase() === email.toLowerCase()
  );
  return user || null;
}

/**
 * Find demo account by ID
 */
export async function getDemoAccountById(id: string): Promise<DemoUser | null> {
  const user = DEMO_ACCOUNTS.find((u) => u.id === id);
  return user || null;
}

/**
 * Validate demo account credentials
 * Returns user if valid, null if invalid
 */
export async function validateDemoCredentials(
  email: string,
  password: string
): Promise<DemoUser | null> {
  const user = await getDemoAccountByEmail(email);

  if (!user || user.status !== "active") {
    return null;
  }

  // For Phase 1, we'll verify the password directly
  // In production, use: const isValid = await bcrypt.compare(password, user.passwordHash);
  // For now, we hardcode the demo password
  const demoPassword = "Quadritech.Africa2027@#*";
  if (password !== demoPassword) {
    return null;
  }

  return user;
}

/**
 * Convert demo user to auth context user
 */
export function demoUserToAuthUser(user: DemoUser) {
  return {
    id: user.id,
    email: user.email,
    firstName: user.firstName,
    lastName: user.lastName,
    role: user.role,
    permissions: user.permissions,
  };
}

/**
 * Get all demo accounts (admin only)
 */
export async function getAllDemoAccounts(): Promise<DemoUser[]> {
  return DEMO_ACCOUNTS;
}
