import { NextResponse } from 'next/server';
import { getRedis } from '../../../../../lib/redis';
import { getDb, createUser, isDuplicateKeyError, toSafeUser } from '../../../../../lib/db';
import { compareOtp } from '../../../../../lib/auth/otp';
import { validateMobile, normalizeIndianMobile, validateOtpCode } from '../../../../../lib/validators/auth';

const OTP_MAX_ATTEMPTS = 5;
const OTP_ATTEMPTS_TTL_SECONDS = 15 * 60;
const SESSION_COOKIE_NAME = 'allmart_session';
const SESSION_TTL_SECONDS = 15 * 60;

function errorResponse(code: string, message: string, status: number) {
  return NextResponse.json({ error: { code, message } }, { status });
}

function setSessionCookie(response: NextResponse, token: string): void {
  response.cookies.set(SESSION_COOKIE_NAME, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
    maxAge: SESSION_TTL_SECONDS,
  });
}

export async function POST(request: Request): Promise<Response> {
  try {
    const redis = getRedis();
    const db = await getDb();

    const body = await request.json();
    const { mobile, otp } = body as { mobile?: unknown; otp?: unknown };

    const mobileError = validateMobile(typeof mobile === 'string' ? mobile : '');
    if (mobileError) {
      return errorResponse('VALIDATION_FAILED', 'Invalid mobile number', 400);
    }

    const otpError = validateOtpCode(typeof otp === 'string' ? otp : '');
    if (otpError) {
      return errorResponse('OTP_INVALID', 'Enter all 6 digits of the verification code.', 400);
    }

    const normalizedMobile = normalizeIndianMobile(mobile as string);
    const attemptsKey = `otp-attempts:${normalizedMobile}`;
    const attemptsRaw = await redis.get(attemptsKey);
    const attempts = attemptsRaw !== null ? Number(attemptsRaw) : 0;

    if (attempts >= OTP_MAX_ATTEMPTS) {
      return errorResponse('RATE_LIMITED', 'Too many wrong attempts. Request a new code to continue.', 429);
    }

    const storedHash = await redis.get<string>(`otp:${normalizedMobile}`);
    if (!storedHash) {
      return errorResponse('OTP_EXPIRED', 'The verification code has expired. Request a new code.', 400);
    }

    const valid = compareOtp(otp as string, String(storedHash));

    if (!valid) {
      const nextAttempts = attempts + 1;
      await redis.set(attemptsKey, String(nextAttempts), { ex: OTP_ATTEMPTS_TTL_SECONDS });
      const remaining = Math.max(0, OTP_MAX_ATTEMPTS - nextAttempts);
      if (remaining === 0) {
        return errorResponse('RATE_LIMITED', 'Too many wrong attempts. Request a new code to continue.', 429);
      }
      return errorResponse('OTP_INVALID', `Incorrect code. ${remaining} attempts remaining.`, 400);
    }

    await redis.del(`otp:${normalizedMobile}`, attemptsKey, `otp-cooldown:${normalizedMobile}`, `otp-resends:${normalizedMobile}`);

    const signupRaw = await redis.get<unknown>(`signup:${normalizedMobile}`);
    if (!signupRaw) {
      return errorResponse('OTP_EXPIRED', 'The registration session has expired. Start again.', 400);
    }

    const signup = (typeof signupRaw === 'string' ? JSON.parse(signupRaw) : signupRaw) as {
      fullName: string;
      mobile: string;
      email?: string;
      passwordHash: string;
    };

    let user;
    try {
      const createInput: { displayName: string; phone: string; email?: string; passwordHash: string } = {
        displayName: signup.fullName,
        phone: signup.mobile,
        passwordHash: signup.passwordHash,
      };
      if (signup.email) {
        createInput.email = signup.email;
      }
      user = await createUser(db, createInput);
    } catch (error) {
      if (isDuplicateKeyError(error)) {
        return errorResponse('ALREADY_EXISTS', 'This mobile number is already registered.', 409);
      }
      throw error;
    }

    await redis.del(`signup:${normalizedMobile}`);

    const sessionToken = crypto.randomUUID();
    const response = NextResponse.json({
      ok: true,
      user: toSafeUser(user),
    });
    setSessionCookie(response, sessionToken);
    return response;
  } catch {
    return errorResponse('INTERNAL_ERROR', 'Something went wrong.', 500);
  }
}
