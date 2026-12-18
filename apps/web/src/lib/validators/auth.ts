/**
 * Typed validation rules for AllMart authentication and registration.
 * Rules follow DATABASE-classifieds.md (users), AUTH-classifieds.md (AU-3, Section 3),
 * and INTEGRATION-sms-otp.md (+91 Indian mobile validation).
 */

export const DISPLAY_NAME_MIN = 1;
export const DISPLAY_NAME_MAX = 60;
export const INDIAN_MOBILE_LENGTH = 10;
export const INDIAN_MOBILE_REGEX = /^[6-9][0-9]{9}$/;
export const SIMPLE_EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
export const PASSWORD_MIN_LENGTH = 8;
export const PASSWORD_MAX_LENGTH = 128;

export const OTP_LENGTH = 6;
export const OTP_RESEND_COOLDOWN_SECONDS = 60;
export const OTP_MAX_ATTEMPTS = 5;
export const OTP_MAX_RESENDS_PER_HOUR = 5;
export const OTP_EXPIRY_MINUTES = 5;

// TODO(api): Remove mock preview constants when wiring POST /api/v1/auth/register and /auth/otp/verify.
export const MOCK_EXISTING_MOBILE = '9999999999';
export const MOCK_VALID_OTP = '123456';

export type RegisterFieldName = 'fullName' | 'mobile' | 'email' | 'password' | 'termsAccepted';

export type RegisterErrorCode =
  | 'fullNameRequired'
  | 'fullNameTooLong'
  | 'mobileRequired'
  | 'mobileInvalid'
  | 'emailInvalid'
  | 'passwordRequired'
  | 'passwordTooShort'
  | 'passwordTooLong'
  | 'passwordMatchesContact'
  | 'termsRequired'
  | 'otpIncomplete';

export type PasswordStrengthLevel = 'empty' | 'weak' | 'fair' | 'good' | 'strong';

export interface PasswordStrengthResult {
  readonly level: PasswordStrengthLevel;
  readonly score: 0 | 1 | 2 | 3 | 4;
  readonly hasMinLength: boolean;
  readonly hasLetterAndNumber: boolean;
  readonly hasUpperOrSymbol: boolean;
}

export interface RegisterFormValues {
  readonly fullName: string;
  readonly mobile: string;
  readonly email: string;
  readonly password: string;
  readonly termsAccepted: boolean;
}

export type RegisterFieldErrors = Partial<Record<RegisterFieldName, RegisterErrorCode>>;

/**
 * Normalizes typed or pasted Indian mobile input to up to 10 digits.
 * Strips a leading +91 / 91 prefix when a 12-digit number is pasted.
 */
export function normalizeIndianMobile(raw: string): string {
  const digits = raw.replace(/\D/g, '');
  if (digits.length === 12 && digits.startsWith('91')) {
    return digits.slice(2);
  }
  return digits.slice(0, INDIAN_MOBILE_LENGTH);
}

export function validateFullName(value: string): RegisterErrorCode | null {
  const trimmed = value.trim();
  if (trimmed.length < DISPLAY_NAME_MIN) {
    return 'fullNameRequired';
  }
  if (trimmed.length > DISPLAY_NAME_MAX) {
    return 'fullNameTooLong';
  }
  return null;
}

export function validateMobile(value: string): RegisterErrorCode | null {
  const normalized = normalizeIndianMobile(value);
  if (normalized.length === 0) {
    return 'mobileRequired';
  }
  if (!INDIAN_MOBILE_REGEX.test(normalized)) {
    return 'mobileInvalid';
  }
  return null;
}

export function validateEmail(value: string): RegisterErrorCode | null {
  const trimmed = value.trim();
  if (trimmed.length === 0) {
    return null;
  }
  if (!SIMPLE_EMAIL_REGEX.test(trimmed)) {
    return 'emailInvalid';
  }
  return null;
}

export function validatePassword(
  value: string,
  context: { readonly email?: string; readonly mobile?: string } = {},
): RegisterErrorCode | null {
  if (value.length === 0) {
    return 'passwordRequired';
  }
  if (value.length < PASSWORD_MIN_LENGTH) {
    return 'passwordTooShort';
  }
  if (value.length > PASSWORD_MAX_LENGTH) {
    return 'passwordTooLong';
  }

  const normalizedPassword = value.trim().toLowerCase();
  const normalizedEmail = context.email?.trim().toLowerCase() ?? '';
  const normalizedMobile = normalizeIndianMobile(context.mobile ?? '');

  if (
    (normalizedEmail !== '' && normalizedPassword === normalizedEmail) ||
    (normalizedMobile !== '' &&
      (normalizedPassword === normalizedMobile || normalizedPassword === `+91${normalizedMobile}`))
  ) {
    return 'passwordMatchesContact';
  }

  return null;
}

export function evaluatePasswordStrength(password: string): PasswordStrengthResult {
  if (password.length === 0) {
    return {
      level: 'empty',
      score: 0,
      hasMinLength: false,
      hasLetterAndNumber: false,
      hasUpperOrSymbol: false,
    };
  }

  const hasMinLength = password.length >= PASSWORD_MIN_LENGTH;
  const hasLetter = /[a-zA-Z]/.test(password);
  const hasNumber = /[0-9]/.test(password);
  const hasLetterAndNumber = hasLetter && hasNumber;
  const hasUpperOrSymbol = /[A-Z]/.test(password) && /[^a-zA-Z0-9]/.test(password);
  const isLong = password.length >= 12;

  if (!hasMinLength) {
    return {
      level: 'weak',
      score: 1,
      hasMinLength,
      hasLetterAndNumber,
      hasUpperOrSymbol,
    };
  }

  let points = 1;
  if (hasLetterAndNumber) {
    points += 1;
  }
  if (hasUpperOrSymbol || /[A-Z]/.test(password) || /[^a-zA-Z0-9]/.test(password)) {
    points += 1;
  }
  if (isLong && hasLetterAndNumber) {
    points += 1;
  }

  const levelMap: Record<1 | 2 | 3 | 4, PasswordStrengthResult['level']> = {
    1: 'weak',
    2: 'fair',
    3: 'good',
    4: 'strong',
  };

  const score = Math.min(4, Math.max(1, points)) as 1 | 2 | 3 | 4;

  return {
    level: levelMap[score],
    score,
    hasMinLength,
    hasLetterAndNumber,
    hasUpperOrSymbol,
  };
}

export function validateTermsAccepted(accepted: boolean): RegisterErrorCode | null {
  return accepted ? null : 'termsRequired';
}

export function validateRegisterForm(values: RegisterFormValues): RegisterFieldErrors {
  const errors: RegisterFieldErrors = {};

  const fullNameError = validateFullName(values.fullName);
  if (fullNameError !== null) {
    errors.fullName = fullNameError;
  }

  const mobileError = validateMobile(values.mobile);
  if (mobileError !== null) {
    errors.mobile = mobileError;
  }

  const emailError = validateEmail(values.email);
  if (emailError !== null) {
    errors.email = emailError;
  }

  const passwordError = validatePassword(values.password, {
    email: values.email,
    mobile: values.mobile,
  });
  if (passwordError !== null) {
    errors.password = passwordError;
  }

  const termsError = validateTermsAccepted(values.termsAccepted);
  if (termsError !== null) {
    errors.termsAccepted = termsError;
  }

  return errors;
}

export function validateOtpCode(otp: string): RegisterErrorCode | null {
  const digits = otp.replace(/\D/g, '');
  if (digits.length !== OTP_LENGTH) {
    return 'otpIncomplete';
  }
  return null;
}
