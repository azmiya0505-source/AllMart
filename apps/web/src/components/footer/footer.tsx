import Link from 'next/link';
import { Globe } from 'lucide-react';
import { FOOTER_LANGUAGES, FOOTER_LEGAL_LINKS, FOOTER_LINK_GROUPS } from '../../lib/footer-data';
import { en } from '../../messages/en';
import { BrandLogo } from '../header/brand-logo';
import { Container } from '../layout/container';
import { FooterLinkGroup } from './footer-link-group';
import { SocialLinks } from './social-links';

/**
 * Site-wide AllMart marketplace footer aligned to the shared fluid Container.
 */
export function Footer() {
  const currentYear = new Date().getFullYear();

  return (
    <footer
      aria-label={en.footer.landmarkLabel}
      className="mt-auto border-t border-border bg-surface text-ink"
    >
      {/* Main multi-column links & brand block */}
      <Container className="py-8 tablet:py-10">
        <div className="grid grid-cols-1 gap-4 tablet:grid-cols-2 tablet:gap-8 desktop:grid-cols-12">
          {/* Column 1: Brand + tagline + social links */}
          <div className="pb-2 tablet:col-span-2 tablet:pb-0 desktop:col-span-4">
            <BrandLogo />
            <p className="mt-2 max-w-xs text-body-sm text-muted">{en.footer.tagline}</p>
            <SocialLinks className="mt-4" />
          </div>

          {/* Columns 2-5: Marketplace, Popular Categories, Help & Support, Company */}
          {FOOTER_LINK_GROUPS.map((group) => (
            <FooterLinkGroup
              key={group.id}
              group={group}
              className="tablet:col-span-1 desktop:col-span-2"
            />
          ))}
        </div>
      </Container>

      {/* Bottom legal, India attribution, and language bar */}
      <div className="border-t border-border bg-surface">
        <Container className="flex flex-col gap-4 py-5 tablet:flex-row tablet:flex-wrap tablet:items-center tablet:justify-between">
          <p className="text-body-sm text-muted tabular">
            © {currentYear} {en.footer.copyrightSuffix}
          </p>

          <nav aria-label={en.footer.legalNavLabel}>
            <ul className="flex flex-wrap items-center gap-4">
              {FOOTER_LEGAL_LINKS.map((link) => (
                <li key={link.href}>
                  <Link
                    href={link.href}
                    className="inline-flex min-h-11 items-center text-body-sm text-muted transition-colors duration-150 hover:text-primary hover:underline hover:underline-offset-4 desktop:min-h-9"
                  >
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>

          <div className="flex flex-wrap items-center gap-3">
            <span className="text-body-sm text-muted">{en.footer.madeInIndia}</span>
            <div className="relative inline-flex items-center">
              <Globe
                className="pointer-events-none absolute left-2.5 size-4 text-muted"
                aria-hidden="true"
              />
              <select
                aria-label={en.footer.languageLabel}
                defaultValue={FOOTER_LANGUAGES[0]?.code ?? 'en'}
                className="min-h-11 cursor-pointer rounded-md border border-border-strong bg-surface pl-8 pr-3 text-body-sm font-medium text-ink hover:border-ink desktop:min-h-9"
              >
                {FOOTER_LANGUAGES.map((lang) => (
                  <option key={lang.code} value={lang.code}>
                    {lang.label}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </Container>
      </div>
    </footer>
  );
}
