'use client'

import { MinusIcon } from 'lucide-react'
import * as React from 'react'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { seriesColor } from '@/components/ui/chart'
import { Input } from '@/components/ui/input'
import { useZoomPan, ZoomPan, type ZoomPanLabels } from '@/components/ui/zoom-pan'
import { useLabels } from '@/lib/labels'
import { cn } from '@/lib/utils'

export interface OrgChartLabels {
  /** The name of the chart for screen readers. */
  chart: string
  /** The name and placeholder of the search box. */
  search: string
  /** Said when the search finds no one. */
  noMatch: string
  /** The toggle of a folded manager, with how many people are hidden under them. */
  expand: (name: string, hidden: number) => string
  collapse: (name: string) => string
}

export const defaultOrgChartLabels: OrgChartLabels = {
  chart: 'Organization chart',
  search: 'Search people',
  noMatch: 'No one found',
  expand: (name: string, hidden: number) =>
    `Show ${hidden} ${hidden === 1 ? 'person' : 'people'} under ${name}`,
  collapse: (name: string) => `Hide the reports of ${name}`,
}

export interface OrgChartPerson {
  id: string
  name: string
  /** Job title, under the name. */
  title?: string
  /** Image URL. Initials show while it loads or when there is none. */
  avatar?: string
  /** People of the same department share a color, `var(--chart-1)` to `var(--chart-5)` in order of appearance. */
  department?: string
  /** Direct reports. */
  children?: OrgChartPerson[]
}

/** A person where the layout put them: `x` is the middle of the card and `y` its top, in canvas pixels. */
export interface PlacedPerson {
  person: OrgChartPerson
  parent: string | null
  depth: number
  x: number
  y: number
  /** Ids of the direct reports on screen, left to right. Empty when folded. */
  reports: string[]
  /** Everyone under the person, on screen or not. */
  total: number
}

export interface OrgChartSize {
  /** Card width and height. */
  width: number
  height: number
  /** Room between cards side by side, and between levels. */
  gap: number
  level: number
}

const NORMAL: OrgChartSize = { width: 208, height: 64, gap: 16, level: 40 }
const COMPACT: OrgChartSize = { width: 160, height: 44, gap: 8, level: 32 }

const count = (p: OrgChartPerson): number =>
  (p.children ?? []).reduce((sum, c) => sum + 1 + count(c), 0)

/**
 * A tidy top-down tree: each subtree is laid out on its own, then set next to its left sibling
 * as close as the widest level of the two allows, and the manager sits centered over their first
 * and last report. Subtrees never overlap, at any depth. Folded people keep their reports hidden.
 */
export function layoutOrgChart(
  root: OrgChartPerson,
  collapsed: ReadonlySet<string> = new Set(),
  size: OrgChartSize = NORMAL,
): PlacedPerson[] {
  type Sub = { person: OrgChartPerson; left: number[]; right: number[]; kids: [Sub, number][] }
  const half = size.width / 2
  // Left and right edges of a subtree at each level below its top, relative to its middle.
  const build = (person: OrgChartPerson): Sub => {
    const subs = (collapsed.has(person.id) ? [] : (person.children ?? [])).map(build)
    const left: number[] = []
    const right: number[] = []
    const xs = subs.map((s, i) => {
      let x = i ? Number.NEGATIVE_INFINITY : 0
      for (let d = 0; i && d < Math.min(right.length, s.left.length); d++)
        x = Math.max(x, (right[d] ?? 0) + size.gap - (s.left[d] ?? 0))
      s.left.forEach((l, d) => {
        left[d] = Math.min(left[d] ?? Number.POSITIVE_INFINITY, x + l)
      })
      s.right.forEach((r, d) => {
        right[d] = Math.max(right[d] ?? Number.NEGATIVE_INFINITY, x + r)
      })
      return x
    })
    const mid = xs.length ? ((xs[0] ?? 0) + (xs.at(-1) ?? 0)) / 2 : 0
    return {
      person,
      left: [-half, ...left.map((l) => l - mid)],
      right: [half, ...right.map((r) => r - mid)],
      kids: subs.map((s, i) => [s, (xs[i] ?? 0) - mid]),
    }
  }
  const out: PlacedPerson[] = []
  const place = (sub: Sub, x: number, depth: number, parent: string | null) => {
    out.push({
      person: sub.person,
      parent,
      depth,
      x,
      y: depth * (size.height + size.level),
      reports: sub.kids.map(([k]) => k.person.id),
      total: count(sub.person),
    })
    for (const [kid, dx] of sub.kids) place(kid, x + dx, depth + 1, sub.person.id)
  }
  place(build(root), 0, 0, null)
  return out
}

const fold = (text: string) => text.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase()

/** The people from the top down to the first one, depth first, that passes `test`. */
function pathTo(
  person: OrgChartPerson,
  test: (p: OrgChartPerson) => boolean,
): OrgChartPerson[] | null {
  if (test(person)) return [person]
  for (const child of person.children ?? []) {
    const path = pathTo(child, test)
    if (path) return [person, ...path]
  }
  return null
}

export interface OrgChartProps extends Omit<React.ComponentProps<'div'>, 'children' | 'onSelect'> {
  /** The person at the top, with everyone under them as `children`. */
  data: OrgChartPerson
  /** Called with a person when their card is clicked, or focused and Space is pressed. */
  onSelect?: (person: OrgChartPerson) => void
  /** Smaller cards with the name only, for large organizations. */
  compact?: boolean
  /** Height of the canvas in pixels. Default 480. */
  height?: number
  /** Words to use instead of the English ones, for the chart and its canvas. */
  labels?: Partial<OrgChartLabels & ZoomPanLabels>
}

/**
 * An organization chart from nested data on a `ZoomPan` canvas: people as cards in a tidy
 * top-down tree, colored by department, with managers that fold to a count of hidden reports.
 * The search box lights the path to the first person it finds and centers on them.
 */
function OrgChart({
  data,
  onSelect,
  compact = false,
  height = 480,
  labels: labelsProp,
  className,
  ...props
}: OrgChartProps) {
  const labels = useLabels('org-chart', defaultOrgChartLabels, labelsProp)
  const [collapsed, setCollapsed] = React.useState<ReadonlySet<string>>(new Set())
  const [query, setQuery] = React.useState('')
  const [match, setMatch] = React.useState<string | null>(null)
  const path = React.useMemo(
    () => new Set(match ? pathTo(data, (p) => p.id === match)?.map((p) => p.id) : []),
    [data, match],
  )
  const departments = React.useMemo(() => {
    const out: string[] = []
    const walk = (p: OrgChartPerson) => {
      if (p.department && !out.includes(p.department)) out.push(p.department)
      p.children?.forEach(walk)
    }
    walk(data)
    return out
  }, [data])

  const search = (value: string) => {
    setQuery(value)
    const q = fold(value.trim())
    const found = q
      ? pathTo(data, (p) => fold(p.name).includes(q) || fold(p.title ?? '').includes(q))
      : null
    setMatch(found?.at(-1)?.id ?? null)
    // Unfolds the managers above the match, so it is on screen.
    if (found) setCollapsed((c) => new Set([...c].filter((id) => !found.some((p) => p.id === id))))
  }

  const toggle = (id: string) =>
    setCollapsed((c) => {
      const next = new Set(c)
      if (!next.delete(id)) next.add(id)
      return next
    })

  return (
    <div
      data-slot="org-chart"
      className={cn('flex w-full min-w-0 flex-col gap-3', className)}
      {...props}
    >
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
        <Input
          type="search"
          data-slot="org-chart-search"
          aria-label={labels.search}
          placeholder={labels.search}
          value={query}
          aria-invalid={query.trim() && !match ? true : undefined}
          onChange={(event) => search(event.currentTarget.value)}
          className="max-w-64"
        />
        <p role="status" className="text-muted-foreground text-sm">
          {query.trim() && !match ? labels.noMatch : ''}
        </p>
      </div>
      <ZoomPan
        data-slot="org-chart-canvas"
        labels={{ canvas: labels.chart, ...labelsProp }}
        style={{ height }}
      >
        <OrgChartLayer
          data={data}
          collapsed={collapsed}
          size={compact ? COMPACT : NORMAL}
          compact={compact}
          departments={departments}
          path={path}
          match={match}
          labels={labels}
          onToggle={toggle}
          onSelect={onSelect}
        />
      </ZoomPan>
      {departments.length > 0 && (
        <ul
          data-slot="org-chart-legend"
          className="flex flex-wrap items-center gap-x-4 gap-y-1 text-muted-foreground text-xs"
        >
          {departments.map((d, i) => (
            <li key={d} className="inline-flex items-center gap-1.5">
              <span
                aria-hidden
                className="size-2.5 rounded-full"
                style={{ background: seriesColor(i) }}
              />
              {d}
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}

interface OrgChartLayerProps {
  data: OrgChartPerson
  collapsed: ReadonlySet<string>
  size: OrgChartSize
  compact: boolean
  departments: string[]
  path: Set<string>
  match: string | null
  labels: OrgChartLabels
  onToggle: (id: string) => void
  onSelect?: (person: OrgChartPerson) => void
}

/** Lives inside the canvas so it can move it: the top person centered first, then whoever is searched or focused. */
function OrgChartLayer({
  data,
  collapsed,
  size,
  compact,
  departments,
  path,
  match,
  labels,
  onToggle,
  onSelect,
}: OrgChartLayerProps) {
  const { viewport, panBy, zoomTo } = useZoomPan()
  const [active, setActive] = React.useState(data.id)
  const [selected, setSelected] = React.useState<string | null>(null)
  const wrapper = React.useRef<HTMLDivElement>(null)
  // Set by a key that moves to another person; the effect after the render moves the focus.
  const wantFocus = React.useRef(false)
  const centered = React.useRef(false)
  const lastMatch = React.useRef<string | null>(null)

  const placed = React.useMemo(() => layoutOrgChart(data, collapsed, size), [data, collapsed, size])
  const byId = new Map(placed.map((p) => [p.person.id, p]))
  // A folded or removed person hands the focus to the top.
  const current = byId.has(active) ? active : data.id

  // The tree box covers every card, so fit and the minimap see it; it lets presses through.
  const { width: W, height: H, level } = size
  const left = Math.min(...placed.map((p) => p.x)) - W / 2 - 16
  const right = Math.max(...placed.map((p) => p.x)) + W / 2 + 16
  const bottom = Math.max(...placed.map((p) => p.y)) + H + 16

  // Runs after every render, acting only on what changed.
  React.useEffect(() => {
    const canvas = wrapper.current?.closest<HTMLElement>('[data-slot=org-chart-canvas]')
    if (!canvas) return
    const { clientWidth: w, clientHeight: h } = canvas
    // Pans so a person is in the middle; with `whenHidden`, only if part of their card is off screen.
    const center = (id: string, whenHidden = false) => {
      const p = byId.get(id)
      if (!p) return
      const sx = viewport.x + p.x * viewport.zoom
      const sy = viewport.y + (p.y + H / 2) * viewport.zoom
      const hw = (W / 2) * viewport.zoom
      const hh = (H / 2) * viewport.zoom
      if (whenHidden && sx - hw >= 0 && sx + hw <= w && sy - hh >= 0 && sy + hh <= h) return
      panBy(w / 2 - sx, h / 2 - sy)
    }
    // Starts on the whole width when it fits at 60% or more, else on the top person, near the top.
    if (!centered.current) {
      centered.current = true
      const fit = w / (right - left)
      const zoom = Math.min(1, Math.max(0.6, fit))
      zoomTo(zoom, { x: 0, y: 0 })
      panBy(w / 2 - (fit >= zoom ? (left + right) / 2 : 0) * zoom, 24)
    }
    if (match !== lastMatch.current) {
      lastMatch.current = match
      if (match) center(match)
    }
    if (wantFocus.current) {
      wantFocus.current = false
      const cards = wrapper.current?.querySelectorAll<HTMLElement>('[data-person-id]') ?? []
      ;[...cards].find((el) => el.dataset.personId === current)?.focus({ preventScroll: true })
      center(current, true)
    }
  })

  const go = (id: string | null | undefined) => {
    if (!id) return
    wantFocus.current = true
    setActive(id)
  }

  const select = (person: OrgChartPerson) => {
    setActive(person.id)
    setSelected(person.id)
    onSelect?.(person)
  }

  const onKey = (p: PlacedPerson) => (event: React.KeyboardEvent<HTMLDivElement>) => {
    if (event.target !== event.currentTarget || event.altKey || event.ctrlKey || event.metaKey)
      return
    const siblings = p.parent ? (byId.get(p.parent)?.reports ?? []) : [p.person.id]
    const at = siblings.indexOf(p.person.id)
    if (event.key === 'ArrowUp') go(p.parent)
    else if (event.key === 'ArrowDown') go(p.reports[0])
    else if (event.key === 'ArrowLeft') go(siblings[at - 1])
    else if (event.key === 'ArrowRight') go(siblings[at + 1])
    else if (event.key === 'Home') go(data.id)
    else if (event.key === 'Enter' && p.total) onToggle(p.person.id)
    else if (event.key === ' ') select(p.person)
    else return
    // Also keeps the canvas from panning on the same arrow key.
    event.preventDefault()
  }

  return (
    <div
      ref={wrapper}
      role="tree"
      aria-label={labels.chart}
      className="pointer-events-none absolute"
      style={{ left, top: -16, width: right - left, height: bottom + 16 }}
    >
      <div className="absolute" style={{ left: -left, top: 16 }}>
        <svg
          aria-hidden="true"
          data-slot="org-chart-lines"
          className="absolute top-0 left-0 size-px overflow-visible"
        >
          {placed.map((p) => {
            const from = p.parent ? byId.get(p.parent) : undefined
            if (!from) return null
            const lit = path.has(p.person.id)
            return (
              <path
                key={p.person.id}
                d={`M ${from.x},${from.y + H} V ${from.y + H + level / 2} H ${p.x} V ${p.y}`}
                fill="none"
                strokeWidth={lit ? 2 : 1.25}
                data-lit={lit ? '' : undefined}
                className={lit ? 'stroke-primary' : 'stroke-muted-foreground/40'}
              />
            )
          })}
        </svg>
        {placed.map((p) => {
          const { person, depth } = p
          const siblings = p.parent ? (byId.get(p.parent)?.reports ?? []) : [person.id]
          const folded = collapsed.has(person.id)
          const department = person.department ? departments.indexOf(person.department) : -1
          return (
            <React.Fragment key={person.id}>
              <div
                data-person-id={person.id}
                data-slot="org-chart-person"
                data-selected={selected === person.id ? '' : undefined}
                data-path={path.has(person.id) ? '' : undefined}
                data-match={match === person.id ? '' : undefined}
                role="treeitem"
                aria-label={[person.name, person.title, person.department]
                  .filter(Boolean)
                  .join(', ')}
                aria-level={depth + 1}
                aria-setsize={siblings.length}
                aria-posinset={siblings.indexOf(person.id) + 1}
                aria-selected={selected === person.id}
                aria-expanded={p.total ? !folded : undefined}
                aria-keyshortcuts="Enter Space Home"
                tabIndex={current === person.id ? 0 : -1}
                title={person.name}
                className={cn(
                  'pointer-events-auto absolute flex cursor-pointer select-none items-center gap-2.5 overflow-hidden rounded-lg border border-l-4 bg-card px-2.5 text-card-foreground shadow-xs outline-none transition-shadow',
                  'hover:shadow-md focus-visible:ring-[3px] focus-visible:ring-ring/50',
                  'data-[path]:border-y-primary data-[path]:border-r-primary data-[selected]:bg-accent data-[match]:ring-[3px] data-[match]:ring-primary/40',
                )}
                style={{
                  left: p.x - W / 2,
                  top: p.y,
                  width: W,
                  height: H,
                  borderLeftColor: department < 0 ? undefined : seriesColor(department),
                }}
                onFocus={(event) => {
                  if (event.target === event.currentTarget) setActive(person.id)
                }}
                onClick={() => select(person)}
                onKeyDown={onKey(p)}
              >
                <Avatar className={compact ? 'size-6' : 'size-10'}>
                  {person.avatar ? <AvatarImage src={person.avatar} alt="" /> : null}
                  <AvatarFallback aria-hidden className={compact ? 'text-[10px]' : 'text-xs'}>
                    {person.name
                      .split(/\s+/)
                      .slice(0, 2)
                      .map((part) => part[0])
                      .join('')}
                  </AvatarFallback>
                </Avatar>
                <div className="grid min-w-0 leading-tight">
                  <span className="truncate font-medium text-sm">{person.name}</span>
                  {!compact && person.title ? (
                    <span className="truncate text-muted-foreground text-xs">{person.title}</span>
                  ) : null}
                </div>
              </div>
              {p.total ? (
                <button
                  type="button"
                  tabIndex={-1}
                  data-slot="org-chart-toggle"
                  aria-label={
                    folded ? labels.expand(person.name, p.total) : labels.collapse(person.name)
                  }
                  aria-expanded={!folded}
                  className="pointer-events-auto absolute flex h-5 min-w-5 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border bg-background px-1 font-medium text-[10px] text-muted-foreground tabular-nums after:absolute after:-inset-1 hover:text-foreground pointer-coarse:after:-inset-3"
                  style={{ left: p.x, top: p.y + H }}
                  onClick={() => onToggle(person.id)}
                >
                  {folded ? p.total : <MinusIcon aria-hidden="true" className="size-3" />}
                </button>
              ) : null}
            </React.Fragment>
          )
        })}
      </div>
    </div>
  )
}

export { OrgChart }
