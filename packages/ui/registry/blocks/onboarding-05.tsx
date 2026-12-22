'use client'

import {
  BarChart3Icon,
  CheckCircle2Icon,
  CircleHelpIcon,
  FolderIcon,
  HomeIcon,
  InboxIcon,
  type LucideIcon,
  PlusIcon,
  SearchIcon,
  SettingsIcon,
  SparklesIcon,
} from 'lucide-react'
import * as React from 'react'
import { Button } from '@/components/ui/button'
import { Tour, type TourStep } from '@/components/ui/tour'
import { cn } from '@/lib/utils'

/** The parts of the sample app a step can point at. */
export type Onboarding05Target = 'nav' | 'search' | 'create' | 'insights' | 'help'

export interface Onboarding05Step {
  /** Leave it out for a step centered on the screen, like a welcome. */
  target?: Onboarding05Target
  title: string
  content?: string
  side?: TourStep['side']
  /** Let the highlighted part be used during the step, like typing in search. */
  interactive?: boolean
}

export interface Onboarding05Labels {
  workspace: string
  search: string
  create: string
  help: string
  bannerTitle: string
  bannerDescription: string
  start: string
  finishedTitle: string
  finishedDescription: string
  replay: string
  projects: string
  noMatch: string
}

export interface Onboarding05Props extends React.ComponentProps<'section'> {
  steps?: Onboarding05Step[]
  /** The sidebar entries of the sample app. The first is the current page. */
  nav?: { label: string; icon?: LucideIcon }[]
  stats?: { label: string; value: string; change?: string }[]
  /** The sample app's project list, filtered by its search. */
  projects?: { name: string; owner: string; status: string; tone?: 'risk' | 'done' }[]
  /** Called when the tour's last step is done. */
  onComplete?: () => void
  /** Called when the tour is closed early, with the step it was on. */
  onSkip?: (index: number) => void
  labels?: Partial<Onboarding05Labels>
}

const defaultSteps: Onboarding05Step[] = [
  {
    title: 'Welcome to Acme',
    content: 'A quick look around. It takes less than a minute.',
  },
  {
    target: 'nav',
    title: 'Everything in one place',
    content: 'Projects, your inbox and reports live in the sidebar.',
    side: 'right',
  },
  {
    target: 'search',
    title: 'Find anything',
    content: 'Try it now: type "site" to filter the projects below.',
    side: 'bottom',
    interactive: true,
  },
  {
    target: 'create',
    title: 'Start something new',
    content: 'Create a project, a doc or a task from anywhere.',
    side: 'bottom',
  },
  {
    target: 'insights',
    title: 'See how it is going',
    content: 'Your numbers for the week, updated as work moves.',
    side: 'top',
  },
  {
    target: 'help',
    title: 'Come back any time',
    content: 'This button plays the tour again.',
    side: 'bottom',
  },
]

const defaultNav = [
  { label: 'Home', icon: HomeIcon },
  { label: 'Projects', icon: FolderIcon },
  { label: 'Inbox', icon: InboxIcon },
  { label: 'Reports', icon: BarChart3Icon },
  { label: 'Settings', icon: SettingsIcon },
]

const defaultStats = [
  { label: 'Open tasks', value: '48', change: '-12%' },
  { label: 'Shipped', value: '17', change: '+30%' },
  { label: 'Cycle time', value: '3.2d', change: '-0.4d' },
]

const defaultProjects = [
  { name: 'Website redesign', owner: 'Ana Ruiz', status: 'On track' },
  { name: 'Mobile app 2.0', owner: 'Li Wei', status: 'At risk', tone: 'risk' as const },
  { name: 'Site search', owner: 'Priya Nair', status: 'On track' },
  { name: 'Billing migration', owner: 'Tom Berg', status: 'Done', tone: 'done' as const },
]

const defaultLabels: Onboarding05Labels = {
  workspace: 'Acme',
  search: 'Search projects',
  create: 'New',
  help: 'Take the tour',
  bannerTitle: 'New here?',
  bannerDescription: 'Take a one-minute tour of the main parts of the app.',
  start: 'Start the tour',
  finishedTitle: 'Tour complete',
  finishedDescription: 'You know your way around. Replay it from the help button any time.',
  replay: 'Replay',
  projects: 'Projects',
  noMatch: 'No projects match your search.',
}

/**
 * A product tour over a sample app: a spotlight glides from the sidebar to search, the new
 * button and the week's numbers, with a card beside each. One step lets you use what it
 * shows, so search really filters the list. The help button and a banner start it again.
 */
function Onboarding05({
  steps = defaultSteps,
  nav = defaultNav,
  stats = defaultStats,
  projects = defaultProjects,
  onComplete,
  onSkip,
  labels: labelsProp,
  className,
  ...props
}: Onboarding05Props) {
  const labels = { ...defaultLabels, ...labelsProp }
  const id = React.useId()
  const root = React.useRef<HTMLDivElement>(null)
  const [tour, setTour] = React.useState<TourStep[] | null>(null)
  const [finished, setFinished] = React.useState(false)
  const [query, setQuery] = React.useState('')
  const shown = projects.filter((p) => p.name.toLowerCase().includes(query.trim().toLowerCase()))

  // Built when the tour starts, so the targets are found inside this block and not elsewhere.
  const start = () =>
    setTour(
      steps.map((step, i) => ({
        id: `${i}`,
        title: step.title,
        content: step.content,
        side: step.side,
        allowInteraction: step.interactive,
        target: step.target
          ? () => root.current?.querySelector(`[data-tour-target="${step.target}"]`) ?? null
          : undefined,
      })),
    )

  const pill = (tone?: 'risk' | 'done') =>
    cn(
      'shrink-0 rounded-full px-2 py-0.5 font-medium text-xs',
      tone === 'risk'
        ? 'bg-destructive/10 text-destructive'
        : tone === 'done'
          ? 'bg-muted text-muted-foreground'
          : 'bg-primary/10 text-primary',
    )

  return (
    <section
      data-slot="block-onboarding-05"
      aria-labelledby={`${id}-title`}
      className={cn('@container w-full', className)}
      {...props}
    >
      <div className="mx-auto max-w-6xl px-4 py-12 @md:px-6 @3xl:py-16">
        <div ref={root} className="overflow-hidden rounded-2xl border bg-background shadow-sm">
          <header className="flex items-center gap-2 border-b px-3 py-2.5 @md:gap-3 @md:px-4">
            <span className="flex shrink-0 items-center gap-2 font-semibold text-sm">
              <span
                aria-hidden
                className="flex size-7 items-center justify-center rounded-lg bg-primary text-primary-foreground"
              >
                {labels.workspace.charAt(0)}
              </span>
              <span className="hidden @md:inline">{labels.workspace}</span>
            </span>
            <label
              data-tour-target="search"
              className="flex h-9 min-w-0 flex-1 items-center gap-2 rounded-lg border bg-muted/40 px-3 text-sm focus-within:border-ring focus-within:ring-[3px] focus-within:ring-ring/50 pointer-coarse:h-11 @2xl:max-w-sm"
            >
              <SearchIcon aria-hidden className="size-4 shrink-0 text-muted-foreground" />
              <span className="sr-only">{labels.search}</span>
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={labels.search}
                className="h-full min-w-0 flex-1 bg-transparent outline-none placeholder:text-muted-foreground"
              />
            </label>
            <span className="ms-auto flex shrink-0 items-center gap-1">
              <Button data-tour-target="create" size="sm" className="h-9">
                <PlusIcon aria-hidden />
                <span className="sr-only @md:not-sr-only">{labels.create}</span>
              </Button>
              <Button
                data-tour-target="help"
                variant="ghost"
                size="icon"
                aria-label={labels.help}
                onClick={start}
              >
                <CircleHelpIcon />
              </Button>
            </span>
          </header>
          <div className="flex">
            <nav
              data-tour-target="nav"
              aria-label={labels.workspace}
              className="hidden w-48 shrink-0 border-e p-2 @2xl:block"
            >
              <ul className="flex flex-col gap-0.5 text-sm">
                {nav.map((item, i) => (
                  <li key={item.label}>
                    <button
                      type="button"
                      aria-current={i === 0 ? 'page' : undefined}
                      className="flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-muted-foreground outline-none hover:bg-accent hover:text-accent-foreground focus-visible:ring-[3px] focus-visible:ring-ring/50 aria-[current=page]:bg-accent aria-[current=page]:font-medium aria-[current=page]:text-accent-foreground pointer-coarse:py-3"
                    >
                      {item.icon && <item.icon aria-hidden className="size-4" />}
                      {item.label}
                    </button>
                  </li>
                ))}
              </ul>
            </nav>
            <div className="flex min-w-0 flex-1 flex-col gap-5 p-4 @md:p-6">
              <div
                className={cn(
                  'flex flex-col gap-3 rounded-xl border p-4 @xl:flex-row @xl:items-center',
                  finished ? 'bg-muted/40' : 'border-primary/30 bg-primary/5',
                )}
              >
                <span
                  aria-hidden
                  className={cn(
                    'flex size-10 shrink-0 items-center justify-center rounded-full',
                    finished ? 'bg-muted text-foreground' : 'bg-primary text-primary-foreground',
                  )}
                >
                  {finished ? (
                    <CheckCircle2Icon className="size-5" />
                  ) : (
                    <SparklesIcon className="size-5" />
                  )}
                </span>
                <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                  <h2 id={`${id}-title`} className="font-semibold">
                    {finished ? labels.finishedTitle : labels.bannerTitle}
                  </h2>
                  <p className="text-muted-foreground text-sm">
                    {finished ? labels.finishedDescription : labels.bannerDescription}
                  </p>
                </div>
                <Button variant={finished ? 'outline' : 'default'} onClick={start}>
                  {finished ? labels.replay : labels.start}
                </Button>
              </div>

              <dl data-tour-target="insights" className="grid grid-cols-1 gap-3 @md:grid-cols-3">
                {stats.map((s) => (
                  <div key={s.label} className="rounded-xl border bg-card p-4">
                    <dt className="text-muted-foreground text-sm">{s.label}</dt>
                    <dd className="mt-1 flex items-baseline gap-2">
                      <span className="font-semibold text-2xl tabular-nums">{s.value}</span>
                      {s.change && (
                        <span className="text-muted-foreground text-xs tabular-nums">
                          {s.change}
                        </span>
                      )}
                    </dd>
                  </div>
                ))}
              </dl>

              <div className="flex flex-col gap-2">
                <h3 className="font-medium text-sm">{labels.projects}</h3>
                <ul aria-live="polite" className="divide-y rounded-xl border">
                  {shown.map((p) => (
                    <li key={p.name} className="flex items-center gap-3 px-4 py-3 text-sm">
                      <FolderIcon aria-hidden className="size-4 shrink-0 text-muted-foreground" />
                      <span className="min-w-0 flex-1 truncate font-medium">{p.name}</span>
                      <span className="hidden truncate text-muted-foreground @xl:inline">
                        {p.owner}
                      </span>
                      <span className={pill(p.tone)}>{p.status}</span>
                    </li>
                  ))}
                  {shown.length === 0 && (
                    <li className="px-4 py-6 text-center text-muted-foreground text-sm">
                      {labels.noMatch}
                    </li>
                  )}
                </ul>
              </div>
            </div>
          </div>
        </div>
      </div>
      <Tour
        steps={tour ?? []}
        open={tour !== null}
        onOpenChange={(open) => {
          if (!open) setTour(null)
        }}
        onComplete={() => {
          setFinished(true)
          onComplete?.()
        }}
        onSkip={(event) => onSkip?.(event.index)}
        arrow
      />
    </section>
  )
}

export { Onboarding05 }
