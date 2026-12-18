'use client';

import { useId, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { ChevronDown } from 'lucide-react';
import { cn } from '../../lib/cn';
import type { FooterLinkGroupConfig } from '../../lib/footer-data';
import { useOptionalAuthPreview } from '../header/auth-preview-context';

export interface FooterLinkGroupProps {
  group: FooterLinkGroupConfig;
  className?: string;
}

/**
 * Footer navigation column: collapsible accordion on mobile (<600px) and open column on tablet/desktop.
 */
export function FooterLinkGroup({ group, className }: FooterLinkGroupProps) {
  const pathname = usePathname();
  const tFooter = useTranslations('footer');
  const tCategories = useTranslations('categories');
  const sharedAuth = useOptionalAuthPreview();
  const isLoggedIn = sharedAuth?.isLoggedIn ?? false;
  const [isOpen, setIsOpen] = useState(false);
  const panelId = useId();

  const heading = tFooter(`groups.${group.headingKey}`);

  return (
    <div className={cn('border-t border-border pt-2 tablet:border-t-0 tablet:pt-0', className)}>
      {/* Mobile accordion trigger */}
      <button
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
        aria-expanded={isOpen}
        aria-controls={panelId}
        className="flex min-h-11 w-full items-center justify-between gap-2 rounded-md py-1 text-left text-body-sm font-bold text-ink transition-colors duration-150 hover:text-primary tablet:hidden"
      >
        <span>{heading}</span>
        <ChevronDown
          aria-hidden="true"
          className={cn(
            'size-4 shrink-0 text-muted transition-transform duration-150',
            isOpen && 'rotate-180',
          )}
        />
      </button>

      {/* Tablet & desktop static column heading */}
      <h2 className="hidden text-body-sm font-bold text-ink tablet:mb-3 tablet:block">{heading}</h2>

      <nav
        id={panelId}
        aria-label={heading}
        className={cn('pb-2 tablet:block tablet:pb-0', isOpen ? 'block' : 'hidden')}
      >
        <ul className="flex flex-col gap-0.5">
          {group.items.map((item) => {
            const label =
              item.kind === 'category' ? tCategories(item.slug) : tFooter(`links.${item.labelKey}`);
            const itemKey =
              item.kind === 'category'
                ? `${group.id}-${item.slug}`
                : `${group.id}-${item.labelKey}`;
            const href =
              item.kind === 'link' && item.labelKey === 'postAnItem' && !isLoggedIn
                ? '/register'
                : item.href;
            const isActive = pathname === href;

            return (
              <li key={itemKey}>
                <Link
                  href={href}
                  aria-current={isActive ? 'page' : undefined}
                  className={cn(
                    'inline-flex min-h-11 w-full items-center rounded-sm text-body-sm transition-colors duration-150 desktop:min-h-9',
                    isActive
                      ? 'font-medium text-primary underline underline-offset-4'
                      : 'text-muted hover:text-primary hover:underline hover:underline-offset-4',
                  )}
                >
                  {label}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
    </div>
  );
}
