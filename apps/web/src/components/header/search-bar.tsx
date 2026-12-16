'use client';

import { useEffect, useRef, useState, type FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { ChevronDown, Search, X } from 'lucide-react';
import { cn } from '../../lib/cn';
import { HEADER_CATEGORIES } from '../../lib/mock-header-data';

export interface SearchBarProps {
  /** Selected location identifier included as a query parameter when searching. */
  locationId?: string;
  /** Automatically focuses the text input when mounted (used for mobile expanded search). */
  autoFocus?: boolean;
  /** Optional callback invoked after submitting (e.g. to close the mobile search panel). */
  onSubmitted?: () => void;
  className?: string;
}

/**
 * Prominent marketplace search bar with optional category scope selector, clear button, and 16px input text.
 */
export function SearchBar({
  locationId,
  autoFocus = false,
  onSubmitted,
  className,
}: SearchBarProps) {
  const router = useRouter();
  const tHeader = useTranslations('header');
  const tCategories = useTranslations('categories');

  const inputRef = useRef<HTMLInputElement>(null);
  const [query, setQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('all');

  useEffect(() => {
    if (autoFocus) {
      inputRef.current?.focus();
    }
  }, [autoFocus]);

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const params = new URLSearchParams();
    const trimmed = query.trim();

    if (trimmed !== '') {
      params.set('q', trimmed);
    }
    if (selectedCategory !== 'all') {
      params.set('category', selectedCategory);
    }
    if (locationId !== undefined && locationId !== '' && locationId !== 'all-india') {
      params.set('location', locationId);
    }

    const queryString = params.toString();
    router.push(queryString === '' ? '/search' : `/search?${queryString}`);
    onSubmitted?.();
  };

  const handleClear = () => {
    setQuery('');
    inputRef.current?.focus();
  };

  return (
    <form
      role="search"
      aria-label={tHeader('searchInputLabel')}
      onSubmit={handleSubmit}
      className={cn(
        'flex min-h-11 w-full items-stretch overflow-hidden rounded-md border border-border-strong bg-surface transition-colors duration-150 focus-within:border-ink hover:border-ink',
        className,
      )}
    >
      {/* Optional category filter beside the search input (shown once viewport can keep input roomy) */}
      <div className="relative hidden shrink-0 items-center border-r border-border bg-subtle min-[1200px]:flex">
        <select
          aria-label={tHeader('searchCategoryLabel')}
          value={selectedCategory}
          onChange={(event) => setSelectedCategory(event.target.value)}
          className="h-full min-h-11 max-w-40 cursor-pointer appearance-none bg-transparent pl-3 pr-8 text-body-sm font-medium text-ink focus-visible:outline-offset-[-2px]"
        >
          {HEADER_CATEGORIES.map((category) => (
            <option key={category.slug} value={category.slug}>
              {category.slug === 'all'
                ? tHeader('allCategoriesOption')
                : tCategories(category.slug)}
            </option>
          ))}
        </select>
        <ChevronDown
          className="pointer-events-none absolute right-2.5 size-4 text-muted"
          aria-hidden="true"
        />
      </div>

      {/* Search input (16px minimum prevents iOS/mobile zoom on focus per DESIGN.md Section 5.3) */}
      <div className="relative flex min-w-0 flex-1 items-center">
        <input
          ref={inputRef}
          type="search"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder={tHeader('searchPlaceholder')}
          aria-label={tHeader('searchInputLabel')}
          className="min-h-11 w-full min-w-0 bg-transparent px-3 text-body text-ink placeholder:text-muted focus-visible:outline-none [&::-webkit-search-cancel-button]:appearance-none"
        />
        {query !== '' && (
          <button
            type="button"
            onClick={handleClear}
            aria-label={tHeader('searchClearLabel')}
            className="inline-flex size-11 shrink-0 items-center justify-center text-muted transition-colors duration-150 hover:text-ink"
          >
            <X className="size-4" aria-hidden="true" />
          </button>
        )}
      </div>

      <button
        type="submit"
        aria-label={tHeader('searchSubmitLabel')}
        className="inline-flex min-h-11 min-w-11 shrink-0 items-center justify-center bg-primary px-3 text-on-primary transition-colors duration-150 hover:bg-primary-hover active:bg-primary-hover"
      >
        <Search className="size-5" aria-hidden="true" />
      </button>
    </form>
  );
}
