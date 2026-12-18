import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { DevSmsProvider } from '../sms/dev';
import { StubSmsProvider } from '../sms/stub';

const originalEnv = { ...process.env };

beforeEach(() => {
  process.env = { ...originalEnv };
});

afterEach(() => {
  process.env = originalEnv;
  vi.restoreAllMocks();
});

describe('DevSmsProvider', () => {
  it('prints masked mobile and OTP in non-production', async () => {
    vi.stubEnv('NODE_ENV', 'development');
    vi.stubEnv('SMS_PROVIDER', 'dev');

    const logs: string[] = [];
    // eslint-disable-next-line no-console
    const originalLog = console.log;
    // eslint-disable-next-line no-console
    console.log = (...args: unknown[]) => {
      logs.push(String(args[0]));
    };

    const provider = new DevSmsProvider();
    await provider.sendOtp('+919876543210', '123456');

    // eslint-disable-next-line no-console
    console.log = originalLog;

    const output = logs.join(' ');
    expect(output).toContain('[DEV OTP]');
    expect(output).toContain('••10');
    expect(output).toContain('123456');
    expect(output).not.toContain('9876543210');
    expect(output).not.toContain('+919876543210');
  });

  it('throws in production', async () => {
    vi.stubEnv('NODE_ENV', 'production');
    vi.stubEnv('SMS_PROVIDER', 'dev');

    const provider = new DevSmsProvider();
    await expect(provider.sendOtp('+919876543210', '123456')).rejects.toThrow(
      'Dev SMS provider is not allowed in production',
    );
  });
});

describe('StubSmsProvider', () => {
  it('throws when not implemented', async () => {
    const provider = new StubSmsProvider();
    await expect(provider.sendOtp()).rejects.toThrow(
      'Real SMS provider is not implemented',
    );
  });
});
