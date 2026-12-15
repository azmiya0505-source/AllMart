import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import '@fontsource/noto-sans/latin-400.css';
import '@fontsource/noto-sans/latin-500.css';
import '@fontsource/noto-sans/latin-700.css';
import { Footer } from '../components/footer';
import { AuthPreviewProvider, Header } from '../components/header';
import { Container } from '../components/layout/container';
import { en } from '../messages/en';
import '../styles/globals.css';

export const metadata: Metadata = {
  title: { default: en.app.name, template: `%s – ${en.app.name}` },
  description: en.app.description,
};

/**
 * Root layout rendering the sticky Header, page content container, and bottom-anchored Footer.
 */
export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en-IN">
      <body className="flex min-h-dvh flex-col bg-page text-ink">
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-overlay focus:rounded-md focus:bg-surface focus:px-4 focus:py-2"
        >
          {en.common.skipToContent}
        </a>
        <AuthPreviewProvider initialLoggedIn>
          <Header />
          <main id="main-content" tabIndex={-1} className="flex-1 py-6">
            <Container>{children}</Container>
          </main>
          <Footer />
        </AuthPreviewProvider>
      </body>
    </html>
  );
}
