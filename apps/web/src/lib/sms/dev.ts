import { type SmsProvider } from './provider';

export function maskMobile(mobile: string): string {
  const digits = mobile.replace(/\D/g, '');
  if (digits.length < 4) {
    return mobile;
  }
  const visible = digits.slice(-2);
  const masked = '•'.repeat(digits.length - 2);
  return `+91 ${masked}${visible}`;
}

export class DevSmsProvider implements SmsProvider {
  async sendOtp(mobile: string, otp: string): Promise<void> {
    if (process.env.NODE_ENV === 'production') {
      throw new Error('Dev SMS provider is not allowed in production');
    }
    // eslint-disable-next-line no-console
    console.log(`[DEV OTP] ${maskMobile(mobile)} → ${otp}`);
  }
}
