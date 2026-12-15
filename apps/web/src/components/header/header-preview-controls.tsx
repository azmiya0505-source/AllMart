'use client';

import { useAuthPreview } from './auth-preview-context';
import { en } from '../../messages/en';
import { Button } from '../ui/button';

/**
 * Minimal preview-only toolbar so the user can toggle logged-in vs logged-out header states
 * and test sticky scroll elevation without building a full home page.
 */
export function HeaderPreviewControls() {
  const { isLoggedIn, setLoggedIn, location, resetMockCounters } = useAuthPreview();

  return (
    <section
      aria-label={en.preview.title}
      className="w-full rounded-md border border-border bg-surface p-5"
    >
      <h1 className="text-h1 font-bold text-ink">{en.preview.title}</h1>
      <p className="mt-2 text-body-sm text-muted">{en.preview.subtitle}</p>

      <div className="mt-4 flex flex-wrap items-center gap-3">
        <span className="text-body-sm font-medium text-ink">{en.preview.authLabel}:</span>
        <Button
          variant={isLoggedIn ? 'primary' : 'secondary'}
          size="md"
          onClick={() => setLoggedIn(true)}
          aria-pressed={isLoggedIn}
        >
          {en.preview.loggedInButton}
        </Button>
        <Button
          variant={!isLoggedIn ? 'primary' : 'secondary'}
          size="md"
          onClick={() => setLoggedIn(false)}
          aria-pressed={!isLoggedIn}
        >
          {en.preview.loggedOutButton}
        </Button>
        <Button variant="tertiary" size="md" onClick={resetMockCounters}>
          {en.preview.resetUnreadButton}
        </Button>
      </div>

      <p className="mt-4 text-body-sm text-muted">
        {en.preview.currentLocationLabel}:{' '}
        <span className="font-medium text-ink">
          {location.city}
          {location.pinCode ? ` (${location.pinCode})` : ''}
        </span>
      </p>

      {/* Spacer below the preview box solely to allow scrolling and verifying sticky header shadow */}
      <div className="mt-8 border-t border-border pt-6 text-body-sm text-muted">
        <p>{en.preview.scrollHelperText}</p>
        <div className="h-[110vh]" aria-hidden="true" />
      </div>
    </section>
  );
}
