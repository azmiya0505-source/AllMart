'use client';

import { useState, type FormEvent } from 'react';
import { useTranslations } from 'next-intl';
import * as Dialog from '@radix-ui/react-dialog';
import { Check, ChevronDown, MapPin, X } from 'lucide-react';
import { cn } from '../../lib/cn';
import { INDIA_PRESET_LOCATIONS, type IndiaLocationOption } from '../../lib/mock-header-data';
import { Button } from '../ui/button';

export interface LocationSelectorProps {
  location: IndiaLocationOption;
  onSelectLocation: (next: IndiaLocationOption) => void;
  /** Compact variant for tight mobile/drawer headers. */
  compact?: boolean;
  className?: string;
}

const INDIAN_PIN_REGEX = /^[1-9][0-9]{5}$/;

/**
 * India city / 6-digit PIN code selector dialog using Radix Dialog for focus trapping and Escape handling.
 */
export function LocationSelector({
  location,
  onSelectLocation,
  compact = false,
  className,
}: LocationSelectorProps) {
  const tHeader = useTranslations('header');
  const tCommon = useTranslations('common');
  const tLocations = useTranslations('locations');

  const [isOpen, setIsOpen] = useState(false);
  const [pinInput, setPinInput] = useState('');
  const [pinError, setPinError] = useState<string | null>(null);

  const cityName =
    location.presetKey !== undefined
      ? tLocations(location.presetKey)
      : location.pinCode !== undefined
        ? `${tLocations('pinPrefix')} ${location.pinCode}`
        : location.city;

  const displayLabel =
    location.presetKey !== undefined && location.pinCode !== undefined
      ? `${cityName} · ${location.pinCode}`
      : cityName;

  const handleOpenChange = (open: boolean) => {
    setIsOpen(open);
    if (!open) {
      setPinError(null);
    }
  };

  const handlePresetClick = (preset: IndiaLocationOption) => {
    onSelectLocation(preset);
    setPinInput('');
    setPinError(null);
    setIsOpen(false);
  };

  const handlePinSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const trimmed = pinInput.trim();

    if (!INDIAN_PIN_REGEX.test(trimmed)) {
      setPinError(tHeader('locationPinError'));
      return;
    }

    onSelectLocation({
      id: `pin-${trimmed}`,
      city: `PIN ${trimmed}`,
      state: 'India',
      pinCode: trimmed,
    });
    setPinInput('');
    setPinError(null);
    setIsOpen(false);
  };

  return (
    <Dialog.Root open={isOpen} onOpenChange={handleOpenChange}>
      <Dialog.Trigger asChild>
        <button
          type="button"
          aria-label={tHeader('locationTriggerAria', { location: displayLabel })}
          title={displayLabel}
          className={cn(
            'inline-flex min-h-11 items-center gap-1.5 rounded-md border border-border bg-surface px-2.5 text-body-sm font-medium text-ink transition-colors duration-150 hover:border-border-strong hover:bg-subtle',
            compact ? 'w-full justify-between' : 'max-w-36 desktop:max-w-44',
            className,
          )}
        >
          <span className="flex min-w-0 items-center gap-1.5">
            <MapPin className="size-4 shrink-0 text-primary" aria-hidden="true" />
            <span className="truncate">{displayLabel}</span>
          </span>
          <ChevronDown className="size-4 shrink-0 text-muted" aria-hidden="true" />
        </button>
      </Dialog.Trigger>

      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-backdrop bg-ink/40" />
        <Dialog.Content className="fixed left-1/2 top-1/2 z-overlay w-[calc(100vw-2rem)] max-w-md -translate-x-1/2 -translate-y-1/2 rounded-md border border-border bg-surface p-5 shadow-elev-2">
          <div className="flex items-start justify-between gap-3">
            <div>
              <Dialog.Title className="text-h3 font-bold text-ink">
                {tHeader('locationDialogTitle')}
              </Dialog.Title>
              <Dialog.Description className="mt-1 text-body-sm text-muted">
                {tHeader('locationDialogDescription')}
              </Dialog.Description>
            </div>
            <Dialog.Close asChild>
              <button
                type="button"
                aria-label={tCommon('close')}
                className="inline-flex size-11 shrink-0 items-center justify-center rounded-md text-muted transition-colors duration-150 hover:bg-subtle hover:text-ink"
              >
                <X className="size-5" aria-hidden="true" />
              </button>
            </Dialog.Close>
          </div>

          <form onSubmit={handlePinSubmit} noValidate className="mt-4">
            <label htmlFor="allmart-pin-input" className="block text-body-sm font-medium text-ink">
              {tHeader('locationPinLabel')}
            </label>
            <div className="mt-1.5 flex gap-2">
              <input
                id="allmart-pin-input"
                type="text"
                inputMode="numeric"
                maxLength={6}
                value={pinInput}
                onChange={(event) => {
                  const digitsOnly = event.target.value.replace(/\D/g, '');
                  setPinInput(digitsOnly);
                  if (pinError !== null && INDIAN_PIN_REGEX.test(digitsOnly)) {
                    setPinError(null);
                  }
                }}
                placeholder={tHeader('locationPinPlaceholder')}
                aria-invalid={pinError !== null || undefined}
                aria-describedby={pinError !== null ? 'allmart-pin-error' : undefined}
                className={cn(
                  'min-h-11 min-w-0 flex-1 rounded-md bg-surface px-3 text-body text-ink tabular placeholder:text-muted',
                  pinError !== null
                    ? 'border-2 border-error'
                    : 'border border-border-strong hover:border-ink',
                )}
              />
              <Button
                type="submit"
                variant="primary"
                size="md"
                className="shrink-0 whitespace-nowrap"
              >
                {tHeader('locationApplyPin')}
              </Button>
            </div>
            {pinError !== null && (
              <p id="allmart-pin-error" className="mt-1.5 text-body-sm text-error" role="alert">
                {pinError}
              </p>
            )}
          </form>

          <div className="mt-5">
            <p className="text-caption font-medium text-muted">
              {tHeader('locationQuickCitiesHeading')}
            </p>
            <ul className="mt-2 grid grid-cols-1 gap-1.5 tablet:grid-cols-2">
              {INDIA_PRESET_LOCATIONS.map((preset) => {
                const isSelected = location.id === preset.id;
                const presetLabel =
                  preset.presetKey !== undefined ? tLocations(preset.presetKey) : preset.city;
                return (
                  <li key={preset.id}>
                    <button
                      type="button"
                      onClick={() => handlePresetClick(preset)}
                      aria-pressed={isSelected}
                      className={cn(
                        'flex min-h-11 w-full items-center justify-between rounded-md border px-3 py-2 text-left text-body-sm transition-colors duration-150',
                        isSelected
                          ? 'border-primary bg-primary-subtle font-medium text-primary'
                          : 'border-border bg-surface text-ink hover:bg-subtle',
                      )}
                    >
                      <span className="min-w-0 truncate">
                        {presetLabel}
                        {preset.pinCode ? (
                          <span className="ml-1.5 text-caption text-muted tabular">
                            {preset.pinCode}
                          </span>
                        ) : null}
                      </span>
                      {isSelected && <Check className="size-4 shrink-0" aria-hidden="true" />}
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
