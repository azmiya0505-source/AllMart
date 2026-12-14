import Link from 'next/link';
import { en } from '../../messages/en';

export interface PlaceholderPageProps {
  title: string;
  detail?: string;
}

/**
 * Minimal placeholder view so header navigation links resolve without 404s.
 */
export function PlaceholderPage({ title, detail }: PlaceholderPageProps) {
  return (
    <section className="w-full rounded-md border border-border bg-surface p-5">
      <h1 className="text-h1 font-bold text-ink">{title}</h1>
      <p className="mt-2 text-body-sm text-muted">{detail ?? en.common.placeholderNotice}</p>
      <Link
        href="/"
        className="mt-4 inline-flex min-h-11 items-center rounded-md border border-border-strong px-4 text-body-sm font-medium text-ink transition-colors duration-150 hover:bg-subtle"
      >
        {en.common.backHome}
      </Link>
    </section>
  );
}
