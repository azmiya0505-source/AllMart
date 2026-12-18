'use client';

import { useEffect, useId, useRef, useState, type FormEvent } from 'react';
import Link from 'next/link';
import { useTranslations } from 'next-intl';
import { AlertCircle, ArrowLeft, Check, CheckCircle2, Info } from 'lucide-react';
import { cn } from '../../lib/cn';
import {
  DISPLAY_NAME_MAX,
  INDIAN_MOBILE_LENGTH,
  normalizeIndianMobile,
  OTP_EXPIRY_MINUTES,
  OTP_LENGTH,
  OTP_MAX_ATTEMPTS,
  OTP_MAX_RESENDS_PER_HOUR,
  OTP_RESEND_COOLDOWN_SECONDS,
  validateEmail,
  validateFullName,
  validateMobile,
  validateOtpCode,
  validatePassword,
  validateRegisterForm,
  validateTermsAccepted,
  type RegisterErrorCode,
  type RegisterFieldErrors,
  type RegisterFieldName,
  type RegisterFormValues,
} from '../../lib/validators/auth';
import { Button } from '../ui/button';
import { AuthCard } from './auth-card';
import { OtpInput } from './otp-input';
import { PasswordField } from './password-field';

type RegisterStep = 'details' | 'otp' | 'success';

const INITIAL_VALUES: RegisterFormValues = {
  fullName: '',
  mobile: '',
  email: '',
  password: '',
  termsAccepted: false,
};

function setFieldError(
  prev: RegisterFieldErrors,
  field: RegisterFieldName,
  errorCode: RegisterErrorCode | null,
): RegisterFieldErrors {
  const entries = Object.entries(prev).filter(([key]) => key !== field);
  if (errorCode !== null) {
    entries.push([field, errorCode]);
  }
  return Object.fromEntries(entries) as RegisterFieldErrors;
}

/**
 * Multi-step Sign Up flow (Details -> Mobile OTP verification -> Success)
 * following AUTH-classifieds.md, INTEGRATION-sms-otp.md, and DESIGN.md Section 9.
 */
export function RegisterForm() {
  const tRegister = useTranslations('auth.register');
  const tCommon = useTranslations('auth.common');

  const baseId = useId();
  const fullNameId = `${baseId}-full-name`;
  const mobileId = `${baseId}-mobile`;
  const mobileHelperId = `${baseId}-mobile-helper`;
  const emailId = `${baseId}-email`;
  const termsId = `${baseId}-terms`;
  const termsTextId = `${baseId}-terms-text`;
  const otpErrorId = `${baseId}-otp-error`;

  const fullNameRef = useRef<HTMLInputElement>(null);
  const mobileRef = useRef<HTMLInputElement>(null);
  const emailRef = useRef<HTMLInputElement>(null);
  const passwordRef = useRef<HTMLInputElement>(null);
  const termsRef = useRef<HTMLInputElement>(null);

  const [step, setStep] = useState<RegisterStep>('details');
  const [values, setValues] = useState<RegisterFormValues>(INITIAL_VALUES);
  const [errors, setErrors] = useState<RegisterFieldErrors>({});
  const [touched, setTouched] = useState<Partial<Record<RegisterFieldName, boolean>>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isDuplicateMobileError, setIsDuplicateMobileError] = useState(false);

  // Step 2 (OTP) state
  const [otpCode, setOtpCode] = useState('');
  const [otpErrorMessage, setOtpErrorMessage] = useState<string | null>(null);
  const [otpStatusNotice, setOtpStatusNotice] = useState<string | null>(null);
  const [remainingAttempts, setRemainingAttempts] = useState<number>(OTP_MAX_ATTEMPTS);
  const [resendCooldown, setResendCooldown] = useState<number>(0);
  const [resendCount, setResendCount] = useState<number>(0);
  const [isResendingOtp, setIsResendingOtp] = useState(false);

  useEffect(() => {
    if (step !== 'otp' || resendCooldown <= 0) {
      return;
    }

    const timer = setInterval(() => {
      setResendCooldown((prev) => (prev > 1 ? prev - 1 : 0));
    }, 1000);

    return () => clearInterval(timer);
  }, [step, resendCooldown]);

  const getErrorText = (code: RegisterErrorCode | undefined): string | undefined => {
    if (code === undefined) {
      return undefined;
    }
    return tRegister(`errors.${code}`);
  };

  const validateSingleField = (
    field: RegisterFieldName,
    nextValues: RegisterFormValues,
  ): RegisterErrorCode | null => {
    switch (field) {
      case 'fullName':
        return validateFullName(nextValues.fullName);
      case 'mobile':
        return validateMobile(nextValues.mobile);
      case 'email':
        return validateEmail(nextValues.email);
      case 'password':
        return validatePassword(nextValues.password, {
          email: nextValues.email,
          mobile: nextValues.mobile,
        });
      case 'termsAccepted':
        return validateTermsAccepted(nextValues.termsAccepted);
    }
  };

  const updateFieldValue = <K extends RegisterFieldName>(
    field: K,
    nextFieldValue: RegisterFormValues[K],
  ) => {
    const nextValues: RegisterFormValues = { ...values, [field]: nextFieldValue };
    setValues(nextValues);

    if (field === 'mobile' && isDuplicateMobileError) {
      setIsDuplicateMobileError(false);
    }

    // Re-validate immediately while an error is already shown or once touched (DESIGN.md Section 9.2).
    if (errors[field] !== undefined || touched[field] === true) {
      const nextError = validateSingleField(field, nextValues);
      setErrors((prev) => setFieldError(prev, field, nextError));
    }

    // Re-check password-matches-contact rule if email or mobile changes while password has an error.
    if (
      (field === 'email' || field === 'mobile') &&
      (errors.password !== undefined || touched.password === true)
    ) {
      const passwordError = validateSingleField('password', nextValues);
      setErrors((prev) => setFieldError(prev, 'password', passwordError));
    }
  };

  const handleFieldBlur = (field: RegisterFieldName) => {
    setTouched((prev) => ({ ...prev, [field]: true }));
    const fieldError = validateSingleField(field, values);
    setErrors((prev) => setFieldError(prev, field, fieldError));
  };

  const focusFirstInvalidField = (nextErrors: RegisterFieldErrors) => {
    const orderedFields: Array<{ name: RegisterFieldName; focus: () => void }> = [
      { name: 'fullName', focus: () => fullNameRef.current?.focus() },
      { name: 'mobile', focus: () => mobileRef.current?.focus() },
      { name: 'email', focus: () => emailRef.current?.focus() },
      { name: 'password', focus: () => passwordRef.current?.focus() },
      { name: 'termsAccepted', focus: () => termsRef.current?.focus() },
    ];

    for (const item of orderedFields) {
      if (nextErrors[item.name] !== undefined) {
        item.focus();
        return;
      }
    }
  };

  const handleDetailsSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (isSubmitting) {
      return;
    }

    setIsDuplicateMobileError(false);
    const nextErrors = validateRegisterForm(values);
    setTouched({
      fullName: true,
      mobile: true,
      email: true,
      password: true,
      termsAccepted: true,
    });
    setErrors(nextErrors);

    if (Object.keys(nextErrors).length > 0) {
      focusFirstInvalidField(nextErrors);
      return;
    }

    setIsSubmitting(true);
    try {
      const response = await fetch('/api/auth/register/start', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(values),
      });

      const data = await response.json();

      if (!response.ok) {
        if (response.status === 409 && data.error?.code === 'ALREADY_EXISTS') {
          setIsDuplicateMobileError(true);
          mobileRef.current?.focus();
          return;
        }
        setOtpErrorMessage(data.error?.message || tRegister('serverError'));
        return;
      }

      setOtpCode('');
      setOtpErrorMessage(null);
      setOtpStatusNotice(null);
      setRemainingAttempts(OTP_MAX_ATTEMPTS);
      setResendCooldown(data.resendAfter ?? OTP_RESEND_COOLDOWN_SECONDS);
      setResendCount(0);
      setStep('otp');
    } catch {
      setOtpErrorMessage(tRegister('serverError'));
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleOtpSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (isSubmitting || remainingAttempts <= 0) {
      return;
    }

    setOtpStatusNotice(null);
    const otpValidationError = validateOtpCode(otpCode);
    if (otpValidationError !== null) {
      setOtpErrorMessage(tRegister(`errors.${otpValidationError}`));
      return;
    }

    setOtpErrorMessage(null);
    setIsSubmitting(true);
    try {
      const normalizedMobile = normalizeIndianMobile(values.mobile);
      const response = await fetch('/api/auth/register/verify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ mobile: normalizedMobile, otp: otpCode }),
      });

      const data = await response.json();

      if (!response.ok) {
        if (response.status === 429 && data.error?.code === 'RATE_LIMITED') {
          setRemainingAttempts(0);
          setOtpErrorMessage(tRegister('otpLockedError'));
          return;
        }
        if (response.status === 400 && data.error?.code === 'OTP_EXPIRED') {
          setOtpErrorMessage(tRegister('otpExpired'));
          return;
        }
        setOtpErrorMessage(data.error?.message || tRegister('serverError'));
        const nextRemaining = Math.max(0, remainingAttempts - 1);
        setRemainingAttempts(nextRemaining);
        return;
      }

      setStep('success');
    } catch {
      setOtpErrorMessage(tRegister('serverError'));
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleResendOtp = async () => {
    if (isResendingOtp || resendCooldown > 0) {
      return;
    }

    if (resendCount >= OTP_MAX_RESENDS_PER_HOUR) {
      setOtpErrorMessage(tRegister('resendHourlyLimitReached'));
      return;
    }

    setIsResendingOtp(true);
    setOtpErrorMessage(null);
    setOtpStatusNotice(null);
    try {
      const normalizedMobile = normalizeIndianMobile(values.mobile);
      const response = await fetch('/api/auth/otp/resend', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ mobile: normalizedMobile }),
      });

      const data = await response.json();

      if (!response.ok) {
        if (response.status === 429 && data.error?.code === 'RATE_LIMITED') {
          setOtpErrorMessage(tRegister('resendHourlyLimitReached'));
          return;
        }
        setOtpErrorMessage(data.error?.message || tRegister('resendFailed'));
        return;
      }

      setOtpCode('');
      setRemainingAttempts(OTP_MAX_ATTEMPTS);
      setResendCooldown(data.resendAfter ?? OTP_RESEND_COOLDOWN_SECONDS);
      setResendCount((prev) => prev + 1);
      setOtpStatusNotice(
        tRegister('resendSentNotice', { mobile: normalizeIndianMobile(values.mobile) }),
      );
    } catch {
      setOtpErrorMessage(tRegister('resendFailed'));
    } finally {
      setIsResendingOtp(false);
    }
  };

  const handleChangeNumber = () => {
    setOtpCode('');
    setOtpErrorMessage(null);
    setOtpStatusNotice(null);
    setStep('details');
  };

  if (step === 'success') {
    const normalizedMobile = normalizeIndianMobile(values.mobile);

    return (
      <AuthCard title={tRegister('successHeading')}>
        <div className="flex flex-col items-start gap-4">
          <div className="inline-flex size-12 items-center justify-center rounded-full bg-success-subtle text-success">
            <CheckCircle2 className="size-6" aria-hidden="true" />
          </div>
          <p className="text-body text-ink" role="status">
            {tRegister('successMessage', { mobile: normalizedMobile })}
          </p>
          <div className="mt-1 flex w-full flex-col gap-2.5">
            <Link
              href="/"
              className="inline-flex min-h-11 w-full items-center justify-center rounded-md bg-primary px-4 text-center text-body-sm font-medium text-on-primary transition-colors duration-150 hover:bg-primary-hover active:bg-primary-hover"
            >
              {tRegister('continueHomeButton')}
            </Link>
            <Link
              href="/login"
              className="inline-flex min-h-11 w-full items-center justify-center rounded-md border border-border-strong bg-surface px-4 text-center text-body-sm font-medium text-ink transition-colors duration-150 hover:bg-subtle active:bg-subtle"
            >
              {tRegister('goToLoginLink')}
            </Link>
          </div>
        </div>
      </AuthCard>
    );
  }

  if (step === 'otp') {
    const normalizedMobile = normalizeIndianMobile(values.mobile);
    const isCodeLocked = remainingAttempts <= 0;
    const isVerifyDisabled = isSubmitting || isCodeLocked;

    return (
      <AuthCard
        title={tRegister('otpHeading')}
        subtitle={tRegister('otpSubtitle', {
          mobile: normalizedMobile,
          minutes: OTP_EXPIRY_MINUTES,
        })}
        footer={
          <span>
            {tRegister('alreadyHaveAccount')}{' '}
            <Link
              href="/login"
              className="font-medium text-primary underline underline-offset-4 hover:text-primary-hover"
            >
              {tRegister('loginLink')}
            </Link>
          </span>
        }
      >
        <div className="mb-4">
          <button
            type="button"
            onClick={handleChangeNumber}
            disabled={isSubmitting || isResendingOtp}
            className="inline-flex min-h-11 items-center gap-1.5 rounded-md px-1 text-body-sm font-medium text-primary transition-colors duration-150 hover:text-primary-hover hover:underline hover:underline-offset-4 disabled:cursor-not-allowed disabled:text-disabled"
          >
            <ArrowLeft className="size-4 shrink-0" aria-hidden="true" />
            <span>{tRegister('changeNumberButton')}</span>
          </button>
        </div>

        {otpStatusNotice !== null && (
          <div
            role="status"
            aria-live="polite"
            className="mb-4 flex items-start gap-2 rounded-md border border-info bg-info-subtle px-3 py-2.5 text-body-sm text-info"
          >
            <Info className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
            <span>{otpStatusNotice}</span>
          </div>
        )}

        <form onSubmit={handleOtpSubmit} noValidate className="flex flex-col gap-4">
          <div>
            <OtpInput
              value={otpCode}
              onChange={(nextOtp) => {
                setOtpCode(nextOtp);
                if (otpErrorMessage !== null && nextOtp.length === OTP_LENGTH) {
                  setOtpErrorMessage(null);
                }
              }}
              hasError={otpErrorMessage !== null}
              errorId={otpErrorId}
              disabled={isSubmitting || isCodeLocked}
            />

            {otpErrorMessage !== null && (
              <p
                id={otpErrorId}
                role="alert"
                className="mt-2 flex items-start gap-1.5 text-body-sm text-error"
              >
                <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
                <span>{otpErrorMessage}</span>
              </p>
            )}
          </div>

          <Button
            type="submit"
            variant="primary"
            size="md"
            fullWidth
            loading={isSubmitting}
            disabled={isVerifyDisabled}
          >
            {isSubmitting ? tRegister('verifyingOtpButton') : tRegister('verifyOtpButton')}
          </Button>

          <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
            {resendCooldown > 0 ? (
              <p className="text-body-sm text-muted tabular" aria-live="polite">
                {tRegister('resendCountdown', { seconds: resendCooldown })}
              </p>
            ) : (
              <Button
                type="button"
                variant="tertiary"
                size="md"
                loading={isResendingOtp}
                disabled={isSubmitting}
                onClick={handleResendOtp}
                className="px-2"
              >
                {isResendingOtp ? tRegister('resendingOtpButton') : tRegister('resendOtpButton')}
              </Button>
            )}
          </div>
        </form>
      </AuthCard>
    );
  }

  const fullNameError = getErrorText(errors.fullName);
  const mobileError = getErrorText(errors.mobile);
  const emailError = getErrorText(errors.email);
  const passwordError = getErrorText(errors.password);
  const termsError = getErrorText(errors.termsAccepted);

  const mobileDescribedBy =
    [mobileHelperId, mobileError !== undefined ? `${mobileId}-error` : undefined]
      .filter(Boolean)
      .join(' ') || undefined;

  return (
    <AuthCard
      title={tRegister('heading')}
      subtitle={tRegister('subtitle')}
      footer={
        <span>
          {tRegister('alreadyHaveAccount')}{' '}
          <Link
            href="/login"
            className="font-medium text-primary underline underline-offset-4 hover:text-primary-hover"
          >
            {tRegister('loginLink')}
          </Link>
        </span>
      }
    >
      {isDuplicateMobileError && (
        <div
          role="alert"
          className="mb-4 flex items-start gap-2.5 rounded-md border border-error bg-error-subtle px-3 py-3 text-body-sm text-error"
        >
          <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
          <div className="flex flex-col gap-1">
            <p className="font-medium">{tRegister('mobileAlreadyRegistered')}</p>
            <Link
              href="/login"
              className="font-medium text-primary underline underline-offset-4 hover:text-primary-hover"
            >
              {tRegister('loginInsteadLink')}
            </Link>
          </div>
        </div>
      )}

      <form onSubmit={handleDetailsSubmit} noValidate className="flex flex-col gap-4">
        {/* Full name */}
        <div className="flex flex-col gap-1.5">
          <label htmlFor={fullNameId} className="text-body-sm font-medium text-ink">
            {tRegister('fullNameLabel')}
          </label>
          <input
            ref={fullNameRef}
            id={fullNameId}
            name="fullName"
            type="text"
            autoComplete="name"
            maxLength={DISPLAY_NAME_MAX}
            value={values.fullName}
            onChange={(event) => updateFieldValue('fullName', event.target.value)}
            onBlur={() => handleFieldBlur('fullName')}
            placeholder={tRegister('fullNamePlaceholder')}
            disabled={isSubmitting}
            aria-invalid={fullNameError !== undefined || undefined}
            aria-describedby={fullNameError !== undefined ? `${fullNameId}-error` : undefined}
            className={cn(
              'min-h-11 w-full rounded-md bg-surface px-3 text-body text-ink placeholder:text-muted',
              'disabled:cursor-not-allowed disabled:bg-subtle disabled:text-disabled',
              fullNameError !== undefined
                ? 'border-2 border-error'
                : 'border border-border-strong hover:border-ink',
            )}
          />
          {fullNameError !== undefined && (
            <p
              id={`${fullNameId}-error`}
              role="alert"
              className="flex items-start gap-1.5 text-body-sm text-error"
            >
              <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
              <span>{fullNameError}</span>
            </p>
          )}
        </div>

        {/* Indian mobile number with fixed +91 prefix */}
        <div className="flex flex-col gap-1.5">
          <label htmlFor={mobileId} className="text-body-sm font-medium text-ink">
            {tRegister('mobileLabel')}
          </label>
          <div
            className={cn(
              'flex min-h-11 w-full items-stretch overflow-hidden rounded-md bg-surface',
              mobileError !== undefined
                ? 'border-2 border-error'
                : 'border border-border-strong focus-within:border-ink hover:border-ink',
              isSubmitting && 'bg-subtle',
            )}
          >
            <span
              aria-label={tCommon('countryCodeAria')}
              className="inline-flex shrink-0 items-center border-r border-border bg-subtle px-3 text-body font-medium text-ink tabular"
            >
              {tCommon('countryCodeIndia')}
            </span>
            <input
              ref={mobileRef}
              id={mobileId}
              name="mobile"
              type="tel"
              inputMode="numeric"
              autoComplete="tel-national"
              maxLength={INDIAN_MOBILE_LENGTH}
              value={values.mobile}
              onChange={(event) =>
                updateFieldValue('mobile', normalizeIndianMobile(event.target.value))
              }
              onBlur={() => handleFieldBlur('mobile')}
              placeholder={tRegister('mobilePlaceholder')}
              disabled={isSubmitting}
              aria-invalid={mobileError !== undefined || undefined}
              aria-describedby={mobileDescribedBy}
              className="min-h-11 w-full min-w-0 bg-transparent px-3 text-body text-ink tabular placeholder:text-muted focus-visible:outline-none disabled:cursor-not-allowed disabled:text-disabled"
            />
          </div>
          <p id={mobileHelperId} className="text-caption text-muted">
            {tRegister('mobileHelper')}
          </p>
          {mobileError !== undefined && (
            <p
              id={`${mobileId}-error`}
              role="alert"
              className="flex items-start gap-1.5 text-body-sm text-error"
            >
              <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
              <span>{mobileError}</span>
            </p>
          )}
        </div>

        {/* Optional Email */}
        <div className="flex flex-col gap-1.5">
          <label htmlFor={emailId} className="text-body-sm font-medium text-ink">
            {tRegister('emailLabel')}{' '}
            <span className="font-regular text-muted">{tCommon('optionalLabel')}</span>
          </label>
          <input
            ref={emailRef}
            id={emailId}
            name="email"
            type="email"
            inputMode="email"
            autoComplete="email"
            value={values.email}
            onChange={(event) => updateFieldValue('email', event.target.value)}
            onBlur={() => handleFieldBlur('email')}
            placeholder={tRegister('emailPlaceholder')}
            disabled={isSubmitting}
            aria-invalid={emailError !== undefined || undefined}
            aria-describedby={emailError !== undefined ? `${emailId}-error` : undefined}
            className={cn(
              'min-h-11 w-full rounded-md bg-surface px-3 text-body text-ink placeholder:text-muted',
              'disabled:cursor-not-allowed disabled:bg-subtle disabled:text-disabled',
              emailError !== undefined
                ? 'border-2 border-error'
                : 'border border-border-strong hover:border-ink',
            )}
          />
          {emailError !== undefined && (
            <p
              id={`${emailId}-error`}
              role="alert"
              className="flex items-start gap-1.5 text-body-sm text-error"
            >
              <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
              <span>{emailError}</span>
            </p>
          )}
        </div>

        {/* Password with show/hide toggle and strength indicator */}
        <PasswordField
          ref={passwordRef}
          name="password"
          label={tRegister('passwordLabel')}
          value={values.password}
          onChange={(event) => updateFieldValue('password', event.target.value)}
          onBlur={() => handleFieldBlur('password')}
          placeholder={tRegister('passwordPlaceholder')}
          helperText={tRegister('passwordRulesHelper')}
          error={passwordError}
          autoComplete="new-password"
          disabled={isSubmitting}
          showStrength
        />

        {/* Terms & Privacy acceptance checkbox (24px visual box inside 44px touch target) */}
        <div className="flex flex-col gap-1">
          <div className="flex items-start gap-1">
            <label
              htmlFor={termsId}
              className="inline-flex size-11 shrink-0 cursor-pointer items-center justify-center rounded-md"
            >
              <input
                ref={termsRef}
                id={termsId}
                name="termsAccepted"
                type="checkbox"
                checked={values.termsAccepted}
                onChange={(event) => updateFieldValue('termsAccepted', event.target.checked)}
                onBlur={() => handleFieldBlur('termsAccepted')}
                disabled={isSubmitting}
                aria-labelledby={termsTextId}
                aria-invalid={termsError !== undefined || undefined}
                aria-describedby={termsError !== undefined ? `${termsId}-error` : undefined}
                className="peer sr-only"
              />
              <span
                aria-hidden="true"
                className={cn(
                  'inline-flex size-6 items-center justify-center rounded-sm border bg-surface transition-colors duration-150',
                  'peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-ink',
                  values.termsAccepted
                    ? 'border-primary bg-primary text-on-primary'
                    : termsError !== undefined
                      ? 'border-2 border-error'
                      : 'border-border-strong peer-hover:border-ink',
                )}
              >
                {values.termsAccepted && <Check className="size-4" strokeWidth={2.5} />}
              </span>
            </label>
            <span id={termsTextId} className="pt-2.5 text-body-sm text-ink">
              {tRegister('termsPrefix')}{' '}
              <Link
                href="/terms"
                className="font-medium text-primary underline underline-offset-4 hover:text-primary-hover"
              >
                {tRegister('termsLinkText')}
              </Link>{' '}
              {tRegister('termsMiddle')}{' '}
              <Link
                href="/privacy"
                className="font-medium text-primary underline underline-offset-4 hover:text-primary-hover"
              >
                {tRegister('privacyLinkText')}
              </Link>
              {tRegister('termsSuffix') !== '' ? ` ${tRegister('termsSuffix')}` : ''}
            </span>
          </div>
          {termsError !== undefined && (
            <p
              id={`${termsId}-error`}
              role="alert"
              className="flex items-start gap-1.5 text-body-sm text-error"
            >
              <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
              <span>{termsError}</span>
            </p>
          )}
        </div>

        <Button type="submit" variant="primary" size="md" fullWidth loading={isSubmitting}>
          {isSubmitting ? tRegister('submittingButton') : tRegister('submitButton')}
        </Button>
      </form>
    </AuthCard>
  );
}
