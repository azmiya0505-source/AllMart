'use client';

import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from 'react';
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

// TODO: remove when real auth session is wired
const AUTH_PREVIEW_STORAGE_KEY = 'allmart_preview_logged_in';
const AUTH_PREVIEW_CHANGE_EVENT = 'allmart-auth-preview-change';

function readStoredLoggedIn(fallback: boolean): boolean {
  try {
    const stored = window.sessionStorage.getItem(AUTH_PREVIEW_STORAGE_KEY);
    if (stored === 'true') {
      return true;
    }
    if (stored === 'false') {
      return false;
    }
  } catch {
    // Ignore storage failures (e.g. private browsing / restricted storage).
  }
  return fallback;
}

function writeStoredLoggedIn(next: boolean): void {
  try {
    window.sessionStorage.setItem(AUTH_PREVIEW_STORAGE_KEY, String(next));
    window.dispatchEvent(new Event(AUTH_PREVIEW_CHANGE_EVENT));
  } catch {
    // Ignore storage failures (e.g. private browsing / restricted storage).
  }
}

function subscribeAuthPreview(onStoreChange: () => void): () => void {
  window.addEventListener(AUTH_PREVIEW_CHANGE_EVENT, onStoreChange);
  window.addEventListener('storage', onStoreChange);
  return () => {
    window.removeEventListener(AUTH_PREVIEW_CHANGE_EVENT, onStoreChange);
    window.removeEventListener('storage', onStoreChange);
  };
}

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
  /** Optional initial auth state so callers or tests can start logged out (default) or logged in. */
  initialLoggedIn?: boolean;
}

/**
 * Lightweight client state provider for Header auth, India location, and unread badge previews.
 * TODO: remove when real auth session is wired.
 */
export function AuthPreviewProvider({
  children,
  initialLoggedIn = false,
}: AuthPreviewProviderProps) {
  // Read sessionStorage only after hydration via useSyncExternalStore to prevent SSR mismatch.
  const isLoggedIn = useSyncExternalStore(
    subscribeAuthPreview,
    () => readStoredLoggedIn(initialLoggedIn),
    () => initialLoggedIn,
  );

  const [location, setLocation] = useState<IndiaLocationOption>(DEFAULT_LOCATION);
  const [notifications, setNotifications] = useState<readonly MockNotification[]>(
    INITIAL_MOCK_NOTIFICATIONS,
  );
  const [unreadMessagesCount, setUnreadMessagesCount] = useState<number>(
    INITIAL_UNREAD_MESSAGES_COUNT,
  );
  const [favouritesCount, setFavouritesCount] = useState<number>(INITIAL_FAVOURITES_COUNT);

  const setLoggedIn = useCallback((next: boolean) => {
    writeStoredLoggedIn(next);
  }, []);

  const loginMock = useCallback(() => {
    writeStoredLoggedIn(true);
  }, []);

  const logoutMock = useCallback(() => {
    writeStoredLoggedIn(false);
  }, []);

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
      setLoggedIn,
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
      setLoggedIn,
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
