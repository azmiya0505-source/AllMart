import { type SmsProvider } from './provider';
import { DevSmsProvider } from './dev';
import { StubSmsProvider } from './stub';

function getSmsProviderName(): string {
  const provider = process.env.SMS_PROVIDER;
  if (!provider) {
    throw new Error('SMS_PROVIDER is not set');
  }
  return provider;
}

export function getSmsProvider(): SmsProvider {
  const provider = getSmsProviderName();

  if (provider === 'dev') {
    if (process.env.NODE_ENV === 'production') {
      throw new Error('SMS_PROVIDER=dev is refused in production');
    }
    return new DevSmsProvider();
  }

  return new StubSmsProvider();
}
