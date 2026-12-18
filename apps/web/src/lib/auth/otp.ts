import { createHmac, randomInt, timingSafeEqual } from 'crypto';

export function generateOtp(): string {
  const otp = randomInt(100000, 999999);
  return String(otp).padStart(6, '0');
}

function getHmacSecret(): string {
  const secret = process.env.OTP_HMAC_SECRET;
  if (!secret) {
    throw new Error('OTP_HMAC_SECRET is not set');
  }
  return secret;
}

export function hashOtp(otp: string): string {
  return createHmac('sha256', getHmacSecret()).update(otp).digest('hex');
}

export function compareOtp(otp: string, expectedHash: string): boolean {
  const computed = hashOtp(otp);
  if (computed.length !== expectedHash.length) {
    return false;
  }
  return timingSafeEqual(Buffer.from(computed, 'utf8'), Buffer.from(expectedHash, 'utf8'));
}
