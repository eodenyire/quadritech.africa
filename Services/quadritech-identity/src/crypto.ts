import crypto from "crypto";
import bcrypt from "bcryptjs";

const ENCRYPTION_ALGORITHM = "aes-256-gcm";
const HASH_ALGORITHM = "sha256";
const SALT_ROUNDS = 12;
const ENCODING: BufferEncoding = "hex";

/**
 * Initialize crypto with master encryption key from environment
 */
export function initializeCrypto() {
  const masterKey = process.env.MASTER_ENCRYPTION_KEY;
  if (!masterKey) {
    console.warn(
      "MASTER_ENCRYPTION_KEY not set. Using development-only key. NOT FOR PRODUCTION!"
    );
  }
}

/**
 * Get the master encryption key
 */
function getMasterKey(): Buffer {
  const keyHex =
    process.env.MASTER_ENCRYPTION_KEY ||
    "0".repeat(64); // Dev-only fallback
  if (keyHex.length !== 64) {
    throw new Error("MASTER_ENCRYPTION_KEY must be 64 hex characters (256 bits)");
  }
  return Buffer.from(keyHex, "hex");
}

/**
 * Encrypt sensitive data (at rest) using AES-256-GCM
 * Returns: `${iv}.${encryptedData}.${authTag}` (hex encoded)
 */
export function encryptData(plaintext: string): string {
  const key = getMasterKey();
  const iv = crypto.randomBytes(16); // 128-bit IV
  const cipher = crypto.createCipheriv(ENCRYPTION_ALGORITHM, key, iv);

  let encrypted = cipher.update(plaintext, "utf8", ENCODING);
  encrypted += cipher.final(ENCODING);

  const authTag = cipher.getAuthTag().toString(ENCODING);
  const ivHex = iv.toString(ENCODING);

  return `${ivHex}.${encrypted}.${authTag}`;
}

/**
 * Decrypt data encrypted with encryptData()
 */
export function decryptData(ciphertext: string): string {
  const key = getMasterKey();
  const [ivHex, encrypted, authTagHex] = ciphertext.split(".");

  if (!ivHex || !encrypted || !authTagHex) {
    throw new Error("Invalid ciphertext format");
  }

  const iv = Buffer.from(ivHex, ENCODING);
  const authTag = Buffer.from(authTagHex, ENCODING);

  const decipher = crypto.createDecipheriv(ENCRYPTION_ALGORITHM, key, iv);
  decipher.setAuthTag(authTag);

  let decrypted = decipher.update(encrypted, ENCODING, "utf8");
  decrypted += decipher.final("utf8");

  return decrypted;
}

/**
 * Hash a password using bcrypt
 */
export async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, SALT_ROUNDS);
}

/**
 * Compare a plain password with a bcrypt hash
 */
export async function verifyPassword(
  password: string,
  hash: string
): Promise<boolean> {
  return bcrypt.compare(password, hash);
}

/**
 * Generate a SHA256 hash of a string (for token verification, not passwords)
 */
export function hashToken(token: string): string {
  return crypto.createHash(HASH_ALGORITHM).update(token).digest(ENCODING);
}

/**
 * Generate a random token (URL-safe)
 */
export function generateToken(length: number = 32): string {
  return crypto.randomBytes(length).toString("hex");
}

/**
 * Generate a random code (numeric)
 */
export function generateCode(length: number = 6): string {
  let code = "";
  for (let i = 0; i < length; i++) {
    code += Math.floor(Math.random() * 10);
  }
  return code;
}

/**
 * Constant-time comparison (prevent timing attacks)
 */
export function constantTimeCompare(a: string, b: string): boolean {
  if (a.length !== b.length) {
    return false;
  }
  let result = 0;
  for (let i = 0; i < a.length; i++) {
    result |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return result === 0;
}
