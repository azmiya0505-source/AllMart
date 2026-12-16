import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import { Noto_Sans, Noto_Sans_Devanagari, Noto_Sans_Kannada } from 'next/font/google';
import { NextIntlClientProvider } from 'next-intl';
import { getLocale, getMessages, getTranslations } from 'next-intl/server';
import { Footer } from '../components/footer';
import { AuthPreviewProvider, Header } from '../components/header';
import { Container } from '../components/layout/container';
import { cn } from '../lib/cn';
import { en } from '../messages/en';
import '../styles/globals.css';

const notoLatin = Noto_Sans({
  subsets: ['latin'],
  weight: ['400', '500', '700'],
  variable: '--font-noto-latin',
  display: 'swap',
});

const notoDevanagari = Noto_Sans_Devanagari({
  subsets: ['devanagari'],
  weight: ['400', '500', '700'],
  variable: '--font-noto-devanagari',
  display: 'swap',
});

const notoKannada = Noto_Sans_Kannada({
  subsets: ['kannada'],
  weight: ['400', '500', '700'],
  variable: '--font-noto-kannada',
  display: 'swap',
});

export const metadata: Metadata = {
  title: { default: en.app.name, template: `%s – ${en.app.name}` },
  description: en.app.description,
};

/**
 * Root layout resolving cookie/header locale, loading Noto font subsets,
 * and rendering the sticky Header, page content container, and Footer.
 */
export default async function RootLayout({ children }: { children: ReactNode }) {
  const locale = await getLocale();
  const messages = await getMessages();
  const tCommon = await getTranslations('common');

  return (
    <html
      lang={locale}
      className={cn(notoLatin.variable, notoDevanagari.variable, notoKannada.variable)}
    >
      <body className="flex min-h-dvh flex-col bg-page text-ink">
        <NextIntlClientProvider locale={locale} messages={messages}>
          <a
            href="#main-content"
            className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-overlay focus:rounded-md focus:bg-surface focus:px-4 focus:py-2"
          >
            {tCommon('skipToContent')}
          </a>
          <AuthPreviewProvider initialLoggedIn>
            <Header />
            <main id="main-content" tabIndex={-1} className="flex-1 py-6">
              <Container>{children}</Container>
            </main>
            <Footer />
          </AuthPreviewProvider>
        </NextIntlClientProvider>
      </body>
    </html>
  );
}
