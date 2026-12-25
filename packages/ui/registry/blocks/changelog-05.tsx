'use client'

import * as React from 'react'
import { CopyButton } from '@/components/ui/copy-button'
import { useReducedMotion } from '@/hooks/use-reduced-motion'
import { cn } from '@/lib/utils'

/** The kinds of change from Keep a Changelog. */
export type ChangeType = 'added' | 'changed' | 'deprecated' | 'removed' | 'fixed' | 'security'

export interface LogRelease {
  /** Semver, like `2.4.0`. Also the key and the jump link, so keep it unique. */
  version: string
  /** The release day, ISO, like `2026-09-28`. */
  date: string
  changes: { type: ChangeType; text: string }[]
}

export interface Changelog05Props extends Omit<React.ComponentProps<'section'>, 'title'> {
  /** An optional small line above the heading. Off unless you pass one. */
  eyebrow?: React.ReactNode | null
  title?: React.ReactNode
  /** The lead under the heading. `null` hides it. */
  description?: React.ReactNode | null
  /** Newest first. */
  releases?: LogRelease[]
  /** The file name in the window bar. */
  file?: string
  /** Words for each kind of change, on the filters and in the copied Markdown. */
  types?: Partial<Record<ChangeType, string>>
  /** Accessible names of the filters, the version list and the log. */
  filterLabel?: string
  versionsLabel?: string
  logLabel?: string
  /** Shown under a release with nothing left after filtering. */
  empty?: string
  /** Name of the button that copies what is shown as Markdown. `null` hides it. */
  copyLabel?: string | null
}

const defaultReleases: LogRelease[] = [
  {
    version: '2.4.0',
    date: '2026-09-28',
    changes: [
      { type: 'added', text: 'Saved views with filters, sort and grouping' },
      { type: 'added', text: '`--json` flag on every list command' },
      { type: 'changed', text: 'Search ranks exact matches first' },
      { type: 'fixed', text: 'Export no longer drops rows past 10,000' },
    ],
  },
  {
    version: '2.3.1',
    date: '2026-09-04',
    changes: [
      { type: 'fixed', text: 'Date ranges across a clock change keep their length' },
      { type: 'fixed', text: 'CSV fields with line breaks are quoted' },
      { type: 'security', text: 'Session tokens rotate after a password change' },
    ],
  },
  {
    version: '2.3.0',
    date: '2026-08-21',
    changes: [
      { type: 'added', text: 'Conditions on automations' },
      { type: 'deprecated', text: '`sync --legacy`, removed in 3.0' },
      { type: 'changed', text: 'The config file moves to `~/.config/acme`' },
    ],
  },
  {
    version: '2.2.0',
    date: '2026-07-30',
    changes: [
      { type: 'added', text: 'Shell completions for zsh and fish' },
      { type: 'removed', text: 'Node 18 support' },
      { type: 'fixed', text: 'Colours in terminals without truecolor' },
    ],
  },
  {
    version: '1.9.4',
    date: '2026-06-12',
    changes: [{ type: 'fixed', text: 'A crash when the cache folder is read only' }],
  },
]

const order: ChangeType[] = ['added', 'changed', 'deprecated', 'removed', 'fixed', 'security']

const defaultTypes: Record<ChangeType, string> = {
  added: 'Added',
  changed: 'Changed',
  deprecated: 'Deprecated',
  removed: 'Removed',
  fixed: 'Fixed',
  security: 'Security',
}

/** A sign and a colour per kind, like a diff. Sharp enough to read on the dark panel. */
const sigil: Record<ChangeType, { sign: string; tone: string }> = {
  added: { sign: '+', tone: 'text-emerald-400' },
  changed: { sign: '~', tone: 'text-sky-400' },
  deprecated: { sign: '!', tone: 'text-amber-300' },
  removed: { sign: '-', tone: 'text-rose-400' },
  fixed: { sign: '✓', tone: 'text-violet-300' },
  security: { sign: '#', tone: 'text-orange-300' },
}

const touch =
  'relative pointer-coarse:after:absolute pointer-coarse:after:inset-x-[min(0px,calc((100%_-_44px)/2))] pointer-coarse:after:inset-y-[min(0px,calc((100%_-_44px)/2))]'
const focus = 'outline-none focus-visible:ring-2 focus-visible:ring-zinc-300'

/** `2.4.0` → `v2-4-0`, safe in an id. */
const slug = (version: string) => `v${version.replace(/[^\w]+/g, '-')}`

/**
 * A changelog set like a terminal: monospace lines with a sign per kind of change, a rail of
 * versions that jump the log to a release and follow along as it scrolls, toggles that show or
 * hide each kind, and a button that copies what is shown as Keep a Changelog Markdown. The
 * panel stays dark in both themes, like a terminal.
 */
function Changelog05({
  eyebrow,
  title = 'For people who read diffs',
  description = 'Every change, one line each. Filter it, jump to a version, copy it.',
  releases = defaultReleases,
  file = 'CHANGELOG.md',
  types: typesProp,
  filterLabel = 'Show changes',
  versionsLabel = 'Versions',
  logLabel = 'Changelog',
  empty = 'nothing matching',
  copyLabel = 'Copy as Markdown',
  className,
  ...props
}: Changelog05Props) {
  const types = { ...defaultTypes, ...typesProp }
  const headingId = React.useId()
  const reduced = useReducedMotion()
  const logRef = React.useRef<HTMLElement>(null)
  // Until when (event time) scrolling comes from a jump, so the rail does not flick through the releases passed.
  const jumping = React.useRef(0)
  const present = order.filter((type) =>
    releases.some((release) => release.changes.some((change) => change.type === type)),
  )
  const [hidden, setHidden] = React.useState<ChangeType[]>([])
  const [active, setActive] = React.useState(releases[0]?.version)
  const shown = (type: ChangeType) => !hidden.includes(type)
  const idOf = (version: string) => `${headingId}-${slug(version)}`

  const count = (type: ChangeType) =>
    releases.reduce((n, r) => n + r.changes.filter((c) => c.type === type).length, 0)

  const markdown = () =>
    releases
      .map((release) => {
        const groups = present
          .filter(shown)
          .map((type) => {
            const lines = release.changes.filter((c) => c.type === type)
            return lines.length
              ? `### ${types[type]}\n\n${lines.map((c) => `- ${c.text}`).join('\n')}`
              : ''
          })
          .filter(Boolean)
        return [`## [${release.version}] - ${release.date}`, ...groups].join('\n\n')
      })
      .join('\n\n')

  const jump = (version: string, at: number) => {
    const log = logRef.current
    const target = document.getElementById(idOf(version))
    if (!log || !target) return
    // Scroll the log, not the page: the log is the headings' offset parent.
    log.scrollTo({ top: target.offsetTop - 12, behavior: reduced ? 'auto' : 'smooth' })
    target.focus({ preventScroll: true })
    jumping.current = at + 800
    setActive(version)
  }

  // The rail follows the release at the top of the log. At the bottom the last releases can
  // never reach the top, so it keeps what a jump picked.
  const onScroll = (event: React.UIEvent) => {
    const log = logRef.current
    if (!log || event.timeStamp < jumping.current) return
    if (log.scrollTop + log.clientHeight >= log.scrollHeight - 2) return
    let current = releases[0]?.version
    for (const release of releases) {
      const el = document.getElementById(idOf(release.version))
      if (el && el.offsetTop - 24 <= log.scrollTop) current = release.version
    }
    setActive(current)
  }

  return (
    <section
      data-slot="block-changelog-05"
      aria-labelledby={headingId}
      className={cn('@container w-full', className)}
      {...props}
    >
      <div className="mx-auto max-w-6xl px-6 py-16 @3xl:py-24">
        <div className="max-w-2xl">
          {eyebrow != null && (
            <p className="mb-3 font-mono text-eyebrow text-primary uppercase">{eyebrow}</p>
          )}
          <h2 id={headingId} className="text-balance text-title">
            {title}
          </h2>
          {description != null && (
            <p className="mt-4 text-pretty text-lead text-muted-foreground">{description}</p>
          )}
        </div>

        <div className="dark mt-10 overflow-hidden rounded-xl border border-zinc-800 bg-zinc-950 font-mono text-sm text-zinc-200 shadow-2xl">
          <div className="flex items-center gap-2 border-zinc-800 border-b px-4 py-2.5">
            <span aria-hidden className="flex gap-1.5">
              <span className="size-3 rounded-full bg-rose-400/80" />
              <span className="size-3 rounded-full bg-amber-300/80" />
              <span className="size-3 rounded-full bg-emerald-400/80" />
            </span>
            <span className="ml-2 truncate text-xs text-zinc-400">{file}</span>
            {copyLabel != null && (
              <CopyButton
                value={markdown}
                label={copyLabel}
                size="icon"
                className="-my-1 ml-auto size-8 text-zinc-400 hover:bg-zinc-800 hover:text-zinc-100"
              />
            )}
          </div>

          {/* biome-ignore lint/a11y/useSemanticElements: a fieldset would bring a border and a legend to undo */}
          <div
            role="group"
            aria-label={filterLabel}
            className="flex flex-wrap gap-1.5 border-zinc-800 border-b px-4 py-2.5"
          >
            {present.map((type) => {
              const on = shown(type)
              return (
                <button
                  key={type}
                  type="button"
                  aria-pressed={on}
                  onClick={() =>
                    setHidden((all) => (on ? [...all, type] : all.filter((t) => t !== type)))
                  }
                  className={cn(
                    touch,
                    focus,
                    'inline-flex h-7 items-center gap-1.5 rounded-md border px-2 text-xs transition-colors',
                    on
                      ? 'border-zinc-700 bg-zinc-900 text-zinc-100'
                      : 'border-transparent text-zinc-500 line-through hover:text-zinc-300',
                  )}
                >
                  <span aria-hidden className={cn(on && sigil[type].tone)}>
                    {sigil[type].sign}
                  </span>
                  {types[type].toLowerCase()}
                  <span className="text-zinc-400 tabular-nums">{count(type)}</span>
                </button>
              )
            })}
          </div>

          <div className="grid @3xl:grid-cols-[11rem_minmax(0,1fr)]">
            <nav
              aria-label={versionsLabel}
              className="border-zinc-800 border-b @3xl:border-r @3xl:border-b-0"
            >
              <ol className="flex gap-1 overflow-x-auto p-2 @3xl:flex-col">
                {releases.map((release) => {
                  const current = active === release.version
                  return (
                    <li key={release.version}>
                      <a
                        href={`#${idOf(release.version)}`}
                        aria-current={current ? 'location' : undefined}
                        onClick={(e) => {
                          e.preventDefault()
                          jump(release.version, e.timeStamp)
                        }}
                        className={cn(
                          touch,
                          focus,
                          'flex items-baseline justify-between gap-3 whitespace-nowrap rounded-md px-2.5 py-1.5 text-xs transition-colors',
                          current
                            ? 'bg-zinc-800 text-zinc-50'
                            : 'text-zinc-400 hover:bg-zinc-900 hover:text-zinc-200',
                        )}
                      >
                        <span>v{release.version}</span>
                        <span className="hidden text-zinc-400 @3xl:inline">
                          {release.date.slice(5)}
                        </span>
                      </a>
                    </li>
                  )
                })}
              </ol>
            </nav>

            <section
              ref={logRef}
              aria-label={logLabel}
              // biome-ignore lint/a11y/noNoninteractiveTabindex: the log scrolls, so keyboards need to reach it
              tabIndex={0}
              onScroll={onScroll}
              className={cn(
                focus,
                'relative max-h-[22rem] overflow-y-auto overscroll-contain p-4 focus-visible:ring-inset @3xl:p-6',
              )}
            >
              {releases.map((release) => {
                const lines = release.changes.filter((change) => shown(change.type))
                return (
                  <div key={release.version} className="mb-6 last:mb-0">
                    <h3
                      id={idOf(release.version)}
                      tabIndex={-1}
                      className="scroll-mt-3 rounded-sm text-zinc-50 outline-none focus-visible:ring-2 focus-visible:ring-zinc-300"
                    >
                      <span aria-hidden className="text-zinc-400">
                        ##{' '}
                      </span>
                      [{release.version}]
                      <span className="text-zinc-400">
                        {' '}
                        - <time dateTime={release.date}>{release.date}</time>
                      </span>
                    </h3>
                    {lines.length === 0 ? (
                      <p className="mt-2 pl-4 text-zinc-400">
                        <span aria-hidden>{'// '}</span>
                        {empty}
                      </p>
                    ) : (
                      <ul className="mt-2 flex flex-col gap-1">
                        {lines.map((change, i) => (
                          <li
                            // biome-ignore lint/suspicious/noArrayIndexKey: two changes may share their text
                            key={i}
                            className="grid grid-cols-[1.25rem_minmax(0,1fr)] gap-x-1 @lg:grid-cols-[1.25rem_6.5rem_minmax(0,1fr)]"
                          >
                            <span aria-hidden className={sigil[change.type].tone}>
                              {sigil[change.type].sign}
                            </span>
                            <span className={cn('hidden @lg:inline', sigil[change.type].tone)}>
                              {types[change.type].toLowerCase()}
                            </span>
                            <span className="text-pretty">
                              <span className="sr-only @lg:hidden">{types[change.type]}: </span>
                              {change.text}
                            </span>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                )
              })}
            </section>
          </div>
        </div>
      </div>
    </section>
  )
}

export { Changelog05 }
