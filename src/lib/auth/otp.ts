import crypto from "crypto";

const PENDING_AUTH_COOKIE_NAME = "racik_pending_auth";
const OTP_EXPIRY_SECONDS = 600; // 10 minutes

/**
 * Secret key for encrypting and signing pending login sessions.
 * Falls back safely to a derivation from SUPABASE_ANON_KEY if explicit secret is not set.
 */
function getEncryptionKey(): Buffer {
  const secret =
    process.env.AUTH_SECRET ||
    process.env.SUPABASE_SERVICE_ROLE_KEY ||
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
    "racik-default-secure-server-auth-key-32b!";
  return crypto.createHash("sha256").update(secret).digest();
}

/**
 * Generates a cryptographically secure 6-digit numeric OTP code.
 */
export function generateSecureOtp(): string {
  return crypto.randomInt(100000, 1000000).toString();
}

/**
 * Generates a random cryptographic salt.
 */
export function generateOtpSalt(): string {
  return crypto.randomBytes(16).toString("hex");
}

/**
 * Hashes an OTP code with its salt using SHA-256.
 */
export function hashOtp(code: string, salt: string): string {
  return crypto
    .createHash("sha256")
    .update(code.trim() + salt)
    .digest("hex");
}

/**
 * Encrypts arbitrary session data using AES-256-GCM.
 */
export function encryptSessionPayload(data: unknown): string {
  const key = getEncryptionKey();
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv("aes-256-gcm", key, iv);

  const json = JSON.stringify(data);
  let encrypted = cipher.update(json, "utf8", "base64");
  encrypted += cipher.final("base64");
  const authTag = cipher.getAuthTag();

  return `${iv.toString("base64")}:${authTag.toString("base64")}:${encrypted}`;
}

/**
 * Decrypts session data encrypted by encryptSessionPayload.
 */
export function decryptSessionPayload<T = unknown>(encryptedPayload: string): T | null {
  try {
    const [ivB64, tagB64, cipherB64] = encryptedPayload.split(":");
    if (!ivB64 || !tagB64 || !cipherB64) return null;

    const key = getEncryptionKey();
    const iv = Buffer.from(ivB64, "base64");
    const authTag = Buffer.from(tagB64, "base64");
    const decipher = crypto.createDecipheriv("aes-256-gcm", key, iv);
    decipher.setAuthTag(authTag);

    let decrypted = decipher.update(cipherB64, "base64", "utf8");
    decrypted += decipher.final("utf8");

    return JSON.parse(decrypted) as T;
  } catch {
    return null;
  }
}

export interface PendingAuthData {
  challengeId: string;
  userId: string;
  maskedEmail: string;
  next?: string;
  issuedAt: number;
}

/**
 * Serializes and signs the pending authentication cookie payload.
 */
export function signPendingAuthCookie(data: PendingAuthData): string {
  return encryptSessionPayload(data);
}

/**
 * Verifies and parses the pending authentication cookie payload.
 */
export function verifyPendingAuthCookie(cookieValue: string): PendingAuthData | null {
  const data = decryptSessionPayload<PendingAuthData>(cookieValue);
  if (!data || !data.challengeId || !data.userId) return null;

  // Check 10-minute expiry
  const now = Math.floor(Date.now() / 1000);
  if (now - data.issuedAt > OTP_EXPIRY_SECONDS) {
    return null;
  }

  return data;
}

/**
 * Masks an email for safe display (e.g. "barista@racik.id" -> "b***a@racik.id").
 */
export function maskEmail(email: string): string {
  if (!email || !email.includes("@")) return "***";
  const [local, domain] = email.split("@");
  if (!local || !domain) return "***";

  let maskedLocal = local;
  if (local.length <= 2) {
    maskedLocal = local[0] + "*";
  } else {
    maskedLocal = local[0] + "*".repeat(Math.max(1, local.length - 2)) + local[local.length - 1];
  }

  return `${maskedLocal}@${domain}`;
}

/**
 * Validates a redirect URL to prevent open redirect vulnerabilities.
 * Only allows internal paths starting with a single '/' and not '//' or backslashes.
 */
export function getSafeRedirectUrl(requestedUrl: string | null | undefined): string {
  if (!requestedUrl) return "/";
  const trimmed = requestedUrl.trim();
  if (trimmed.startsWith("/") && !trimmed.startsWith("//") && !trimmed.includes("\\")) {
    return trimmed;
  }
  return "/";
}

export { PENDING_AUTH_COOKIE_NAME, OTP_EXPIRY_SECONDS };
