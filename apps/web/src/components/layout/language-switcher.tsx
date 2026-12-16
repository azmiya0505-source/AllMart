'use client';

import { useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { useLocale, useTranslations } from 'next-intl';
import * as DropdownMenu from '@radix-ui/react-dropdown-menu';
import { Check, ChevronDown, Globe } from 'lucide-react';
import {
  LOCALE_CONFIG,
  LOCALE_COOKIE_MAX_AGE_SECONDS,
  LOCALE_COOKIE_NAME,
  LOCALE_OPTIONS,
  resolveLocale,
  type AppLocale,
} from '../../i18n/config';
import { cn } from '../../lib/cn';

export interface LanguageSwitcherProps {
  /**
   * - dropdown: compact globe + locale code menu for desktop/tablet header
   * - inline: full-width native-script button group for the mobile drawer
   * - select: native <select> control for the footer bottom bar
   */
  variant: 'dropdown' | 'inline' | 'select';
  className?: string;
}

function persistLocaleCookie(nextLocale: AppLocale) {
  document.cookie = `${LOCALE_COOKIE_NAME}=${nextLocale}; path=/; max-age=${LOCALE_COOKIE_MAX_AGE_SECONDS}; SameSite=Lax`;
}

/**
 * Cookie-backed language switcher that keeps the user on the same URL and refreshes server state smoothly.
 */
export function LanguageSwitcher({ variant, className }: LanguageSwitcherProps) {
  const router = useRouter();
  const activeLocale = resolveLocale(useLocale()) ?? 'en';
  const tHeader = useTranslations('header');
  const tFooter = useTranslations('footer');
  const [isPending, startTransition] = useTransition();

  const currentOption = LOCALE_CONFIG[activeLocale];

  const handleSelectLocale = (nextLocale: AppLocale) => {
    if (nextLocale === activeLocale) {
      return;
    }

    persistLocaleCookie(nextLocale);
    startTransition(() => {
      router.refresh();
    });
  };

  if (variant === 'select') {
    return (
      <div className={cn('relative inline-flex items-center', className)}>
        <Globe
          className="pointer-events-none absolute left-2.5 size-4 text-muted"
          aria-hidden="true"
        />
        <select
          aria-label={tFooter('languageLabel')}
          value={activeLocale}
          disabled={isPending}
          onChange={(event) => {
            const next = resolveLocale(event.target.value);
            if (next !== null) {
              handleSelectLocale(next);
            }
          }}
          className="min-h-11 cursor-pointer rounded-md border border-border-strong bg-surface pl-8 pr-3 text-body-sm font-medium text-ink transition-colors duration-150 hover:border-ink disabled:cursor-wait disabled:opacity-70 desktop:min-h-9"
        >
          {LOCALE_OPTIONS.map((option) => (
            <option key={option.code} value={option.code} lang={option.code}>
              {option.nativeLabel}
            </option>
          ))}
        </select>
      </div>
    );
  }

  if (variant === 'inline') {
    return (
      <div
        role="group"
        aria-label={tHeader('languageSwitcherLabel')}
        className={cn('grid grid-cols-3 gap-2', className)}
      >
        {LOCALE_OPTIONS.map((option) => {
          const isSelected = option.code === activeLocale;
          return (
            <button
              key={option.code}
              type="button"
              lang={option.code}
              disabled={isPending}
              aria-pressed={isSelected}
              onClick={() => handleSelectLocale(option.code)}
              className={cn(
                'inline-flex min-h-11 items-center justify-center rounded-md border px-2 text-body-sm transition-colors duration-150',
                isSelected
                  ? 'border-primary bg-primary-subtle font-bold text-primary'
                  : 'border-border bg-surface font-medium text-ink hover:border-border-strong hover:bg-subtle',
              )}
            >
              {option.nativeLabel}
            </button>
          );
        })}
      </div>
    );
  }

  return (
    <DropdownMenu.Root>
      <DropdownMenu.Trigger asChild>
        <button
          type="button"
          disabled={isPending}
          aria-label={`${tHeader('languageSwitcherLabel')}: ${currentOption.nativeLabel}`}
          title={currentOption.nativeLabel}
          className={cn(
            'inline-flex min-h-11 shrink-0 items-center gap-1.5 rounded-md border border-border bg-surface px-2.5 text-body-sm font-medium text-ink transition-colors duration-150 hover:border-border-strong hover:bg-subtle active:bg-subtle disabled:cursor-wait',
            className,
          )}
        >
          <Globe className="size-4 shrink-0 text-primary" aria-hidden="true" />
          <span className="tabular">{currentOption.shortCode}</span>
          <ChevronDown className="size-3.5 shrink-0 text-muted" aria-hidden="true" />
        </button>
      </DropdownMenu.Trigger>

      <DropdownMenu.Portal>
        <DropdownMenu.Content
          align="end"
          sideOffset={8}
          className="z-dropdown min-w-40 rounded-md border border-border bg-surface p-1.5 shadow-elev-1"
        >
          {LOCALE_OPTIONS.map((option) => {
            const isSelected = option.code === activeLocale;
            return (
              <DropdownMenu.Item
                key={option.code}
                lang={option.code}
                onSelect={() => handleSelectLocale(option.code)}
                className={cn(
                  'flex min-h-11 cursor-pointer items-center justify-between gap-3 rounded-md px-3 text-body-sm transition-colors duration-150 focus:bg-subtle focus:outline-none',
                  isSelected
                    ? 'bg-primary-subtle font-bold text-primary'
                    : 'text-ink hover:bg-subtle',
                )}
              >
                <span>{option.nativeLabel}</span>
                {isSelected && <Check className="size-4 shrink-0" aria-hidden="true" />}
              </DropdownMenu.Item>
            );
          })}
        </DropdownMenu.Content>
      </DropdownMenu.Portal>
    </DropdownMenu.Root>
  );
}
