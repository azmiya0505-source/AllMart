'use client';

import { useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useTranslations } from 'next-intl';
import * as Dialog from '@radix-ui/react-dialog';
import {
  Bell,
  Heart,
  LayoutList,
  LogOut,
  Menu,
  MessageSquare,
  Package,
  Plus,
  ShieldCheck,
  User,
  X,
} from 'lucide-react';
import { cn } from '../../lib/cn';
import {
  HEADER_CATEGORIES,
  type IndiaLocationOption,
  type MockUser,
} from '../../lib/mock-header-data';
import { LanguageSwitcher } from '../layout/language-switcher';
import { BrandLogo } from './brand-logo';
import { LocationSelector } from './location-selector';

export interface MobileDrawerProps {
  isLoggedIn: boolean;
  user: MockUser | null;
  location: IndiaLocationOption;
  unreadNotificationsCount: number;
  unreadMessagesCount: number;
  favouritesCount: number;
  onSelectLocation: (next: IndiaLocationOption) => void;
  onLogout: () => void;
}

/**
 * Slide-in mobile navigation drawer built on Radix Dialog (focus trap, Escape close, focus restore).
 */
export function MobileDrawer({
  isLoggedIn,
  user,
  location,
  unreadNotificationsCount,
  unreadMessagesCount,
  favouritesCount,
  onSelectLocation,
  onLogout,
}: MobileDrawerProps) {
  const pathname = usePathname();
  const tHeader = useTranslations('header');
  const tCategories = useTranslations('categories');
  const [isOpen, setIsOpen] = useState(false);

  const closeDrawer = () => setIsOpen(false);
  const badgeCap = tHeader('unreadBadgeCap');

  return (
    <Dialog.Root open={isOpen} onOpenChange={setIsOpen}>
      <Dialog.Trigger asChild>
        <button
          type="button"
          aria-label={tHeader('mobileMenuOpen')}
          aria-expanded={isOpen}
          className="inline-flex size-11 shrink-0 items-center justify-center rounded-md text-ink transition-colors duration-150 hover:bg-subtle active:bg-subtle tablet:hidden"
        >
          <Menu className="size-6" aria-hidden="true" />
        </button>
      </Dialog.Trigger>

      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-backdrop bg-ink/40 tablet:hidden" />
        <Dialog.Content
          aria-describedby={undefined}
          className="fixed inset-y-0 left-0 z-overlay flex w-[85vw] max-w-80 flex-col border-r border-border bg-surface shadow-elev-2 tablet:hidden"
        >
          <div className="flex min-h-14 items-center justify-between border-b border-border px-4">
            <Dialog.Title className="sr-only">{tHeader('mobileMenuTitle')}</Dialog.Title>
            <BrandLogo onClick={closeDrawer} />
            <Dialog.Close asChild>
              <button
                type="button"
                aria-label={tHeader('mobileMenuClose')}
                className="inline-flex size-11 items-center justify-center rounded-md text-muted transition-colors duration-150 hover:bg-subtle hover:text-ink"
              >
                <X className="size-5" aria-hidden="true" />
              </button>
            </Dialog.Close>
          </div>

          <div className="flex-1 overflow-y-auto px-4 py-4">
            {/* Location selector */}
            <div className="mb-4">
              <LocationSelector location={location} onSelectLocation={onSelectLocation} compact />
            </div>

            {/* Language switcher */}
            <div className="mb-4 border-b border-border pb-4">
              <p className="mb-2 text-caption font-medium text-muted">
                {tHeader('languageHeading')}
              </p>
              <LanguageSwitcher variant="inline" />
            </div>

            {/* Primary marketplace action */}
            <Link
              href="/sell"
              onClick={closeDrawer}
              className="mb-5 inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-md bg-primary px-4 text-body-sm font-medium text-on-primary transition-colors duration-150 hover:bg-primary-hover"
            >
              <Plus className="size-4 shrink-0" aria-hidden="true" />
              <span>{tHeader('sellFull')}</span>
            </Link>

            {/* Account & activity links */}
            <section
              aria-label={tHeader('accountHeading')}
              className="mb-5 border-b border-border pb-4"
            >
              <p className="mb-2 text-caption font-medium text-muted">
                {tHeader('accountHeading')}
              </p>

              {isLoggedIn && user !== null ? (
                <>
                  <div className="mb-2 flex items-center gap-2.5 rounded-md bg-subtle px-3 py-2.5">
                    <span
                      aria-hidden="true"
                      className="inline-flex size-9 shrink-0 items-center justify-center rounded-full bg-primary-subtle text-body-sm font-bold text-primary"
                    >
                      {user.initials}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-body-sm font-bold text-ink">{user.name}</p>
                      <p className="flex items-center gap-1 text-caption text-muted tabular">
                        <span className="truncate">{user.phoneDisplay}</span>
                        {user.isVerified && (
                          <ShieldCheck
                            className="size-3.5 shrink-0 text-success"
                            aria-label={tHeader('verifiedAccountLabel')}
                          />
                        )}
                      </p>
                    </div>
                  </div>

                  <nav className="flex flex-col gap-1" aria-label={tHeader('accountHeading')}>
                    <DrawerNavLink
                      href="/account/listings"
                      icon={<LayoutList className="size-4 text-muted" aria-hidden="true" />}
                      label={tHeader('myListings')}
                      badgeCap={badgeCap}
                      isActive={pathname === '/account/listings'}
                      onClick={closeDrawer}
                    />
                    <DrawerNavLink
                      href="/account/orders"
                      icon={<Package className="size-4 text-muted" aria-hidden="true" />}
                      label={tHeader('myOrders')}
                      badgeCap={badgeCap}
                      isActive={pathname === '/account/orders'}
                      onClick={closeDrawer}
                    />
                    <DrawerNavLink
                      href="/favourites"
                      icon={<Heart className="size-4 text-muted" aria-hidden="true" />}
                      label={tHeader('favouritesLabel')}
                      badgeCount={favouritesCount}
                      badgeCap={badgeCap}
                      isActive={pathname === '/favourites'}
                      onClick={closeDrawer}
                    />
                    <DrawerNavLink
                      href="/messages"
                      icon={<MessageSquare className="size-4 text-muted" aria-hidden="true" />}
                      label={tHeader('messagesLabel')}
                      badgeCount={unreadMessagesCount}
                      badgeCap={badgeCap}
                      isActive={pathname === '/messages'}
                      onClick={closeDrawer}
                    />
                    <DrawerNavLink
                      href="/notifications"
                      icon={<Bell className="size-4 text-muted" aria-hidden="true" />}
                      label={tHeader('notificationsLabel')}
                      badgeCount={unreadNotificationsCount}
                      badgeCap={badgeCap}
                      isActive={pathname === '/notifications'}
                      onClick={closeDrawer}
                    />
                    <DrawerNavLink
                      href="/account/profile"
                      icon={<User className="size-4 text-muted" aria-hidden="true" />}
                      label={tHeader('profile')}
                      badgeCap={badgeCap}
                      isActive={pathname === '/account/profile'}
                      onClick={closeDrawer}
                    />
                    <button
                      type="button"
                      onClick={() => {
                        onLogout();
                        closeDrawer();
                      }}
                      className="flex min-h-11 w-full items-center gap-2.5 rounded-md px-3 text-left text-body-sm font-medium text-error transition-colors duration-150 hover:bg-error-subtle"
                    >
                      <LogOut className="size-4" aria-hidden="true" />
                      <span>{tHeader('logout')}</span>
                    </button>
                  </nav>
                </>
              ) : (
                <div className="flex flex-col gap-2">
                  <div className="grid grid-cols-2 gap-2">
                    <Link
                      href="/login"
                      onClick={closeDrawer}
                      className="inline-flex min-h-11 items-center justify-center rounded-md border border-border-strong bg-surface px-3 text-center text-body-sm font-medium text-ink transition-colors duration-150 hover:bg-subtle"
                    >
                      {tHeader('login')}
                    </Link>
                    <Link
                      href="/register"
                      onClick={closeDrawer}
                      className="inline-flex min-h-11 items-center justify-center rounded-md bg-primary-subtle px-3 text-center text-body-sm font-medium text-primary transition-colors duration-150 hover:bg-border"
                    >
                      {tHeader('signUp')}
                    </Link>
                  </div>
                  <DrawerNavLink
                    href="/favourites"
                    icon={<Heart className="size-4 text-muted" aria-hidden="true" />}
                    label={tHeader('favouritesLabel')}
                    badgeCap={badgeCap}
                    isActive={pathname === '/favourites'}
                    onClick={closeDrawer}
                  />
                  <DrawerNavLink
                    href="/messages"
                    icon={<MessageSquare className="size-4 text-muted" aria-hidden="true" />}
                    label={tHeader('messagesLabel')}
                    badgeCap={badgeCap}
                    isActive={pathname === '/messages'}
                    onClick={closeDrawer}
                  />
                </div>
              )}
            </section>

            {/* Categories */}
            <section aria-label={tHeader('browseCategoriesHeading')}>
              <p className="mb-2 text-caption font-medium text-muted">
                {tHeader('browseCategoriesHeading')}
              </p>
              <nav className="flex flex-col gap-1" aria-label={tHeader('categoriesNavLabel')}>
                {HEADER_CATEGORIES.map((category) => {
                  const isActive = pathname === category.href;
                  return (
                    <Link
                      key={category.slug}
                      href={category.href}
                      onClick={closeDrawer}
                      aria-current={isActive ? 'page' : undefined}
                      className={cn(
                        'flex min-h-11 items-center rounded-md px-3 text-body-sm transition-colors duration-150',
                        isActive
                          ? 'bg-primary-subtle font-bold text-primary'
                          : 'text-ink hover:bg-subtle',
                      )}
                    >
                      {tCategories(category.slug)}
                    </Link>
                  );
                })}
              </nav>
            </section>
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

interface DrawerNavLinkProps {
  href: string;
  icon: React.ReactNode;
  label: string;
  badgeCount?: number;
  badgeCap: string;
  isActive: boolean;
  onClick: () => void;
}

function DrawerNavLink({
  href,
  icon,
  label,
  badgeCount,
  badgeCap,
  isActive,
  onClick,
}: DrawerNavLinkProps) {
  return (
    <Link
      href={href}
      onClick={onClick}
      aria-current={isActive ? 'page' : undefined}
      className={cn(
        'flex min-h-11 items-center justify-between rounded-md px-3 text-body-sm transition-colors duration-150',
        isActive ? 'bg-primary-subtle font-bold text-primary' : 'text-ink hover:bg-subtle',
      )}
    >
      <span className="flex items-center gap-2.5">
        {icon}
        <span>{label}</span>
      </span>
      {badgeCount !== undefined && badgeCount > 0 && (
        <span className="inline-flex min-w-5 items-center justify-center rounded-full bg-subtle px-1.5 py-0.5 text-caption font-bold text-ink tabular">
          {badgeCount > 99 ? badgeCap : badgeCount}
        </span>
      )}
    </Link>
  );
}
