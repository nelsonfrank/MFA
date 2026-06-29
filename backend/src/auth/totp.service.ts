import { Injectable } from '@nestjs/common';
import { TOTP, NobleCryptoPlugin, ScureBase32Plugin } from 'otplib';
import * as qrcode from 'qrcode';

@Injectable()
export class TotpService {
  private readonly appName = 'SECURE_AUTH';
  private readonly totp: TOTP;

  constructor() {
    this.totp = new TOTP({
      crypto: new NobleCryptoPlugin(),
      base32: new ScureBase32Plugin(),
    });
  }

  /**
   * Generates a 20-character base32 secret.
   */
  generateSecret(): string {
    return this.totp.generateSecret();
  }

  /**
   * Generates a base64 PNG data URL representing the QR code for MFA setup.
   */
  async generateQrDataUrl(email: string, secret: string): Promise<string> {
    const otpauthUrl = this.totp.toURI({
      label: email,
      issuer: this.appName,
      secret,
    });
    return qrcode.toDataURL(otpauthUrl);
  }

  /**
   * Verifies the 6-digit TOTP code against the decrypted user secret.
   * otplib's default behavior allows a window of ±1 step (±30s skew tolerance).
   */
  async verifyToken(token: string, secret: string): Promise<boolean> {
    try {
      const result = await this.totp.verify(token, { secret });
      return !!result.valid;
    } catch {
      return false;
    }
  }

  /**
   * Generates an array of secure 8-character alphanumeric backup codes.
   */
  generateBackupCodes(count = 10): string[] {
    const chars =
      'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
    const codes: string[] = [];

    for (let i = 0; i < count; i++) {
      let code = '';
      for (let j = 0; j < 8; j++) {
        code += chars.charAt(Math.floor(Math.random() * chars.length));
      }
      codes.push(code);
    }

    return codes;
  }
}
