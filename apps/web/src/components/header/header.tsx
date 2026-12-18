'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { Heart, MessageSquare, Plus, Search, X } from 'lucide-react';
import { cn } from '../../lib/cn';
import {
  DEFAULT_LOCATION,
  HEADER_CATEGORIES,
  INITIAL_FAVOURITES_COUNT,
  INITIAL_MOCK_NOTIFICATIONS,
  INITIAL_UNREAD_MESSAGES_COUNT,
  MOCK_USER,
  type IndiaLocationOption,
  type MockNotification,
} from '../../lib/mock-header-data';
import { Container } from '../layout/container';
import { LanguageSwitcher } from '../layout/language-switcher';
import { useOptionalAuthPreview } from './auth-preview-context';
import { BrandLogo } from './brand-logo';
import { LocationSelector } from './location-selector';
import { MobileDrawer } from './mobile-drawer';
import { NotificationsMenu } from './notifications-menu';
import { SearchBar } from './search-bar';
import { UserMenu } from './user-menu';

export interface HeaderProps {
  /**
   * Optional standalone auth-state override when Header is rendered outside AuthPreviewProvider.
   */
  initialLoggedIn?: boolean;
}

/**
 * Reusable sticky site header for the AllMart user-to-user marketplace.
 * Adapts across desktop, tablet, and mobile viewports using DESIGN.md tokens.
 */
export function Header({ initialLoggedIn = false }: HeaderProps) {
  const pathname = usePathname();
  const tHeader = useTranslations('header');
  const tCategories = useTranslations('categories');
  const sharedAuth = useOptionalAuthPreview();

  // Local fallback state allows Header to work cleanly both standalone and inside AuthPreviewProvider.
  const [localLoggedIn, setLocalLoggedIn] = useState(initialLoggedIn);
  const [localLocation, setLocalLocation] = useState<IndiaLocationOption>(DEFAULT_LOCATION);
  const [localNotifications, setLocalNotifications] = useState<readonly MockNotification[]>(
    INITIAL_MOCK_NOTIFICATIONS,
  );

  const [isMobileSearchOpen, setIsMobileSearchOpen] = useState(false);
  const [isScrolled, setIsScrolled] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(false);
  const categoryScrollerRef = useRef<HTMLDivElement>(null);

  const isLoggedIn = sharedAuth ? sharedAuth.isLoggedIn : localLoggedIn;
  const user = sharedAuth ? sharedAuth.user : localLoggedIn ? MOCK_USER : null;
  const location = sharedAuth ? sharedAuth.location : localLocation;
  const notifications = sharedAuth ? sharedAuth.notifications : localNotifications;
  const unreadNotificationsCount = sharedAuth
    ? sharedAuth.unreadNotificationsCount
    : localLoggedIn
      ? localNotifications.filter((item) => !item.isRead).length
      : 0;
  const unreadMessagesCount = sharedAuth
    ? sharedAuth.unreadMessagesCount
    : localLoggedIn
      ? INITIAL_UNREAD_MESSAGES_COUNT
      : 0;
  const favouritesCount = sharedAuth
    ? sharedAuth.favouritesCount
    : localLoggedIn
      ? INITIAL_FAVOURITES_COUNT
      : 0;

  const handleSelectLocation = (next: IndiaLocationOption) => {
    if (sharedAuth) {
      sharedAuth.setLocation(next);
      return;
    }
    setLocalLocation(next);
  };

  const handleLogout = () => {
    if (sharedAuth) {
      sharedAuth.logoutMock();
      return;
    }
    setLocalLoggedIn(false);
  };

  const handleMarkRead = (id: string) => {
    if (sharedAuth) {
      sharedAuth.markNotificationRead(id);
      return;
    }
    setLocalNotifications((prev) =>
      prev.map((item) => (item.id === id ? { ...item, isRead: true } : item)),
    );
  };

  const handleMarkAllRead = () => {
    if (sharedAuth) {
      sharedAuth.markAllNotificationsRead();
      return;
    }
    setLocalNotifications((prev) => prev.map((item) => ({ ...item, isRead: true })));
  };

  useEffect(() => {
    const onScroll = () => {
      setIsScrolled(window.scrollY > 4);
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    const scroller = categoryScrollerRef.current;
    if (scroller === null) {
      return;
    }

    const updateScrollHint = () => {
      const remaining = scroller.scrollWidth - scroller.clientWidth - scroller.scrollLeft;
      setCanScrollRight(remaining > 2);
    };

    updateScrollHint();
    scroller.addEventListener('scroll', updateScrollHint, { passive: true });
    const resizeObserver = new ResizeObserver(updateScrollHint);
    resizeObserver.observe(scroller);

    return () => {
      scroller.removeEventListener('scroll', updateScrollHint);
      resizeObserver.disconnect();
    };
  }, []);

  const badgeCap = tHeader('unreadBadgeCap');
  const messagesAriaLabel =
    unreadMessagesCount > 0
      ? tHeader('messagesBadgeAria', { count: unreadMessagesCount })
      : tHeader('messagesLabel');

  const favouritesAriaLabel =
    favouritesCount > 0
      ? tHeader('favouritesBadgeAria', { count: favouritesCount })
      : tHeader('favouritesLabel');

  return (
    <header
      className={cn(
        'sticky top-0 z-header border-b border-border bg-surface transition-shadow duration-150',
        isScrolled && 'shadow-elev-1',
      )}
    >
      {/* Main navigation bar */}
      <Container className="flex min-h-16 items-center justify-between gap-2 tablet:gap-3 desktop:gap-4">
        {/* Left: Mobile drawer button + AllMart logo + India location selector (tablet/desktop) */}
        <div className="flex min-w-0 shrink-0 items-center gap-2 desktop:gap-3">
          <MobileDrawer
            isLoggedIn={isLoggedIn}
            user={user}
            location={location}
            unreadNotificationsCount={unreadNotificationsCount}
            unreadMessagesCount={unreadMessagesCount}
            favouritesCount={favouritesCount}
            onSelectLocation={handleSelectLocation}
            onLogout={handleLogout}
          />
          <BrandLogo />
          <div className="hidden tablet:block">
            <LocationSelector location={location} onSelectLocation={handleSelectLocation} />
          </div>
        </div>

        {/* Center: Prominent search bar with category scope (grows to fill wide viewports) */}
        <div className="hidden min-w-0 flex-1 tablet:block">
          <SearchBar locationId={location.id} />
        </div>

        {/* Right: Utility icons + Language switcher + Account + Primary Sell CTA */}
        <div className="flex shrink-0 items-center gap-2 desktop:gap-2.5">
          {/* Mobile expandable search toggle */}
          <button
            type="button"
            onClick={() => setIsMobileSearchOpen((prev) => !prev)}
            aria-label={
              isMobileSearchOpen ? tHeader('searchToggleClose') : tHeader('searchToggleOpen')
            }
            aria-expanded={isMobileSearchOpen}
            aria-controls="mobile-header-search"
            className="inline-flex size-11 shrink-0 items-center justify-center rounded-md text-ink transition-colors duration-150 hover:bg-subtle active:bg-subtle tablet:hidden"
          >
            {isMobileSearchOpen ? (
              <X className="size-5" aria-hidden="true" />
            ) : (
              <Search className="size-5" aria-hidden="true" />
            )}
          </button>

          {/* Tablet & Desktop utility icons */}
          <nav aria-label={tHeader('primaryNavLabel')} className="flex items-center gap-2">
            <Link
              href="/favourites"
              aria-label={favouritesAriaLabel}
              title={tHeader('favouritesLabel')}
              className={cn(
                'relative hidden size-11 shrink-0 items-center justify-center rounded-md text-ink transition-colors duration-150 hover:bg-subtle active:bg-subtle tablet:inline-flex',
                pathname === '/favourites' && 'bg-primary-subtle text-primary',
              )}
            >
              <Heart className="size-5" aria-hidden="true" />
              {favouritesCount > 0 && (
                <span
                  aria-hidden="true"
                  className="absolute right-1 top-1 inline-flex min-w-4 items-center justify-center rounded-full bg-subtle px-1 text-[11px] font-bold leading-4 text-ink tabular"
                >
                  {favouritesCount > 99 ? badgeCap : favouritesCount}
                </span>
              )}
            </Link>

            <Link
              href="/messages"
              aria-label={messagesAriaLabel}
              title={tHeader('messagesLabel')}
              className={cn(
                'relative hidden size-11 shrink-0 items-center justify-center rounded-md text-ink transition-colors duration-150 hover:bg-subtle active:bg-subtle tablet:inline-flex',
                pathname === '/messages' && 'bg-primary-subtle text-primary',
              )}
            >
              <MessageSquare className="size-5" aria-hidden="true" />
              {unreadMessagesCount > 0 && (
                <span
                  aria-hidden="true"
                  className="absolute right-1 top-1 inline-flex min-w-4 items-center justify-center rounded-full bg-primary px-1 text-[11px] font-bold leading-4 text-on-primary tabular"
                >
                  {unreadMessagesCount > 99 ? badgeCap : unreadMessagesCount}
                </span>
              )}
            </Link>

            <NotificationsMenu
              isLoggedIn={isLoggedIn}
              notifications={notifications}
              unreadCount={unreadNotificationsCount}
              onMarkRead={handleMarkRead}
              onMarkAllRead={handleMarkAllRead}
            />
          </nav>

          {/* Compact language switcher (tablet & desktop; mobile lives inside MobileDrawer) */}
          <div className="hidden tablet:block">
            <LanguageSwitcher variant="dropdown" />
          </div>

          {/* Account area (tablet & desktop; mobile lives inside MobileDrawer) */}
          <div className="hidden tablet:block">
            <UserMenu isLoggedIn={isLoggedIn} user={user} onLogout={handleLogout} />
          </div>

          {/* Primary marketplace CTA: Sell / Post an item */}
          <Link
            href={isLoggedIn ? '/sell' : '/register'}
            aria-label={tHeader('sellAriaLabel')}
            className="inline-flex min-h-11 shrink-0 items-center justify-center gap-1 whitespace-nowrap rounded-md bg-primary px-2.5 text-body-sm font-medium text-on-primary transition-colors duration-150 hover:bg-primary-hover active:bg-primary-hover tablet:gap-1.5 tablet:px-3 desktop:px-4"
          >
            <Plus className="size-4 shrink-0" aria-hidden="true" />
            <span className="desktop:hidden">{tHeader('sellShort')}</span>
            <span className="hidden desktop:inline">{tHeader('sellFull')}</span>
          </Link>
        </div>
      </Container>

      {/* Mobile expandable search row */}
      {isMobileSearchOpen && (
        <div id="mobile-header-search" className="border-t border-border bg-surface tablet:hidden">
          <Container className="py-2.5">
            <SearchBar
              locationId={location.id}
              autoFocus
              onSubmitted={() => setIsMobileSearchOpen(false)}
            />
          </Container>
        </div>
      )}

      {/* Horizontally scrollable category strip contained within the shared page gutters */}
      <nav aria-label={tHeader('categoriesNavLabel')} className="border-t border-border bg-surface">
        <Container>
          <div className="relative">
            <div ref={categoryScrollerRef} className="no-scrollbar overflow-x-auto scroll-pr-6">
              <div className="inline-flex min-w-full items-center gap-5 pr-6 tablet:gap-6">
                {HEADER_CATEGORIES.map((category) => {
                  const isActive = pathname === category.href;
                  return (
                    <Link
                      key={category.slug}
                      href={category.href}
                      aria-current={isActive ? 'page' : undefined}
                      className={cn(
                        'inline-flex min-h-11 shrink-0 items-center whitespace-nowrap border-b-2 text-body-sm transition-colors duration-150',
                        isActive
                          ? 'border-primary font-bold text-primary'
                          : 'border-transparent font-medium text-muted hover:border-border-strong hover:text-ink',
                      )}
                    >
                      {tCategories(category.slug)}
                    </Link>
                  );
                })}
              </div>
            </div>
            {canScrollRight && (
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-y-0 right-0 w-10 bg-linear-to-l from-surface to-transparent"
              />
            )}
          </div>
        </Container>
      </nav>
    </header>
  );
}
