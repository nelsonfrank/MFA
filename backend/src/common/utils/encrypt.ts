import * as crypto from 'crypto';

/**
 * Encrypts a plaintext string using AES-256-CBC.
 * @param text The plaintext string to encrypt.
 * @param keyHex The 32-byte (64 character) hex key.
 * @returns A string in the format iv:ciphertext.
 */
export function encrypt(text: string, keyHex: string): string {
  if (!keyHex || keyHex.length !== 64) {
    throw new Error(
      'TOTP_ENCRYPTION_KEY must be a 32-byte hex string (64 characters)',
    );
  }
  const key = Buffer.from(keyHex, 'hex');
  const iv = crypto.randomBytes(16);
  const cipher = crypto.createCipheriv('aes-256-cbc', key, iv);

  let encrypted = cipher.update(text, 'utf8', 'hex');
  encrypted += cipher.final('hex');

  return `${iv.toString('hex')}:${encrypted}`;
}

/**
 * Decrypts a ciphertext string using AES-256-CBC.
 * @param encryptedText The string in the format iv:ciphertext to decrypt.
 * @param keyHex The 32-byte (64 character) hex key.
 * @returns The decrypted plaintext string.
 */
export function decrypt(encryptedText: string, keyHex: string): string {
  if (!keyHex || keyHex.length !== 64) {
    throw new Error(
      'TOTP_ENCRYPTION_KEY must be a 32-byte hex string (64 characters)',
    );
  }

  const [ivHex, encrypted] = encryptedText.split(':');
  if (!ivHex || !encrypted) {
    throw new Error('Invalid encrypted text format');
  }

  const key = Buffer.from(keyHex, 'hex');
  const iv = Buffer.from(ivHex, 'hex');
  const decipher = crypto.createDecipheriv('aes-256-cbc', key, iv);

  let decrypted = decipher.update(encrypted, 'hex', 'utf8');
  decrypted += decipher.final('utf8');

  return decrypted;
}
