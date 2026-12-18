'use client';

import { forwardRef, useId, useState, type ChangeEvent, type FocusEvent } from 'react';
import { useTranslations } from 'next-intl';
import { AlertCircle, Eye, EyeOff } from 'lucide-react';
import { cn } from '../../lib/cn';
import {
  evaluatePasswordStrength,
  PASSWORD_MAX_LENGTH,
  type PasswordStrengthLevel,
} from '../../lib/validators/auth';

export interface PasswordFieldProps {
  id?: string | undefined;
  name: string;
  label: string;
  value: string;
  onChange: (event: ChangeEvent<HTMLInputElement>) => void;
  onBlur?: ((event: FocusEvent<HTMLInputElement>) => void) | undefined;
  placeholder?: string | undefined;
  helperText?: string | undefined;
  error?: string | undefined;
  autoComplete?: 'new-password' | 'current-password';
  disabled?: boolean;
  showStrength?: boolean;
  className?: string | undefined;
}

const STRENGTH_BAR_COLORS: Record<Exclude<PasswordStrengthLevel, 'empty'>, string> = {
  weak: 'bg-error',
  fair: 'bg-warning',
  good: 'bg-info',
  strong: 'bg-success',
};

const STRENGTH_TEXT_COLORS: Record<Exclude<PasswordStrengthLevel, 'empty'>, string> = {
  weak: 'text-error',
  fair: 'text-warning',
  good: 'text-info',
  strong: 'text-success',
};

/**
 * Accessible password input with show/hide toggle and non-color-only strength indicator (DESIGN.md Section 8.3).
 */
export const PasswordField = forwardRef<HTMLInputElement, PasswordFieldProps>(
  function PasswordField(
    {
      id,
      name,
      label,
      value,
      onChange,
      onBlur,
      placeholder,
      helperText,
      error,
      autoComplete = 'new-password',
      disabled = false,
      showStrength = false,
      className,
    },
    ref,
  ) {
    const generatedId = useId();
    const inputId = id ?? generatedId;
    const helperId = helperText !== undefined ? `${inputId}-helper` : undefined;
    const errorId = error !== undefined ? `${inputId}-error` : undefined;
    const describedBy = [helperId, errorId].filter(Boolean).join(' ') || undefined;

    const tAuthCommon = useTranslations('auth.common');
    const [isVisible, setIsVisible] = useState(false);

    const strength = showStrength ? evaluatePasswordStrength(value) : null;

    const strengthLabelMap: Record<Exclude<PasswordStrengthLevel, 'empty'>, string> = {
      weak: tAuthCommon('strengthWeak'),
      fair: tAuthCommon('strengthFair'),
      good: tAuthCommon('strengthGood'),
      strong: tAuthCommon('strengthStrong'),
    };

    return (
      <div className={cn('flex flex-col gap-1.5', className)}>
        <label htmlFor={inputId} className="text-body-sm font-medium text-ink">
          {label}
        </label>

        <div className="relative flex items-center">
          <input
            ref={ref}
            id={inputId}
            name={name}
            type={isVisible ? 'text' : 'password'}
            value={value}
            onChange={onChange}
            onBlur={onBlur}
            placeholder={placeholder}
            autoComplete={autoComplete}
            maxLength={PASSWORD_MAX_LENGTH}
            disabled={disabled}
            aria-invalid={error !== undefined || undefined}
            aria-describedby={describedBy}
            className={cn(
              'min-h-11 w-full rounded-md bg-surface pl-3 pr-12 text-body text-ink placeholder:text-muted',
              'disabled:cursor-not-allowed disabled:bg-subtle disabled:text-disabled',
              error !== undefined
                ? 'border-2 border-error'
                : 'border border-border-strong hover:border-ink',
            )}
          />
          <button
            type="button"
            onClick={() => setIsVisible((prev) => !prev)}
            disabled={disabled}
            aria-label={isVisible ? tAuthCommon('hidePassword') : tAuthCommon('showPassword')}
            aria-pressed={isVisible}
            className="absolute right-0 inline-flex size-11 items-center justify-center rounded-md text-muted transition-colors duration-150 hover:text-ink disabled:cursor-not-allowed disabled:text-disabled"
          >
            {isVisible ? (
              <EyeOff className="size-5" aria-hidden="true" />
            ) : (
              <Eye className="size-5" aria-hidden="true" />
            )}
          </button>
        </div>

        {strength !== null && strength.level !== 'empty' && (
          <div className="mt-0.5 flex flex-col gap-1" aria-live="polite">
            <div className="grid grid-cols-4 gap-1" aria-hidden="true">
              {[1, 2, 3, 4].map((segment) => (
                <span
                  key={segment}
                  className={cn(
                    'h-1.5 rounded-full transition-colors duration-150',
                    segment <= strength.score
                      ? STRENGTH_BAR_COLORS[
                          strength.level as Exclude<PasswordStrengthLevel, 'empty'>
                        ]
                      : 'bg-subtle',
                  )}
                />
              ))}
            </div>
            <p className="text-caption text-muted">
              {tAuthCommon('passwordStrengthLabel')}:{' '}
              <span
                className={cn(
                  'font-medium',
                  STRENGTH_TEXT_COLORS[strength.level as Exclude<PasswordStrengthLevel, 'empty'>],
                )}
              >
                {strengthLabelMap[strength.level as Exclude<PasswordStrengthLevel, 'empty'>]}
              </span>
            </p>
          </div>
        )}

        {helperText !== undefined && (
          <p id={helperId} className="text-caption text-muted">
            {helperText}
          </p>
        )}

        {error !== undefined && (
          <p id={errorId} role="alert" className="flex items-start gap-1.5 text-body-sm text-error">
            <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
            <span>{error}</span>
          </p>
        )}
      </div>
    );
  },
);
