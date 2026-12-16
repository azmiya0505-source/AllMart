import Link from 'next/link';
import { getTranslations } from 'next-intl/server';
import { FOOTER_LEGAL_LINKS, FOOTER_LINK_GROUPS } from '../../lib/footer-data';
import { BrandLogo } from '../header/brand-logo';
import { Container } from '../layout/container';
import { LanguageSwitcher } from '../layout/language-switcher';
import { FooterLinkGroup } from './footer-link-group';
import { SocialLinks } from './social-links';

/**
 * Inline SVG Indian flag so it renders consistently on platforms without flag emoji fonts (e.g. Windows).
 */
function IndiaFlagIcon() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 18 12"
      className="h-3 w-4.5 shrink-0 rounded-sm border border-border"
    >
      <rect width="18" height="4" y="0" fill="#FF9933" />
      <rect width="18" height="4" y="4" fill="#FFFFFF" />
      <rect width="18" height="4" y="8" fill="#138808" />
      <circle cx="9" cy="6" r="1.4" fill="none" stroke="#000080" strokeWidth="0.6" />
    </svg>
  );
}

/**
 * Site-wide AllMart marketplace footer aligned to the shared fluid Container.
 */
export async function Footer() {
  const tFooter = await getTranslations('footer');
  const currentYear = new Date().getFullYear();

  return (
    <footer
      aria-label={tFooter('landmarkLabel')}
      className="mt-auto border-t border-border bg-surface text-ink"
    >
      {/* Main multi-column links & brand block */}
      <Container className="py-8 tablet:py-10">
        <div className="grid grid-cols-1 gap-4 tablet:grid-cols-2 tablet:gap-8 desktop:grid-cols-12">
          {/* Column 1: Brand + tagline + social links */}
          <div className="pb-2 tablet:col-span-2 tablet:pb-0 desktop:col-span-4">
            <BrandLogo />
            <p className="mt-2 max-w-xs text-body-sm text-muted">{tFooter('tagline')}</p>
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
            {tFooter('copyright', { year: currentYear })}
          </p>

          <nav aria-label={tFooter('legalNavLabel')}>
            <ul className="flex flex-wrap items-center gap-4">
              {FOOTER_LEGAL_LINKS.map((link) => (
                <li key={link.href}>
                  <Link
                    href={link.href}
                    className="inline-flex min-h-11 items-center text-body-sm text-muted transition-colors duration-150 hover:text-primary hover:underline hover:underline-offset-4 desktop:min-h-9"
                  >
                    {tFooter(`links.${link.labelKey}`)}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>

          <div className="flex flex-wrap items-center gap-3">
            <span className="inline-flex items-center gap-1.5 text-body-sm text-muted">
              <span>{tFooter('madeInIndia')}</span>
              <IndiaFlagIcon />
            </span>
            <LanguageSwitcher variant="select" />
          </div>
        </Container>
      </div>
    </footer>
  );
}
