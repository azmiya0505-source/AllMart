import Link from 'next/link';
import { cn } from '../../lib/cn';
import { en } from '../../messages/en';

export interface BrandLogoProps {
  onClick?: () => void;
  className?: string;
}

/**
 * Original AllMart geometric shelf/tag mark and wordmark linking to "/".
 */
export function BrandLogo({ onClick, className }: BrandLogoProps) {
  return (
    <Link
      href="/"
      {...(onClick !== undefined ? { onClick } : {})}
      aria-label={en.header.homeAriaLabel}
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
      <span className="tracking-tight">{en.app.name}</span>
    </Link>
  );
}
