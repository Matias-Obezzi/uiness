'use client'

import { CalendarIcon, LayoutGridIcon, TableIcon } from 'lucide-react'
import * as React from 'react'
import { AvatarGroup, type AvatarGroupItem } from '@/components/ui/avatar-group'
import { Button } from '@/components/ui/button'
import { DataTable, type DataTableColumn } from '@/components/ui/data-table'
import { Progress } from '@/components/ui/progress'
import { SegmentedControl, SegmentedControlItem } from '@/components/ui/segmented-control'
import { cn } from '@/lib/utils'

export type PortfolioHealth = 'on-track' | 'at-risk' | 'off-track'

export interface PortfolioProject {
  id: string
  name: string
  /** The team or area it belongs to. */
  team?: string
  health: PortfolioHealth
  owner: AvatarGroupItem
  members?: AvatarGroupItem[]
  /** ISO date, `YYYY-MM-DD`. */
  due: string
  /** Done so far, 0 to 1. */
  progress: number
}

export interface Projects05Labels {
  health: Record<PortfolioHealth, string>
  /** Accessible name of the row of health filters. */
  filter: string
  all: string
  /** Accessible name of the view switch. */
  view: string
  board: string
  table: string
  project: string
  status: string
  owner: string
  due: string
  progress: string
  overdue: string
  empty: string
}

export interface Projects05Props extends Omit<React.ComponentProps<'section'>, 'title'> {
  title?: React.ReactNode
  description?: React.ReactNode | null
  projects?: PortfolioProject[]
  /** `board` shows cards, `table` a sortable table. Default `board`. */
  defaultView?: 'board' | 'table'
  /** Called when a project's name is clicked. */
  onOpen?: (project: PortfolioProject) => void
  /** What overdue is measured against. Default now. */
  today?: Date
  locale?: string
  labels?: Partial<Projects05Labels>
}

const defaultLabels: Projects05Labels = {
  health: { 'on-track': 'On track', 'at-risk': 'At risk', 'off-track': 'Off track' },
  filter: 'Health',
  all: 'All',
  view: 'View',
  board: 'Board',
  table: 'Table',
  project: 'Project',
  status: 'Health',
  owner: 'Owner',
  due: 'Due',
  progress: 'Progress',
  overdue: 'Overdue',
  empty: 'No projects match.',
}

const healthOrder: PortfolioHealth[] = ['on-track', 'at-risk', 'off-track']

// Due dates relative to the day the page loads, so the demo always has some ahead and one late.
const inDays = (n: number) => {
  const d = new Date()
  d.setDate(d.getDate() + n)
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

const ana = { name: 'Ana Ruiz' }
const tom = { name: 'Tom Becker' }
const priya = { name: 'Priya Natarajan' }
const leo = { name: 'Leo Martins' }
const sara = { name: 'Sara Okafor' }
const kai = { name: 'Kai Tanaka' }

const defaultProjects: PortfolioProject[] = [
  {
    id: 'p1',
    name: 'Mobile app launch',
    team: 'Product',
    health: 'at-risk',
    owner: ana,
    members: [ana, priya, tom, sara],
    due: inDays(21),
    progress: 0.52,
  },
  {
    id: 'p2',
    name: 'Pricing page redesign',
    team: 'Marketing',
    health: 'on-track',
    owner: leo,
    members: [leo, ana],
    due: inDays(24),
    progress: 0.4,
  },
  {
    id: 'p3',
    name: 'Billing migration',
    team: 'Platform',
    health: 'off-track',
    owner: tom,
    members: [tom, kai, sara],
    due: inDays(-3),
    progress: 0.71,
  },
  {
    id: 'p4',
    name: 'SOC 2 audit',
    team: 'Security',
    health: 'on-track',
    owner: kai,
    members: [kai, tom],
    due: inDays(60),
    progress: 0.25,
  },
  {
    id: 'p5',
    name: 'Help center',
    team: 'Support',
    health: 'on-track',
    owner: sara,
    members: [sara, leo, priya],
    due: inDays(9),
    progress: 0.88,
  },
  {
    id: 'p6',
    name: 'Search relevance',
    team: 'Platform',
    health: 'at-risk',
    owner: priya,
    members: [priya, kai],
    due: inDays(35),
    progress: 0.18,
  },
]

const healthTone: Record<PortfolioHealth, string> = {
  'on-track': 'bg-chart-2/15 text-chart-2 [&>span]:bg-chart-2',
  'at-risk': 'bg-chart-3/15 text-chart-3 [&>span]:bg-chart-3',
  'off-track': 'bg-destructive/15 text-destructive [&>span]:bg-destructive',
}

/**
 * A portfolio of projects: each one's health, owner, people, due date and progress, as a board of
 * cards or a sortable table. The health chips filter both views and count what is in each state;
 * a project past its due date and not finished says so. Cards go from one column to three.
 */
function Projects05({
  title = 'Portfolio',
  description = 'Every active project, how it is going and who owns it.',
  projects = defaultProjects,
  defaultView = 'board',
  onOpen,
  today: todayProp,
  locale = 'en-US',
  labels: labelsProp,
  className,
  ...props
}: Projects05Props) {
  const labels = { ...defaultLabels, ...labelsProp }
  const headingId = React.useId()
  const [view, setView] = React.useState(defaultView)
  const [health, setHealth] = React.useState<PortfolioHealth | null>(null)

  const today = todayProp ?? new Date()
  const todayIso = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`
  const shown = health ? projects.filter((p) => p.health === health) : projects
  const overdue = (p: PortfolioProject) => p.due < todayIso && p.progress < 1
  const formatDate = new Intl.DateTimeFormat(locale, {
    month: 'short',
    day: 'numeric',
    timeZone: 'UTC',
  })
  const percent = (p: PortfolioProject) => Math.round(p.progress * 100)

  const pill = (value: PortfolioHealth) => (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2 py-0.5 font-medium text-xs',
        healthTone[value],
      )}
    >
      <span aria-hidden className="size-1.5 rounded-full" />
      {labels.health[value]}
    </span>
  )

  const name = (p: PortfolioProject) =>
    onOpen ? (
      <button
        type="button"
        onClick={() => onOpen(p)}
        className="rounded-sm text-left font-medium outline-none hover:underline focus-visible:ring-[3px] focus-visible:ring-ring/50"
      >
        {p.name}
      </button>
    ) : (
      <span className="font-medium">{p.name}</span>
    )

  const due = (p: PortfolioProject) => (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 tabular-nums',
        overdue(p) && 'text-destructive',
      )}
    >
      {formatDate.format(new Date(p.due))}
      {overdue(p) && <span className="font-medium text-xs">· {labels.overdue}</span>}
    </span>
  )

  const columns: DataTableColumn<PortfolioProject>[] = [
    { id: 'name', header: labels.project, sortable: true, cell: (p) => name(p) },
    {
      id: 'health',
      header: labels.status,
      sortable: true,
      card: 'badge',
      compare: (a, b) => healthOrder.indexOf(a.health) - healthOrder.indexOf(b.health),
      cell: (p) => pill(p.health),
    },
    { id: 'owner', header: labels.owner, accessor: (p) => p.owner.name, sortable: true },
    { id: 'due', header: labels.due, sortable: true, cell: (p) => due(p) },
    {
      id: 'progress',
      header: labels.progress,
      sortable: true,
      align: 'right',
      cell: (p) => (
        <span className="inline-flex items-center gap-2">
          <Progress
            value={percent(p)}
            aria-label={`${p.name}, ${labels.progress}`}
            className="w-20"
          />
          <span className="w-9 text-right tabular-nums">{percent(p)}%</span>
        </span>
      ),
    },
  ]

  return (
    <section
      data-slot="block-projects-05"
      aria-labelledby={headingId}
      className={cn('@container w-full', className)}
      {...props}
    >
      <div className="mx-auto flex max-w-7xl flex-col gap-6 px-4 py-10 @xl:px-6">
        <header>
          <h2 id={headingId} className="text-heading">
            {title}
          </h2>
          {description && <p className="mt-1 text-muted-foreground text-sm">{description}</p>}
        </header>

        <div className="flex flex-wrap items-center justify-between gap-3">
          {/* biome-ignore lint/a11y/useSemanticElements: a fieldset would bring its own box model */}
          <div role="group" aria-label={labels.filter} className="flex flex-wrap gap-1">
            {[null, ...healthOrder].map((value) => (
              <Button
                key={value ?? 'all'}
                type="button"
                size="sm"
                variant={health === value ? 'secondary' : 'ghost'}
                aria-pressed={health === value}
                onClick={() => setHealth(value)}
              >
                {value ? labels.health[value] : labels.all}
                <span className="text-muted-foreground tabular-nums">
                  {value ? projects.filter((p) => p.health === value).length : projects.length}
                </span>
              </Button>
            ))}
          </div>
          <SegmentedControl
            aria-label={labels.view}
            value={view}
            onValueChange={(next) => setView(next as 'board' | 'table')}
            size="sm"
          >
            <SegmentedControlItem value="board">
              <LayoutGridIcon aria-hidden className="size-3.5" />
              {labels.board}
            </SegmentedControlItem>
            <SegmentedControlItem value="table">
              <TableIcon aria-hidden className="size-3.5" />
              {labels.table}
            </SegmentedControlItem>
          </SegmentedControl>
        </div>

        {view === 'table' ? (
          <DataTable
            data={shown}
            columns={columns}
            searchable={false}
            pageSize={false}
            caption={title}
            empty={labels.empty}
          />
        ) : shown.length === 0 ? (
          <p className="rounded-xl border px-4 py-10 text-center text-muted-foreground text-sm">
            {labels.empty}
          </p>
        ) : (
          <ul className="grid gap-4 @xl:grid-cols-2 @4xl:grid-cols-3">
            {shown.map((p) => (
              <li key={p.id} className="flex flex-col gap-4 rounded-xl border bg-card p-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="grid min-w-0 gap-0.5">
                    <h3 className="truncate">{name(p)}</h3>
                    <p className="truncate text-muted-foreground text-xs">
                      {p.team && `${p.team} · `}
                      <span className="sr-only">{labels.owner}: </span>
                      {p.owner.name}
                    </p>
                  </div>
                  {pill(p.health)}
                </div>
                <div className="grid gap-1.5">
                  <div className="flex justify-between text-muted-foreground text-xs">
                    <span>{labels.progress}</span>
                    <span className="tabular-nums">{percent(p)}%</span>
                  </div>
                  <Progress value={percent(p)} aria-label={`${p.name}, ${labels.progress}`} />
                </div>
                <div className="mt-auto flex items-center justify-between gap-3 text-sm">
                  <span className="inline-flex items-center gap-1.5 text-muted-foreground">
                    <CalendarIcon aria-hidden className="size-4" />
                    <span className="sr-only">{labels.due}</span>
                    {due(p)}
                  </span>
                  <AvatarGroup items={p.members ?? [p.owner]} size="sm" max={3} />
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  )
}

export { Projects05 }
