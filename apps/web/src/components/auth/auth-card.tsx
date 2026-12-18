import type { ReactNode } from 'react';
import { cn } from '../../lib/cn';
import { BrandLogo } from '../header/brand-logo';

export interface AuthCardProps {
  title: string;
  subtitle?: string;
  footer?: ReactNode;
  children: ReactNode;
  className?: string;
}

/**
 * Centered authentication card per DESIGN.md Section 15.1 (max 440-448px on bg-surface, no marketing panels).
 */
export function AuthCard({ title, subtitle, footer, children, className }: AuthCardProps) {
  return (
    <section
      aria-labelledby="auth-card-heading"
      className={cn(
        'mx-auto w-full max-w-md rounded-md border border-border bg-surface p-5 tablet:p-6',
        className,
      )}
    >
      <div className="mb-5">
        <BrandLogo />
        <h1 id="auth-card-heading" className="mt-3 text-h1 font-bold text-ink">
          {title}
        </h1>
        {subtitle !== undefined && <p className="mt-1.5 text-body-sm text-muted">{subtitle}</p>}
      </div>

      {children}

      {footer !== undefined && (
        <div className="mt-5 border-t border-border pt-4 text-center text-body-sm text-muted">
          {footer}
        </div>
      )}
    </section>
  );
}
