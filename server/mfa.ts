import { authenticator } from 'otplib';
import * as QRCode from 'qrcode';

export function generateMfaSecret(email: string): { secret: string; uri: string } {
  const secret = authenticator.generateSecret();
  const uri = authenticator.keyuri(email, 'VulnCENTER', secret);
  return { secret, uri };
}

export async function mfaQrDataUrl(uri: string): Promise<string> {
  return QRCode.toDataURL(uri, { width: 220, margin: 1, color: { dark: '#0b1d28', light: '#e3edf0' } });
}

export function verifyMfaCode(secret: string, code: string): boolean {
  if (!/^\d{6}$/.test(code)) return false;
  return authenticator.verify({ token: code, secret });
}
