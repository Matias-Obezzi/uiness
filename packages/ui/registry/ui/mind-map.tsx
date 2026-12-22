'use client'

import { MinusIcon } from 'lucide-react'
import * as React from 'react'
import {
  useZoomPan,
  ZoomPan,
  type ZoomPanLabels,
  type ZoomPanProps,
} from '@/components/ui/zoom-pan'
import { useLabels } from '@/lib/labels'
import { cn } from '@/lib/utils'

export interface MindMapLabels {
  /** The name of the map for screen readers. */
  map: string
  /** The name a new node starts with, selected so typing replaces it. */
  newNode: string
  /** The name of the field that renames a node. */
  rename: string
  expand: (node: string) => string
  collapse: (node: string) => string
}

export const defaultMindMapLabels: MindMapLabels = {
  map: 'Mind map',
  newNode: 'New idea',
  rename: 'Rename',
  expand: (node: string) => `Expand ${node}`,
  collapse: (node: string) => `Collapse ${node}`,
}

export interface MindMapNode {
  id: string
  label: string
  children?: MindMapNode[]
  /** Hide the children. Toggled from the map, and kept in the tree it hands back. */
  collapsed?: boolean
}

/** A node where the layout put it: `x` is its left edge and `y` its middle, in canvas pixels. */
export interface PlacedNode {
  node: MindMapNode
  parent: string | null
  depth: number
  /** 1 on the right of the center, -1 on the left, 0 for the center itself. */
  side: 1 | -1 | 0
  /** Which first-level branch it grows from, for its color. */
  branch: number
  x: number
  y: number
  width: number
  /** The ids stacked with it in one column, for Up and Down. */
  column: string[]
}

const ROW = 44
const GAP_Y = 8
const GAP_X = 56
const visible = (node: MindMapNode) => (node.collapsed ? [] : (node.children ?? []))

/**
 * Lay the tree out from the center: the first half of the branches on the right, the rest on
 * the left, each subtree as tall as the leaves it shows so nothing overlaps.
 */
export function layoutMindMap(
  root: MindMapNode,
  widths: Record<string, number> = {},
): PlacedNode[] {
  const out: PlacedNode[] = []
  const widthOf = (node: MindMapNode) => widths[node.id] ?? 32 + node.label.length * 8
  const spans = new Map<string, number>()
  const span = (node: MindMapNode): number => {
    const kids = visible(node)
    const total = kids.length
      ? kids.reduce((sum, kid) => sum + span(kid), 0) + GAP_Y * (kids.length - 1)
      : ROW
    spans.set(node.id, total)
    return total
  }
  span(root)

  const stack = (
    kids: MindMapNode[],
    parent: string,
    depth: number,
    side: 1 | -1,
    branchOf: (index: number) => number,
    edge: number,
    middle: number,
  ) => {
    const column = kids.map((kid) => kid.id)
    const total =
      kids.reduce((sum, kid) => sum + (spans.get(kid.id) ?? ROW), 0) + GAP_Y * (kids.length - 1)
    let top = middle - total / 2
    kids.forEach((kid, i) => {
      const height = spans.get(kid.id) ?? ROW
      const width = widthOf(kid)
      const x = side > 0 ? edge : edge - width
      const y = top + height / 2
      const branch = branchOf(i)
      out.push({ node: kid, parent, depth, side, branch, x, y, width, column })
      stack(
        visible(kid),
        kid.id,
        depth + 1,
        side,
        () => branch,
        side > 0 ? x + width + GAP_X : x - GAP_X,
        y,
      )
      top += height + GAP_Y
    })
  }

  const width = widthOf(root)
  out.push({
    node: root,
    parent: null,
    depth: 0,
    side: 0,
    branch: 0,
    x: -width / 2,
    y: 0,
    width,
    column: [root.id],
  })
  const kids = visible(root)
  const half = Math.ceil(kids.length / 2)
  stack(kids.slice(0, half), root.id, 1, 1, (i) => i, width / 2 + GAP_X, 0)
  stack(kids.slice(half), root.id, 1, -1, (i) => half + i, -width / 2 - GAP_X, 0)
  return out
}

/** The tree with one node changed. */
function update(
  node: MindMapNode,
  id: string,
  change: (node: MindMapNode) => MindMapNode,
): MindMapNode {
  if (node.id === id) return change(node)
  if (!node.children) return node
  return { ...node, children: node.children.map((child) => update(child, id, change)) }
}

let next = 0
const uid = () => `${Date.now().toString(36)}${(next++).toString(36)}`
const colorOf = (branch: number) => `var(--chart-${(branch % 5) + 1})`

export interface MindMapProps
  extends Omit<ZoomPanProps, 'children' | 'labels' | 'onChange' | 'defaultValue'> {
  /** The tree. Controlled. */
  value?: MindMapNode
  /** The starting tree when uncontrolled. */
  defaultValue?: MindMapNode
  /** Called with the whole new tree after every add, rename, delete, collapse and expand. */
  onChange?: (tree: MindMapNode) => void
  /** Words to use instead of the English ones, for the map and its canvas. */
  labels?: Partial<MindMapLabels & ZoomPanLabels>
}

/**
 * A mind map from nested data on a `ZoomPan` canvas: the central idea in the middle, branches
 * laid out to both sides, each in its own color. Focus a node, then Tab adds a child, Enter a
 * sibling, F2 renames, Delete removes, Space collapses, and the arrow keys walk the map.
 */
// shortcut: no drag to rearrange, free placement, notes or images; reach for a diagram editor when a map needs those
function MindMap({
  value: valueProp,
  defaultValue,
  onChange,
  labels: labelsProp,
  ...props
}: MindMapProps) {
  const labels = useLabels('mind-map', defaultMindMapLabels, labelsProp)
  const [own, setOwn] = React.useState<MindMapNode>(
    defaultValue ?? { id: 'root', label: labels.newNode },
  )
  const tree = valueProp ?? own
  const set = (next: MindMapNode) => {
    if (valueProp === undefined) setOwn(next)
    onChange?.(next)
  }
  return (
    <ZoomPan data-slot="mind-map" labels={{ canvas: labels.map, ...labelsProp }} {...props}>
      <MindMapLayer tree={tree} onTreeChange={set} labels={labels} />
    </ZoomPan>
  )
}

/** Lives inside the canvas so it can move it: centered on the first render. */
function MindMapLayer({
  tree,
  onTreeChange,
  labels,
}: {
  tree: MindMapNode
  onTreeChange: (tree: MindMapNode) => void
  labels: MindMapLabels
}) {
  const { panBy } = useZoomPan()
  const [widths, setWidths] = React.useState<Record<string, number>>({})
  const [active, setActive] = React.useState(tree.id)
  const [editing, setEditing] = React.useState<string | null>(null)
  const wrapper = React.useRef<HTMLDivElement>(null)
  // Set by a key that changes the focused node; the effect after the render moves the focus.
  const wantFocus = React.useRef(false)
  const centered = React.useRef(false)

  React.useEffect(() => {
    if (centered.current) return
    centered.current = true
    const canvas = wrapper.current?.closest<HTMLElement>('[data-slot=mind-map]')
    if (canvas) panBy(canvas.clientWidth / 2, canvas.clientHeight / 2)
  }, [panBy])

  // Made on first use, since refs attach before effects run.
  const observer = React.useRef<ResizeObserver | null>(null)
  React.useEffect(() => () => observer.current?.disconnect(), [])
  const measure = React.useCallback((el: HTMLDivElement | null) => {
    if (!el) return
    observer.current ??= new ResizeObserver((entries) => {
      setWidths((previous) => {
        const next = { ...previous }
        for (const entry of entries) {
          const node = entry.target as HTMLElement
          next[node.dataset.nodeId as string] = node.offsetWidth
        }
        return next
      })
    })
    const resize = observer.current
    resize.observe(el)
    return () => resize.unobserve(el)
  }, [])

  const placed = layoutMindMap(tree, widths)
  const byId = new Map(placed.map((p) => [p.node.id, p]))
  // A deleted or hidden node hands the focus to the center.
  const current = byId.has(active) ? active : tree.id

  React.useEffect(() => {
    if (!wantFocus.current || editing) return
    wantFocus.current = false
    wrapper.current?.querySelector<HTMLElement>(`[data-node-id="${current}"]`)?.focus()
  })

  const go = (id: string | null | undefined) => {
    if (!id) return
    wantFocus.current = true
    setActive(id)
  }

  const add = (parent: string, after?: string) => {
    const node = { id: uid(), label: labels.newNode }
    onTreeChange(
      update(tree, parent, (p) => {
        const children = [...(p.children ?? [])]
        const at = after ? children.findIndex((c) => c.id === after) + 1 : children.length
        children.splice(at, 0, node)
        return { ...p, collapsed: false, children }
      }),
    )
    setActive(node.id)
    setEditing(node.id)
  }

  const rename = (id: string, label: string) => {
    const name = label.trim()
    if (name && name !== byId.get(id)?.node.label)
      onTreeChange(update(tree, id, (n) => ({ ...n, label: name })))
    wantFocus.current = true
    setEditing(null)
  }

  const toggle = (id: string) =>
    onTreeChange(update(tree, id, (n) => ({ ...n, collapsed: !n.collapsed })))

  const onKey = (p: PlacedNode) => (event: React.KeyboardEvent<HTMLDivElement>) => {
    if (event.target !== event.currentTarget || event.altKey || event.ctrlKey || event.metaKey)
      return
    const { node, parent, side, column } = p
    const at = column.indexOf(node.id)
    const kids = visible(node)
      .map((kid) => byId.get(kid.id))
      .filter((k) => k !== undefined)
    const outward = (dir: 1 | -1) =>
      side === 0
        ? kids.find((k) => k.side === dir)?.node.id
        : side === dir
          ? kids[0]?.node.id
          : parent
    if (event.key === 'Tab' && !event.shiftKey) add(node.id)
    else if (event.key === 'Enter') add(parent ?? node.id, parent ? node.id : undefined)
    else if (event.key === 'F2') setEditing(node.id)
    else if ((event.key === 'Delete' || event.key === 'Backspace') && parent) {
      onTreeChange(
        update(tree, parent, (n) => ({
          ...n,
          children: n.children?.filter((c) => c.id !== node.id),
        })),
      )
      go(column[at - 1] ?? column[at + 1] ?? parent)
    } else if (event.key === ' ' && node.children?.length) toggle(node.id)
    else if (event.key === 'ArrowUp') go(column[at - 1])
    else if (event.key === 'ArrowDown') go(column[at + 1])
    else if (event.key === 'ArrowRight') go(outward(1))
    else if (event.key === 'ArrowLeft') go(outward(-1))
    else return
    event.preventDefault()
  }

  const focusInput = React.useCallback((el: HTMLInputElement | null) => {
    el?.focus()
    el?.select()
  }, [])

  // The tree box covers the whole map, so fit and the minimap see it; it lets presses through.
  const left = Math.min(...placed.map((p) => p.x)) - 32
  const right = Math.max(...placed.map((p) => p.x + p.width)) + 32
  const top = Math.min(...placed.map((p) => p.y)) - ROW / 2
  const bottom = Math.max(...placed.map((p) => p.y)) + ROW / 2

  return (
    <div
      ref={wrapper}
      role="tree"
      aria-label={labels.map}
      className="pointer-events-none absolute"
      style={{ left, top, width: right - left, height: bottom - top }}
    >
      <div className="absolute" style={{ left: -left, top: -top }}>
        <svg
          aria-hidden="true"
          data-slot="mind-map-lines"
          className="absolute top-0 left-0 size-px overflow-visible"
        >
          {placed.map((p) => {
            const from = p.parent ? byId.get(p.parent) : undefined
            if (!from) return null
            const x1 = p.side > 0 ? from.x + from.width : from.x
            const x2 = p.side > 0 ? p.x : p.x + p.width
            const mx = (x1 + x2) / 2
            return (
              <path
                key={p.node.id}
                d={`M ${x1},${from.y} C ${mx},${from.y} ${mx},${p.y} ${x2},${p.y}`}
                fill="none"
                stroke={colorOf(p.branch)}
                strokeWidth={p.depth === 1 ? 3 : 2}
                strokeLinecap="round"
              />
            )
          })}
        </svg>
        {placed.map((p) => {
          const { node, depth, side } = p
          const count = node.children?.length ?? 0
          const siblings = p.parent ? (byId.get(p.parent)?.node.children ?? []) : [node]
          return (
            <React.Fragment key={node.id}>
              <div
                ref={measure}
                data-node-id={node.id}
                data-slot="mind-map-node"
                data-active={current === node.id ? '' : undefined}
                role="treeitem"
                aria-level={depth + 1}
                aria-setsize={siblings.length}
                aria-posinset={siblings.findIndex((s) => s.id === node.id) + 1}
                aria-selected={current === node.id}
                aria-expanded={count ? !node.collapsed : undefined}
                aria-keyshortcuts="Tab Enter F2 Delete Space"
                tabIndex={current === node.id ? 0 : -1}
                title={node.label}
                className={cn(
                  'pointer-events-auto absolute flex max-w-60 cursor-default select-none items-center whitespace-nowrap rounded-full border bg-card px-3 text-card-foreground text-sm shadow-xs outline-none',
                  'focus-visible:ring-[3px] focus-visible:ring-ring/50 data-[active]:border-primary',
                  depth === 0
                    ? 'h-11 bg-primary px-5 font-semibold text-base text-primary-foreground'
                    : 'h-9',
                  depth === 1 && 'border-2 font-medium',
                )}
                style={{
                  left: p.x,
                  top: p.y - (depth === 0 ? 22 : 18),
                  borderColor: depth === 1 && current !== node.id ? colorOf(p.branch) : undefined,
                }}
                onFocus={(event) => {
                  if (event.target === event.currentTarget) setActive(node.id)
                }}
                onDoubleClick={() => setEditing(node.id)}
                onKeyDown={onKey(p)}
              >
                {editing === node.id ? (
                  <input
                    ref={focusInput}
                    aria-label={labels.rename}
                    defaultValue={node.label}
                    className="w-32 bg-transparent outline-none [field-sizing:content]"
                    onBlur={(event) => rename(node.id, event.currentTarget.value)}
                    onKeyDown={(event) => {
                      if (event.key === 'Enter') rename(node.id, event.currentTarget.value)
                      else if (event.key === 'Escape') rename(node.id, '')
                      else return
                      event.preventDefault()
                    }}
                  />
                ) : (
                  <span className="truncate">{node.label}</span>
                )}
              </div>
              {count && depth > 0 ? (
                <button
                  type="button"
                  tabIndex={-1}
                  data-slot="mind-map-toggle"
                  aria-label={
                    node.collapsed ? labels.expand(node.label) : labels.collapse(node.label)
                  }
                  aria-expanded={!node.collapsed}
                  className="pointer-events-auto absolute flex size-5 -translate-y-1/2 items-center justify-center rounded-full border bg-background font-medium text-[10px] text-muted-foreground tabular-nums after:absolute after:-inset-1 hover:text-foreground pointer-coarse:after:-inset-3"
                  style={{
                    left: side > 0 ? p.x + p.width + 6 : p.x - 26,
                    top: p.y,
                    borderColor: colorOf(p.branch),
                  }}
                  onClick={() => toggle(node.id)}
                >
                  {node.collapsed ? count : <MinusIcon aria-hidden="true" className="size-3" />}
                </button>
              ) : null}
            </React.Fragment>
          )
        })}
      </div>
    </div>
  )
}

export { MindMap }
