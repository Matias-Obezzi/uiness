'use client'

import * as React from 'react'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogBody,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Switch } from '@/components/ui/switch'
import { useLabels } from '@/lib/labels'
import { cn } from '@/lib/utils'

export interface CookieConsentLabels {
  /** Name of the banner region. */
  region: string
  /** The banner text. */
  message: string
  acceptAll: string
  rejectAll: string
  customize: string
  preferencesTitle: string
  preferencesDescription: string
  save: string
  necessary: string
  necessaryDescription: string
  /** Shown next to the necessary switch, which cannot be turned off. */
  alwaysOn: string
  analytics: string
  analyticsDescription: string
  marketing: string
  marketingDescription: string
}

export const defaultCookieConsentLabels: CookieConsentLabels = {
  region: 'Cookie consent',
  message:
    'We use cookies to run this site. With your permission we also use them to measure traffic and personalize ads.',
  acceptAll: 'Accept all',
  rejectAll: 'Reject all',
  customize: 'Customize',
  preferencesTitle: 'Cookie preferences',
  preferencesDescription: 'Choose which cookies we may use. You can change this at any time.',
  save: 'Save preferences',
  necessary: 'Necessary',
  necessaryDescription: 'Needed for the site to work, like signing in and keeping your settings.',
  alwaysOn: 'Always on',
  analytics: 'Analytics',
  analyticsDescription: 'Help us understand how the site is used so we can improve it.',
  marketing: 'Marketing',
  marketingDescription: 'Used to show you relevant ads on other sites.',
}

export interface ConsentCategory {
  /** The key it gets in the consent object, like `analytics`. */
  id: string
  title: React.ReactNode
  description?: React.ReactNode
}

/** Which categories the person allowed. `necessary` is always true. */
export type Consent = { necessary: true; [category: string]: boolean }

interface StoredConsent {
  version: number
  consent: Consent
  /** When the choice was made, ISO 8601, in case you need to show it. */
  date: string
}

const DEFAULT_KEY = 'uiness-consent'

// One store for every key, so `useConsent` in any component updates when the choice changes,
// in this tab and in others.
const listeners = new Set<() => void>()
const notify = () => {
  for (const listener of listeners) listener()
}

function subscribe(listener: () => void) {
  listeners.add(listener)
  window.addEventListener('storage', listener)
  return () => {
    listeners.delete(listener)
    window.removeEventListener('storage', listener)
  }
}

function readRaw(key: string) {
  try {
    return window.localStorage.getItem(key)
  } catch {
    return null
  }
}

function parse(raw: string | null): StoredConsent | null {
  if (!raw) return null
  try {
    const value = JSON.parse(raw)
    return typeof value?.version === 'number' && typeof value?.consent === 'object' ? value : null
  } catch {
    return null
  }
}

function write(key: string, value: StoredConsent | null) {
  try {
    if (value) window.localStorage.setItem(key, JSON.stringify(value))
    else window.localStorage.removeItem(key)
  } catch {
    // Without storage the choice lasts until the page reloads, and the banner asks again.
  }
  notify()
}

/** The raw string is the snapshot, so it compares by value and never loops. */
function useStored(key: string) {
  const raw = React.useSyncExternalStore(
    subscribe,
    () => readRaw(key),
    () => null,
  )
  return React.useMemo(() => parse(raw), [raw])
}

/**
 * The choice saved under `storageKey`, or `null` before the person decides and on the server.
 * Load or skip your scripts from it: `if (consent?.analytics) loadAnalytics()`.
 */
function useConsent(storageKey = DEFAULT_KEY): Consent | null {
  return useStored(storageKey)?.consent ?? null
}

const openers = new Set<() => void>()

/** Opens the preferences dialog of the mounted `CookieConsent`, for a "Cookie settings" link. */
function openConsentPreferences() {
  for (const open of openers) open()
}

const noop = () => () => {}

export interface CookieConsentProps extends Omit<React.ComponentProps<'section'>, 'children'> {
  /** The categories that need consent. `necessary` is always added first. Default analytics and marketing. */
  categories?: ConsentCategory[]
  /** Where the choice is saved in localStorage. Default `'uiness-consent'`. */
  storageKey?: string
  /** Raise it when your policy changes: a choice saved under another version is asked again. Default 1. */
  version?: number
  /** Called when the person decides, with what they allowed. */
  onConsentChange?: (consent: Consent) => void
  /** Banner text in place of the default, with a link to your policy. */
  message?: React.ReactNode
  /** Words to use instead of the English ones. A `LabelsProvider` sets them for the whole app. */
  labels?: Partial<CookieConsentLabels>
}

/**
 * A consent banner and a preferences dialog. It only records the choice: loading or blocking
 * scripts is up to the app, through `useConsent` or `onConsentChange`.
 */
function CookieConsent({
  categories: categoriesProp,
  storageKey = DEFAULT_KEY,
  version = 1,
  onConsentChange,
  message,
  labels: labelsProp,
  className,
  ...props
}: CookieConsentProps) {
  const labels = useLabels('cookie-consent', defaultCookieConsentLabels, labelsProp)
  const categories = categoriesProp ?? [
    { id: 'analytics', title: labels.analytics, description: labels.analyticsDescription },
    { id: 'marketing', title: labels.marketing, description: labels.marketingDescription },
  ]
  // Storage only exists in the browser, so nothing renders until the page has hydrated.
  const hydrated = React.useSyncExternalStore(
    noop,
    () => true,
    () => false,
  )
  const stored = useStored(storageKey)
  const current = stored?.version === version ? stored.consent : null
  const [open, setOpen] = React.useState(false)
  const [draft, setDraft] = React.useState<Record<string, boolean>>({})

  // A choice made under an older policy no longer counts, so `useConsent` stops returning it.
  React.useEffect(() => {
    if (stored && stored.version !== version) write(storageKey, null)
  }, [stored, version, storageKey])

  const showPreferences = React.useCallback(() => {
    setDraft(current ?? {})
    setOpen(true)
  }, [current])

  React.useEffect(() => {
    openers.add(showPreferences)
    return () => {
      openers.delete(showPreferences)
    }
  }, [showPreferences])

  const decide = (allowed: (id: string) => boolean) => {
    const consent: Consent = { necessary: true }
    for (const category of categories) consent[category.id] = allowed(category.id)
    write(storageKey, { version, consent, date: new Date().toISOString() })
    setOpen(false)
    onConsentChange?.(consent)
  }
  const acceptAll = () => decide(() => true)
  const rejectAll = () => decide(() => false)

  if (!hydrated) return null

  return (
    <>
      {!current && (
        <section
          data-slot="cookie-consent"
          aria-label={labels.region}
          className={cn(
            'fixed inset-x-4 bottom-4 z-(--z-overlay,50) flex flex-col gap-4 rounded-xl border bg-background p-4 text-sm shadow-lg duration-(--duration-slow,300ms) ease-(--easing-emphasized,cubic-bezier(0.16,1,0.3,1)) motion-safe:fade-in-0 motion-safe:slide-in-from-bottom-4 motion-safe:animate-in sm:right-auto sm:max-w-md [&_a]:font-medium [&_a]:underline [&_a]:underline-offset-4',
            className,
          )}
          {...props}
        >
          <p className="text-pretty text-muted-foreground">{message ?? labels.message}</p>
          <div className="flex flex-wrap gap-2">
            {/* Rejecting is as easy and as visible as accepting, as GDPR guidance asks. */}
            <Button className="flex-1" onClick={rejectAll}>
              {labels.rejectAll}
            </Button>
            <Button className="flex-1" onClick={acceptAll}>
              {labels.acceptAll}
            </Button>
            <Button variant="outline" className="max-sm:w-full" onClick={showPreferences}>
              {labels.customize}
            </Button>
          </div>
        </section>
      )}
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent data-slot="cookie-consent-preferences">
          <DialogHeader>
            <DialogTitle>{labels.preferencesTitle}</DialogTitle>
            <DialogDescription>{labels.preferencesDescription}</DialogDescription>
          </DialogHeader>
          <DialogBody>
            <ul className="divide-y">
              <CategoryRow
                id="necessary"
                title={labels.necessary}
                description={labels.necessaryDescription}
                checked
                disabled
                note={labels.alwaysOn}
              />
              {categories.map((category) => (
                <CategoryRow
                  key={category.id}
                  {...category}
                  checked={draft[category.id] ?? false}
                  onCheckedChange={(checked) => setDraft((d) => ({ ...d, [category.id]: checked }))}
                />
              ))}
            </ul>
          </DialogBody>
          <DialogFooter>
            <Button variant="outline" onClick={() => decide((id) => draft[id] ?? false)}>
              {labels.save}
            </Button>
            <Button onClick={rejectAll}>{labels.rejectAll}</Button>
            <Button onClick={acceptAll}>{labels.acceptAll}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  )
}

function CategoryRow({
  id,
  title,
  description,
  note,
  ...props
}: ConsentCategory & { note?: string } & Omit<
    React.ComponentProps<typeof Switch>,
    'id' | 'title'
  >) {
  const baseId = React.useId()
  return (
    <li data-slot="cookie-consent-category" className="flex items-start gap-4 py-3">
      <div className="flex min-w-0 flex-1 flex-col gap-1">
        <label htmlFor={`${baseId}-switch`} className="font-medium text-sm">
          {title}
        </label>
        {description && (
          <p id={`${baseId}-description`} className="text-muted-foreground text-sm">
            {description}
          </p>
        )}
      </div>
      <div className="flex shrink-0 items-center gap-2 pt-0.5">
        {note && <span className="text-muted-foreground text-xs">{note}</span>}
        <Switch
          id={`${baseId}-switch`}
          name={id}
          aria-describedby={description ? `${baseId}-description` : undefined}
          {...props}
        />
      </div>
    </li>
  )
}

export { CookieConsent, openConsentPreferences, useConsent }
