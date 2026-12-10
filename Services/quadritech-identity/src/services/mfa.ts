import { getDb } from "@/db/client";
import { mfaDevices, auditLog } from "@/db/schema";
import { generateToken, generateCode, encryptData, decryptData } from "@/crypto";
import { eq, and } from "drizzle-orm";
import { TOTP, Secret } from "otplib";
import QRCode from "qrcode";
import { nanoid } from "nanoid";
import type { MfaDevice, InsertMfaDevice } from "@/db/schema";

const BACKUP_CODES_COUNT = 10;

/**
 * Register TOTP device (authenticator app)
 */
export async function registerTotpDevice(
  userId: number,
  nickname: string
): Promise<{
  secret: string;
  qrCode: string;
  backupCodes: string[];
}> {
  const db = getDb();

  // Generate secret
  const secret = Secret.generateBase32();
  const encryptedSecret = encryptData(secret);

  // Generate backup codes
  const backupCodes = Array.from({ length: BACKUP_CODES_COUNT }, () =>
    generateCode(8)
  );
  const encryptedBackupCodes = encryptData(JSON.stringify(backupCodes));

  // Create device
  const deviceId = nanoid();

  const [device] = await db
    .insert(mfaDevices)
    .values({
      id: parseInt(deviceId.slice(0, 8), 36), // Convert to number
      userId,
      deviceType: "totp",
      nickname,
      secret: encryptedSecret,
      backupCodes: encryptedBackupCodes,
      verified: false,
    } as any)
    .$returningData();

  // Generate QR code
  const otpauth = TOTP.keyuri(
    userId.toString(),
    "Quadritech Identity",
    secret
  );
  const qrCode = await QRCode.toDataURL(otpauth);

  return {
    secret,
    qrCode,
    backupCodes,
  };
}

/**
 * Verify TOTP device
 */
export async function verifyTotpDevice(
  userId: number,
  deviceId: number,
  code: string
): Promise<void> {
  const db = getDb();

  const [device] = await db
    .select()
    .from(mfaDevices)
    .where(
      and(
        eq(mfaDevices.id, deviceId),
        eq(mfaDevices.userId, userId),
        eq(mfaDevices.deviceType, "totp")
      )
    )
    .limit(1);

  if (!device) {
    throw new Error("Device not found");
  }

  if (!device.secret) {
    throw new Error("Device is not properly configured");
  }

  // Decrypt secret
  const secret = decryptData(device.secret);

  // Verify code
  const isValid = TOTP.check(code, secret);
  if (!isValid) {
    throw new Error("Invalid verification code");
  }

  // Mark as verified
  await db
    .update(mfaDevices)
    .set({
      verified: true,
      verifiedAt: new Date(),
    })
    .where(eq(mfaDevices.id, deviceId));

  await logAuditEvent({
    actorId: userId,
    eventType: "mfa.device_verified",
    resourceType: "mfa_device",
    resourceId: deviceId.toString(),
    status: "success",
    details: { deviceType: "totp" },
  });
}

/**
 * Verify TOTP code
 */
export async function verifyTotpCode(
  userId: number,
  code: string
): Promise<MfaDevice | null> {
  const db = getDb();

  const devices = await db
    .select()
    .from(mfaDevices)
    .where(
      and(
        eq(mfaDevices.userId, userId),
        eq(mfaDevices.deviceType, "totp"),
        eq(mfaDevices.verified, true)
      )
    );

  for (const device of devices) {
    if (!device.secret) continue;

    const secret = decryptData(device.secret);
    const isValid = TOTP.check(code, secret);

    if (isValid) {
      await db
        .update(mfaDevices)
        .set({ lastUsedAt: new Date() })
        .where(eq(mfaDevices.id, device.id));

      await logAuditEvent({
        actorId: userId,
        eventType: "mfa.code_verified",
        resourceType: "mfa_device",
        resourceId: device.id.toString(),
        status: "success",
      });

      return device;
    }
  }

  await logAuditEvent({
    actorId: userId,
    eventType: "mfa.code_verification_failed",
    resourceType: "user",
    resourceId: userId.toString(),
    status: "failed",
    statusReason: "Invalid TOTP code",
  });

  return null;
}

/**
 * Verify backup code
 */
export async function verifyBackupCode(
  userId: number,
  code: string
): Promise<MfaDevice | null> {
  const db = getDb();

  const devices = await db
    .select()
    .from(mfaDevices)
    .where(
      and(
        eq(mfaDevices.userId, userId),
        eq(mfaDevices.isBackupCode, true),
        eq(mfaDevices.verified, true)
      )
    );

  for (const device of devices) {
    if (!device.backupCodes) continue;

    const backupCodes = JSON.parse(decryptData(device.backupCodes as string));

    const index = backupCodes.indexOf(code);
    if (index !== -1) {
      // Remove used code
      backupCodes.splice(index, 1);

      // Update device
      const updatedBackupCodes =
        backupCodes.length > 0 ? encryptData(JSON.stringify(backupCodes)) : null;

      await db
        .update(mfaDevices)
        .set({
          backupCodes: updatedBackupCodes,
          lastUsedAt: new Date(),
        })
        .where(eq(mfaDevices.id, device.id));

      await logAuditEvent({
        actorId: userId,
        eventType: "mfa.backup_code_used",
        resourceType: "mfa_device",
        resourceId: device.id.toString(),
        status: "success",
      });

      return device;
    }
  }

  return null;
}

/**
 * Register WebAuthn device (FIDO2)
 */
export async function registerWebAuthnDevice(
  userId: number,
  nickname: string,
  credentialId: string,
  publicKey: string
): Promise<MfaDevice> {
  const db = getDb();

  const [device] = await db
    .insert(mfaDevices)
    .values({
      userId,
      deviceType: "fido2",
      nickname,
      credentialId,
      publicKey,
      verified: true, // WebAuthn verification happens on client
      verifiedAt: new Date(),
    } as any)
    .$returningData();

  await logAuditEvent({
    actorId: userId,
    eventType: "mfa.device_registered",
    resourceType: "mfa_device",
    resourceId: device.id.toString(),
    status: "success",
    details: { deviceType: "fido2" },
  });

  return device;
}

/**
 * Get user's MFA devices
 */
export async function getUserMfaDevices(userId: number): Promise<MfaDevice[]> {
  const db = getDb();

  return db
    .select()
    .from(mfaDevices)
    .where(eq(mfaDevices.userId, userId));
}

/**
 * Remove MFA device
 */
export async function removeMfaDevice(
  userId: number,
  deviceId: number,
  removedBy?: number
): Promise<void> {
  const db = getDb();

  await db
    .delete(mfaDevices)
    .where(
      and(eq(mfaDevices.id, deviceId), eq(mfaDevices.userId, userId))
    );

  await logAuditEvent({
    actorId: removedBy || userId,
    eventType: "mfa.device_removed",
    resourceType: "mfa_device",
    resourceId: deviceId.toString(),
    status: "success",
  });
}

/**
 * Check if user has MFA enabled
 */
export async function userHasMfaEnabled(userId: number): Promise<boolean> {
  const db = getDb();

  const devices = await db
    .select({ id: mfaDevices.id })
    .from(mfaDevices)
    .where(
      and(
        eq(mfaDevices.userId, userId),
        eq(mfaDevices.verified, true)
      )
    )
    .limit(1);

  return devices.length > 0;
}

/**
 * Log audit event
 */
async function logAuditEvent(input: {
  actorId?: number;
  eventType: string;
  resourceType: string;
  resourceId: string;
  status: "success" | "failed" | "denied";
  statusReason?: string;
  details?: Record<string, unknown>;
}): Promise<void> {
  const db = getDb();

  await db.insert(auditLog).values({
    actorId: input.actorId,
    actorType: input.actorId ? "user" : "system",
    eventType: input.eventType,
    resourceType: input.resourceType,
    resourceId: input.resourceId,
    status: input.status,
    statusReason: input.statusReason,
    details: input.details || {},
    correlationId: generateToken(16),
  });
}
