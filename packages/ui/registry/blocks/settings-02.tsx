'use client'

import {
  BellIcon,
  CheckIcon,
  FolderIcon,
  HomeIcon,
  MonitorIcon,
  MoonIcon,
  SearchIcon,
  SunIcon,
} from 'lucide-react'
import * as React from 'react'
import { Button } from '@/components/ui/button'
import {
  RadioCards,
  RadioCardsIcon,
  RadioCardsItem,
  RadioCardsTitle,
} from '@/components/ui/radio-cards'
import { SegmentedControl, SegmentedControlItem } from '@/components/ui/segmented-control'
import { Slider } from '@/components/ui/slider'
import { cn } from '@/lib/utils'

export type AppearanceTheme = 'light' | 'dark' | 'system'
export type AppearanceDensity = 'compact' | 'comfortable' | 'spacious'

export interface AppearancePrefs {
  theme: AppearanceTheme
  /** The `value` of one of the accents. */
  accent: string
  density: AppearanceDensity
  /** Base text size in pixels. */
  fontSize: number
}

export interface AppearanceAccent {
  value: string
  label: string
  /** Any CSS color. White text sits on it, so pick one dark enough to read. */
  color: string
}

export interface Settings02Labels {
  description: string
  theme: string
  light: string
  dark: string
  system: string
  accent: string
  density: string
  compact: string
  comfortable: string
  spacious: string
  fontSize: string
  preview: string
  unsaved: string
  reset: string
  save: string
  saved: string
}

export interface Settings02Props extends Omit<React.ComponentProps<'section'>, 'title'> {
  title?: React.ReactNode
  /** The saved preferences, where the page starts and what Reset goes back to. */
  value?: AppearancePrefs
  accents?: AppearanceAccent[]
  /** Called with the new preferences. Return a promise to keep the button busy until it settles. */
  onSave?: (prefs: AppearancePrefs) => unknown
  labels?: Partial<Settings02Labels>
}

const defaultLabels: Settings02Labels = {
  description: 'Make the app look the way you like. The preview follows every change.',
  theme: 'Theme',
  light: 'Light',
  dark: 'Dark',
  system: 'System',
  accent: 'Accent color',
  density: 'Density',
  compact: 'Compact',
  comfortable: 'Comfortable',
  spacious: 'Spacious',
  fontSize: 'Text size',
  preview: 'Preview of the app with these settings',
  unsaved: 'You have unsaved changes',
  reset: 'Reset',
  save: 'Save',
  saved: 'Appearance saved',
}

const defaultAccents: AppearanceAccent[] = [
  { value: 'blue', label: 'Blue', color: '#2563eb' },
  { value: 'violet', label: 'Violet', color: '#7c3aed' },
  { value: 'green', label: 'Green', color: '#15803d' },
  { value: 'orange', label: 'Orange', color: '#c2410c' },
  { value: 'rose', label: 'Rose', color: '#e11d48' },
  { value: 'graphite', label: 'Graphite', color: '#404040' },
]

const defaultValue: AppearancePrefs = {
  theme: 'system',
  accent: 'blue',
  density: 'comfortable',
  fontSize: 14,
}

const same = (a: AppearancePrefs, b: AppearancePrefs) =>
  a.theme === b.theme &&
  a.accent === b.accent &&
  a.density === b.density &&
  a.fontSize === b.fontSize

const darkQuery = '(prefers-color-scheme: dark)'
const subscribeDark = (notify: () => void) => {
  const query = window.matchMedia?.(darkQuery)
  query?.addEventListener('change', notify)
  return () => query?.removeEventListener('change', notify)
}
const getDark = () => window.matchMedia?.(darkQuery).matches ?? false

/** Row padding and gaps the preview uses at each density. */
const spacing: Record<AppearanceDensity, string> = {
  compact: '0.25rem',
  comfortable: '0.5rem',
  spacious: '0.875rem',
}

/**
 * An appearance page: theme, accent color, density and text size, each change shown at once on
 * a small mock of the app beside the controls. Nothing is applied for real until Save, and a bar
 * slides up from the bottom while there is something to save or reset.
 */
function Settings02({
  title = 'Appearance',
  value: saved = defaultValue,
  accents = defaultAccents,
  onSave,
  labels: labelsProp,
  className,
  ...props
}: Settings02Props) {
  const labels = { ...defaultLabels, ...labelsProp }
  const id = React.useId()
  const [prefs, setPrefs] = React.useState(saved)
  // What was last saved: the page is dirty against it, not against the first props.
  const [baseline, setBaseline] = React.useState(saved)
  const [saving, setSaving] = React.useState(false)
  const [justSaved, setJustSaved] = React.useState(false)
  const systemDark = React.useSyncExternalStore(subscribeDark, getDark, () => false)
  const dirty = !same(prefs, baseline)
  const dark = prefs.theme === 'dark' || (prefs.theme === 'system' && systemDark)
  const accent = accents.find((a) => a.value === prefs.accent)?.color ?? accents[0]?.color

  const set = <K extends keyof AppearancePrefs>(key: K, next: AppearancePrefs[K]) => {
    setJustSaved(false)
    setPrefs((current) => ({ ...current, [key]: next }))
  }

  const save = async () => {
    setSaving(true)
    try {
      await onSave?.(prefs)
      setBaseline(prefs)
      setJustSaved(true)
    } finally {
      setSaving(false)
    }
  }

  const themes = [
    { value: 'light', label: labels.light, icon: SunIcon },
    { value: 'dark', label: labels.dark, icon: MoonIcon },
    { value: 'system', label: labels.system, icon: MonitorIcon },
  ] as const

  return (
    <section
      data-slot="block-settings-02"
      aria-labelledby={`${id}-title`}
      className={cn('@container w-full', className)}
      {...props}
    >
      <div className="mx-auto max-w-5xl px-4 pt-10 pb-6 @xl:px-6">
        <h2 id={`${id}-title`} className="text-heading">
          {title}
        </h2>
        <p className="mt-1 text-muted-foreground text-sm">{labels.description}</p>

        <div className="mt-8 grid grid-cols-1 gap-10 @3xl:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]">
          <div className="flex flex-col gap-8">
            <fieldset>
              <legend className="font-medium text-sm">{labels.theme}</legend>
              <RadioCards
                value={prefs.theme}
                onValueChange={(v) => set('theme', v as AppearanceTheme)}
                className="mt-3 grid-cols-3"
              >
                {themes.map((t) => (
                  <RadioCardsItem key={t.value} value={t.value} indicator={false} className="p-3">
                    <RadioCardsIcon>
                      <t.icon />
                    </RadioCardsIcon>
                    <RadioCardsTitle>{t.label}</RadioCardsTitle>
                  </RadioCardsItem>
                ))}
              </RadioCards>
            </fieldset>

            <fieldset>
              <legend className="font-medium text-sm">{labels.accent}</legend>
              <div className="mt-3 flex flex-wrap gap-2">
                {accents.map((a) => (
                  <label
                    key={a.value}
                    title={a.label}
                    // A native radio group: arrow keys move and select, and the name is the label.
                    className="relative grid size-9 cursor-pointer place-items-center rounded-full text-white ring-offset-2 ring-offset-background transition-shadow has-checked:ring-2 has-focus-visible:ring-[3px] has-focus-visible:ring-ring/50 has-checked:ring-(--swatch) motion-reduce:transition-none pointer-coarse:after:absolute pointer-coarse:after:inset-[min(0px,calc((100%_-_44px)/2))]"
                    style={{ backgroundColor: a.color, '--swatch': a.color } as React.CSSProperties}
                  >
                    <input
                      type="radio"
                      name={`${id}-accent`}
                      value={a.value}
                      checked={prefs.accent === a.value}
                      onChange={() => set('accent', a.value)}
                      aria-label={a.label}
                      className="peer sr-only"
                    />
                    <CheckIcon className="size-4 opacity-0 peer-checked:opacity-100" aria-hidden />
                  </label>
                ))}
              </div>
            </fieldset>

            <div>
              <p id={`${id}-density`} className="font-medium text-sm">
                {labels.density}
              </p>
              <SegmentedControl
                aria-labelledby={`${id}-density`}
                value={prefs.density}
                onValueChange={(v) => set('density', v as AppearanceDensity)}
                fullWidth
                className="mt-3"
              >
                <SegmentedControlItem value="compact">{labels.compact}</SegmentedControlItem>
                <SegmentedControlItem value="comfortable">
                  {labels.comfortable}
                </SegmentedControlItem>
                <SegmentedControlItem value="spacious">{labels.spacious}</SegmentedControlItem>
              </SegmentedControl>
            </div>

            <div>
              <div className="flex items-baseline justify-between">
                <p id={`${id}-size`} className="font-medium text-sm">
                  {labels.fontSize}
                </p>
                <output className="text-muted-foreground text-sm tabular-nums">
                  {prefs.fontSize}px
                </output>
              </div>
              <Slider
                aria-labelledby={`${id}-size`}
                min={12}
                max={18}
                step={1}
                value={[prefs.fontSize]}
                onValueChange={([v]) => v != null && set('fontSize', v)}
                className="mt-4"
              />
              <div aria-hidden className="mt-2 flex justify-between text-muted-foreground">
                <span className="text-xs">Aa</span>
                <span className="text-lg">Aa</span>
              </div>
            </div>
          </div>

          <AppPreview
            label={labels.preview}
            dark={dark}
            accent={accent}
            density={prefs.density}
            fontSize={prefs.fontSize}
          />
        </div>
      </div>

      <div className="sticky bottom-4 z-10 mx-auto max-w-5xl px-4 pb-4 @xl:px-6" aria-live="polite">
        {dirty ? (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border bg-popover p-3 pl-4 text-popover-foreground shadow-lg motion-safe:animate-in motion-safe:fade-in-0 motion-safe:slide-in-from-bottom-2">
            <p className="font-medium text-sm">{labels.unsaved}</p>
            <div className="flex gap-2">
              <Button
                variant="ghost"
                disabled={saving}
                onClick={() => {
                  setPrefs(baseline)
                  setJustSaved(false)
                }}
              >
                {labels.reset}
              </Button>
              <Button loading={saving} onClick={save}>
                {labels.save}
              </Button>
            </div>
          </div>
        ) : (
          justSaved && (
            <p className="flex items-center justify-center gap-1 text-muted-foreground text-sm">
              <CheckIcon className="size-4" aria-hidden />
              {labels.saved}
            </p>
          )
        )}
      </div>
    </section>
  )
}

/** A small mock of an app drawn with its own colors, so it can show light inside a dark page. */
function AppPreview({
  label,
  dark,
  accent,
  density,
  fontSize,
}: {
  label: string
  dark: boolean
  accent?: string
  density: AppearanceDensity
  fontSize: number
}) {
  const gap = spacing[density]
  const rows = ['Q3 roadmap', 'Design review', 'Hiring plan', 'Launch notes']
  return (
    <div
      role="img"
      aria-label={label}
      data-theme={dark ? 'dark' : 'light'}
      className={cn(
        'self-start overflow-hidden rounded-xl border shadow-sm transition-colors duration-(--duration-normal,200ms) motion-reduce:transition-none @3xl:sticky @3xl:top-6',
        dark ? 'border-neutral-800 bg-neutral-950 text-neutral-100' : 'bg-white text-neutral-900',
      )}
      style={{ '--pv-accent': accent, '--pv-gap': gap, fontSize } as React.CSSProperties}
    >
      <div
        className={cn(
          'flex items-center gap-2 border-b px-3 py-2',
          dark ? 'border-neutral-800' : 'border-neutral-200',
        )}
      >
        <span className="size-2.5 rounded-full bg-neutral-400/60" />
        <span className="size-2.5 rounded-full bg-neutral-400/60" />
        <span className="size-2.5 rounded-full bg-neutral-400/60" />
        <span
          className={cn(
            'ml-3 flex flex-1 items-center gap-1.5 rounded-md px-2 py-1 text-[0.8em]',
            dark ? 'bg-neutral-900 text-neutral-400' : 'bg-neutral-100 text-neutral-500',
          )}
        >
          <SearchIcon className="size-[1em]" />
          Search
        </span>
        <BellIcon className="size-[1.1em] opacity-60" />
      </div>
      <div className="grid grid-cols-[auto_minmax(0,1fr)]">
        <nav
          className={cn(
            'hidden flex-col border-r p-2 @md:flex',
            dark ? 'border-neutral-800' : 'border-neutral-200',
          )}
          style={{ gap: 'var(--pv-gap)' }}
        >
          {[
            { icon: HomeIcon, text: 'Home', active: true },
            { icon: FolderIcon, text: 'Projects' },
            { icon: BellIcon, text: 'Inbox' },
          ].map((item) => (
            <span
              key={item.text}
              className={cn(
                'flex items-center gap-2 rounded-md px-2 transition-[padding,background-color] duration-(--duration-normal,200ms) motion-reduce:transition-none',
                item.active ? 'bg-(--pv-accent)/15 font-medium text-(--pv-accent)' : 'opacity-70',
                item.active && dark && 'text-white',
              )}
              style={{ paddingBlock: 'var(--pv-gap)' }}
            >
              <item.icon className="size-[1em]" />
              {item.text}
            </span>
          ))}
        </nav>
        <div className="p-4">
          <div className="flex items-center justify-between gap-2">
            <span className="font-semibold text-[1.25em]">Projects</span>
            <span className="rounded-md bg-(--pv-accent) px-3 py-1 font-medium text-[0.85em] text-white transition-colors duration-(--duration-normal,200ms) motion-reduce:transition-none">
              New project
            </span>
          </div>
          <ul className="mt-3">
            {rows.map((row, i) => (
              <li
                key={row}
                className={cn(
                  'flex items-center gap-3 border-b transition-[padding] duration-(--duration-normal,200ms) last:border-0 motion-reduce:transition-none',
                  dark ? 'border-neutral-800' : 'border-neutral-100',
                )}
                style={{ paddingBlock: 'var(--pv-gap)' }}
              >
                <span
                  className={cn(
                    'grid size-[1.1em] place-items-center rounded border',
                    i === 0
                      ? 'border-(--pv-accent) bg-(--pv-accent) text-white'
                      : 'border-neutral-400',
                  )}
                >
                  {i === 0 && <CheckIcon className="size-[0.8em]" />}
                </span>
                <span className={cn('flex-1', i === 0 && 'line-through opacity-60')}>{row}</span>
                <span className="text-[0.8em] opacity-60">{['Mon', 'Tue', 'Thu', 'Fri'][i]}</span>
              </li>
            ))}
          </ul>
          <div
            className={cn('mt-4 h-1.5 rounded-full', dark ? 'bg-neutral-800' : 'bg-neutral-100')}
          >
            <div className="h-full w-2/3 rounded-full bg-(--pv-accent) transition-colors duration-(--duration-normal,200ms) motion-reduce:transition-none" />
          </div>
        </div>
      </div>
    </div>
  )
}

export { Settings02 }
