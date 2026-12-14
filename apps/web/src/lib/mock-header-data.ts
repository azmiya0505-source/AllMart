/**
 * Mock data for Header UI preview (categories from PRD FR-030, Indian cities, mock user, and notifications).
 * Isolated here so real API hooks can replace it later without touching Header components.
 */

export interface HeaderCategory {
  readonly slug: string;
  readonly label: string;
  readonly href: string;
}

export interface IndiaLocationOption {
  readonly id: string;
  readonly city: string;
  readonly state: string;
  readonly pinCode?: string;
}

export interface MockNotification {
  readonly id: string;
  readonly title: string;
  readonly detail: string;
  readonly timeAgo: string;
  readonly href: string;
  readonly isRead: boolean;
}

export interface MockUser {
  readonly id: string;
  readonly name: string;
  readonly initials: string;
  readonly phoneDisplay: string;
  readonly isVerified: boolean;
}

export const HEADER_CATEGORIES: readonly HeaderCategory[] = [
  { slug: 'all', label: 'All Categories', href: '/search' },
  { slug: 'mobiles', label: 'Mobiles', href: '/categories/mobiles' },
  {
    slug: 'electronics-appliances',
    label: 'Electronics & Appliances',
    href: '/categories/electronics-appliances',
  },
  {
    slug: 'computers-laptops',
    label: 'Computers & Laptops',
    href: '/categories/computers-laptops',
  },
  { slug: 'furniture', label: 'Furniture', href: '/categories/furniture' },
  { slug: 'fashion', label: 'Fashion', href: '/categories/fashion' },
  {
    slug: 'books-sports-hobbies',
    label: 'Books, Sports & Hobbies',
    href: '/categories/books-sports-hobbies',
  },
  { slug: 'bikes-scooters', label: 'Bikes & Scooters', href: '/categories/bikes-scooters' },
  { slug: 'cars-vehicles', label: 'Cars & Vehicles', href: '/categories/cars-vehicles' },
  { slug: 'properties', label: 'Properties', href: '/categories/properties' },
  { slug: 'jobs', label: 'Jobs', href: '/categories/jobs' },
  { slug: 'services', label: 'Services', href: '/categories/services' },
  { slug: 'pets-supplies', label: 'Pets & Supplies', href: '/categories/pets-supplies' },
];

export const INDIA_PRESET_LOCATIONS: readonly IndiaLocationOption[] = [
  { id: 'all-india', city: 'All India', state: 'Nationwide' },
  { id: 'bengaluru', city: 'Bengaluru', state: 'Karnataka', pinCode: '560001' },
  { id: 'mumbai', city: 'Mumbai', state: 'Maharashtra', pinCode: '400001' },
  { id: 'delhi-ncr', city: 'New Delhi', state: 'Delhi NCR', pinCode: '110001' },
  { id: 'hyderabad', city: 'Hyderabad', state: 'Telangana', pinCode: '500001' },
  { id: 'chennai', city: 'Chennai', state: 'Tamil Nadu', pinCode: '600001' },
  { id: 'pune', city: 'Pune', state: 'Maharashtra', pinCode: '411001' },
  { id: 'kolkata', city: 'Kolkata', state: 'West Bengal', pinCode: '700001' },
];

export const DEFAULT_LOCATION: IndiaLocationOption = {
  id: 'bengaluru',
  city: 'Bengaluru',
  state: 'Karnataka',
  pinCode: '560001',
};

export const MOCK_USER: MockUser = {
  id: 'usr_demo_01',
  name: 'Aarav Sharma',
  initials: 'AS',
  phoneDisplay: '+91 98765 43210',
  isVerified: true,
};

export const INITIAL_MOCK_NOTIFICATIONS: readonly MockNotification[] = [
  {
    id: 'notif-1',
    title: 'New offer on iPhone 14 (128 GB)',
    detail: 'Rohan offered ₹41,500 · 12m ago',
    timeAgo: '12m ago',
    href: '/messages',
    isRead: false,
  },
  {
    id: 'notif-2',
    title: 'Listing approved',
    detail: 'Your "Wooden Study Desk" ad is now live.',
    timeAgo: '2h ago',
    href: '/account/listings',
    isRead: false,
  },
  {
    id: 'notif-3',
    title: 'Price alert in Bengaluru',
    detail: '3 new listings match your saved search.',
    timeAgo: '1d ago',
    href: '/search',
    isRead: false,
  },
];

export const INITIAL_UNREAD_MESSAGES_COUNT = 2;
export const INITIAL_FAVOURITES_COUNT = 4;
