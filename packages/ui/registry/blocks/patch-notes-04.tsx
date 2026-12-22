'use client'

import { CheckIcon, HammerIcon, SearchIcon, UsersIcon } from 'lucide-react'
import * as React from 'react'
import { cn } from '@/lib/utils'

export type IssueStatus = 'investigating' | 'in-progress' | 'fixed'

export interface KnownIssue {
  id: string
  title: string
  description?: string
  status: IssueStatus
  /** Where it happens, like `PC` or `PS5`. Empty means everywhere. */
  platforms?: string[]
  /** The hotfix that fixed it, for fixed issues. */
  fixedIn?: string
  /** How many players already said they have it. */
  reports?: number
}

export interface Hotfix {
  version: string
  /** When it shipped, as already written text. */
  date: string
  notes: string[]
}

export interface PatchNotes04Labels {
  investigating: string
  inProgress: string
  fixed: string
  /** Names the row of status filters. */
  filter: string
  /** The button a player presses when they have the issue too. */
  affected: string
  reports: (count: number) => string
  fixedIn: (version: string) => string
  live: string
  nextHotfix: string
  hotfixes: string
  empty: string
}

export interface PatchNotes04Props extends Omit<React.ComponentProps<'section'>, 'title'> {
  /** The version on the servers now. */
  version?: string
  title?: React.ReactNode
  description?: React.ReactNode
  /** When the next hotfix is due, as written text. `null` hides it. */
  nextHotfix?: string | null
  issues?: KnownIssue[]
  /** Newest first. The first is marked live. */
  hotfixes?: Hotfix[]
  /** Called when a player marks or unmarks an issue as affecting them. */
  onAffected?: (id: string, affected: boolean) => void
  labels?: Partial<PatchNotes04Labels>
}

const defaultLabels: PatchNotes04Labels = {
  investigating: 'Investigating',
  inProgress: 'Fix in progress',
  fixed: 'Fixed',
  filter: 'Filter by status',
  affected: 'Me too',
  reports: (count: number) => `${count.toLocaleString('en-US')} players affected`,
  fixedIn: (version: string) => `Fixed in ${version}`,
  live: 'Live',
  nextHotfix: 'Next hotfix',
  hotfixes: 'Hotfix log',
  empty: 'No known issues with that status.',
}

const defaultIssues: KnownIssue[] = [
  {
    id: 'audio',
    title: 'Footsteps cut out after a round restart',
    description: 'Enemy footsteps go silent for a few seconds after the buy phase.',
    status: 'investigating',
    reports: 4812,
  },
  {
    id: 'crash',
    title: 'Crash when opening the armory with a controller',
    status: 'in-progress',
    platforms: ['PS5', 'Xbox'],
    reports: 1290,
  },
  {
    id: 'ranked',
    title: 'Ranked points not shown after a win streak',
    description: 'The points are counted, only the end screen shows zero.',
    status: 'in-progress',
    reports: 736,
  },
  {
    id: 'nyx',
    title: 'Nyx can shadow-step through the gate on Eclipse Station',
    status: 'fixed',
    fixedIn: '4.3.2',
    platforms: ['PC'],
  },
  {
    id: 'party',
    title: 'Party invites expire after ten seconds',
    status: 'fixed',
    fixedIn: '4.3.1',
  },
]

const defaultHotfixes: Hotfix[] = [
  {
    version: '4.3.2',
    date: 'Dec 21',
    notes: ['Nyx can no longer pass through the gate on Eclipse Station.', 'Server stability.'],
  },
  {
    version: '4.3.1',
    date: 'Dec 19',
    notes: ['Party invites last two minutes again.', 'Fixed a rare freeze on loading screens.'],
  },
  { version: '4.3.0', date: 'Dec 17', notes: ['Patch Eclipse.'] },
]

const statuses: IssueStatus[] = ['investigating', 'in-progress', 'fixed']

const statusLabel = (labels: PatchNotes04Labels, status: IssueStatus) =>
  status === 'in-progress' ? labels.inProgress : labels[status]

// On a light tint the colour is mixed toward the foreground, which keeps the hue and reads at
// 4.5:1; dark themes need no mix.
const statusStyle: Record<IssueStatus, { tag: string; Icon: typeof CheckIcon }> = {
  investigating: {
    tag: 'bg-chart-4/15 text-[color-mix(in_oklab,var(--chart-4)_60%,var(--foreground))] dark:text-chart-4',
    Icon: SearchIcon,
  },
  'in-progress': {
    tag: 'bg-primary/15 text-[color-mix(in_oklab,var(--primary)_70%,var(--foreground))] dark:text-primary',
    Icon: HammerIcon,
  },
  fixed: {
    tag: 'bg-chart-2/15 text-[color-mix(in_oklab,var(--chart-2)_70%,var(--foreground))] dark:text-chart-2',
    Icon: CheckIcon,
  },
}

/** Corners cut at 45°: the shape of a game's menu rather than a web app's. */
const cut =
  '[clip-path:polygon(6px_0,100%_0,100%_calc(100%_-_6px),calc(100%_-_6px)_100%,0_100%,0_6px)]'
const cutLarge =
  '[clip-path:polygon(12px_0,100%_0,100%_calc(100%_-_12px),calc(100%_-_12px)_100%,0_100%,0_12px)]'

/** Reaches 44px on a touch screen without growing on a desktop, like the button's. */
const touch =
  'relative pointer-coarse:after:absolute pointer-coarse:after:inset-x-[min(0px,calc((100%_-_44px)/2))] pointer-coarse:after:inset-y-[min(0px,calc((100%_-_44px)/2))]'

/**
 * A live game's known issues and hotfixes, side by side. Each issue carries its status, the
 * platforms it hits and how many players have it, and a "Me too" button adds the viewer to the
 * count. The status counters on top filter the list. Beside it, the hotfix log, newest first,
 * with what is live now and when the next one lands.
 */
function PatchNotes04({
  version = '4.3.2',
  title = 'Known issues',
  description = 'What we know is broken, what we are fixing and what a hotfix already fixed.',
  nextHotfix = 'Thursday, Dec 24',
  issues = defaultIssues,
  hotfixes = defaultHotfixes,
  onAffected,
  labels: labelsProp,
  className,
  ...props
}: PatchNotes04Props) {
  const labels = { ...defaultLabels, ...labelsProp }
  const id = React.useId()
  const [filter, setFilter] = React.useState<IssueStatus | null>(null)
  const [affected, setAffected] = React.useState<Set<string>>(() => new Set())

  const shown = filter ? issues.filter((i) => i.status === filter) : issues

  const toggleAffected = (issueId: string) => {
    const next = new Set(affected)
    const on = !next.has(issueId)
    if (on) next.add(issueId)
    else next.delete(issueId)
    setAffected(next)
    onAffected?.(issueId, on)
  }

  return (
    <section
      data-slot="block-patch-notes-04"
      aria-labelledby={`${id}-title`}
      className={cn('@container w-full', className)}
      {...props}
    >
      <div className="mx-auto max-w-6xl px-6 py-12 @3xl:py-16">
        <header className="max-w-2xl">
          <p className="flex flex-wrap items-center gap-x-2 gap-y-1 font-mono text-sm uppercase tracking-[0.25em]">
            <span className="relative flex size-2">
              <span className="absolute inline-flex size-full animate-ping rounded-full bg-chart-2 opacity-75 motion-reduce:animate-none" />
              <span className="relative inline-flex size-2 rounded-full bg-chart-2" />
            </span>
            <span className="text-primary">
              {labels.live} · v{version}
            </span>
            {nextHotfix && (
              <span className="text-muted-foreground">
                · {labels.nextHotfix} {nextHotfix}
              </span>
            )}
          </p>
          <h2
            id={`${id}-title`}
            className="mt-3 font-black text-[clamp(2.25rem,7cqi,4rem)] uppercase italic leading-none tracking-tighter"
          >
            {title}
          </h2>
          {description && <p className="mt-4 text-pretty text-muted-foreground">{description}</p>}
        </header>

        <div className="mt-10 grid gap-10 @4xl:grid-cols-[minmax(0,1fr)_18rem]">
          <div>
            <fieldset aria-label={labels.filter} className="grid min-w-0 gap-2 @md:grid-cols-3">
              {statuses.map((status) => {
                const { tag, Icon } = statusStyle[status]
                const on = filter === status
                return (
                  <button
                    key={status}
                    type="button"
                    aria-pressed={on}
                    onClick={() => setFilter(on ? null : status)}
                    className={cn(
                      'flex items-center justify-between gap-1 border bg-card p-3 text-left @md:flex-col @md:items-start @md:justify-start outline-none transition-colors hover:border-primary/50 focus-visible:ring-[3px] focus-visible:ring-ring/50 @lg:p-4',
                      on && 'border-primary bg-primary/5',
                      cutLarge,
                    )}
                  >
                    <span className="order-last font-black font-mono text-2xl tabular-nums @md:order-none @lg:text-3xl">
                      {issues.filter((i) => i.status === status).length}
                    </span>
                    <span
                      className={cn(
                        'inline-flex items-center gap-1 px-1.5 py-0.5 font-bold font-mono text-[10px] uppercase tracking-wider @lg:text-[11px]',
                        tag,
                        cut,
                      )}
                    >
                      <Icon aria-hidden="true" className="size-3" />
                      {statusLabel(labels, status)}
                    </span>
                  </button>
                )
              })}
            </fieldset>

            {shown.length === 0 ? (
              <p className="mt-8 text-muted-foreground">{labels.empty}</p>
            ) : (
              <ul className="mt-6 space-y-3">
                {shown.map((issue) => {
                  const { tag, Icon } = statusStyle[issue.status]
                  const mine = affected.has(issue.id)
                  const reports = (issue.reports ?? 0) + (mine ? 1 : 0)
                  return (
                    <li
                      key={issue.id}
                      className={cn(
                        'flex flex-col gap-3 border bg-card p-4 @lg:flex-row @lg:items-center',
                        issue.status === 'fixed' && 'bg-muted/40',
                      )}
                    >
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span
                            className={cn(
                              'inline-flex items-center gap-1 px-2 py-0.5 font-bold font-mono text-[11px] uppercase tracking-wider',
                              tag,
                              cut,
                            )}
                          >
                            <Icon aria-hidden="true" className="size-3" />
                            {statusLabel(labels, issue.status)}
                          </span>
                          {issue.platforms?.map((platform) => (
                            <span
                              key={platform}
                              className="border px-1.5 py-0.5 font-mono text-[11px] text-muted-foreground uppercase"
                            >
                              {platform}
                            </span>
                          ))}
                        </div>
                        <h3
                          className={cn(
                            'mt-2 font-semibold',
                            issue.status === 'fixed' && 'text-muted-foreground',
                          )}
                        >
                          {issue.title}
                        </h3>
                        {issue.description && (
                          <p className="mt-1 text-muted-foreground text-sm">{issue.description}</p>
                        )}
                      </div>
                      {issue.status === 'fixed' ? (
                        issue.fixedIn && (
                          <p className="shrink-0 font-mono text-muted-foreground text-xs uppercase tracking-wider">
                            {labels.fixedIn(issue.fixedIn)}
                          </p>
                        )
                      ) : (
                        <div className="flex shrink-0 items-center gap-3 @lg:flex-col @lg:items-end @lg:gap-1">
                          <button
                            type="button"
                            aria-pressed={mine}
                            onClick={() => toggleAffected(issue.id)}
                            className={cn(
                              'inline-flex h-8 items-center gap-1.5 border px-3 font-bold font-mono text-xs uppercase tracking-wider outline-none transition-colors hover:border-primary/60 focus-visible:ring-[3px] focus-visible:ring-ring/50',
                              mine && 'border-primary bg-primary text-primary-foreground',
                              touch,
                            )}
                          >
                            <UsersIcon aria-hidden="true" className="size-3.5" />
                            {labels.affected}
                          </button>
                          <span
                            aria-live="polite"
                            className="font-mono text-muted-foreground text-xs tabular-nums"
                          >
                            {labels.reports(reports)}
                          </span>
                        </div>
                      )}
                    </li>
                  )
                })}
              </ul>
            )}
          </div>

          {hotfixes.length > 0 && (
            <aside aria-labelledby={`${id}-hotfixes`}>
              <h3
                id={`${id}-hotfixes`}
                className="flex items-center gap-3 font-mono text-muted-foreground text-xs uppercase tracking-[0.25em]"
              >
                {labels.hotfixes}
                <span aria-hidden="true" className="h-px flex-1 bg-border" />
              </h3>
              <ol className="mt-4 border-l">
                {hotfixes.map((hotfix, i) => (
                  <li key={hotfix.version} className="relative pb-6 pl-5 last:pb-0">
                    <span
                      aria-hidden="true"
                      className={cn(
                        'absolute top-1.5 -left-[5px] size-2.5 rotate-45 border bg-background',
                        i === 0 && 'border-primary bg-primary shadow-[0_0_12px_var(--primary)]',
                      )}
                    />
                    <p className="flex items-baseline gap-2 font-mono text-sm">
                      <span className="font-bold">v{hotfix.version}</span>
                      <span className="text-muted-foreground text-xs">{hotfix.date}</span>
                      {i === 0 && (
                        <span className="ml-auto bg-primary/15 px-1.5 font-bold text-[10px] text-[color-mix(in_oklab,var(--primary)_70%,var(--foreground))] uppercase tracking-wider dark:text-primary">
                          {labels.live}
                        </span>
                      )}
                    </p>
                    <ul className="mt-1.5 space-y-1 text-muted-foreground text-sm">
                      {hotfix.notes.map((note) => (
                        <li key={note}>{note}</li>
                      ))}
                    </ul>
                  </li>
                ))}
              </ol>
            </aside>
          )}
        </div>
      </div>
    </section>
  )
}

export { PatchNotes04 }
