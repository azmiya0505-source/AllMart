import { NextResponse } from 'next/server';
import argon2 from 'argon2';
import { getRedis } from '../../../../../lib/redis';
import { getDb, findUserByPhone, findUserByEmail } from '../../../../../lib/db';
import { generateOtp, hashOtp } from '../../../../../lib/auth/otp';
import { checkRateLimit, rateLimitKey } from '../../../../../lib/auth/rate-limit';
import { getSmsProvider } from '../../../../../lib/sms';
import {
  validateFullName,
  validateMobile,
  validateEmail,
  validatePassword,
  validateTermsAccepted,
  normalizeIndianMobile,
  type RegisterFieldErrors,
} from '../../../../../lib/validators/auth';

const OTP_TTL_SECONDS = 5 * 60;
const RATE_LIMIT_TTL_SECONDS = 60 * 60;
const START_RATE_LIMIT_PER_IP = 10;
const START_RATE_LIMIT_PER_MOBILE = 5;
const RESEND_COOLDOWN_SECONDS = 30;

function getClientIp(request: Request): string {
  const forwarded = request.headers.get('x-forwarded-for');
  if (forwarded) {
    return (forwarded.split(',')[0] ?? 'unknown').trim();
  }
  return 'unknown';
}

function validationErrorResponse(errors: RegisterFieldErrors) {
  return NextResponse.json(
    { error: { code: 'VALIDATION_FAILED', message: 'Validation failed', fields: errors } },
    { status: 400 },
  );
}

function rateLimitResponse(retryAfter: number | undefined) {
  const headers: Record<string, string> = {};
  if (retryAfter !== undefined) {
    headers['Retry-After'] = String(retryAfter);
  }
  return NextResponse.json(
    { error: { code: 'RATE_LIMITED', message: 'Too many requests. Try again later.' } },
    { status: 429, headers },
  );
}

export async function POST(request: Request): Promise<Response> {
  try {
    const redis = getRedis();
    const db = await getDb();

    const body = await request.json();
    const { fullName, mobile, email, password, termsAccepted } = body as {
      fullName?: unknown;
      mobile?: unknown;
      email?: unknown;
      password?: unknown;
      termsAccepted?: unknown;
    };

    const errors: RegisterFieldErrors = {};

    const fullNameError = validateFullName(typeof fullName === 'string' ? fullName : '');
    if (fullNameError) errors.fullName = fullNameError;

    const mobileError = validateMobile(typeof mobile === 'string' ? mobile : '');
    if (mobileError) errors.mobile = mobileError;

    if (typeof email === 'string' && email.length > 0) {
      const emailError = validateEmail(email);
      if (emailError) errors.email = emailError;
    }

    const passwordContext: { email?: string; mobile?: string } = {};
    if (typeof email === 'string') {
      passwordContext.email = email;
    }
    if (typeof mobile === 'string') {
      passwordContext.mobile = mobile;
    }
    const passwordError = validatePassword(typeof password === 'string' ? password : '', passwordContext);
    if (passwordError) errors.password = passwordError;

    const termsError = validateTermsAccepted(termsAccepted === true);
    if (termsError) errors.termsAccepted = termsError;

    if (Object.keys(errors).length > 0) {
      return validationErrorResponse(errors);
    }

    const normalizedMobile = normalizeIndianMobile(mobile as string);
    const phone = `+91${normalizedMobile}`;

    const ip = getClientIp(request);

    const ipLimit = await checkRateLimit(redis, rateLimitKey('start', `ip:${ip}`), START_RATE_LIMIT_PER_IP, RATE_LIMIT_TTL_SECONDS);
    if (!ipLimit.allowed) {
      return rateLimitResponse(ipLimit.retryAfter);
    }

    const mobileLimit = await checkRateLimit(redis, rateLimitKey('start', `mobile:${normalizedMobile}`), START_RATE_LIMIT_PER_MOBILE, RATE_LIMIT_TTL_SECONDS);
    if (!mobileLimit.allowed) {
      return rateLimitResponse(mobileLimit.retryAfter);
    }

    const existingPhone = await findUserByPhone(db, phone);
    if (existingPhone) {
      return NextResponse.json(
        { error: { code: 'ALREADY_EXISTS', message: 'This mobile number is already registered.' } },
        { status: 409 },
      );
    }

    if (typeof email === 'string' && email.length > 0) {
      const existingEmail = await findUserByEmail(db, email);
      if (existingEmail) {
        return NextResponse.json(
          { error: { code: 'ALREADY_EXISTS', message: 'This email is already registered.' } },
          { status: 409 },
        );
      }
    }

    const passwordHash = await argon2.hash(password as string);

    const signupData: { fullName: unknown; mobile: string; email?: string; passwordHash: string } = {
      fullName,
      mobile: phone,
      passwordHash,
    };
    if (typeof email === 'string' && email.length > 0) {
      signupData.email = email;
    }
    await redis.set(`signup:${normalizedMobile}`, JSON.stringify(signupData), {
      ex: OTP_TTL_SECONDS,
    });

    const otp = generateOtp();
    const otpHash = hashOtp(otp);
    await redis.set(`otp:${normalizedMobile}`, otpHash, { ex: OTP_TTL_SECONDS });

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
