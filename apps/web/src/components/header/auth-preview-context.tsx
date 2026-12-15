'use client';

import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from 'react';
import {
  DEFAULT_LOCATION,
  INITIAL_FAVOURITES_COUNT,
  INITIAL_MOCK_NOTIFICATIONS,
  INITIAL_UNREAD_MESSAGES_COUNT,
  MOCK_USER,
  type IndiaLocationOption,
  type MockNotification,
  type MockUser,
} from '../../lib/mock-header-data';

export interface AuthPreviewState {
  isLoggedIn: boolean;
  user: MockUser | null;
  location: IndiaLocationOption;
  notifications: readonly MockNotification[];
  unreadNotificationsCount: number;
  unreadMessagesCount: number;
  favouritesCount: number;
  setLoggedIn: (next: boolean) => void;
  loginMock: () => void;
  logoutMock: () => void;
  setLocation: (next: IndiaLocationOption) => void;
  markNotificationRead: (id: string) => void;
  markAllNotificationsRead: () => void;
  resetMockCounters: () => void;
}

const AuthPreviewContext = createContext<AuthPreviewState | null>(null);

export interface AuthPreviewProviderProps {
  children: ReactNode;
  /** Optional initial auth state so callers or tests can start logged in or logged out. */
  initialLoggedIn?: boolean;
}

/**
 * Lightweight client state provider for Header auth, India location, and unread badge previews.
 */
export function AuthPreviewProvider({
  children,
  initialLoggedIn = true,
}: AuthPreviewProviderProps) {
  const [isLoggedIn, setIsLoggedIn] = useState<boolean>(initialLoggedIn);
  const [location, setLocation] = useState<IndiaLocationOption>(DEFAULT_LOCATION);
  const [notifications, setNotifications] = useState<readonly MockNotification[]>(
    INITIAL_MOCK_NOTIFICATIONS,
  );
  const [unreadMessagesCount, setUnreadMessagesCount] = useState<number>(
    INITIAL_UNREAD_MESSAGES_COUNT,
  );
  const [favouritesCount, setFavouritesCount] = useState<number>(INITIAL_FAVOURITES_COUNT);

  const loginMock = useCallback(() => setIsLoggedIn(true), []);
  const logoutMock = useCallback(() => setIsLoggedIn(false), []);

  const markNotificationRead = useCallback((id: string) => {
    setNotifications((prev) =>
      prev.map((item) => (item.id === id ? { ...item, isRead: true } : item)),
    );
  }, []);

  const markAllNotificationsRead = useCallback(() => {
    setNotifications((prev) => prev.map((item) => ({ ...item, isRead: true })));
  }, []);

  const resetMockCounters = useCallback(() => {
    setNotifications(INITIAL_MOCK_NOTIFICATIONS);
    setUnreadMessagesCount(INITIAL_UNREAD_MESSAGES_COUNT);
    setFavouritesCount(INITIAL_FAVOURITES_COUNT);
  }, []);

  const unreadNotificationsCount = useMemo(
    () => (isLoggedIn ? notifications.filter((item) => !item.isRead).length : 0),
    [isLoggedIn, notifications],
  );

  const value = useMemo<AuthPreviewState>(
    () => ({
      isLoggedIn,
      user: isLoggedIn ? MOCK_USER : null,
      location,
      notifications,
      unreadNotificationsCount,
      unreadMessagesCount: isLoggedIn ? unreadMessagesCount : 0,
      favouritesCount: isLoggedIn ? favouritesCount : 0,
      setLoggedIn: setIsLoggedIn,
      loginMock,
      logoutMock,
      setLocation,
      markNotificationRead,
      markAllNotificationsRead,
      resetMockCounters,
    }),
    [
      isLoggedIn,
      location,
      notifications,
      unreadNotificationsCount,
      unreadMessagesCount,
      favouritesCount,
      loginMock,
      logoutMock,
      markNotificationRead,
      markAllNotificationsRead,
      resetMockCounters,
    ],
  );

  return <AuthPreviewContext.Provider value={value}>{children}</AuthPreviewContext.Provider>;
}

export function useAuthPreview(): AuthPreviewState {
  const ctx = useContext(AuthPreviewContext);
  if (ctx === null) {
    throw new Error('useAuthPreview must be used within AuthPreviewProvider');
  }
  return ctx;
}

export function useOptionalAuthPreview(): AuthPreviewState | null {
  return useContext(AuthPreviewContext);
}
