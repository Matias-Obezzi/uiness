'use client'

import * as React from 'react'
import {
  type Point,
  useZoomPan,
  ZoomPan,
  type ZoomPanLabels,
  type ZoomPanProps,
} from '@/components/ui/zoom-pan'
import { useLabels } from '@/lib/labels'
import { cn } from '@/lib/utils'

export interface NodeGraphLabels {
  /** The name of the diagram for screen readers. */
  graph: string
  /** What a screen reader calls a node. */
  node: string
  /** The name of an input port. */
  input: (port: string, node: string) => string
  /** The name of an output port. */
  output: (port: string, node: string) => string
  /** The name of an edge. */
  edge: (source: string, target: string) => string
}

export const defaultNodeGraphLabels: NodeGraphLabels = {
  graph: 'Flow diagram',
  node: 'node',
  input: (port: string, node: string) => `Input ${port} of ${node}`,
  output: (port: string, node: string) => `Output ${port} of ${node}`,
  edge: (source: string, target: string) => `Connection from ${source} to ${target}`,
}

export interface GraphNode {
  id: string
  /** Top left corner, in canvas pixels. */
  position: Point
  /** Shown as the title and read out as the node's name. */
  label: string
  /** Anything to show under the title. */
  content?: React.ReactNode
  /** Port names on the left. Default `['in']`; `[]` for none. */
  inputs?: string[]
  /** Port names on the right. Default `['out']`; `[]` for none. */
  outputs?: string[]
}

export interface GraphEdge {
  id: string
  source: string
  target: string
  /** Output of `source`. Default its first. */
  sourcePort?: string
  /** Input of `target`. Default its first. */
  targetPort?: string
}

export interface Connection {
  source: string
  sourcePort: string
  target: string
  targetPort: string
}

export interface NodeGraphProps extends Omit<ZoomPanProps, 'children' | 'labels'> {
  nodes: GraphNode[]
  edges: GraphEdge[]
  /** Called with the new list when a node is moved or deleted. */
  onNodesChange?: (nodes: GraphNode[]) => void
  /** Called with the new list when an edge, or a node with edges, is deleted. */
  onEdgesChange?: (edges: GraphEdge[]) => void
  /** Called when an output is joined to an input. Add the edge yourself, or refuse it. */
  onConnect?: (connection: Connection) => void
  /** Pixels one arrow key press moves a focused node. Default 10. */
  keyboardStep?: number
  /** Words to use instead of the English ones, for the graph and its canvas. */
  labels?: Partial<NodeGraphLabels & ZoomPanLabels>
}

const inputsOf = (node: GraphNode) => node.inputs ?? ['in']
const outputsOf = (node: GraphNode) => node.outputs ?? ['out']

/** A curve that leaves an output going right and enters an input coming from the left. */
function edgePath(from: Point, to: Point) {
  const bend = Math.max(40, Math.abs(to.x - from.x) / 2)
  return `M ${from.x},${from.y} C ${from.x + bend},${from.y} ${to.x - bend},${to.y} ${to.x},${to.y}`
}

/**
 * A small flow diagram on a `ZoomPan` canvas: boxes with ports, joined by curves. Drag a node to
 * move it, drag from an output (right) to an input (left) to connect them, click a node or an
 * edge and press Delete to remove it. From the keyboard, Tab to a node and move it with the
 * arrow keys; press Enter on an output and then on an input to connect them.
 */
// shortcut: no edge routing, auto layout, multi select, undo or custom node types; reach for React Flow when a diagram needs those
function NodeGraph({
  nodes,
  edges,
  onNodesChange,
  onEdgesChange,
  onConnect,
  keyboardStep = 10,
  labels: labelsProp,
  onPointerDown,
  ...props
}: NodeGraphProps) {
  const labels = useLabels('node-graph', defaultNodeGraphLabels, labelsProp)
  const [selected, setSelected] = React.useState<string | null>(null)

  return (
    <ZoomPan
      data-slot="node-graph"
      labels={{ canvas: labels.graph, ...labelsProp }}
      {...props}
      onPointerDown={(event) => {
        onPointerDown?.(event)
        if (!(event.target as Element).closest('[data-graph-item]')) setSelected(null)
      }}
    >
      <GraphLayer
        nodes={nodes}
        edges={edges}
        onNodesChange={onNodesChange}
        onEdgesChange={onEdgesChange}
        onConnect={onConnect}
        keyboardStep={keyboardStep}
        labels={labels}
        selected={selected}
        onSelect={setSelected}
      />
    </ZoomPan>
  )
}

interface GraphLayerProps
  extends Pick<
    NodeGraphProps,
    'nodes' | 'edges' | 'onNodesChange' | 'onEdgesChange' | 'onConnect'
  > {
  keyboardStep: number
  labels: NodeGraphLabels
  selected: string | null
  onSelect: (id: string | null) => void
}

/** Lives inside the canvas so it can read the zoom and turn pointer positions into canvas pixels. */
function GraphLayer({
  nodes,
  edges,
  onNodesChange,
  onEdgesChange,
  onConnect,
  keyboardStep,
  labels,
  selected,
  onSelect,
}: GraphLayerProps) {
  const { viewport, toWorld } = useZoomPan()
  const [sizes, setSizes] = React.useState<Record<string, { width: number; height: number }>>({})
  // The output an Enter or a click picked, waiting for an input.
  const [pending, setPending] = React.useState<{ node: string; port: string } | null>(null)
  // The loose end of a connection being dragged from an output.
  const [wire, setWire] = React.useState<{ from: Point; to: Point } | null>(null)
  const drag = React.useRef<{ id: string; start: Point; origin: Point; moved: boolean } | null>(
    null,
  )
  const wireDragged = React.useRef(false)

  // Ports sit at fixed shares of a node's height, so edges only need each node's size. Made on
  // first use, since refs attach before effects run.
  const observer = React.useRef<ResizeObserver | null>(null)
  React.useEffect(() => () => observer.current?.disconnect(), [])
  const measure = React.useCallback((el: HTMLDivElement | null) => {
    if (!el) return
    observer.current ??= new ResizeObserver((entries) => {
      setSizes((previous) => {
        const next = { ...previous }
        for (const entry of entries) {
          const node = entry.target as HTMLElement
          next[node.dataset.nodeId as string] = {
            width: node.offsetWidth,
            height: node.offsetHeight,
          }
        }
        return next
      })
    })
    const resize = observer.current
    resize.observe(el)
    return () => resize.unobserve(el)
  }, [])

  const byId = new Map(nodes.map((node) => [node.id, node]))
  const portPoint = (node: GraphNode, side: 'input' | 'output', port?: string): Point => {
    const ports = side === 'input' ? inputsOf(node) : outputsOf(node)
    const index = Math.max(0, port ? ports.indexOf(port) : 0)
    const size = sizes[node.id] ?? { width: 0, height: 0 }
    return {
      x: node.position.x + (side === 'output' ? size.width : 0),
      y: node.position.y + (size.height * (index + 1)) / (ports.length + 1),
    }
  }

  const moveNode = (id: string, position: Point) =>
    onNodesChange?.(nodes.map((node) => (node.id === id ? { ...node, position } : node)))

  const remove = (id: string, from: Element) => {
    // The focused element is about to go, so the canvas keeps the focus instead of the page.
    from.closest<HTMLElement>('[data-slot=node-graph]')?.focus()
    onSelect(null)
    if (byId.has(id)) {
      onNodesChange?.(nodes.filter((node) => node.id !== id))
      const kept = edges.filter((edge) => edge.source !== id && edge.target !== id)
      if (kept.length !== edges.length) onEdgesChange?.(kept)
    } else {
      onEdgesChange?.(edges.filter((edge) => edge.id !== id))
    }
  }

  const connect = (node: string, port: string) => {
    if (pending && pending.node !== node)
      onConnect?.({
        source: pending.node,
        sourcePort: pending.port,
        target: node,
        targetPort: port,
      })
    setPending(null)
  }

  const itemKeys = (id: string) => (event: React.KeyboardEvent<HTMLElement | SVGGElement>) => {
    if (event.key === 'Escape' && pending) {
      event.preventDefault()
      setPending(null)
    } else if (
      (event.key === 'Delete' || event.key === 'Backspace') &&
      event.target === event.currentTarget
    ) {
      event.preventDefault()
      remove(id, event.currentTarget)
    }
  }

  return (
    <>
      {/* biome-ignore lint/a11y/noSvgWithoutTitle: the drawing has no meaning of its own; each edge inside is a named button */}
      <svg className="pointer-events-none absolute top-0 left-0 size-px overflow-visible">
        {edges.map((edge) => {
          const source = byId.get(edge.source)
          const target = byId.get(edge.target)
          if (!source || !target) return null
          const d = edgePath(
            portPoint(source, 'output', edge.sourcePort),
            portPoint(target, 'input', edge.targetPort),
          )
          const isSelected = selected === edge.id
          return (
            // biome-ignore lint/a11y/useSemanticElements: an SVG group cannot be a button
            <g
              key={edge.id}
              role="button"
              tabIndex={0}
              data-graph-item=""
              data-selected={isSelected ? '' : undefined}
              aria-label={labels.edge(source.label, target.label)}
              aria-pressed={isSelected}
              className="group/edge pointer-events-auto cursor-pointer outline-none"
              onPointerDown={() => onSelect(edge.id)}
              onFocus={() => onSelect(edge.id)}
              onKeyDown={itemKeys(edge.id)}
            >
              {/* A wide invisible stroke, so a thin line is easy to hit. */}
              <path d={d} fill="none" stroke="transparent" strokeWidth={16} />
              <path
                d={d}
                fill="none"
                strokeWidth={2}
                className="stroke-muted-foreground/60 transition-colors group-focus-visible/edge:stroke-ring group-data-[selected]/edge:stroke-primary"
              />
            </g>
          )
        })}
        {wire ? (
          <path
            d={edgePath(wire.from, wire.to)}
            fill="none"
            strokeWidth={2}
            strokeDasharray="6 4"
            className="stroke-primary"
          />
        ) : null}
      </svg>
      {nodes.map((node) => {
        const isSelected = selected === node.id
        return (
          // biome-ignore lint/a11y/useSemanticElements: a node holds port buttons, so it cannot be a button itself
          <div
            key={node.id}
            ref={measure}
            data-node-id={node.id}
            data-slot="node-graph-node"
            data-graph-item=""
            data-selected={isSelected ? '' : undefined}
            role="group"
            aria-roledescription={labels.node}
            aria-label={node.label}
            // biome-ignore lint/a11y/noNoninteractiveTabindex: a node takes focus so the arrow keys can move it and Delete can remove it
            tabIndex={0}
            className={cn(
              'absolute min-w-36 cursor-grab rounded-lg border bg-card text-card-foreground text-sm shadow-sm outline-none transition-[box-shadow,border-color]',
              'focus-visible:ring-[3px] focus-visible:ring-ring/50 data-[selected]:border-primary',
            )}
            style={{ left: node.position.x, top: node.position.y }}
            onFocus={(event) => {
              if (event.target === event.currentTarget) onSelect(node.id)
            }}
            onPointerDown={(event) => {
              if (event.button !== 0 || event.target !== event.currentTarget) return
              onSelect(node.id)
              event.currentTarget.setPointerCapture(event.pointerId)
              drag.current = {
                id: node.id,
                start: { x: event.clientX, y: event.clientY },
                origin: node.position,
                moved: false,
              }
            }}
            onPointerMove={(event) => {
              const current = drag.current
              if (current?.id !== node.id) return
              // Screen pixels become canvas pixels at the current zoom.
              moveNode(node.id, {
                x: current.origin.x + (event.clientX - current.start.x) / viewport.zoom,
                y: current.origin.y + (event.clientY - current.start.y) / viewport.zoom,
              })
            }}
            onPointerUp={() => {
              drag.current = null
            }}
            onKeyDown={(event) => {
              itemKeys(node.id)(event)
              if (event.defaultPrevented || event.target !== event.currentTarget) return
              const step = (
                {
                  ArrowLeft: [-1, 0],
                  ArrowRight: [1, 0],
                  ArrowUp: [0, -1],
                  ArrowDown: [0, 1],
                } as Record<string, [number, number]>
              )[event.key]
              if (!step) return
              event.preventDefault()
              moveNode(node.id, {
                x: node.position.x + step[0] * keyboardStep,
                y: node.position.y + step[1] * keyboardStep,
              })
            }}
          >
            <div className="pointer-events-none border-b px-3 py-2 font-medium">{node.label}</div>
            {node.content ? (
              <div className="pointer-events-none px-3 py-2 text-muted-foreground text-xs">
                {node.content}
              </div>
            ) : null}
            {inputsOf(node).map((port, i, ports) => (
              <GraphPort
                key={`in-${port}`}
                side="input"
                share={(i + 1) / (ports.length + 1)}
                name={port}
                label={labels.input(port, node.label)}
                waiting={pending !== null && pending.node !== node.id}
                onClick={() => connect(node.id, port)}
              />
            ))}
            {outputsOf(node).map((port, i, ports) => (
              <GraphPort
                key={`out-${port}`}
                side="output"
                share={(i + 1) / (ports.length + 1)}
                name={port}
                label={labels.output(port, node.label)}
                pressed={pending?.node === node.id && pending.port === port}
                onClick={() => {
                  if (wireDragged.current) wireDragged.current = false
                  else
                    setPending((p) =>
                      p?.node === node.id && p.port === port ? null : { node: node.id, port },
                    )
                }}
                onPointerDown={(event) => {
                  event.currentTarget.setPointerCapture(event.pointerId)
                  wireDragged.current = false
                  const from = portPoint(node, 'output', port)
                  setWire({ from, to: from })
                }}
                onPointerMove={(event) => {
                  if (!event.currentTarget.hasPointerCapture(event.pointerId)) return
                  wireDragged.current = true
                  const to = toWorld(event.clientX, event.clientY)
                  setWire((w) => (w ? { ...w, to } : w))
                }}
                onPointerUp={(event) => {
                  setWire(null)
                  if (!wireDragged.current) return
                  const hit = document
                    .elementFromPoint(event.clientX, event.clientY)
                    ?.closest<HTMLElement>('[data-port=input]')
                  const target = hit?.closest<HTMLElement>('[data-node-id]')?.dataset.nodeId
                  if (hit && target && target !== node.id)
                    onConnect?.({
                      source: node.id,
                      sourcePort: port,
                      target,
                      targetPort: hit.dataset.portName as string,
                    })
                }}
              />
            ))}
          </div>
        )
      })}
    </>
  )
}

interface GraphPortProps extends React.ComponentProps<'button'> {
  side: 'input' | 'output'
  /** How far down the node's side, 0 to 1. */
  share: number
  name: string
  label: string
  /** An output is picked and this input can take it. */
  waiting?: boolean
  /** This output is the one picked. */
  pressed?: boolean
}

/** A dot on the side of a node. The ::after reaches 44px on touch screens. */
function GraphPort({ side, share, name, label, waiting, pressed, ...props }: GraphPortProps) {
  return (
    <button
      type="button"
      data-slot="node-graph-port"
      data-port={side}
      data-port-name={name}
      data-waiting={waiting ? '' : undefined}
      aria-label={label}
      aria-pressed={side === 'output' ? !!pressed : undefined}
      title={name}
      className={cn(
        'absolute size-3 -translate-y-1/2 rounded-full border-2 border-background bg-muted-foreground outline-none transition-[background-color,box-shadow]',
        'after:absolute after:-inset-1.5 pointer-coarse:after:-inset-4 hover:bg-primary focus-visible:ring-[3px] focus-visible:ring-ring/50',
        'aria-pressed:bg-primary data-[waiting]:bg-primary/60',
        side === 'input' ? '-left-1.5' : '-right-1.5 cursor-crosshair',
      )}
      style={{ top: `${share * 100}%` }}
      {...props}
    />
  )
}

export { NodeGraph }
