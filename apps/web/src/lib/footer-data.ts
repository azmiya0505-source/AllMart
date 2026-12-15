import { HEADER_CATEGORIES } from './mock-header-data';
import { en } from '../messages/en';

export interface FooterLink {
  readonly label: string;
  readonly href: string;
}

export interface FooterLinkGroup {
  readonly id: string;
  readonly heading: string;
  readonly links: readonly FooterLink[];
}

export type SocialPlatform = 'instagram' | 'x' | 'facebook' | 'youtube' | 'linkedin';

export interface FooterSocialLink {
  readonly platform: SocialPlatform;
  readonly label: string;
  readonly ariaLabel: string;
  readonly href: string;
}

export interface FooterLanguageOption {
  readonly code: string;
  readonly label: string;
}

const POPULAR_CATEGORY_SLUGS: readonly string[] = [
  'mobiles',
  'electronics-appliances',
  'computers-laptops',
  'furniture',
  'fashion',
  'bikes-scooters',
  'cars-vehicles',
  'properties',
];

// Reuse the exact category labels and URLs defined for the header so navigation stays consistent.
const popularCategoryLinks: readonly FooterLink[] = POPULAR_CATEGORY_SLUGS.flatMap((slug) => {
  const match = HEADER_CATEGORIES.find((category) => category.slug === slug);
  return match !== undefined ? [{ label: match.label, href: match.href }] : [];
});

export const FOOTER_LINK_GROUPS: readonly FooterLinkGroup[] = [
  {
    id: 'marketplace',
    heading: en.footer.groups.marketplace,
    links: [
      { label: en.footer.links.browseCategories, href: '/search' },
      { label: en.footer.links.postAnItem, href: '/sell' },
      { label: en.footer.links.search, href: '/search' },
      { label: en.footer.links.favourites, href: '/favourites' },
      { label: en.footer.links.messages, href: '/messages' },
    ],
  },
  {
    id: 'popular-categories',
    heading: en.footer.groups.popularCategories,
    links: popularCategoryLinks,
  },
  {
    id: 'help-support',
    heading: en.footer.groups.helpAndSupport,
    links: [
      { label: en.footer.links.helpCentre, href: '/help' },
      { label: en.footer.links.safetyTips, href: '/safety' },
      { label: en.footer.links.howItWorks, href: '/how-it-works' },
      { label: en.footer.links.contactUs, href: '/contact' },
      { label: en.footer.links.reportProblem, href: '/report-problem' },
    ],
  },
  {
    id: 'company',
    heading: en.footer.groups.company,
    links: [
      { label: en.footer.links.aboutAllMart, href: '/about' },
      { label: en.footer.links.careers, href: '/careers' },
      { label: en.footer.links.blog, href: '/blog' },
      { label: en.footer.links.termsOfUse, href: '/terms' },
      { label: en.footer.links.privacyPolicy, href: '/privacy' },
      { label: en.footer.links.cookiePolicy, href: '/cookies' },
    ],
  },
];

export const FOOTER_SOCIAL_LINKS: readonly FooterSocialLink[] = [
  {
    platform: 'instagram',
    label: 'Instagram',
    ariaLabel: 'AllMart on Instagram',
    href: 'https://www.instagram.com',
  },
  {
    platform: 'x',
    label: 'X',
    ariaLabel: 'AllMart on X (Twitter)',
    href: 'https://x.com',
  },
  {
    platform: 'facebook',
    label: 'Facebook',
    ariaLabel: 'AllMart on Facebook',
    href: 'https://www.facebook.com',
  },
  {
    platform: 'youtube',
    label: 'YouTube',
    ariaLabel: 'AllMart on YouTube',
    href: 'https://www.youtube.com',
  },
  {
    platform: 'linkedin',
    label: 'LinkedIn',
    ariaLabel: 'AllMart on LinkedIn',
    href: 'https://www.linkedin.com',
  },
];

export const FOOTER_LEGAL_LINKS: readonly FooterLink[] = [
  { label: en.footer.links.termsShort, href: '/terms' },
  { label: en.footer.links.privacyShort, href: '/privacy' },
  { label: en.footer.links.sitemap, href: '/sitemap' },
];

export const FOOTER_LANGUAGES: readonly FooterLanguageOption[] = [
  { code: 'en', label: en.footer.languageEnglish },
];
