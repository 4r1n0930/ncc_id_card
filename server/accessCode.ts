import { createCipheriv, createDecipheriv, createHash, randomBytes } from 'node:crypto';

const ALGORITHM = 'aes-256-gcm';
const IV_BYTES = 12;
const TAG_BYTES = 16;

export function accessKey(): Buffer {
  const secret = process.env.QR_SECRET_KEY?.trim();
  if (!secret) {
    throw new Error('QR_SECRET_KEY is not set. Add a long random secret to .env.');
  }
  if (secret.length < 16) {
    throw new Error('QR_SECRET_KEY must be at least 16 characters long.');
  }
  return createHash('sha256').update(secret).digest();
}

export function encryptAccessCode(value: string): string {
  const iv = randomBytes(IV_BYTES);
  const cipher = createCipheriv(ALGORITHM, accessKey(), iv);
  const encrypted = Buffer.concat([cipher.update(value, 'utf8'), cipher.final()]);
  return Buffer.concat([iv, cipher.getAuthTag(), encrypted]).toString('base64url');
}

export function decryptAccessCode(code: string): string | null {
  try {
    const data = Buffer.from(code, 'base64url');
    if (data.length <= IV_BYTES + TAG_BYTES) return null;
    const iv = data.subarray(0, IV_BYTES);
    const tag = data.subarray(IV_BYTES, IV_BYTES + TAG_BYTES);
    const encrypted = data.subarray(IV_BYTES + TAG_BYTES);
    const decipher = createDecipheriv(ALGORITHM, accessKey(), iv);
    decipher.setAuthTag(tag);
    return Buffer.concat([decipher.update(encrypted), decipher.final()]).toString('utf8');
  } catch {
    return null;
  }
}
