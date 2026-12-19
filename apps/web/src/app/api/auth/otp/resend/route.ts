import { NextResponse } from 'next/server';
import { getRedis } from '../../../../../lib/redis';
import { generateOtp, hashOtp } from '../../../../../lib/auth/otp';
import { checkRateLimit, rateLimitKey } from '../../../../../lib/auth/rate-limit';
import { getSmsProvider } from '../../../../../lib/sms';
import { validateMobile, normalizeIndianMobile } from '../../../../../lib/validators/auth';

const OTP_TTL_SECONDS = 5 * 60;
const RESEND_RATE_LIMIT_PER_HOUR = 5;
const RESEND_RATE_LIMIT_TTL_SECONDS = 60 * 60;
const RESEND_COOLDOWN_SECONDS = 30;
const RATE_LIMIT_TTL_SECONDS = 60 * 60;

function rateLimitResponse(retryAfter?: number) {
  const headers: Record<string, string> = {};
  if (retryAfter) {
    headers['Retry-After'] = String(retryAfter);
  }
  return NextResponse.json(
    { error: { code: 'RATE_LIMITED', message: 'Too many requests. Try again later.' } },
    { status: 429, headers },
  );
}

export async function POST(request: Request): Promise<Response> {
  let redis;
  try {
    redis = getRedis();

    const body = await request.json();
    const { mobile } = body as { mobile?: unknown };

    const mobileError = validateMobile(typeof mobile === 'string' ? mobile : '');
    if (mobileError) {
      return NextResponse.json(
        { error: { code: 'VALIDATION_FAILED', message: 'Invalid mobile number' } },
        { status: 400 },
      );
    }

    const normalizedMobile = normalizeIndianMobile(mobile as string);
    const phone = `+91${normalizedMobile}`;

    const resendLimit = await checkRateLimit(
      redis,
      rateLimitKey('resend', `mobile:${normalizedMobile}`),
      RESEND_RATE_LIMIT_PER_HOUR,
      RESEND_RATE_LIMIT_TTL_SECONDS,
    );
    if (!resendLimit.allowed) {
      return rateLimitResponse(resendLimit.retryAfter);
    }

    const cooldownKey = `otp-cooldown:${normalizedMobile}`;
    const cooldownExists = await redis.exists(cooldownKey);
    if (cooldownExists === 1) {
      const ttl = await redis.ttl(cooldownKey);
      return rateLimitResponse(ttl > 0 ? ttl : RESEND_COOLDOWN_SECONDS);
    }

    const signupData = await redis.get(`signup:${normalizedMobile}`);
    if (!signupData) {
      return NextResponse.json(
        { error: { code: 'NOT_FOUND', message: 'No pending registration for this number.' } },
        { status: 404 },
      );
    }

    const otp = generateOtp();
    const otpHash = hashOtp(otp);
    await redis.set(`otp:${normalizedMobile}`, otpHash, { ex: OTP_TTL_SECONDS });
    await redis.expire(`signup:${normalizedMobile}`, OTP_TTL_SECONDS);
    await redis.incr(`otp-resends:${normalizedMobile}`);
    await redis.expire(`otp-resends:${normalizedMobile}`, RATE_LIMIT_TTL_SECONDS);
    await redis.set(cooldownKey, '1', { ex: RESEND_COOLDOWN_SECONDS });

    const smsProvider = getSmsProvider();
    await smsProvider.sendOtp(phone, otp);

    return NextResponse.json({ ok: true, resendAfter: RESEND_COOLDOWN_SECONDS });
  } catch {
    return NextResponse.json(
      { error: { code: 'INTERNAL_ERROR', message: 'Something went wrong.' } },
      { status: 500 },
    );
  }
}
