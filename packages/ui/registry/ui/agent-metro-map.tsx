'use client'

import * as React from 'react'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'
import { useReducedMotion } from '@/hooks/use-reduced-motion'
import { useLabels } from '@/lib/labels'
import { cn } from '@/lib/utils'

export type MetroStepStatus = 'pending' | 'running' | 'done' | 'error'

export interface MetroStep {
  id: string
  label: string
  status: MetroStepStatus
  /** The id of the step on another agent's line that picks up this work. */
  handoffTo?: string
}

export interface MetroAgent {
  id: string
  name: string
  steps: MetroStep[]
}

export interface AgentMetroMapLabels {
  /** Names the map. */
  map: string
  /** Read out with each step. */
  status: Record<MetroStepStatus, string>
  /** Read out with a step that hands work to another agent. */
  handoff: (agent: string) => string
}

export const defaultAgentMetroMapLabels: AgentMetroMapLabels = {
  map: 'Agent map',
  status: { pending: 'To do', running: 'In progress', done: 'Done', error: 'Failed' },
  handoff: (agent) => `hands off to ${agent}`,
}

const COL = 112
const ROW = 72
const PAD_X = 56
const PAD_Y = 28
const TRAIN = 5

interface Station {
  step: MetroStep
  agent: number
  index: number
  col: number
  x: number
  y: number
  lines: Set<number>
}

interface Line {
  /** Station ids in the order the line visits them. */
  route: string[]
  /** The SVG path through them, `M x y L x y …`. */
  path: string
  /** How far along the path each station of the route is. */
  stops: number[]
}

/**
 * Lays the agents out as lines: one row each, a column per step, pushed right until every line
 * runs left to right. A handoff to a line's first step starts that line at the giver's station;
 * any other handoff runs the giver's line on through the receiver's station. Rows change with a
 * 45° bend halfway between two stations.
 *
 * shortcut: no crossing reduction, no offsetting of lines that share a run (one is drawn over the
 * other), and bends steeper than 45° when a line jumps more rows than columns; a handoff loop
 * leaves columns where the loop stops. Upgrade to a proper layered layout if maps get busy.
 */
export function layoutMetro(agents: MetroAgent[]) {
  const stations = new Map<string, Station>()
  agents.forEach((agent, row) => {
    agent.steps.forEach((step, index) => {
      stations.set(step.id, { step, agent: row, index, col: index, x: 0, y: 0, lines: new Set() })
    })
  })
  const at = (id: string) => stations.get(id) as Station
  const routes = agents.map((agent) => agent.steps.map((s) => s.id))

  agents.forEach((agent, row) => {
    for (const step of agent.steps) {
      const to = step.handoffTo ? stations.get(step.handoffTo) : undefined
      if (!to || to.agent === row) continue
      const receiver = routes[to.agent] as string[]
      if (to.index === 0 && receiver[0] === to.step.id) receiver.unshift(step.id)
      else {
        const giver = routes[row] as string[]
        giver.splice(giver.indexOf(step.id) + 1, 0, to.step.id)
      }
    }
  })

  // Longest path: each station sits right of the one before it on every line through it.
  for (let pass = 0; pass <= stations.size; pass++) {
    let moved = false
    for (const route of routes) {
      for (let k = 1; k < route.length; k++) {
        const a = at(route[k - 1] as string)
        const b = at(route[k] as string)
        if (b.col <= a.col) {
          b.col = a.col + 1
          moved = true
        }
      }
    }
    if (!moved) break
  }

  let cols = 0
  for (const s of stations.values()) {
    s.x = PAD_X + s.col * COL
    s.y = PAD_Y + s.agent * ROW
    cols = Math.max(cols, s.col)
  }

  const lines: Line[] = routes.map((route, row) => {
    const verts: [number, number][] = []
    const stops: number[] = []
    let length = 0
    const to = (x: number, y: number) => {
      const [px, py] = verts[verts.length - 1] ?? [x, y]
      length += Math.hypot(x - px, y - py)
      verts.push([x, y])
    }
    let prev: Station | undefined
    for (const id of route) {
      const s = at(id)
      s.lines.add(row)
      if (prev && s.y !== prev.y) {
        const run = Math.min(Math.abs(s.y - prev.y), s.x - prev.x)
        const mid = (prev.x + s.x) / 2
        to(mid - run / 2, prev.y)
        to(mid + run / 2, s.y)
      }
      to(s.x, s.y)
      stops.push(length)
      prev = s
    }
    return { route, path: `M${verts.map(([x, y]) => `${x} ${y}`).join(' L')}`, stops }
  })

  return {
    stations,
    lines,
    width: PAD_X * 2 + cols * COL,
    height: PAD_Y + Math.max(agents.length - 1, 0) * ROW + 44,
  }
}

const color = (row: number) => `var(--chart-${(row % 5) + 1})`

export interface AgentMetroMapProps extends Omit<React.ComponentProps<'section'>, 'children'> {
  agents: MetroAgent[]
  /** Called when a station is clicked or pressed. */
  onStationSelect?: (step: MetroStep, agent: MetroAgent) => void
  labels?: Partial<AgentMetroMapLabels>
}

/**
 * Several agents working together, drawn as a transit map: each agent is a colored line and each
 * step a station on it. Where one agent hands work to another their lines meet at an interchange,
 * and a small train rides each line to the station it is working on. It scrolls sideways when the
 * run is wider than the screen.
 */
function AgentMetroMap({
  agents,
  onStationSelect,
  labels: labelsProp,
  className,
  ...props
}: AgentMetroMapProps) {
  const labels = useLabels('agent-metro-map', defaultAgentMetroMapLabels, labelsProp)
  const reduced = useReducedMotion()
  const { stations, lines, width, height } = layoutMetro(agents)
  const nameOf = (id?: string) => {
    const s = id ? stations.get(id) : undefined
    return s ? agents[s.agent]?.name : undefined
  }
  const stepText = (step: MetroStep) => {
    const to = nameOf(step.handoffTo)
    return `${step.label}, ${labels.status[step.status]}${to ? `, ${labels.handoff(to)}` : ''}`
  }

  return (
    <section
      data-slot="agent-metro-map"
      aria-label={labels.map}
      className={cn('flex flex-col gap-2 text-sm', className)}
      {...props}
    >
      <ul
        aria-hidden="true"
        className="flex flex-wrap gap-x-4 gap-y-1 text-muted-foreground text-xs"
      >
        {agents.map((agent, row) => (
          <li key={agent.id} className="flex items-center gap-1.5">
            <span className="h-1 w-4 rounded-full" style={{ backgroundColor: color(row) }} />
            {agent.name}
          </li>
        ))}
      </ul>

      {/* What the map shows, in order, for screen readers. */}
      <ol className="sr-only">
        {agents.map((agent) => (
          <li key={agent.id}>
            {agent.name}
            <ol>
              {agent.steps.map((step) => (
                <li key={step.id}>{stepText(step)}</li>
              ))}
            </ol>
          </li>
        ))}
      </ol>

      <div className="overflow-x-auto overscroll-x-contain">
        <div className="relative" style={{ width, height }}>
          <svg
            aria-hidden="true"
            width={width}
            height={height}
            viewBox={`0 0 ${width} ${height}`}
            className="absolute inset-0"
          >
            {lines.map((line, row) =>
              line.route.length > 1 ? (
                <path
                  // biome-ignore lint/suspicious/noArrayIndexKey: a line is its agent's row
                  key={row}
                  d={line.path}
                  fill="none"
                  stroke={color(row)}
                  strokeWidth={6}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              ) : null,
            )}
          </svg>

          {lines.map((line, row) => {
            const agent = agents[row]
            if (!agent || line.route.length < 2) return null
            const current =
              agent.steps.find((s) => s.status === 'running') ??
              [...agent.steps].reverse().find((s) => s.status === 'done' || s.status === 'error')
            const stop = current ? line.stops[line.route.indexOf(current.id)] : undefined
            return stop === undefined ? null : (
              <Train
                key={agent.id}
                path={line.path}
                at={stop}
                color={color(row)}
                reduced={reduced}
              />
            )
          })}

          {agents.map((agent, row) =>
            agent.steps.map((step) => {
              const s = stations.get(step.id) as Station
              const interchange = s.lines.size > 1
              return (
                <React.Fragment key={step.id}>
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <button
                        type="button"
                        data-slot="agent-metro-map-station"
                        data-status={step.status}
                        aria-label={`${agent.name}: ${stepText(step)}`}
                        onClick={() => onStationSelect?.(step, agent)}
                        className={cn(
                          'absolute -translate-x-1/2 -translate-y-1/2 rounded-full border-[3px] outline-none transition-transform hover:scale-125 focus-visible:ring-[3px] focus-visible:ring-ring/50 motion-reduce:transition-none',
                          'pointer-coarse:after:absolute pointer-coarse:after:inset-x-[min(0px,calc((100%_-_44px)/2))] pointer-coarse:after:inset-y-[min(0px,calc((100%_-_44px)/2))]',
                          interchange ? 'size-5' : 'size-3.5',
                        )}
                        style={{
                          left: s.x,
                          top: s.y,
                          borderColor: interchange
                            ? 'var(--foreground)'
                            : step.status === 'error'
                              ? 'var(--destructive)'
                              : color(row),
                          backgroundColor:
                            step.status === 'done'
                              ? color(row)
                              : step.status === 'error'
                                ? 'var(--destructive)'
                                : 'var(--background)',
                        }}
                      >
                        {step.status === 'running' && (
                          <span
                            aria-hidden="true"
                            className="absolute -inset-1 animate-ping rounded-full border-2 motion-reduce:hidden"
                            style={{ borderColor: color(row) }}
                          />
                        )}
                      </button>
                    </TooltipTrigger>
                    <TooltipContent>
                      <p className="font-medium">{step.label}</p>
                      <p className="opacity-70">
                        {agent.name} · {labels.status[step.status]}
                      </p>
                    </TooltipContent>
                  </Tooltip>
                  <span
                    aria-hidden="true"
                    className={cn(
                      'absolute w-24 -translate-x-1/2 truncate text-center text-[11px]',
                      step.status === 'pending' ? 'text-muted-foreground' : 'text-foreground',
                      step.status === 'error' && 'text-destructive',
                    )}
                    style={{ left: s.x, top: s.y + 14 }}
                  >
                    {step.label}
                  </span>
                </React.Fragment>
              )
            }),
          )}
        </div>
      </div>
    </section>
  )
}

/** Rides the line from where it last stood to `at`, a distance along `path`. */
function Train({
  path,
  at,
  color,
  reduced,
}: {
  path: string
  at: number
  color: string
  reduced: boolean
}) {
  const ref = React.useRef<HTMLSpanElement>(null)
  const from = React.useRef(0)
  const verts = parsePath(path)
  const place = (d: number) => {
    const [x, y] = pointAt(verts, d)
    return `translate(${x - TRAIN}px, ${y - TRAIN}px)`
  }

  React.useEffect(() => {
    const start = from.current
    from.current = at
    const el = ref.current
    if (reduced || !el?.animate || at <= start) return
    const points = parsePath(path)
    const frames = [start, ...points.map((p) => p.d).filter((d) => d > start && d < at), at].map(
      (d) => {
        const [x, y] = pointAt(points, d)
        return {
          transform: `translate(${x - TRAIN}px, ${y - TRAIN}px)`,
          offset: (d - start) / (at - start),
        }
      },
    )
    const ride = el.animate(frames, {
      duration: Math.min(1600, 400 + (at - start) * 3),
      easing: 'ease-in-out',
    })
    return () => ride.cancel()
  }, [path, at, reduced])

  return (
    <span
      ref={ref}
      aria-hidden="true"
      data-slot="agent-metro-map-train"
      className="pointer-events-none absolute top-0 left-0 rounded-full border-2 border-background shadow-sm"
      style={{
        width: TRAIN * 2,
        height: TRAIN * 2,
        backgroundColor: color,
        transform: place(at),
      }}
    />
  )
}

interface Vert {
  x: number
  y: number
  /** Distance from the start of the path. */
  d: number
}

function parsePath(path: string): Vert[] {
  let d = 0
  let prev: Vert | undefined
  return path
    .slice(1)
    .split('L')
    .map((pair) => {
      const [x = 0, y = 0] = pair.trim().split(' ').map(Number)
      d += prev ? Math.hypot(x - prev.x, y - prev.y) : 0
      prev = { x, y, d }
      return prev
    })
}

function pointAt(verts: Vert[], d: number): [number, number] {
  const k = verts.findIndex((v) => v.d >= d)
  const b = verts[k] ?? verts[verts.length - 1]
  const a = verts[k - 1]
  if (!b) return [0, 0]
  if (!a || b.d === a.d) return [b.x, b.y]
  const t = (d - a.d) / (b.d - a.d)
  return [a.x + (b.x - a.x) * t, a.y + (b.y - a.y) * t]
}

export { AgentMetroMap }
