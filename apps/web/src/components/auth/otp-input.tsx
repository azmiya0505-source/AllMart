'use client';

import { useEffect, useRef, type ClipboardEvent, type KeyboardEvent } from 'react';
import { useTranslations } from 'next-intl';
import { cn } from '../../lib/cn';
import { OTP_LENGTH } from '../../lib/validators/auth';

export interface OtpInputProps {
  value: string;
  onChange: (nextValue: string) => void;
  hasError?: boolean;
  errorId?: string | undefined;
  disabled?: boolean;
  autoFocus?: boolean;
  className?: string | undefined;
}

/**
 * 6-box accessible numeric OTP input supporting auto-advance, backspace retreat,
 * arrow navigation, SMS autofill, and full-code paste.
 */
export function OtpInput({
  value,
  onChange,
  hasError = false,
  errorId,
  disabled = false,
  autoFocus = true,
  className,
}: OtpInputProps) {
  const tAuthCommon = useTranslations('auth.common');
  const inputRefs = useRef<Array<HTMLInputElement | null>>([]);

  useEffect(() => {
    if (autoFocus && !disabled) {
      inputRefs.current[0]?.focus();
    }
  }, [autoFocus, disabled]);

  const digits = Array.from({ length: OTP_LENGTH }, (_, index) => value[index] ?? '');

  const focusCell = (index: number) => {
    const clamped = Math.max(0, Math.min(OTP_LENGTH - 1, index));
    inputRefs.current[clamped]?.focus();
  };

  const handleCellChange = (index: number, rawInput: string) => {
    const numeric = rawInput.replace(/\D/g, '');

    if (numeric.length === 0) {
      const next = digits.map((digit, i) => (i === index ? '' : digit)).join('');
      onChange(next);
      return;
    }

    // Handle multi-digit autofill (e.g. iOS/Android one-time-code) or fast typing
    const nextDigits = [...digits];
    if (numeric.length >= OTP_LENGTH) {
      for (let i = 0; i < OTP_LENGTH; i += 1) {
        nextDigits[i] = numeric[i] ?? '';
      }
      onChange(nextDigits.join(''));
      focusCell(OTP_LENGTH - 1);
      return;
    }

    let cursor = index;
    for (const ch of numeric) {
      if (cursor >= OTP_LENGTH) {
        break;
      }
      nextDigits[cursor] = ch;
      cursor += 1;
    }

    onChange(nextDigits.join(''));
    if (cursor < OTP_LENGTH) {
      focusCell(cursor);
    } else {
      focusCell(OTP_LENGTH - 1);
    }
  };

  const handleKeyDown = (index: number, event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'Backspace') {
      event.preventDefault();
      if (digits[index] !== '') {
        const next = digits.map((digit, i) => (i === index ? '' : digit)).join('');
        onChange(next);
      } else if (index > 0) {
        const next = digits.map((digit, i) => (i === index - 1 ? '' : digit)).join('');
        onChange(next);
        focusCell(index - 1);
      }
      return;
    }

    if (event.key === 'ArrowLeft') {
      event.preventDefault();
      focusCell(index - 1);
      return;
    }

    if (event.key === 'ArrowRight') {
      event.preventDefault();
      focusCell(index + 1);
      return;
    }

    if (event.key === 'Home') {
      event.preventDefault();
      focusCell(0);
      return;
    }

    if (event.key === 'End') {
      event.preventDefault();
      focusCell(OTP_LENGTH - 1);
    }
  };

  const handlePaste = (index: number, event: ClipboardEvent<HTMLInputElement>) => {
    const pasted = event.clipboardData.getData('text').replace(/\D/g, '');
    if (pasted.length === 0) {
      return;
    }

    event.preventDefault();
    const startIndex = pasted.length >= OTP_LENGTH ? 0 : index;
    const nextDigits = [...digits];
    let cursor = startIndex;

    for (const ch of pasted) {
      if (cursor >= OTP_LENGTH) {
        break;
      }
      nextDigits[cursor] = ch;
      cursor += 1;
    }

    onChange(nextDigits.join(''));
    focusCell(Math.min(OTP_LENGTH - 1, cursor));
  };

  return (
    <div
      role="group"
      aria-label={tAuthCommon('otpGroupLabel')}
      className={cn('grid grid-cols-6 gap-2', className)}
    >
      {digits.map((digit, index) => (
        <input
          key={index}
          ref={(element) => {
            inputRefs.current[index] = element;
          }}
          type="text"
          inputMode="numeric"
          pattern="[0-9]*"
          autoComplete={index === 0 ? 'one-time-code' : 'off'}
          aria-label={tAuthCommon('otpDigitLabel', { index: index + 1, total: OTP_LENGTH })}
          aria-invalid={hasError || undefined}
          aria-describedby={hasError && errorId !== undefined ? errorId : undefined}
          value={digit}
          disabled={disabled}
          onChange={(event) => handleCellChange(index, event.target.value)}
          onKeyDown={(event) => handleKeyDown(index, event)}
          onPaste={(event) => handlePaste(index, event)}
          onFocus={(event) => event.currentTarget.select()}
          className={cn(
            'min-h-12 w-full rounded-md bg-surface text-center text-h3 font-bold text-ink tabular',
            'disabled:cursor-not-allowed disabled:bg-subtle disabled:text-disabled',
            hasError ? 'border-2 border-error' : 'border border-border-strong hover:border-ink',
          )}
        />
      ))}
    </div>
  );
}
