'use client';

import Link from 'next/link';
import { useTranslations } from 'next-intl';
import { cn } from '../../lib/cn';

export interface BrandLogoProps {
  onClick?: () => void;
  className?: string;
}

/**
 * Original AllMart geometric shelf/tag mark and wordmark linking to "/".
 */
export function BrandLogo({ onClick, className }: BrandLogoProps) {
  const tApp = useTranslations('app');
  const tHeader = useTranslations('header');

  return (
    <Link
      href="/"
      {...(onClick !== undefined ? { onClick } : {})}
      aria-label={tHeader('homeAriaLabel')}
      className={cn(
        'inline-flex min-h-11 shrink-0 items-center gap-1.5 rounded-md text-h3 font-bold text-ink transition-colors duration-150 hover:text-primary tablet:gap-2 tablet:text-h2',
        className,
      )}
    >
      <svg
        aria-hidden="true"
        viewBox="0 0 28 28"
        className="size-7 shrink-0 text-primary"
        fill="none"
      >
        <rect x="2" y="2" width="24" height="24" rx="6" fill="currentColor" />
        <path
          d="M8.5 19.5L14 8.5L19.5 19.5M10.5 16H17.5"
          stroke="#FFFFFF"
          strokeWidth="2.25"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
      <span className="whitespace-nowrap tracking-tight">{tApp('name')}</span>
    </Link>
  );
}
