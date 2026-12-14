import type { ButtonHTMLAttributes } from 'react';
import { cn } from '../../lib/cn';

export type ButtonVariant = 'primary' | 'secondary' | 'tertiary' | 'destructive';
export type ButtonSize = 'sm' | 'md' | 'lg';

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  /** Shows a spinner, preserves layout width, and blocks repeat clicks. */
  loading?: boolean;
  fullWidth?: boolean;
}

const variants: Record<ButtonVariant, string> = {
  primary: 'bg-primary text-on-primary hover:bg-primary-hover active:bg-primary-hover',
  secondary: 'border border-border-strong bg-surface text-ink hover:bg-subtle active:bg-subtle',
  tertiary: 'bg-transparent text-primary hover:bg-primary-subtle active:bg-primary-subtle',
  destructive: 'bg-error text-on-primary hover:brightness-90 active:brightness-90',
};

const sizes: Record<ButtonSize, string> = {
  sm: 'min-h-9 px-3 text-body-sm',
  md: 'min-h-11 px-4 text-body-sm',
  lg: 'min-h-12 px-5 text-body',
};

/**
 * Shared Button primitive following DESIGN.md Section 8.1.
 * Disabled state replaces variant surface/text classes directly so token contrast stays deterministic.
 */
export function Button({
  variant = 'primary',
  size = 'md',
  loading = false,
  fullWidth = false,
  disabled = false,
  type = 'button',
  className,
  children,
  ...rest
}: ButtonProps) {
  const isDisabled = disabled || loading;

  return (
    <button
      type={type}
      disabled={isDisabled}
      aria-busy={loading || undefined}
      className={cn(
        'inline-flex items-center justify-center gap-2 rounded-md font-medium transition-colors duration-150',
        isDisabled ? 'cursor-not-allowed border-0 bg-subtle text-disabled' : variants[variant],
        sizes[size],
        fullWidth && 'w-full',
        loading && 'cursor-progress',
        className,
      )}
      {...rest}
    >
      {loading && (
        <span
          aria-hidden="true"
          className="size-4 animate-spin rounded-full border-2 border-current border-t-transparent"
        />
      )}
      {children}
    </button>
  );
}
