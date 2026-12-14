import { randomBytes, scrypt as scryptCb, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";

const scrypt = promisify(scryptCb) as (
  password: string,
  salt: Buffer,
  keylen: number,
) => Promise<Buffer>;

/**
 * URL-safe share token. 16 bytes of entropy rendered base64url gives a
 * 22-character token that is not feasibly guessable, which is what stands
 * between an "unlisted" file and the public.
 */
export function generateShareToken(): string {
  return randomBytes(16).toString("base64url");
}

/** Hash a share password as scrypt, stored as `scrypt:<salt>:<hash>`. */
export async function hashSharePassword(password: string): Promise<string> {
  const salt = randomBytes(16);
  const derived = await scrypt(password, salt, 64);
  return `scrypt:${salt.toString("base64")}:${derived.toString("base64")}`;
}

/** Constant-time check of a share password against its stored hash. */
export async function verifySharePassword(
  password: string,
  stored: string | null,
): Promise<boolean> {
  if (!stored) return false;
  const parts = stored.split(":");
  if (parts.length !== 3 || parts[0] !== "scrypt") return false;
  try {
    const salt = Buffer.from(parts[1], "base64");
    const expected = Buffer.from(parts[2], "base64");
    const derived = await scrypt(password, salt, expected.length);
    return (
      derived.length === expected.length && timingSafeEqual(derived, expected)
    );
  } catch {
    return false;
  }
}
