import { cookies, headers } from 'next/headers';
import { getRequestConfig } from 'next-intl/server';
import {
  DEFAULT_LOCALE,
  LOCALE_CONFIG,
  LOCALE_COOKIE_NAME,
  parseAcceptLanguage,
  resolveLocale,
  type AppLocale,
} from './config';

/**
 * Resolves the active locale per request without URL prefixes:
 * 1. Saved cookie (allmart_locale)
 * 2. Browser Accept-Language header
 * 3. Default locale ("en")
 */
export default getRequestConfig(async () => {
  const cookieStore = await cookies();
  const headerStore = await headers();

  const cookieLocale = resolveLocale(cookieStore.get(LOCALE_COOKIE_NAME)?.value);
  const headerLocale = parseAcceptLanguage(headerStore.get('accept-language'));
  const locale: AppLocale = cookieLocale ?? headerLocale ?? DEFAULT_LOCALE;

  const messages = await LOCALE_CONFIG[locale].loadMessages();

  return {
    locale,
    messages,
  };
});
