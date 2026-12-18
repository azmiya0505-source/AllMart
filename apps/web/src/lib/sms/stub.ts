import { type SmsProvider } from './provider';

/**
 * Real SMS provider stub.
 *
 * Decision SMS-1 (MSG91) is not owner-approved, so no provider SDK is wired.
 * When the provider is confirmed, implement sendOtp here using the provider's REST API,
 * reading SMS_AUTH_KEY, SMS_SENDER_ID, SMS_OTP_TEMPLATE_ID from env vars.
 * Do not call any SMS API in tests.
 */
export class StubSmsProvider implements SmsProvider {
  async sendOtp(): Promise<void> {
    throw new Error('Real SMS provider is not implemented. Set SMS_PROVIDER=dev for development.');
  }
}
