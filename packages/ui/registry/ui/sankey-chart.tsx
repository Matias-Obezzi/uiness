'use client'

import * as React from 'react'
import { Sankey, type SankeyLinkProps, type SankeyNodeProps } from 'recharts'
import {
  type ChartConfig,
  ChartContainer,
  ChartEmpty,
  ChartTooltipContent,
  seriesColor,
} from '@/components/ui/chart'
import { useLabels, useLocale } from '@/lib/labels'
import { cn } from '@/lib/utils'

export interface SankeyChartNode {
  /** Stable identity of the node. Becomes `--color-<key>`, so keep it to letters, digits, `-` and `_`. */
  key: string
  /** Name next to the node. Defaults to the key. */
  label?: string
  /** Any CSS color. Defaults to `var(--chart-1)` to `var(--chart-5)`, in order. */
  color?: string
}

export interface SankeyChartLink {
  /** Key of the node the flow leaves. */
  source: string
  /** Key of the node the flow reaches. */
  target: string
  /** Size of the flow. */
  value: number
}

export interface SankeyChartLabels {
  /** Name of the chart, from the names of its nodes. */
  summary: (nodes: string[]) => string
  /** What a flow reads out when focused. The value comes formatted. */
  link: (source: string, target: string, value: string) => string
}

export const defaultSankeyChartLabels: SankeyChartLabels = {
  summary: (nodes) => `Sankey chart of the flows between ${nodes.join(', ')}`,
  link: (source, target, value) => `${source} to ${target}: ${value}`,
}

export interface SankeyChartProps extends Omit<React.ComponentProps<'div'>, 'children'> {
  /** The nodes. A node no flow touches is left out. */
  nodes: SankeyChartNode[]
  /** The flows between nodes, by key. Flows must not loop back to a node they came from. */
  links: SankeyChartLink[]
  /** Height of the chart in pixels. Default 280. */
  height?: number
  /** Extra Intl.NumberFormat options for values, for currency or units. */
  format?: Intl.NumberFormatOptions
  /** Locale of the formats. Defaults to the browser's. */
  locale?: string
  /** Shown in place of the chart when there is no flow. Default "No data". */
  empty?: React.ReactNode
  /** Words to use instead of the English ones. A `LabelsProvider` sets them for the whole app. */
  labels?: Partial<SankeyChartLabels>
}

type Flow = { source: number; target: number; value: number }
type Active = {
  type: 'node' | 'link'
  index: number
  x: number
  y: number
  name: string
  value: string
  color: string
}

/**
 * Flows and nodes on every path through a node or a flow: everything upstream of where it
 * starts and everything downstream of where it ends.
 */
function pathThrough(links: Flow[], type: Active['type'], index: number) {
  const flows = new Set<number>()
  const walk = (node: number, down: boolean) => {
    links.forEach((l, i) => {
      if ((down ? l.source : l.target) !== node || flows.has(i)) return
      flows.add(i)
      walk(down ? l.target : l.source, down)
    })
  }
  const link = type === 'link' ? links[index] : undefined
  if (link) {
    flows.add(index)
    walk(link.source, false)
    walk(link.target, true)
  } else {
    walk(index, false)
    walk(index, true)
  }
  const nodes = new Set<number>(link ? [] : [index])
  for (const i of flows) {
    const l = links[i]
    if (l) nodes.add(l.source).add(l.target)
  }
  return { flows, nodes }
}

/**
 * Flows between stages as bands whose width is their size, on recharts through `ChartContainer`.
 * Each flow takes the color of the node it leaves. Hovering or focusing a node or a flow keeps
 * its whole path lit and dims the rest, with a tooltip of its value.
 */
function SankeyChart({
  nodes,
  links,
  height = 280,
  format,
  locale: localeProp,
  empty,
  labels: labelsProp,
  className,
  'aria-label': ariaLabel,
  ...props
}: SankeyChartProps) {
  const labels = useLabels('sankey-chart', defaultSankeyChartLabels, labelsProp)
  const locale = useLocale(localeProp)
  const [active, setActive] = React.useState<Active | null>(null)

  const config = React.useMemo<ChartConfig>(
    () =>
      Object.fromEntries(
        nodes.map((n, i) => [n.key, { label: n.label ?? n.key, color: n.color ?? seriesColor(i) }]),
      ),
    [nodes],
  )
  const numberFormat = React.useMemo(
    () => new Intl.NumberFormat(locale, { maximumFractionDigits: 2, ...format }),
    [locale, format],
  )

  // Recharts wants nodes by index; flows to unknown nodes, to themselves or of no size are dropped.
  const graph = React.useMemo(() => {
    const known = new Set(nodes.map((n) => n.key))
    const flows = links.filter(
      (l) =>
        known.has(l.source) &&
        known.has(l.target) &&
        l.source !== l.target &&
        Number.isFinite(l.value) &&
        l.value > 0,
    )
    const used = nodes.filter((n) => flows.some((l) => l.source === n.key || l.target === n.key))
    const at = new Map(used.map((n, i) => [n.key, i]))
    return {
      nodes: used.map((n) => ({ key: n.key, name: n.label ?? n.key })),
      links: flows.map((l) => ({
        source: at.get(l.source) ?? 0,
        target: at.get(l.target) ?? 0,
        value: l.value,
      })),
    }
  }, [nodes, links])

  if (graph.links.length === 0) {
    return (
      <ChartEmpty height={height} className={className} {...props}>
        {empty}
      </ChartEmpty>
    )
  }

  const lit = active ? pathThrough(graph.links, active.type, active.index) : null
  const hide = () => setActive(null)

  const node = ({ x, y, width, height: h, index, payload }: SankeyNodeProps) => {
    const key = graph.nodes[index]?.key ?? ''
    const value = numberFormat.format(payload.value)
    // Nothing leaves a last node, so its name goes on its left, inside the chart. Recharts lists a
    // node's outgoing links as its `targetLinks`.
    const last = payload.targetLinks.length === 0
    const show = () =>
      setActive({
        type: 'node',
        index,
        x: x + width / 2,
        y,
        name: payload.name,
        value,
        color: `var(--color-${key})`,
      })
    return (
      // biome-ignore lint/a11y/noInteractiveElementToNoninteractiveRole: an image with a text alternative, focusable because focus is how a keyboard reads a node and lights its path
      <g
        tabIndex={0}
        role="img"
        aria-label={`${payload.name}: ${value}`}
        data-slot="sankey-chart-node"
        opacity={lit && !lit.nodes.has(index) ? 0.35 : 1}
        onPointerEnter={show}
        onPointerLeave={hide}
        onFocus={show}
        onBlur={hide}
        className="outline-none transition-opacity duration-(--duration-fast,150ms) [&:focus-visible>rect]:stroke-foreground"
      >
        <rect
          x={x}
          y={y}
          width={width}
          height={Math.max(1, h)}
          rx={2}
          fill={`var(--color-${key})`}
          strokeWidth={2}
        />
        <text
          x={last ? x - 6 : x + width + 6}
          y={y + h / 2}
          textAnchor={last ? 'end' : 'start'}
          dominantBaseline="central"
          className="fill-foreground text-xs"
        >
          {payload.name}
          <tspan dx={6} className="fill-muted-foreground tabular-nums">
            {value}
          </tspan>
        </text>
      </g>
    )
  }

  const link = ({
    sourceX,
    sourceY,
    sourceControlX,
    targetX,
    targetY,
    targetControlX,
    linkWidth,
    index,
    payload,
  }: SankeyLinkProps) => {
    const key = graph.nodes[graph.links[index]?.source ?? 0]?.key ?? ''
    const value = numberFormat.format(payload.value)
    const name = `${payload.source.name} → ${payload.target.name}`
    const show = () =>
      setActive({
        type: 'link',
        index,
        x: (sourceX + targetX) / 2,
        y: (sourceY + targetY) / 2 - linkWidth / 2,
        name,
        value,
        color: `var(--color-${key})`,
      })
    return (
      // biome-ignore lint/a11y/noInteractiveElementToNoninteractiveRole: an image with a text alternative, focusable because focus is how a keyboard reads a flow and lights its path
      <path
        tabIndex={0}
        role="img"
        aria-label={labels.link(payload.source.name, payload.target.name, value)}
        data-slot="sankey-chart-link"
        d={`M${sourceX},${sourceY}C${sourceControlX},${sourceY} ${targetControlX},${targetY} ${targetX},${targetY}`}
        fill="none"
        stroke={`var(--color-${key})`}
        strokeWidth={Math.max(1, linkWidth)}
        strokeOpacity={!lit ? 0.35 : lit.flows.has(index) ? 0.6 : 0.08}
        onPointerEnter={show}
        onPointerLeave={hide}
        onFocus={show}
        onBlur={hide}
        className="outline-none transition-[stroke-opacity] duration-(--duration-fast,150ms)"
      />
    )
  }

  return (
    <div data-slot="sankey-chart" className={cn('w-full min-w-0', className)} {...props}>
      <ChartContainer
        config={config}
        role="figure"
        aria-label={ariaLabel ?? labels.summary(graph.nodes.map((n) => n.name))}
        className="relative aspect-auto w-full"
        style={{ height }}
      >
        <Sankey
          data={graph}
          node={node}
          link={link}
          nodeWidth={10}
          nodePadding={24}
          margin={{ top: 8, right: 8, bottom: 8, left: 8 }}
          accessibilityLayer={false}
        />
        {active && (
          // shortcut: the tooltip sits above the hovered piece and is not kept inside the chart; add flipping if it clips.
          <div
            className="pointer-events-none absolute z-10 -translate-x-1/2 -translate-y-full pb-1.5"
            style={{ left: active.x, top: active.y }}
          >
            <ChartTooltipContent
              active
              hideLabel
              color={active.color}
              payload={[
                { name: active.name, value: active.value, dataKey: 'value', graphicalItemId: '' },
              ]}
            />
          </div>
        )}
      </ChartContainer>
    </div>
  )
}

export { SankeyChart }
