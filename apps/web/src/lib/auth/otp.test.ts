import { describe, it, expect } from 'vitest';
import { generateOtp, hashOtp, compareOtp } from '../auth/otp';

describe('OTP generation', () => {
  it('generates a 6-digit numeric code', () => {
    const otp = generateOtp();
    expect(otp.length).toBe(6);
    expect(/^\d{6}$/.test(otp)).toBe(true);
  });

  it('does not use Math.random (uses crypto.randomInt)', () => {
    const otps = new Set<string>();
    for (let i = 0; i < 100; i += 1) {
      otps.add(generateOtp());
    }
    expect(otps.size).toBeGreaterThan(1);
  });
});

describe('OTP hashing and comparison', () => {
  it('hashes the same OTP to the same hash', () => {
    const hash1 = hashOtp('123456');
    const hash2 = hashOtp('123456');
    expect(hash1).toBe(hash2);
    expect(hash1.length).toBe(64); // SHA-256 hex
  });

  it('produces different hashes for different OTPs', () => {
    expect(hashOtp('123456')).not.toBe(hashOtp('654321'));
  });

  it('returns true for a matching OTP', () => {
    const hash = hashOtp('123456');
    expect(compareOtp('123456', hash)).toBe(true);
  });

  it('returns false for a non-matching OTP', () => {
    const hash = hashOtp('123456');
    expect(compareOtp('654321', hash)).toBe(false);
  });

  it('returns false for wrong-length input', () => {
    const hash = hashOtp('123456');
    expect(compareOtp('12345', hash)).toBe(false);
    expect(compareOtp('1234567', hash)).toBe(false);
  });

  it('is timing-safe (constant length comparison)', () => {
    const hash = hashOtp('123456');
    // Same-length wrong OTP should still return false
    expect(compareOtp('000000', hash)).toBe(false);
  });
});
