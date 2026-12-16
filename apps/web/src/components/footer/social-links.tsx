import { getTranslations } from 'next-intl/server';
import { cn } from '../../lib/cn';
import { FOOTER_SOCIAL_LINKS, type SocialPlatform } from '../../lib/footer-data';

export interface SocialLinksProps {
  className?: string;
}

function SocialIcon({ platform }: { platform: SocialPlatform }) {
  switch (platform) {
    case 'instagram':
      return (
        <svg
          aria-hidden="true"
          viewBox="0 0 24 24"
          className="size-5"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.75"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <rect x="3" y="3" width="18" height="18" rx="5" />
          <circle cx="12" cy="12" r="4" />
          <circle cx="17.5" cy="6.5" r="1" fill="currentColor" stroke="none" />
        </svg>
      );
    case 'x':
      return (
        <svg aria-hidden="true" viewBox="0 0 24 24" className="size-5" fill="currentColor">
          <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231 5.45-6.231Zm-1.161 17.52h1.833L7.084 4.126H5.117L17.083 19.77Z" />
        </svg>
      );
    case 'facebook':
      return (
        <svg
          aria-hidden="true"
          viewBox="0 0 24 24"
          className="size-5"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.75"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M18 2h-3a5 5 0 0 0-5 5v3H7v4h3v8h4v-8h3l1-4h-4V7a1 1 0 0 1 1-1h3z" />
        </svg>
      );
    case 'linkedin':
      return (
        <svg
          aria-hidden="true"
          viewBox="0 0 24 24"
          className="size-5"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.75"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M16 8a6 6 0 0 1 6 6v7h-4v-7a2 2 0 0 0-2-2 2 2 0 0 0-2 2v7h-4v-7a6 6 0 0 1 6-6z" />
          <rect x="2" y="9" width="4" height="12" />
          <circle cx="4" cy="4" r="2" />
        </svg>
      );
  }
}

/**
 * Accessible social icon links with 44x44px hit targets and 8px spacing.
 */
export async function SocialLinks({ className }: SocialLinksProps) {
  const tFooter = await getTranslations('footer');

  return (
    <nav aria-label={tFooter('socialNavLabel')} className={className}>
      <ul className="flex flex-wrap items-center gap-2">
        {FOOTER_SOCIAL_LINKS.map((item) => (
          <li key={item.platform}>
            <a
              href={item.href}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={tFooter(item.ariaKey)}
              title={item.label}
              className={cn(
                'inline-flex size-11 items-center justify-center rounded-md border border-border bg-surface text-muted transition-colors duration-150',
                'hover:border-border-strong hover:bg-subtle hover:text-primary',
              )}
            >
              <SocialIcon platform={item.platform} />
            </a>
          </li>
        ))}
      </ul>
    </nav>
  );
}
