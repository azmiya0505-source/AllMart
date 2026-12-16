import type { AppMessages } from '../messages/en';
import { HEADER_CATEGORIES, type CategoryMessageKey } from './mock-header-data';

export type FooterGroupKey = keyof AppMessages['footer']['groups'];
export type FooterLinkKey = keyof AppMessages['footer']['links'];
export type FooterSocialAriaKey =
  'socialInstagram' | 'socialX' | 'socialFacebook' | 'socialYouTube' | 'socialLinkedIn';

export type FooterGroupItem =
  | { readonly kind: 'link'; readonly labelKey: FooterLinkKey; readonly href: string }
  | { readonly kind: 'category'; readonly slug: CategoryMessageKey; readonly href: string };

export interface FooterLinkGroupConfig {
  readonly id: string;
  readonly headingKey: FooterGroupKey;
  readonly items: readonly FooterGroupItem[];
}

export type SocialPlatform = 'instagram' | 'x' | 'facebook' | 'youtube' | 'linkedin';

export interface FooterSocialLink {
  readonly platform: SocialPlatform;
  readonly label: string;
  readonly ariaKey: FooterSocialAriaKey;
  readonly href: string;
}

export interface FooterLegalLink {
  readonly labelKey: FooterLinkKey;
  readonly href: string;
}

const POPULAR_CATEGORY_SLUGS: readonly CategoryMessageKey[] = [
  'mobiles',
  'electronics-appliances',
  'computers-laptops',
  'furniture',
  'fashion',
  'bikes-scooters',
  'cars-vehicles',
  'properties',
];

// Reuse the exact category keys and URLs defined for the header so navigation stays consistent across locales.
const popularCategoryItems: readonly FooterGroupItem[] = POPULAR_CATEGORY_SLUGS.flatMap((slug) => {
  const match = HEADER_CATEGORIES.find((category) => category.slug === slug);
  return match !== undefined ? [{ kind: 'category', slug: match.slug, href: match.href }] : [];
});

export const FOOTER_LINK_GROUPS: readonly FooterLinkGroupConfig[] = [
  {
    id: 'marketplace',
    headingKey: 'marketplace',
    items: [
      { kind: 'link', labelKey: 'browseCategories', href: '/search' },
      { kind: 'link', labelKey: 'postAnItem', href: '/sell' },
      { kind: 'link', labelKey: 'search', href: '/search' },
      { kind: 'link', labelKey: 'favourites', href: '/favourites' },
      { kind: 'link', labelKey: 'messages', href: '/messages' },
    ],
  },
  {
    id: 'popular-categories',
    headingKey: 'popularCategories',
    items: popularCategoryItems,
  },
  {
    id: 'help-support',
    headingKey: 'helpAndSupport',
    items: [
      { kind: 'link', labelKey: 'helpCentre', href: '/help' },
      { kind: 'link', labelKey: 'safetyTips', href: '/safety' },
      { kind: 'link', labelKey: 'howItWorks', href: '/how-it-works' },
      { kind: 'link', labelKey: 'contactUs', href: '/contact' },
      { kind: 'link', labelKey: 'reportProblem', href: '/report-problem' },
    ],
  },
  {
    id: 'company',
    headingKey: 'company',
    items: [
      { kind: 'link', labelKey: 'aboutAllMart', href: '/about' },
      { kind: 'link', labelKey: 'careers', href: '/careers' },
      { kind: 'link', labelKey: 'blog', href: '/blog' },
      { kind: 'link', labelKey: 'termsOfUse', href: '/terms' },
      { kind: 'link', labelKey: 'privacyPolicy', href: '/privacy' },
      { kind: 'link', labelKey: 'cookiePolicy', href: '/cookies' },
    ],
  },
];

export const FOOTER_SOCIAL_LINKS: readonly FooterSocialLink[] = [
  {
    platform: 'instagram',
    label: 'Instagram',
    ariaKey: 'socialInstagram',
    href: 'https://www.instagram.com',
  },
  {
    platform: 'x',
    label: 'X',
    ariaKey: 'socialX',
    href: 'https://x.com',
  },
  {
    platform: 'facebook',
    label: 'Facebook',
    ariaKey: 'socialFacebook',
    href: 'https://www.facebook.com',
  },
  {
    platform: 'youtube',
    label: 'YouTube',
    ariaKey: 'socialYouTube',
    href: 'https://www.youtube.com',
  },
  {
    platform: 'linkedin',
    label: 'LinkedIn',
    ariaKey: 'socialLinkedIn',
    href: 'https://www.linkedin.com',
  },
];

export const FOOTER_LEGAL_LINKS: readonly FooterLegalLink[] = [
  { labelKey: 'termsShort', href: '/terms' },
  { labelKey: 'privacyShort', href: '/privacy' },
  { labelKey: 'sitemap', href: '/sitemap' },
];
