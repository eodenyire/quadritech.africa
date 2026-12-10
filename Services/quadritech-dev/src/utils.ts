import crypto from "crypto";

export function generateApiKey(): string {
  return `key_${crypto.randomBytes(16).toString("hex")}`;
}

export function generateApiSecret(): string {
  return `secret_${crypto.randomBytes(32).toString("hex")}`;
}

export function generateClientId(): string {
  return `client_${crypto.randomBytes(12).toString("hex")}`;
}

export function generateClientSecret(): string {
  return `secret_${crypto.randomBytes(32).toString("hex")}`;
}
