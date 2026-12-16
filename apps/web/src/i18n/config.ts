import type { AppMessages } from '../messages/en';

/**
 * Single registry for supported locales.
 * To add a new language (e.g. ta, te, ml, mr, bn, ur), create src/messages/<code>.ts
 * and add one entry to LOCALE_CONFIG below.
 */
export interface LocaleConfigEntry {
  readonly code: string;
  readonly nativeLabel: string;
  readonly shortCode: string;
  readonly loadMessages: () => Promise<AppMessages>;
}

export const LOCALE_CONFIG = {
  en: {
    code: 'en',
    nativeLabel: 'English',
    shortCode: 'EN',
    loadMessages: () => import('../messages/en').then((mod) => mod.en),
  },
  hi: {
    code: 'hi',
    nativeLabel: 'हिन्दी',
    shortCode: 'HI',
    loadMessages: () => import('../messages/hi').then((mod) => mod.hi),
  },
  kn: {
    code: 'kn',
    nativeLabel: 'ಕನ್ನಡ',
    shortCode: 'KN',
    loadMessages: () => import('../messages/kn').then((mod) => mod.kn),
  },
} as const satisfies Record<string, LocaleConfigEntry>;

export type AppLocale = keyof typeof LOCALE_CONFIG;

export const DEFAULT_LOCALE: AppLocale = 'en';
export const LOCALE_COOKIE_NAME = 'allmart_locale';
export const LOCALE_COOKIE_MAX_AGE_SECONDS = 60 * 60 * 24 * 365;

export const SUPPORTED_LOCALES: readonly AppLocale[] = Object.keys(LOCALE_CONFIG).filter(
  (key): key is AppLocale => Object.hasOwn(LOCALE_CONFIG, key),
);

export const LOCALE_OPTIONS = SUPPORTED_LOCALES.map((code) => LOCALE_CONFIG[code]);

export function resolveLocale(candidate: string | null | undefined): AppLocale | null {
  if (candidate === undefined || candidate === null) {
    return null;
  }

  const normalized = candidate.trim().toLowerCase();
  if (normalized === '') {
    return null;
  }

  for (const locale of SUPPORTED_LOCALES) {
    if (normalized === locale || normalized.startsWith(`${locale}-`)) {
      return locale;
    }
  }

  return null;
}

export function parseAcceptLanguage(headerValue: string | null | undefined): AppLocale | null {
  if (headerValue === undefined || headerValue === null || headerValue.trim() === '') {
    return null;
  }

  const ranked = headerValue
    .split(',')
    .map((part, index) => {
      const segments = part.trim().split(';');
      const tag = segments[0]?.trim() ?? '';
      let quality = 1;

      for (const segment of segments.slice(1)) {
        const trimmed = segment.trim();
        if (trimmed.startsWith('q=')) {
          const parsed = Number.parseFloat(trimmed.slice(2));
          if (!Number.isNaN(parsed)) {
            quality = parsed;
          }
        }
      }

      return { tag, quality, index };
    })
    .filter((entry) => entry.tag !== '' && entry.quality > 0)
    .sort((a, b) => b.quality - a.quality || a.index - b.index);

  for (const entry of ranked) {
    const matched = resolveLocale(entry.tag);
    if (matched !== null) {
      return matched;
    }
  }

  return null;
}
