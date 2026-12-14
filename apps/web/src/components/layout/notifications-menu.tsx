'use client';

import Link from 'next/link';
import * as DropdownMenu from '@radix-ui/react-dropdown-menu';
import { Bell, CheckCheck } from 'lucide-react';
import { cn } from '../../lib/cn';
import type { MockNotification } from '../../lib/mock-header-data';
import { en } from '../../messages/en';

export interface NotificationsMenuProps {
  isLoggedIn: boolean;
  notifications: readonly MockNotification[];
  unreadCount: number;
  onMarkRead: (id: string) => void;
  onMarkAllRead: () => void;
}

function formatBadgeCount(count: number): string {
  return count > 99 ? en.header.unreadBadgeCap : String(count);
}

/**
 * Accessible notifications icon button with unread badge and Radix DropdownMenu preview.
 */
export function NotificationsMenu({
  isLoggedIn,
  notifications,
  unreadCount,
  onMarkRead,
  onMarkAllRead,
}: NotificationsMenuProps) {
  const ariaLabel =
    unreadCount > 0
      ? `${en.header.notificationsLabel}, ${unreadCount} ${en.header.messagesUnreadSuffix}`
      : en.header.notificationsLabel;

  return (
    <DropdownMenu.Root>
      <DropdownMenu.Trigger asChild>
        <button
          type="button"
          aria-label={ariaLabel}
          title={en.header.notificationsLabel}
          className="relative inline-flex size-11 shrink-0 items-center justify-center rounded-md text-ink transition-colors duration-150 hover:bg-subtle active:bg-subtle"
        >
          <Bell className="size-5" aria-hidden="true" />
          {unreadCount > 0 && (
            <span
              aria-hidden="true"
              className="absolute right-1 top-1 inline-flex min-w-4 items-center justify-center rounded-full bg-error px-1 text-[11px] font-bold leading-4 text-on-primary tabular"
            >
              {formatBadgeCount(unreadCount)}
            </span>
          )}
          <span className="sr-only" aria-live="polite">
            {unreadCount > 0
              ? `${unreadCount} ${en.header.messagesUnreadSuffix} ${en.header.notificationsLabel.toLowerCase()}`
              : ''}
          </span>
        </button>
      </DropdownMenu.Trigger>

      <DropdownMenu.Portal>
        <DropdownMenu.Content
          align="end"
          sideOffset={8}
          className="z-dropdown w-80 max-w-[calc(100vw-1rem)] rounded-md border border-border bg-surface p-2 shadow-elev-1"
        >
          <div className="flex items-center justify-between border-b border-border px-2 pb-2 pt-1">
            <span className="text-body-sm font-bold text-ink">{en.header.notificationsTitle}</span>
            {isLoggedIn && unreadCount > 0 && (
              <button
                type="button"
                onClick={onMarkAllRead}
                className="inline-flex min-h-8 items-center gap-1 rounded-sm px-2 text-caption font-medium text-primary transition-colors duration-150 hover:bg-primary-subtle"
              >
                <CheckCheck className="size-3.5" aria-hidden="true" />
                {en.header.notificationsMarkAllRead}
              </button>
            )}
          </div>

          {!isLoggedIn ? (
            <div className="p-3 text-body-sm text-muted">
              <p>{en.header.notificationsSignInHint}</p>
              <DropdownMenu.Item asChild>
                <Link
                  href="/login"
                  className="mt-3 inline-flex min-h-11 w-full items-center justify-center rounded-md bg-primary px-4 text-body-sm font-medium text-on-primary transition-colors duration-150 hover:bg-primary-hover"
                >
                  {en.header.loginSignUp}
                </Link>
              </DropdownMenu.Item>
            </div>
          ) : notifications.length === 0 ? (
            <p className="p-4 text-center text-body-sm text-muted">
              {en.header.notificationsEmpty}
            </p>
          ) : (
            <div className="my-1 flex max-h-72 flex-col gap-1 overflow-y-auto">
              {notifications.map((item) => (
                <DropdownMenu.Item key={item.id} asChild>
                  <Link
                    href={item.href}
                    onClick={() => onMarkRead(item.id)}
                    className={cn(
                      'flex flex-col gap-0.5 rounded-md px-3 py-2 text-left transition-colors duration-150 focus:bg-subtle focus:outline-none',
                      !item.isRead
                        ? 'bg-primary-subtle/60 hover:bg-primary-subtle'
                        : 'hover:bg-subtle',
                    )}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-body-sm font-medium text-ink">{item.title}</span>
                      {!item.isRead && (
                        <span className="shrink-0 rounded-sm bg-primary px-1.5 py-0.5 text-[11px] font-medium leading-none text-on-primary">
                          {en.header.notificationNewBadge}
                        </span>
                      )}
                    </div>
                    <span className="text-caption text-muted">{item.detail}</span>
                  </Link>
                </DropdownMenu.Item>
              ))}
            </div>
          )}

          {isLoggedIn && (
            <>
              <DropdownMenu.Separator className="my-1 h-px bg-border" />
              <DropdownMenu.Item asChild>
                <Link
                  href="/notifications"
                  className="flex min-h-11 items-center justify-center rounded-md px-3 text-body-sm font-medium text-primary transition-colors duration-150 hover:bg-primary-subtle focus:bg-primary-subtle focus:outline-none"
                >
                  {en.header.notificationsViewAll}
                </Link>
              </DropdownMenu.Item>
            </>
          )}
        </DropdownMenu.Content>
      </DropdownMenu.Portal>
    </DropdownMenu.Root>
  );
}
