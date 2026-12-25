'use client'

import { ChevronDownIcon } from 'lucide-react'
import * as React from 'react'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { Button } from '@/components/ui/button'
import { useZoomPan, ZoomPan } from '@/components/ui/zoom-pan'
import { cn } from '@/lib/utils'

export interface OrgPerson {
  /** Also the person's key in the chart, so names must be unique. */
  name: string
  role: string
  /** A square photo. Without one, the initials stand in. */
  photo?: string
  /** The people who report to this one. */
  reports?: OrgPerson[]
}

export interface Team03Props extends Omit<React.ComponentProps<'section'>, 'title'> {
  /** An optional small line above the heading. Off unless you pass one. */
  eyebrow?: React.ReactNode
  title?: React.ReactNode
  description?: React.ReactNode
  /** The top of the chart. */
  root?: OrgPerson
  /** The button that opens a person's reports, for screen readers. */
  expandLabel?: (name: string, count: number) => string
  /** The button that closes them again. */
  collapseLabel?: (name: string, count: number) => string
}

const defaultRoot: OrgPerson = {
  name: 'Ana Ruiz',
  role: 'Chief executive',
  photo: '/img/gallery-1.png',
  reports: [
    {
      name: 'Tom Becker',
      role: 'Engineering',
      photo: '/img/gallery-2.png',
      reports: [
        {
          name: 'Leo Martins',
          role: 'Mobile lead',
          photo: '/img/gallery-4.png',
          reports: [
            { name: 'Kai Andersen', role: 'iOS engineer' },
            { name: 'Lucía Gómez', role: 'Android engineer' },
          ],
        },
        {
          name: 'Mei Chen',
          role: 'Platform lead',
          reports: [
            { name: 'Omar Haddad', role: 'Backend engineer' },
            { name: 'Nina Rossi', role: 'Site reliability' },
            { name: 'Ben Walsh', role: 'Data engineer' },
          ],
        },
      ],
    },
    {
      name: 'Priya Natarajan',
      role: 'Design',
      photo: '/img/gallery-3.png',
      reports: [{ name: 'Elif Kaya', role: 'Product designer' }],
    },
    {
      name: 'Sara Okafor',
      role: 'Customer success',
      photo: '/img/gallery-5.png',
      reports: [
        { name: 'Jon Park', role: 'Support' },
        { name: 'Aiko Tanaka', role: 'Onboarding' },
      ],
    },
  ],
}

const initials = (name: string) =>
  name
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0])
    .join('')
    .toUpperCase()

/** Everyone above the third level starts open, so the chart opens on the leads. */
const OPEN_DEPTH = 2
/** Below this scale the cards stop being readable, so a chart that would need it is not fitted. */
const MIN_FIT_ZOOM = 0.6
/** The scale a chart too wide to fit starts at. */
const START_ZOOM = 0.8

function openAtFirst(person: OrgPerson, depth = 0, names = new Set<string>()) {
  if (depth < OPEN_DEPTH && person.reports?.length) {
    names.add(person.name)
    for (const report of person.reports) openAtFirst(report, depth + 1, names)
  }
  return names
}

interface ChartProps {
  root: OrgPerson
  expandLabel: NonNullable<Team03Props['expandLabel']>
  collapseLabel: NonNullable<Team03Props['collapseLabel']>
}

/** The tree itself, inside the canvas so it can fit itself and keep a toggled card in place. */
function OrgChart({ root, expandLabel, collapseLabel }: ChartProps) {
  const zoomPan = useZoomPan()
  const { panBy } = zoomPan
  const [open, setOpen] = React.useState(() => openAtFirst(root))
  // The card whose button was pressed and where it sat on screen before the tree changed.
  const anchor = React.useRef<{ el: HTMLElement; x: number; y: number } | null>(null)
  const treeRef = React.useRef<HTMLUListElement>(null)
  const apiRef = React.useRef(zoomPan)

  React.useEffect(() => {
    apiRef.current = zoomPan
  })

  React.useEffect(() => {
    const tree = treeRef.current
    const frame = tree?.parentElement?.parentElement
    if (!tree || !frame) return
    const { clientWidth: width, clientHeight: height } = frame
    if (width / tree.offsetWidth >= MIN_FIT_ZOOM) return apiRef.current.fit()
    // Fitting a wide chart into a phone shrinks the cards past reading: show the top of the
    // tree, centred on the root, at a size that reads instead.
    const w = width / START_ZOOM
    apiRef.current.fitBounds(
      { x: tree.offsetWidth / 2 - w / 2, y: 0, width: w, height: height / START_ZOOM },
      0,
    )
  }, [])

  // The tree is centred, so opening a branch shifts every card: move the canvas back so the
  // one that was pressed stays under the pointer.
  React.useLayoutEffect(() => {
    const a = anchor.current
    if (!a) return
    anchor.current = null
    const box = a.el.getBoundingClientRect()
    panBy(a.x - box.left, a.y - box.top)
  })

  const toggle = (name: string, el: HTMLElement) => {
    const box = el.getBoundingClientRect()
    anchor.current = { el, x: box.left, y: box.top }
    setOpen((current) => {
      const next = new Set(current)
      if (!next.delete(name)) next.add(name)
      return next
    })
  }

  const node = (person: OrgPerson, child: boolean) => {
    const reports = person.reports ?? []
    const expanded = open.has(person.name)
    return (
      <li
        key={person.name}
        className={cn(
          'relative flex flex-col items-center px-2',
          // Lines up to the parent: a stub from the card and a rail across the siblings.
          child &&
            'pt-6 before:absolute before:top-0 before:left-1/2 before:h-6 before:w-px before:bg-border after:absolute after:inset-x-0 after:top-0 after:h-px after:bg-border first:after:left-1/2 last:after:right-1/2 only:after:hidden',
        )}
      >
        <div className="pointer-events-auto flex w-56 items-center gap-3 rounded-xl border bg-card p-3 text-card-foreground shadow-sm">
          <Avatar className="size-10">
            {person.photo && <AvatarImage src={person.photo} alt="" />}
            <AvatarFallback className="text-xs">{initials(person.name)}</AvatarFallback>
          </Avatar>
          <div className="min-w-0 flex-1">
            <p className="truncate font-medium text-sm">{person.name}</p>
            <p className="truncate text-muted-foreground text-xs">{person.role}</p>
          </div>
          {reports.length > 0 && (
            <Button
              variant="ghost"
              size="sm"
              className="h-7 gap-1 px-2 tabular-nums"
              aria-expanded={expanded}
              aria-label={(expanded ? collapseLabel : expandLabel)(person.name, reports.length)}
              onClick={(event) => toggle(person.name, event.currentTarget)}
            >
              {reports.length}
              <ChevronDownIcon
                className={cn(
                  'transition-transform motion-reduce:transition-none',
                  expanded && 'rotate-180',
                )}
              />
            </Button>
          )}
        </div>
        {expanded && reports.length > 0 && (
          <ul className="relative flex pt-6 before:absolute before:top-0 before:left-1/2 before:h-6 before:w-px before:bg-border">
            {reports.map((report) => node(report, true))}
          </ul>
        )}
      </li>
    )
  }

  // Gaps between cards let a drag through to the canvas, so the whole chart can be moved.
  return (
    <ul ref={treeRef} className="pointer-events-none flex w-max p-8">
      {node(root, false)}
    </ul>
  )
}

/**
 * Who works with whom, as an org chart on a canvas you can drag and zoom. Each card with
 * reports has a button that opens or closes them, and the card stays put while the tree grows
 * around it. The chart fits itself into view at first; the canvas buttons zoom and fit again.
 */
function Team03({
  eyebrow,
  title = 'How we are organized',
  description = 'Small teams with one lead each. Open a card to see who works with them.',
  root = defaultRoot,
  expandLabel = (name, count) => `Show the ${count} people reporting to ${name}`,
  collapseLabel = (name, count) => `Hide the ${count} people reporting to ${name}`,
  className,
  ...props
}: Team03Props) {
  const headingId = React.useId()
  return (
    <section
      data-slot="block-team-03"
      aria-labelledby={headingId}
      className={cn('@container relative w-full', className)}
      {...props}
    >
      <div className="mx-auto max-w-6xl px-6 py-16 @3xl:py-24">
        <div className="max-w-2xl">
          {eyebrow && <p className="mb-3 text-eyebrow text-primary uppercase">{eyebrow}</p>}
          <h2 id={headingId} className="text-balance text-title">
            {title}
          </h2>
          {description && (
            <p className="mt-4 text-pretty text-lead text-muted-foreground">{description}</p>
          )}
        </div>
        <ZoomPan maxZoom={1.5} className="mt-12 h-[28rem] rounded-2xl bg-muted/30 @3xl:h-[34rem]">
          <OrgChart root={root} expandLabel={expandLabel} collapseLabel={collapseLabel} />
        </ZoomPan>
      </div>
    </section>
  )
}

export { Team03 }
