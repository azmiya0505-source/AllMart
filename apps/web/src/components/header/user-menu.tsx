'use client';

import Link from 'next/link';
import { useTranslations } from 'next-intl';
import * as DropdownMenu from '@radix-ui/react-dropdown-menu';
import { ChevronDown, LayoutList, LogOut, Package, ShieldCheck, User } from 'lucide-react';
import type { MockUser } from '../../lib/mock-header-data';

export interface UserMenuProps {
  isLoggedIn: boolean;
  user: MockUser | null;
  onLogout: () => void;
}

/**
 * Account control for desktop and tablet: shows "Login / Sign up" when logged out,
 * and an accessible Radix avatar dropdown menu when logged in.
 */
export function UserMenu({ isLoggedIn, user, onLogout }: UserMenuProps) {
  const tHeader = useTranslations('header');

  if (!isLoggedIn || user === null) {
    return (
      <Link
        href="/register"
        className="inline-flex min-h-11 shrink-0 items-center justify-center whitespace-nowrap rounded-md border border-border-strong bg-surface px-3 text-body-sm font-medium text-ink transition-colors duration-150 hover:bg-subtle active:bg-subtle desktop:px-3.5"
      >
        {tHeader('loginSignUp')}
      </Link>
    );
  }

  return (
    <DropdownMenu.Root>
      <DropdownMenu.Trigger asChild>
        <button
          type="button"
          aria-label={tHeader('accountTriggerAria', { name: user.name })}
          className="inline-flex min-h-11 shrink-0 items-center gap-2 rounded-md border border-border bg-surface px-2 py-1 text-body-sm font-medium text-ink transition-colors duration-150 hover:border-border-strong hover:bg-subtle active:bg-subtle"
        >
          <span
            aria-hidden="true"
            className="inline-flex size-8 items-center justify-center rounded-full bg-primary-subtle text-caption font-bold text-primary"
          >
            {user.initials}
          </span>
          <span className="hidden max-w-24 truncate desktop:inline">{user.name.split(' ')[0]}</span>
          <ChevronDown className="size-4 text-muted" aria-hidden="true" />
        </button>
      </DropdownMenu.Trigger>

      <DropdownMenu.Portal>
        <DropdownMenu.Content
          align="end"
          sideOffset={8}
          className="z-dropdown w-60 rounded-md border border-border bg-surface p-1.5 shadow-elev-1"
        >
          <div className="border-b border-border px-3 py-2">
            <p className="truncate text-body-sm font-bold text-ink">{user.name}</p>
            <p className="mt-0.5 flex items-center gap-1 text-caption text-muted tabular">
              <span>{user.phoneDisplay}</span>
              {user.isVerified && (
                <ShieldCheck
                  className="size-3.5 text-success"
                  aria-label={tHeader('verifiedAccountLabel')}
                />
              )}
            </p>
          </div>

          <div className="py-1">
            <DropdownMenu.Item asChild>
              <Link
                href="/account/listings"
                className="flex min-h-11 items-center gap-2.5 rounded-md px-3 text-body-sm text-ink transition-colors duration-150 hover:bg-subtle focus:bg-subtle focus:outline-none"
              >
                <LayoutList className="size-4 text-muted" aria-hidden="true" />
                <span>{tHeader('myListings')}</span>
              </Link>
            </DropdownMenu.Item>

            <DropdownMenu.Item asChild>
              <Link
                href="/account/orders"
                className="flex min-h-11 items-center gap-2.5 rounded-md px-3 text-body-sm text-ink transition-colors duration-150 hover:bg-subtle focus:bg-subtle focus:outline-none"
              >
                <Package className="size-4 text-muted" aria-hidden="true" />
                <span>{tHeader('myOrders')}</span>
              </Link>
            </DropdownMenu.Item>

            <DropdownMenu.Item asChild>
              <Link
                href="/account/profile"
                className="flex min-h-11 items-center gap-2.5 rounded-md px-3 text-body-sm text-ink transition-colors duration-150 hover:bg-subtle focus:bg-subtle focus:outline-none"
              >
                <User className="size-4 text-muted" aria-hidden="true" />
                <span>{tHeader('profile')}</span>
              </Link>
            </DropdownMenu.Item>
          </div>

          <DropdownMenu.Separator className="my-1 h-px bg-border" />

          <DropdownMenu.Item asChild>
            <button
              type="button"
              onClick={onLogout}
              className="flex min-h-11 w-full items-center gap-2.5 rounded-md px-3 text-left text-body-sm font-medium text-error transition-colors duration-150 hover:bg-error-subtle focus:bg-error-subtle focus:outline-none"
            >
              <LogOut className="size-4" aria-hidden="true" />
              <span>{tHeader('logout')}</span>
            </button>
          </DropdownMenu.Item>
        </DropdownMenu.Content>
      </DropdownMenu.Portal>
    </DropdownMenu.Root>
  );
}
