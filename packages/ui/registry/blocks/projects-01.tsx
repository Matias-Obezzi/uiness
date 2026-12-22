'use client'

import { CircleCheckIcon, SearchIcon, TriangleAlertIcon, XIcon } from 'lucide-react'
import * as React from 'react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  Command,
  CommandEmpty,
  CommandInput,
  CommandItem,
  CommandList,
} from '@/components/ui/command'
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Kbd } from '@/components/ui/kbd'
import { cn } from '@/lib/utils'

export type IssueStatus = 'backlog' | 'todo' | 'progress' | 'review' | 'done'
export type IssuePriority = 'urgent' | 'high' | 'medium' | 'low' | 'none'

export interface ProjectIssue {
  id: string
  /** The short reference people quote, like `ENG-142`. */
  key: string
  title: string
  status: IssueStatus
  priority: IssuePriority
  /** Who it is assigned to. Unassigned without one. */
  assignee?: string
  labels?: string[]
  description?: string
}

export interface Projects01Labels {
  statuses: Record<IssueStatus, string>
  priorities: Record<IssuePriority, string>
  search: string
  /** Accessible name of the row of priority filters. */
  filter: string
  /** After each group's name. */
  count: (count: number) => string
  empty: string
  move: string
  open: string
  status: string
  priority: string
  assignee: string
  unassigned: string
  labels: string
  close: string
  /** Title of the picker. `{field}` and `{key}` are replaced. */
  change: string
  noMatch: string
}

export interface Projects01Props extends Omit<React.ComponentProps<'section'>, 'title'> {
  title?: React.ReactNode
  description?: React.ReactNode | null
  issues?: ProjectIssue[]
  /** Called after the status of an issue changes, from its row, the S key or the panel. */
  onStatusChange?: (id: string, status: IssueStatus) => void
  /** Called after the priority of an issue changes, from the P key or the panel. */
  onPriorityChange?: (id: string, priority: IssuePriority) => void
  labels?: Partial<Projects01Labels>
}

const defaultLabels: Projects01Labels = {
  statuses: {
    backlog: 'Backlog',
    todo: 'Todo',
    progress: 'In progress',
    review: 'In review',
    done: 'Done',
  },
  priorities: {
    urgent: 'Urgent',
    high: 'High',
    medium: 'Medium',
    low: 'Low',
    none: 'No priority',
  },
  search: 'Filter issues',
  filter: 'Priority',
  count: (count) => (count === 1 ? '1 issue' : `${count} issues`),
  empty: 'No issues match.',
  move: 'move',
  open: 'open',
  status: 'Status',
  priority: 'Priority',
  assignee: 'Assignee',
  unassigned: 'Unassigned',
  labels: 'Labels',
  close: 'Close',
  change: 'Change {field} of {key}',
  noMatch: 'Nothing found.',
}

const defaultIssues: ProjectIssue[] = [
  {
    id: 'i1',
    key: 'ENG-142',
    title: 'Checkout fails when the cart holds a gift card',
    status: 'progress',
    priority: 'urgent',
    assignee: 'Ana Ruiz',
    labels: ['Bug', 'Payments'],
    description: 'The total goes negative and the payment step throws. Seen on web and iOS.',
  },
  {
    id: 'i2',
    key: 'ENG-139',
    title: 'Move session storage to the new cache',
    status: 'progress',
    priority: 'medium',
    assignee: 'Tom Becker',
    labels: ['Infra'],
  },
  {
    id: 'i3',
    key: 'ENG-131',
    title: 'Keyboard shortcuts for the editor toolbar',
    status: 'review',
    priority: 'low',
    assignee: 'Priya Natarajan',
    labels: ['Feature'],
  },
  {
    id: 'i4',
    key: 'ENG-147',
    title: 'Rate limit the public search endpoint',
    status: 'todo',
    priority: 'high',
    assignee: 'Leo Martins',
    labels: ['Security'],
    description: 'Scrapers hit it 40 times a second last week. Limit per key and per address.',
  },
  {
    id: 'i5',
    key: 'ENG-148',
    title: 'Empty state for projects without issues',
    status: 'todo',
    priority: 'low',
    labels: ['Design'],
  },
  {
    id: 'i6',
    key: 'ENG-150',
    title: 'Dark mode colors fail contrast on badges',
    status: 'todo',
    priority: 'medium',
    assignee: 'Sara Okafor',
    labels: ['Bug', 'Design'],
  },
  {
    id: 'i7',
    key: 'ENG-112',
    title: 'Export a project to CSV',
    status: 'backlog',
    priority: 'none',
    labels: ['Feature'],
  },
  {
    id: 'i8',
    key: 'ENG-120',
    title: 'Audit log for workspace settings',
    status: 'backlog',
    priority: 'medium',
    labels: ['Security'],
  },
  {
    id: 'i9',
    key: 'ENG-128',
    title: 'Upgrade the build to the new bundler',
    status: 'done',
    priority: 'high',
    assignee: 'Tom Becker',
    labels: ['Infra'],
  },
]

/** Groups top to bottom: what is moving first, what is finished last. */
const statusOrder: IssueStatus[] = ['progress', 'review', 'todo', 'backlog', 'done']
const priorityOrder: IssuePriority[] = ['urgent', 'high', 'medium', 'low', 'none']

const initials = (name: string) =>
  name
    .split(/\s+/)
    .map((part) => part[0])
    .join('')
    .slice(0, 2)
    .toUpperCase()

/** A ring that fills as the work moves along: dashed in the backlog, a tick when done. */
function StatusIcon({ status, className }: { status: IssueStatus; className?: string }) {
  if (status === 'done') {
    return <CircleCheckIcon aria-hidden className={cn('size-4 text-primary', className)} />
  }
  const fill = { backlog: 0, todo: 0, progress: 0.5, review: 0.75 }[status]
  return (
    <svg aria-hidden viewBox="0 0 16 16" className={cn('size-4 text-muted-foreground', className)}>
      <circle
        cx="8"
        cy="8"
        r="6.5"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeDasharray={status === 'backlog' ? '2 2' : undefined}
      />
      {fill > 0 && (
        <circle
          cx="8"
          cy="8"
          r="2.5"
          fill="none"
          stroke="currentColor"
          strokeWidth="5"
          pathLength="100"
          strokeDasharray={`${fill * 100} 100`}
          transform="rotate(-90 8 8)"
          className="text-primary"
        />
      )}
    </svg>
  )
}

/** Signal bars for high, medium and low; a warning for urgent; a dash for none. */
function PriorityIcon({ priority, className }: { priority: IssuePriority; className?: string }) {
  if (priority === 'urgent') {
    return <TriangleAlertIcon aria-hidden className={cn('size-4 text-destructive', className)} />
  }
  const bars = { high: 3, medium: 2, low: 1, none: 0 }[priority]
  return (
    <svg aria-hidden viewBox="0 0 16 16" className={cn('size-4', className)}>
      {[0, 1, 2].map((i) =>
        priority === 'none' ? (
          <rect
            key={i}
            x={2 + i * 4.5}
            y="7.25"
            width="3"
            height="1.5"
            rx="0.75"
            fill="currentColor"
            opacity="0.5"
          />
        ) : (
          <rect
            key={i}
            x={2 + i * 4.5}
            y={12 - (i + 1) * 3.5}
            width="3"
            height={2 + (i + 1) * 3.5}
            rx="1"
            fill="currentColor"
            opacity={i < bars ? 1 : 0.25}
          />
        ),
      )}
    </svg>
  )
}

type Picker = { field: 'status' | 'priority'; id: string }

/**
 * An issue list in the style of a fast tracker: issues grouped by status, a filter bar, and a
 * panel with the details of the open one. The keyboard runs it: J and K (or the arrows) move,
 * Enter opens, S and P change the status and priority from a searchable picker, Escape closes.
 * Each row is one focus stop, so Tab jumps from the list to the panel instead of through it.
 */
function Projects01({
  title = 'Issues',
  description = 'Everything the team is working on, by status.',
  issues: issuesProp = defaultIssues,
  onStatusChange,
  onPriorityChange,
  labels: labelsProp,
  className,
  ...props
}: Projects01Props) {
  const labels = { ...defaultLabels, ...labelsProp }
  const headingId = React.useId()
  const panelId = React.useId()
  const [issues, setIssues] = React.useState(issuesProp)
  const [query, setQuery] = React.useState('')
  const [priorities, setPriorities] = React.useState<IssuePriority[]>([])
  const [active, setActive] = React.useState<string | null>(null)
  const [openId, setOpenId] = React.useState<string | null>(null)
  const [picker, setPicker] = React.useState<Picker | null>(null)
  const listRef = React.useRef<HTMLDivElement>(null)
  /** Where the picker opened from, and for which issue: read after it has closed. */
  const returnRef = React.useRef<{ from: Element | null; id: string } | null>(null)

  const q = query.trim().toLowerCase()
  const shown = issues.filter(
    (issue) =>
      (priorities.length === 0 || priorities.includes(issue.priority)) &&
      (!q || issue.title.toLowerCase().includes(q) || issue.key.toLowerCase().includes(q)),
  )
  const groups = statusOrder
    .map((status) => ({ status, list: shown.filter((issue) => issue.status === status) }))
    .filter((group) => group.list.length > 0)
  // The order J and K walk: the groups as they read top to bottom.
  const flat = groups.flatMap((group) => group.list)
  const current = flat.find((issue) => issue.id === active) ?? flat[0]
  const open = issues.find((issue) => issue.id === openId)
  const target = picker ? issues.find((issue) => issue.id === picker.id) : undefined

  const focusRow = (id: string) =>
    listRef.current?.querySelector<HTMLElement>(`[data-issue="${id}"]`)?.focus()

  const update = (id: string, patch: Partial<ProjectIssue>) => {
    setIssues((list) => list.map((issue) => (issue.id === id ? { ...issue, ...patch } : issue)))
    if (patch.status) onStatusChange?.(id, patch.status)
    if (patch.priority) onPriorityChange?.(id, patch.priority)
  }

  const close = () => {
    const id = openId
    setOpenId(null)
    // The list comes back on narrow screens with the panel gone; give the row its focus again.
    if (id) requestAnimationFrame(() => focusRow(id))
  }

  const onListKeyDown = (event: React.KeyboardEvent) => {
    if (event.metaKey || event.ctrlKey || event.altKey || !current) return
    const index = flat.indexOf(current)
    const key = event.key.toLowerCase()
    let next: ProjectIssue | undefined
    if (key === 'j' || key === 'arrowdown') next = flat[Math.min(index + 1, flat.length - 1)]
    else if (key === 'k' || key === 'arrowup') next = flat[Math.max(index - 1, 0)]
    else if (key === 's' || key === 'p') {
      event.preventDefault()
      openPicker({ field: key === 's' ? 'status' : 'priority', id: current.id })
      return
    } else return
    event.preventDefault()
    if (next) {
      setActive(next.id)
      focusRow(next.id)
    }
  }

  const openPicker = (next: Picker) => {
    returnRef.current = { from: document.activeElement, id: next.id }
    setPicker(next)
  }

  const togglePriority = (priority: IssuePriority) =>
    setPriorities((list) =>
      list.includes(priority) ? list.filter((p) => p !== priority) : [...list, priority],
    )

  return (
    <section
      data-slot="block-projects-01"
      aria-labelledby={headingId}
      className={cn('@container w-full', className)}
      {...props}
    >
      <div className="mx-auto flex max-w-7xl flex-col gap-4 px-4 py-10 @xl:px-6">
        <header>
          <h2 id={headingId} className="text-heading">
            {title}
          </h2>
          {description && <p className="mt-1 text-muted-foreground text-sm">{description}</p>}
        </header>

        <div className="flex flex-wrap items-center gap-2">
          <div className="relative w-full @xl:w-64">
            <SearchIcon
              aria-hidden
              className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground"
            />
            <Input
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder={labels.search}
              aria-label={labels.search}
              className="pl-8"
            />
          </div>
          {/* biome-ignore lint/a11y/useSemanticElements: a fieldset would bring its own box model */}
          <div role="group" aria-label={labels.filter} className="flex flex-wrap gap-1">
            {priorityOrder.slice(0, 4).map((priority) => (
              <Button
                key={priority}
                type="button"
                size="sm"
                variant={priorities.includes(priority) ? 'secondary' : 'ghost'}
                aria-pressed={priorities.includes(priority)}
                onClick={() => togglePriority(priority)}
              >
                <PriorityIcon priority={priority} />
                {labels.priorities[priority]}
              </Button>
            ))}
          </div>
          <p className="ml-auto hidden items-center gap-1.5 text-muted-foreground text-xs @3xl:flex">
            <Kbd>J</Kbd>
            <Kbd>K</Kbd> {labels.move}
            <Kbd className="ml-2">↵</Kbd> {labels.open}
            <Kbd className="ml-2">S</Kbd> {labels.status.toLowerCase()}
            <Kbd className="ml-2">P</Kbd> {labels.priority.toLowerCase()}
          </p>
        </div>

        <div className="grid items-start gap-4 @4xl:grid-cols-[minmax(0,1fr)_20rem]">
          {/* biome-ignore lint/a11y/noStaticElementInteractions: the keys bubble up from the rows, which are the focus stops */}
          <div
            ref={listRef}
            onKeyDown={onListKeyDown}
            className={cn('min-w-0 overflow-hidden rounded-xl border', open && '@max-4xl:hidden')}
          >
            {groups.length === 0 && (
              <p className="px-4 py-10 text-center text-muted-foreground text-sm">{labels.empty}</p>
            )}
            {groups.map(({ status, list }) => (
              <section key={status} aria-labelledby={`${headingId}-${status}`}>
                <h3
                  id={`${headingId}-${status}`}
                  className="flex items-center gap-2 border-b bg-muted/50 px-4 py-2 font-medium text-sm"
                >
                  <StatusIcon status={status} />
                  {labels.statuses[status]}
                  <span className="font-normal text-muted-foreground tabular-nums">
                    {labels.count(list.length)}
                  </span>
                </h3>
                <ul>
                  {list.map((issue) => (
                    <li
                      key={issue.id}
                      className={cn(
                        'flex items-center gap-1 border-b pl-2 last:border-b-0',
                        issue.id === openId && 'bg-accent/60',
                      )}
                    >
                      <button
                        type="button"
                        tabIndex={-1}
                        aria-label={`${labels.status}: ${labels.statuses[issue.status]}`}
                        onClick={() => openPicker({ field: 'status', id: issue.id })}
                        className="relative grid size-8 shrink-0 place-items-center rounded-md hover:bg-accent pointer-coarse:after:absolute pointer-coarse:after:-inset-1.5"
                      >
                        <StatusIcon status={issue.status} />
                      </button>
                      <button
                        type="button"
                        data-issue={issue.id}
                        tabIndex={issue.id === current?.id ? 0 : -1}
                        aria-keyshortcuts="J K S P"
                        aria-expanded={issue.id === openId}
                        aria-controls={issue.id === openId ? panelId : undefined}
                        onFocus={() => setActive(issue.id)}
                        onClick={() => setOpenId(issue.id)}
                        className="flex min-h-11 min-w-0 flex-1 items-center gap-3 rounded-md py-2 pr-3 text-left text-sm outline-none hover:bg-accent/50 focus-visible:ring-[3px] focus-visible:ring-ring/50"
                      >
                        <PriorityIcon
                          priority={issue.priority}
                          className="shrink-0 text-muted-foreground"
                        />
                        <span className="sr-only">{labels.priorities[issue.priority]},</span>
                        <span className="w-16 shrink-0 text-muted-foreground text-xs tabular-nums">
                          {issue.key}
                        </span>
                        <span className="min-w-0 flex-1 truncate">{issue.title}</span>
                        <span className="hidden shrink-0 gap-1 @2xl:flex">
                          {issue.labels?.map((label) => (
                            <Badge key={label} variant="outline" className="font-normal">
                              {label}
                            </Badge>
                          ))}
                        </span>
                        <span
                          title={issue.assignee ?? labels.unassigned}
                          className={cn(
                            'grid size-6 shrink-0 place-items-center rounded-full font-medium text-[0.625rem]',
                            issue.assignee ? 'bg-muted' : 'border border-dashed',
                          )}
                        >
                          <span aria-hidden>{issue.assignee ? initials(issue.assignee) : ''}</span>
                          <span className="sr-only">, {issue.assignee ?? labels.unassigned}</span>
                        </span>
                      </button>
                    </li>
                  ))}
                </ul>
              </section>
            ))}
          </div>

          {open && (
            <aside
              id={panelId}
              aria-labelledby={`${panelId}-title`}
              onKeyDown={(event) => {
                if (event.key === 'Escape') close()
              }}
              className="flex flex-col gap-4 rounded-xl border bg-card p-4"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-muted-foreground text-xs tabular-nums">{open.key}</span>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  className="size-8"
                  aria-label={labels.close}
                  onClick={close}
                >
                  <XIcon />
                </Button>
              </div>
              <h3 id={`${panelId}-title`} className="font-semibold text-lg leading-snug">
                {open.title}
              </h3>
              {open.description && (
                <p className="text-muted-foreground text-sm">{open.description}</p>
              )}
              <dl className="grid grid-cols-[6rem_minmax(0,1fr)] items-center gap-x-2 gap-y-2 text-sm">
                <dt className="text-muted-foreground">{labels.status}</dt>
                <dd>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    className="-ml-2"
                    aria-label={`${labels.status}: ${labels.statuses[open.status]}`}
                    onClick={() => openPicker({ field: 'status', id: open.id })}
                  >
                    <StatusIcon status={open.status} />
                    {labels.statuses[open.status]}
                  </Button>
                </dd>
                <dt className="text-muted-foreground">{labels.priority}</dt>
                <dd>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    className="-ml-2"
                    aria-label={`${labels.priority}: ${labels.priorities[open.priority]}`}
                    onClick={() => openPicker({ field: 'priority', id: open.id })}
                  >
                    <PriorityIcon priority={open.priority} />
                    {labels.priorities[open.priority]}
                  </Button>
                </dd>
                <dt className="text-muted-foreground">{labels.assignee}</dt>
                <dd>{open.assignee ?? labels.unassigned}</dd>
                {open.labels && open.labels.length > 0 && (
                  <>
                    <dt className="text-muted-foreground">{labels.labels}</dt>
                    <dd className="flex flex-wrap gap-1">
                      {open.labels.map((label) => (
                        <Badge key={label} variant="outline" className="font-normal">
                          {label}
                        </Badge>
                      ))}
                    </dd>
                  </>
                )}
              </dl>
            </aside>
          )}
        </div>
      </div>

      <Dialog open={picker != null} onOpenChange={(next) => !next && setPicker(null)}>
        <DialogContent
          showCloseButton={false}
          className="top-[15%] translate-y-0 overflow-hidden p-0 sm:max-w-sm"
          // A status change can move the row to another group, which mounts it anew. When the
          // element the picker opened from is gone, the focus goes to the row by its id instead.
          onCloseAutoFocus={(event) => {
            const back = returnRef.current
            if (!back || back.from?.isConnected) return
            event.preventDefault()
            focusRow(back.id)
          }}
        >
          {picker && target && (
            <>
              <DialogTitle className="sr-only">
                {labels.change
                  .replace('{field}', labels[picker.field].toLowerCase())
                  .replace('{key}', target.key)}
              </DialogTitle>
              <DialogDescription className="sr-only">{target.title}</DialogDescription>
              <Command label={labels[picker.field]}>
                <CommandInput placeholder={`${labels[picker.field]}…`} />
                <CommandList>
                  <CommandEmpty>{labels.noMatch}</CommandEmpty>
                  {picker.field === 'status'
                    ? statusOrder.map((status) => (
                        <CommandItem
                          key={status}
                          value={labels.statuses[status]}
                          onSelect={() => {
                            update(target.id, { status })
                            setPicker(null)
                          }}
                        >
                          <StatusIcon status={status} />
                          {labels.statuses[status]}
                          {status === target.status && (
                            <span className="ml-auto text-muted-foreground">✓</span>
                          )}
                        </CommandItem>
                      ))
                    : priorityOrder.map((priority) => (
                        <CommandItem
                          key={priority}
                          value={labels.priorities[priority]}
                          onSelect={() => {
                            update(target.id, { priority })
                            setPicker(null)
                          }}
                        >
                          <PriorityIcon priority={priority} />
                          {labels.priorities[priority]}
                          {priority === target.priority && (
                            <span className="ml-auto text-muted-foreground">✓</span>
                          )}
                        </CommandItem>
                      ))}
                </CommandList>
              </Command>
            </>
          )}
        </DialogContent>
      </Dialog>
    </section>
  )
}

export { Projects01 }
