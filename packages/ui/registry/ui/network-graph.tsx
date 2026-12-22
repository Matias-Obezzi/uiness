'use client'

import * as React from 'react'
import { ChartEmpty, seriesColor } from '@/components/ui/chart'
import {
  type Point,
  type Rect,
  useZoomPan,
  ZoomPan,
  type ZoomPanLabels,
} from '@/components/ui/zoom-pan'
import { useReducedMotion } from '@/hooks/use-reduced-motion'
import { useLabels, useLocale } from '@/lib/labels'
import { cn } from '@/lib/utils'

export interface NetworkGraphLabels {
  /** Name of the canvas, from the number of nodes and links. */
  summary: (nodes: number, links: number) => string
  /** What a node reads out. The value comes formatted, or undefined when the node has none. */
  node: (name: string, value: string | undefined, neighbors: string[]) => string
}

export const defaultNetworkGraphLabels: NetworkGraphLabels = {
  summary: (nodes, links) =>
    `Network of ${nodes} ${nodes === 1 ? 'node' : 'nodes'} and ${links} ${links === 1 ? 'link' : 'links'}`,
  node: (name, value, neighbors) =>
    `${name}${value === undefined ? '' : `: ${value}`}, ${neighbors.length ? `linked to ${neighbors.join(', ')}` : 'no links'}`,
}

export interface NetworkGraphNode {
  /** Stable identity of the node. */
  id: string
  /** Name under the node. Defaults to the id. */
  label?: string
  /** Size of the node: its area grows with the value. */
  value?: number
  /** Nodes of the same group share a color, `var(--chart-1)` to `var(--chart-5)` in order of appearance. */
  group?: string
}

export interface NetworkGraphLink {
  /** Id of one end. */
  source: string
  /** Id of the other end. */
  target: string
}

export interface NetworkGraphProps extends Omit<React.ComponentProps<'div'>, 'children'> {
  nodes: NetworkGraphNode[]
  /** Links between nodes, by id. Links to unknown nodes or to themselves are dropped. */
  links: NetworkGraphLink[]
  /** Height of the canvas in pixels. Default 360. */
  height?: number
  /** Extra Intl.NumberFormat options for values, for currency or units. */
  format?: Intl.NumberFormatOptions
  /** Locale of the formats. Defaults to the browser's. */
  locale?: string
  /** Shown in place of the graph when there is no node. Default "No data". */
  empty?: React.ReactNode
  /** Words to use instead of the English ones, for the graph and its canvas. */
  labels?: Partial<NetworkGraphLabels & ZoomPanLabels>
}

const TICKS = 300
const REPEL = 350
const LINK = 30
const SPRING = 0.1
const GRAVITY = 0.06
const DECAY = 0.6
const DURATION = 900
const STEP = 10

/** Radius of each node: from 6 to 18 pixels, its area in proportion to its value. */
export function nodeRadii(nodes: { value?: number }[]) {
  const values = nodes.map((n) => (Number.isFinite(n.value) ? Math.max(0, n.value ?? 0) : 1))
  const max = Math.max(...values, 0)
  return nodes.map((n, i) =>
    n.value === undefined || !max ? 10 : 6 + 12 * Math.sqrt((values[i] ?? 0) / max),
  )
}

/** Where the simulation starts: a sunflower spiral, even and the same on every run. */
function seed(count: number): Point[] {
  return Array.from({ length: count }, (_, i) => {
    const r = 12 * Math.sqrt(i + 0.5)
    const a = i * Math.PI * (3 - Math.sqrt(5))
    return { x: r * Math.cos(a), y: r * Math.sin(a) }
  })
}

/**
 * A small force simulation run for a fixed number of ticks, cooling as it goes: every pair of
 * nodes pushes apart, links pull their ends toward a rest length past both radii, and a weak pull
 * keeps the whole near the origin. Returns the start and the settled position of each node.
 */
// shortcut: repulsion compares every pair, fine for a few hundred nodes; use a quadtree past that
export function forceLayout(
  radii: number[],
  edges: [number, number][],
  ticks = TICKS,
): { start: Point[]; end: Point[] } {
  const start = seed(radii.length)
  const pos = start.map((p) => ({ ...p }))
  const vel = pos.map(() => ({ x: 0, y: 0 }))
  for (let k = 0; k < ticks; k++) {
    const alpha = 1 - k / ticks
    for (let i = 0; i < pos.length; i++) {
      for (let j = i + 1; j < pos.length; j++) {
        const a = pos[i] as Point
        const b = pos[j] as Point
        const dx = b.x - a.x
        const dy = b.y - a.y
        const f = (REPEL * alpha) / Math.max(dx * dx + dy * dy, 1)
        const vi = vel[i] as Point
        const vj = vel[j] as Point
        vi.x -= dx * f
        vi.y -= dy * f
        vj.x += dx * f
        vj.y += dy * f
      }
    }
    for (const [s, t] of edges) {
      const a = pos[s] as Point
      const b = pos[t] as Point
      const dx = b.x - a.x
      const dy = b.y - a.y
      const d = Math.hypot(dx, dy) || 1
      const f = ((d - LINK - (radii[s] ?? 0) - (radii[t] ?? 0)) / d) * SPRING * alpha
      const vs = vel[s] as Point
      const vt = vel[t] as Point
      vs.x += dx * f
      vs.y += dy * f
      vt.x -= dx * f
      vt.y -= dy * f
    }
    for (let i = 0; i < pos.length; i++) {
      const p = pos[i] as Point
      const v = vel[i] as Point
      v.x = (v.x - p.x * GRAVITY * alpha) * DECAY
      v.y = (v.y - p.y * GRAVITY * alpha) * DECAY
      p.x += v.x
      p.y += v.y
    }
  }
  return { start, end: pos }
}

/** The box around every node and its name, in canvas pixels. */
function boundsOf(points: Point[], radii: number[]): Rect {
  const pad = (i: number) => (radii[i] ?? 0) + 4
  const x0 = Math.min(...points.map((p, i) => p.x - pad(i) - 40))
  const x1 = Math.max(...points.map((p, i) => p.x + pad(i) + 40))
  const y0 = Math.min(...points.map((p, i) => p.y - pad(i)))
  const y1 = Math.max(...points.map((p, i) => p.y + pad(i) + 16))
  return { x: x0, y: y0, width: x1 - x0, height: y1 - y0 }
}

/**
 * A force-directed graph of nodes and links on a `ZoomPan` canvas. The layout comes from a small
 * simulation, played as the nodes spreading out and settling, or drawn settled with reduced
 * motion. Node size follows value and color follows group. Drag a node, or focus it and use the
 * arrow keys, to move it; hovering or focusing one highlights it and its neighbors.
 */
function NetworkGraph({
  nodes,
  links,
  height = 360,
  format,
  locale: localeProp,
  empty,
  labels: labelsProp,
  className,
  'aria-label': ariaLabel,
  ...props
}: NetworkGraphProps) {
  const labels = useLabels('network-graph', defaultNetworkGraphLabels, labelsProp)
  const locale = useLocale(localeProp)
  const numberFormat = React.useMemo(
    () => new Intl.NumberFormat(locale, { maximumFractionDigits: 2, ...format }),
    [locale, format],
  )
  const groups = [...new Set(nodes.flatMap((n) => (n.group === undefined ? [] : [n.group])))]

  if (nodes.length === 0) {
    return (
      <ChartEmpty height={height} className={className} {...props}>
        {empty}
      </ChartEmpty>
    )
  }

  return (
    <div
      data-slot="network-graph"
      className={cn('relative flex w-full min-w-0 flex-col gap-3', className)}
      {...props}
    >
      <NetworkCanvas
        nodes={nodes}
        links={links}
        height={height}
        groups={groups}
        numberFormat={numberFormat}
        labels={labels}
        canvasLabels={labelsProp}
        ariaLabel={ariaLabel}
      />
      {groups.length > 0 && (
        <ul
          data-slot="network-graph-legend"
          className="flex flex-wrap items-center gap-x-4 gap-y-1 text-muted-foreground text-xs"
        >
          {groups.map((g, i) => (
            <li key={g} className="inline-flex items-center gap-1.5">
              <span
                aria-hidden
                className="size-2.5 rounded-full"
                style={{ background: seriesColor(i) }}
              />
              {g}
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}

interface NetworkCanvasProps extends Pick<NetworkGraphProps, 'nodes' | 'links'> {
  height: number
  groups: string[]
  numberFormat: Intl.NumberFormat
  labels: NetworkGraphLabels
  canvasLabels: Partial<ZoomPanLabels> | undefined
  ariaLabel: string | undefined
}

function NetworkCanvas({
  nodes,
  links,
  height,
  groups,
  numberFormat,
  labels,
  canvasLabels,
  ariaLabel,
}: NetworkCanvasProps) {
  const [active, setActive] = React.useState<string | null>(null)
  const graph = React.useMemo(() => {
    const at = new Map(nodes.map((n, i) => [n.id, i]))
    const edges = links.flatMap((l): [number, number][] => {
      const s = at.get(l.source)
      const t = at.get(l.target)
      return s === undefined || t === undefined || s === t ? [] : [[s, t]]
    })
    const radii = nodeRadii(nodes)
    const neighbors = nodes.map(() => new Set<number>())
    for (const [s, t] of edges) {
      neighbors[s]?.add(t)
      neighbors[t]?.add(s)
    }
    return { edges, radii, neighbors, layout: forceLayout(radii, edges) }
  }, [nodes, links])
  const activeIndex = nodes.findIndex((n) => n.id === active)
  const readout = nodes[activeIndex]

  return (
    <>
      <ZoomPan
        labels={{
          canvas: ariaLabel ?? labels.summary(nodes.length, graph.edges.length),
          ...canvasLabels,
        }}
        style={{ height }}
        onPointerLeave={() => setActive(null)}
      >
        <NetworkLayer
          nodes={nodes}
          graph={graph}
          groups={groups}
          active={activeIndex}
          onActive={setActive}
          numberFormat={numberFormat}
          labels={labels}
        />
      </ZoomPan>
      {readout && (
        <div
          aria-hidden
          data-slot="network-graph-readout"
          className="pointer-events-none absolute top-2 left-2 rounded-md border bg-background/90 px-2 py-1 text-xs shadow-sm"
        >
          <span className="font-medium">{readout.label ?? readout.id}</span>
          {readout.value !== undefined && (
            <span className="ml-2 text-muted-foreground tabular-nums">
              {numberFormat.format(readout.value)}
            </span>
          )}
        </div>
      )}
    </>
  )
}

interface NetworkLayerProps {
  nodes: NetworkGraphNode[]
  graph: {
    edges: [number, number][]
    radii: number[]
    neighbors: Set<number>[]
    layout: { start: Point[]; end: Point[] }
  }
  groups: string[]
  active: number
  onActive: (id: string | null) => void
  numberFormat: Intl.NumberFormat
  labels: NetworkGraphLabels
}

/** Lives inside the canvas so it can fit the view and turn pointer positions into canvas pixels. */
function NetworkLayer({
  nodes,
  graph,
  groups,
  active,
  onActive,
  numberFormat,
  labels,
}: NetworkLayerProps) {
  const { fitBounds, toWorld } = useZoomPan()
  const reduced = useReducedMotion()
  // How far the nodes have spread, tied to the layout it belongs to so a new graph starts at 0.
  const [spread, setSpread] = React.useState<{ layout: unknown; t: number }>({ layout: null, t: 0 })
  // Where the user put nodes by dragging or with the keys, by id; it wins over the layout.
  const [moved, setMoved] = React.useState<Record<string, Point>>({})
  const drag = React.useRef<{ id: string; dx: number; dy: number } | null>(null)
  const fitted = React.useRef<unknown>(null)
  const { layout, radii, edges, neighbors } = graph

  // A small graph is framed as if it were at least 400 by 300, so it does not zoom in past 100%.
  const settled = React.useMemo(() => {
    const b = boundsOf(layout.end, radii)
    const width = Math.max(400, b.width)
    const height = Math.max(300, b.height)
    return { x: b.x - (width - b.width) / 2, y: b.y - (height - b.height) / 2, width, height }
  }, [layout, radii])
  // The view frames the settled layout once per new graph, before the nodes spread into it.
  React.useEffect(() => {
    if (fitted.current === layout) return
    fitted.current = layout
    fitBounds(settled)
  }, [layout, settled, fitBounds])

  React.useEffect(() => {
    if (reduced) return
    let frame = 0
    let begin = -1
    const step = (now: number) => {
      if (begin < 0) begin = now
      const t = Math.min(1, (now - begin) / DURATION)
      setSpread({ layout, t })
      if (t < 1) frame = requestAnimationFrame(step)
    }
    frame = requestAnimationFrame(step)
    return () => cancelAnimationFrame(frame)
  }, [layout, reduced])

  const t = reduced ? 1 : spread.layout === layout ? spread.t : 0
  const e = 1 - (1 - t) ** 3
  const points = nodes.map((n, i) => {
    const own = moved[n.id]
    if (own) return own
    const a = layout.start[i] ?? { x: 0, y: 0 }
    const b = layout.end[i] ?? a
    return { x: a.x + (b.x - a.x) * e, y: a.y + (b.y - a.y) * e }
  })
  const box = boundsOf(points, radii)
  const lit = (i: number) => active < 0 || i === active || !!neighbors[active]?.has(i)
  const name = (i: number) => nodes[i]?.label ?? nodes[i]?.id ?? ''
  const moveBy = (id: string, from: Point, dx: number, dy: number) =>
    setMoved((m) => ({ ...m, [id]: { x: from.x + dx, y: from.y + dy } }))

  return (
    <div
      className="pointer-events-none absolute"
      style={{ left: box.x, top: box.y, width: box.width, height: box.height }}
    >
      {/* biome-ignore lint/a11y/noSvgWithoutTitle: the canvas around it carries the name; each node inside has its own */}
      <svg
        viewBox={`${box.x} ${box.y} ${box.width} ${box.height}`}
        width={box.width}
        height={box.height}
        className="overflow-visible"
      >
        {edges.map(([s, t], i) => {
          const a = points[s] as Point
          const b = points[t] as Point
          const on = active >= 0 && (s === active || t === active)
          return (
            <line
              // biome-ignore lint/suspicious/noArrayIndexKey: links are positional, the same pair may repeat
              key={i}
              data-slot="network-graph-link"
              x1={a.x}
              y1={a.y}
              x2={b.x}
              y2={b.y}
              strokeWidth={on ? 2 : 1.25}
              className={cn(
                'transition-[stroke-opacity] duration-(--duration-fast,150ms)',
                on ? 'stroke-foreground/70' : 'stroke-muted-foreground/40',
              )}
              strokeOpacity={active >= 0 && !on ? 0.25 : 1}
            />
          )
        })}
        {nodes.map((n, i) => {
          const p = points[i] as Point
          const r = radii[i] ?? 10
          const group = n.group === undefined ? 0 : groups.indexOf(n.group)
          return (
            // biome-ignore lint/a11y/noInteractiveElementToNoninteractiveRole: an image with a text alternative, focusable so the keyboard can read it, light its neighbors and move it
            <g
              key={n.id}
              tabIndex={0}
              role="img"
              aria-label={labels.node(
                name(i),
                n.value === undefined ? undefined : numberFormat.format(n.value),
                [...(neighbors[i] ?? [])].map(name),
              )}
              aria-keyshortcuts="ArrowUp ArrowDown ArrowLeft ArrowRight"
              data-slot="network-graph-node"
              opacity={lit(i) ? 1 : 0.3}
              className="pointer-events-auto cursor-grab outline-none transition-opacity duration-(--duration-fast,150ms) active:cursor-grabbing [&:focus-visible>circle]:stroke-ring [&:focus-visible>circle]:[stroke-width:3]"
              onPointerEnter={() => onActive(n.id)}
              onPointerLeave={() => !drag.current && onActive(null)}
              onFocus={() => onActive(n.id)}
              onBlur={() => onActive(null)}
              onPointerDown={(event) => {
                if (event.button !== 0) return
                event.currentTarget.setPointerCapture?.(event.pointerId)
                const w = toWorld(event.clientX, event.clientY)
                drag.current = { id: n.id, dx: p.x - w.x, dy: p.y - w.y }
                onActive(n.id)
              }}
              onPointerMove={(event) => {
                const d = drag.current
                if (d?.id !== n.id) return
                const w = toWorld(event.clientX, event.clientY)
                moveBy(n.id, w, d.dx, d.dy)
              }}
              onPointerUp={() => {
                drag.current = null
              }}
              onKeyDown={(event) => {
                const moves: Record<string, [number, number]> = {
                  ArrowLeft: [-STEP, 0],
                  ArrowRight: [STEP, 0],
                  ArrowUp: [0, -STEP],
                  ArrowDown: [0, STEP],
                }
                const by = moves[event.key]
                if (!by) return
                // Keeps the canvas from panning on the same key.
                event.preventDefault()
                moveBy(n.id, p, ...by)
              }}
            >
              <circle
                cx={p.x}
                cy={p.y}
                r={r}
                fill={seriesColor(Math.max(0, group))}
                stroke="var(--background)"
                strokeWidth={2}
              />
              <text
                x={p.x}
                y={p.y + r + 11}
                textAnchor="middle"
                fontSize={11}
                stroke="var(--background)"
                strokeWidth={3}
                paintOrder="stroke"
                className="pointer-events-none select-none fill-foreground"
              >
                {name(i)}
              </text>
            </g>
          )
        })}
      </svg>
    </div>
  )
}

export { NetworkGraph }
