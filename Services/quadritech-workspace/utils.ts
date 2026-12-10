import { randomBytes } from "crypto";

/**
 * Generate URL-friendly slug from text
 */
export function generateSlug(text: string): string {
  return text
    .toLowerCase()
    .trim()
    .replace(/[^\w\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .slice(0, 100);
}

/**
 * Generate secure random token for invitations
 */
export function generateToken(length: number = 32): string {
  return randomBytes(length).toString("hex");
}

/**
 * Calculate resource usage percentage
 */
export function calculateUsagePercentage(used: number, allocated: number): number {
  if (allocated === 0) return 0;
  return Math.round((used / allocated) * 100);
}

/**
 * Check if resource usage is critical (>80%)
 */
export function isResourceCritical(used: number, allocated: number): boolean {
  return calculateUsagePercentage(used, allocated) > 80;
}

/**
 * Format date to ISO string
 */
export function formatDate(date: Date | null): string | null {
  return date ? new Date(date).toISOString() : null;
}

/**
 * Mask email for display (john@example.com -> j***@example.com)
 */
export function maskEmail(email: string): string {
  const [name, domain] = email.split("@");
  if (!domain) return email;
  return `${name[0]}***@${domain}`;
}

/**
 * Validate email format
 */
export function isValidEmail(email: string): boolean {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return emailRegex.test(email);
}

/**
 * Generate workspace invite link
 */
export function generateInviteLink(baseUrl: string, token: string, workspaceSlug: string): string {
  const url = new URL(`/workspaces/${workspaceSlug}/invite`, baseUrl);
  url.searchParams.set("token", token);
  return url.toString();
}

/**
 * Map role to display name
 */
export function getRoleDisplayName(role: string): string {
  const roleMap: Record<string, string> = {
    owner: "Owner",
    admin: "Administrator",
    member: "Member",
    viewer: "Viewer",
    lead: "Team Lead",
  };
  return roleMap[role] || role;
}

/**
 * Map resource type to display name
 */
export function getResourceDisplayName(resourceType: string): string {
  const typeMap: Record<string, string> = {
    api_calls: "API Calls",
    storage_gb: "Storage (GB)",
    seats: "Team Seats",
    concurrent_connections: "Concurrent Connections",
  };
  return typeMap[resourceType] || resourceType;
}

/**
 * Map audit action to display name
 */
export function getActionDisplayName(action: string): string {
  const actionMap: Record<string, string> = {
    create: "Created",
    update: "Updated",
    delete: "Deleted",
    archive: "Archived",
    invite_member: "Invited Member",
    remove_member: "Removed Member",
    update_role: "Updated Role",
    allocate_resource: "Allocated Resource",
    update_settings: "Updated Settings",
  };
  return actionMap[action] || action;
}

/**
 * Calculate time remaining until expiry
 */
export function getTimeRemaining(expiryDate: Date): string {
  const now = new Date();
  const diff = expiryDate.getTime() - now.getTime();

  if (diff < 0) return "Expired";

  const days = Math.floor(diff / (1000 * 60 * 60 * 24));
  const hours = Math.floor((diff % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));

  if (days > 0) return `${days}d ${hours}h`;
  return `${hours}h`;
}

/**
 * Sanitize object for safe JSON output (remove sensitive data)
 */
export function sanitizeForOutput<T extends Record<string, any>>(obj: T): T {
  const sanitized = { ...obj };

  // Remove sensitive fields
  delete sanitized.password;
  delete sanitized.token;
  delete sanitized.secret;
  delete sanitized.apiKey;

  return sanitized;
}
