'use client'

import {
  AlignCenterIcon,
  AlignLeftIcon,
  AlignRightIcon,
  BoldIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  CircleIcon,
  ItalicIcon,
  PlayIcon,
  PlusIcon,
  PresentationIcon,
  Redo2Icon,
  SquareIcon,
  Trash2Icon,
  TypeIcon,
  Undo2Icon,
} from 'lucide-react'
import * as React from 'react'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog'
import { MotionPath } from '@/components/ui/motion-path'
import { NumberField } from '@/components/ui/number-field'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Sortable, SortableItem } from '@/components/ui/sortable'
import { SvgDraw } from '@/components/ui/svg-draw'
import { Textarea } from '@/components/ui/textarea'
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group'
import { TransformBox, type TransformValue } from '@/components/ui/transform-box'
import { useReducedMotion } from '@/hooks/use-reduced-motion'
import { cn } from '@/lib/utils'

export type SlideEntrance = 'none' | 'fade' | 'rise' | 'draw' | 'path'

export interface SlideElement {
  id: string
  kind: 'text' | 'rect' | 'ellipse'
  /** Stage units: a slide is 960 by 540. */
  x: number
  y: number
  width: number
  height: number
  /** Degrees clockwise. */
  rotation: number
  /** Any CSS color. */
  color: string
  text?: string
  /** Stage units, for text. */
  fontSize?: number
  bold?: boolean
  italic?: boolean
  align?: 'left' | 'center' | 'right'
  /** How it comes in when the slide is presented. `draw` traces a shape's outline. */
  entrance: SlideEntrance
}

export interface Slide {
  id: string
  elements: SlideElement[]
  notes: string
}

export interface Editor05Labels {
  title: string
  undo: string
  redo: string
  present: string
  slides: string
  slide: (n: number) => string
  addSlide: string
  deleteSlide: string
  canvas: string
  format: string
  addText: string
  addRect: string
  addEllipse: string
  /** What a shape on the canvas is called. */
  shapes: { rect: string; ellipse: string }
  fontSize: string
  bold: string
  italic: string
  align: string
  alignments: { left: string; center: string; right: string }
  color: string
  colors: Record<string, string>
  entrance: string
  entrances: Record<SlideEntrance, string>
  preview: string
  deleteElement: string
  notes: string
  notesPlaceholder: string
  newText: string
  presenting: string
  presentingHint: string
  previous: string
  next: string
  counter: (n: number, total: number) => string
}

export interface Editor05Props extends Omit<React.ComponentProps<'section'>, 'onChange'> {
  defaultSlides?: Slide[]
  /** Every edit, undo and redo. */
  onChange?: (slides: Slide[]) => void
  labels?: Partial<Editor05Labels>
}

const defaultLabels: Editor05Labels = {
  title: 'Quarterly review',
  undo: 'Undo',
  redo: 'Redo',
  present: 'Present',
  slides: 'Slides',
  slide: (n) => `Slide ${n}`,
  addSlide: 'Add slide',
  deleteSlide: 'Delete slide',
  canvas: 'Slide canvas',
  format: 'Format',
  addText: 'Add text',
  addRect: 'Add rectangle',
  addEllipse: 'Add ellipse',
  shapes: { rect: 'Rectangle', ellipse: 'Ellipse' },
  fontSize: 'Font size',
  bold: 'Bold',
  italic: 'Italic',
  align: 'Alignment',
  alignments: { left: 'Align left', center: 'Align center', right: 'Align right' },
  color: 'Color',
  colors: {
    'var(--foreground)': 'Text',
    'var(--primary)': 'Primary',
    'var(--chart-2)': 'Chart 2',
    'var(--chart-4)': 'Chart 4',
    'var(--chart-5)': 'Chart 5',
  },
  entrance: 'Entrance',
  entrances: {
    none: 'None',
    fade: 'Fade',
    rise: 'Rise',
    draw: 'Draw outline',
    path: 'Fly along a path',
  },
  preview: 'Preview entrance',
  deleteElement: 'Delete element',
  notes: 'Presenter notes',
  notesPlaceholder: 'What to say on this slide',
  newText: 'Double-click to edit',
  presenting: 'Presenting',
  presentingHint: 'Arrow keys or Space move between slides. Escape ends the show.',
  previous: 'Previous slide',
  next: 'Next slide',
  counter: (n, total) => `${n} of ${total}`,
}

const W = 960
const H = 540
const COLORS = [
  'var(--foreground)',
  'var(--primary)',
  'var(--chart-2)',
  'var(--chart-4)',
  'var(--chart-5)',
]

const text = (
  id: string,
  value: string,
  box: [number, number, number, number],
  fontSize: number,
  more: Partial<SlideElement> = {},
): SlideElement => ({
  id,
  kind: 'text',
  x: box[0],
  y: box[1],
  width: box[2],
  height: box[3],
  rotation: 0,
  color: 'var(--foreground)',
  text: value,
  fontSize,
  align: 'left',
  entrance: 'none',
  ...more,
})

const defaultSlides: Slide[] = [
  {
    id: 's1',
    notes: 'Thank everyone for coming. Keep the intro under a minute.',
    elements: [
      {
        id: 'e1',
        kind: 'ellipse',
        x: 640,
        y: 90,
        width: 240,
        height: 240,
        rotation: 0,
        color: 'var(--primary)',
        entrance: 'draw',
      },
      text('e2', 'Quarterly review', [80, 190, 600, 90], 64, { bold: true, entrance: 'rise' }),
      text('e3', 'Q4 · Product and growth', [80, 290, 600, 50], 28, {
        color: 'var(--chart-2)',
        entrance: 'fade',
      }),
    ],
  },
  {
    id: 's2',
    notes: 'Spend most of the time on the second one: it moved activation by 9 points.',
    elements: [
      text('e4', 'Three things we shipped', [80, 60, 800, 70], 44, {
        bold: true,
        entrance: 'fade',
      }),
      ...[0, 1, 2].map<SlideElement>((i) => ({
        id: `e${5 + i}`,
        kind: 'rect',
        x: 80 + i * 280,
        y: 190,
        width: 240,
        height: 200,
        rotation: 0,
        color: COLORS[i + 1] as string,
        entrance: i === 1 ? 'path' : 'rise',
      })),
      text('e8', 'Search · Onboarding · Teams', [80, 420, 800, 50], 28, {
        align: 'center',
        italic: true,
      }),
    ],
  },
  {
    id: 's3',
    notes: 'Open the floor for questions.',
    elements: [
      text('e9', 'Thank you', [80, 220, 800, 100], 72, {
        bold: true,
        align: 'center',
        entrance: 'rise',
      }),
    ],
  },
]

const clamp = (v: number, min: number, max: number) => Math.min(max, Math.max(min, v))

function freeId(prefix: string, taken: Set<string>) {
  let n = taken.size
  while (taken.has(`${prefix}-${n}`)) n++
  return `${prefix}-${n}`
}

function useWidth(fallback: number) {
  const [node, setNode] = React.useState<HTMLElement | null>(null)
  const [width, setWidth] = React.useState(fallback)
  React.useEffect(() => {
    if (!node) return
    const observer = new ResizeObserver(([entry]) => {
      if (entry?.contentRect.width) setWidth(entry.contentRect.width)
    })
    observer.observe(node)
    return () => observer.disconnect()
  }, [node])
  return [setNode, width, node] as const
}

/** Undo history where one gesture (a press or a key and what follows) is one step. */
function useHistory<T>(initial: T, onChange?: (value: T) => void) {
  const [history, setHistory] = React.useState({ steps: [initial], at: 0 })
  const fresh = React.useRef(true)
  const commit = (next: typeof history) => {
    setHistory(next)
    onChange?.(next.steps[next.at] as T)
  }
  const edit = (value: T) => {
    const push = fresh.current
    fresh.current = false
    const { steps, at } = history
    commit(
      push
        ? { steps: [...steps.slice(0, at + 1), value], at: at + 1 }
        : { steps: steps.map((s, i) => (i === at ? value : s)), at },
    )
  }
  const go = (by: number) => {
    const at = clamp(history.at + by, 0, history.steps.length - 1)
    if (at !== history.at) commit({ ...history, at })
  }
  return {
    present: history.steps[history.at] as T,
    edit,
    undo: () => go(-1),
    redo: () => go(1),
    canUndo: history.at > 0,
    canRedo: history.at < history.steps.length - 1,
    gesture: () => {
      fresh.current = true
    },
  }
}

const inField = (target: EventTarget) =>
  target instanceof Element && !!target.closest('input, textarea, select, [contenteditable="true"]')

/**
 * How an element looks at a given scale. With `animate` it plays its entrance once as it mounts:
 * fade and rise through the Web Animations API, draw with Svg Draw tracing the outline, path with
 * Motion Path flying it in along a curve. Reduced motion shows it in place.
 */
function ElementView({
  element,
  scale,
  animate = false,
  delay = 0,
}: {
  element: SlideElement
  scale: number
  animate?: boolean
  delay?: number
}) {
  const reduced = useReducedMotion()
  const ref = React.useRef<HTMLDivElement>(null)
  const play = animate && !reduced
  const { entrance } = play ? element : { entrance: 'none' as const }

  React.useLayoutEffect(() => {
    const el = ref.current
    if (!el || typeof el.animate !== 'function' || (entrance !== 'fade' && entrance !== 'rise'))
      return
    const run = el.animate(
      entrance === 'fade'
        ? [{ opacity: 0 }, { opacity: 1 }]
        : [
            { opacity: 0, transform: 'translateY(12%)' },
            { opacity: 1, transform: 'none' },
          ],
      { duration: 600, delay, easing: 'cubic-bezier(0.2, 0.8, 0.2, 1)', fill: 'backwards' },
    )
    return () => run.cancel()
  }, [entrance, delay])

  const width = element.width * scale
  const height = element.height * scale
  let body: React.ReactNode =
    element.kind === 'text' ? (
      <div
        className="size-full overflow-hidden whitespace-pre-wrap break-words leading-tight"
        style={{
          fontSize: (element.fontSize ?? 32) * scale,
          fontWeight: element.bold ? 700 : 400,
          fontStyle: element.italic ? 'italic' : undefined,
          textAlign: element.align,
          color: element.color,
        }}
      >
        {element.text}
      </div>
    ) : entrance === 'draw' ? (
      <SvgDraw
        trigger="mount"
        duration={0.9}
        className="size-full"
        style={{ color: element.color }}
      >
        <svg viewBox={`0 0 ${width} ${height}`} className="size-full overflow-visible" aria-hidden>
          {element.kind === 'rect' ? (
            <rect
              x={1}
              y={1}
              width={width - 2}
              height={height - 2}
              rx={height * 0.08}
              fill="currentColor"
              stroke="currentColor"
              strokeWidth={2}
            />
          ) : (
            <ellipse
              cx={width / 2}
              cy={height / 2}
              rx={width / 2 - 1}
              ry={height / 2 - 1}
              fill="currentColor"
              stroke="currentColor"
              strokeWidth={2}
            />
          )}
        </svg>
      </SvgDraw>
    ) : (
      <div
        className={cn('size-full', element.kind === 'ellipse' ? 'rounded-full' : 'rounded-[8%]')}
        style={{ background: element.color }}
      />
    )
  if (entrance === 'path')
    body = (
      <MotionPath
        path={`M ${-width * 0.8} ${height * 1.8} C ${width * 0.1} ${height * 1.8} ${width * 0.2} ${height / 2} ${width / 2} ${height / 2}`}
        loop={false}
        rotate={false}
        duration={0.9}
        easing="cubic-bezier(0.2, 0.8, 0.2, 1)"
        className="size-full overflow-visible"
      >
        <div style={{ width, height }}>{body}</div>
      </MotionPath>
    )
  return (
    <div ref={ref} className="size-full">
      {body}
    </div>
  )
}

/** A whole slide at a scale, for thumbnails and the show. */
function SlideView({ slide, scale, animate }: { slide: Slide; scale: number; animate?: boolean }) {
  return (
    <div
      className="relative overflow-hidden bg-background"
      style={{ width: W * scale, height: H * scale }}
    >
      {slide.elements.map((el, i) => (
        <div
          key={el.id}
          className="absolute"
          style={{
            left: el.x * scale,
            top: el.y * scale,
            width: el.width * scale,
            height: el.height * scale,
            transform: `rotate(${el.rotation}deg)`,
          }}
        >
          <ElementView element={el} scale={scale} animate={animate} delay={i * 150} />
        </div>
      ))}
    </div>
  )
}

/**
 * A slides editor. Thumbnails on the left reorder by drag or keyboard; the canvas holds text and
 * shapes you move, resize and turn; a format bar sets size, weight, alignment and color; each
 * slide keeps presenter notes; and Present plays the deck full screen. Every element can have an
 * entrance (fade, rise, an outline drawn with Svg Draw, or a flight along a Motion Path) that
 * the preview button shows on the canvas and the show plays as each slide opens.
 *
 * Double-click a text, or press Enter on it, to type in it. Delete removes the selected element
 * (or the focused slide), Ctrl or ⌘ Z undoes and Shift redoes.
 */
function Editor05({
  defaultSlides: initialSlides = defaultSlides,
  onChange,
  labels: labelsProp,
  className,
  ...props
}: Editor05Props) {
  const labels = { ...defaultLabels, ...labelsProp }
  const id = React.useId()
  const history = useHistory(initialSlides, onChange)
  const slides = history.present
  const [slideId, setSlideId] = React.useState(initialSlides[0]?.id ?? '')
  const [selectedId, setSelectedId] = React.useState<string | null>(null)
  const [editingId, setEditingId] = React.useState<string | null>(null)
  const [preview, setPreview] = React.useState<{ id: string; run: number } | null>(null)
  const [showing, setShowing] = React.useState<number | null>(null)
  const [setCanvas, canvasWidth, canvas] = useWidth(W * 0.75)
  const s = canvasWidth / W

  const slide = slides.find((sl) => sl.id === slideId) ?? slides[0]
  const selected = slide?.elements.find((e) => e.id === selectedId)

  const setSlide = (next: Partial<Slide>) =>
    slide && history.edit(slides.map((sl) => (sl.id === slide.id ? { ...sl, ...next } : sl)))
  const setElement = (elementId: string, next: Partial<SlideElement>) =>
    slide &&
    setSlide({ elements: slide.elements.map((e) => (e.id === elementId ? { ...e, ...next } : e)) })

  const add = (kind: SlideElement['kind']) => {
    if (!slide) return
    const taken = new Set(slides.flatMap((sl) => sl.elements.map((e) => e.id)))
    const element: SlideElement =
      kind === 'text'
        ? text(freeId('el', taken), labels.newText, [280, 230, 400, 60], 32)
        : {
            id: freeId('el', taken),
            kind,
            x: 400,
            y: 190,
            width: 160,
            height: 160,
            rotation: 0,
            color: 'var(--primary)',
            entrance: 'none',
          }
    setSlide({ elements: [...slide.elements, element] })
    setSelectedId(element.id)
  }

  const removeElement = () => {
    if (!slide || !selected) return
    setSlide({ elements: slide.elements.filter((e) => e !== selected) })
    setSelectedId(null)
    // The focused element is gone: the canvas keeps the keys working.
    canvas?.focus()
  }

  const addSlide = () => {
    const taken = new Set(slides.map((sl) => sl.id))
    const next: Slide = { id: freeId('slide', taken), elements: [], notes: '' }
    const at = slides.findIndex((sl) => sl.id === slide?.id) + 1
    history.edit([...slides.slice(0, at), next, ...slides.slice(at)])
    setSlideId(next.id)
  }

  const removeSlide = (target: string) => {
    if (slides.length < 2) return
    const at = slides.findIndex((sl) => sl.id === target)
    const rest = slides.filter((sl) => sl.id !== target)
    history.edit(rest)
    if (target === slide?.id) setSlideId(rest[Math.max(0, at - 1)]?.id ?? '')
    canvas?.focus()
  }

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.defaultPrevented || inField(e.target)) return
    const mod = e.ctrlKey || e.metaKey
    const letter = e.key.toLowerCase()
    const thumb = (e.target as Element).closest<HTMLElement>('[data-slide-id]')
    if (mod && (letter === 'z' || letter === 'y')) {
      if (letter === 'y' || e.shiftKey) history.redo()
      else history.undo()
    } else if ((e.key === 'Delete' || e.key === 'Backspace') && thumb?.dataset.slideId)
      removeSlide(thumb.dataset.slideId)
    else if (e.key === 'Delete' || e.key === 'Backspace') removeElement()
    else if (
      e.key === 'Enter' &&
      selected?.kind === 'text' &&
      (e.target as Element).closest('[data-slot="transform-box"]')
    )
      setEditingId(selected.id)
    else return
    e.preventDefault()
  }

  const toBox = (el: SlideElement): TransformValue => ({
    x: el.x * s,
    y: el.y * s,
    width: el.width * s,
    height: el.height * s,
    rotation: el.rotation,
  })

  return (
    <section
      data-slot="block-editor-05"
      aria-labelledby={`${id}-title`}
      className={cn('@container w-full', className)}
      onKeyDown={onKeyDown}
      onPointerDownCapture={history.gesture}
      onKeyDownCapture={history.gesture}
      {...props}
    >
      <div className="mx-auto max-w-6xl px-4 py-10 @xl:px-6">
        <div className="overflow-clip rounded-2xl border bg-card shadow-sm">
          <header className="flex items-center gap-1 border-b px-3 py-2">
            <h2 id={`${id}-title`} className="me-auto truncate text-subheading">
              {labels.title}
            </h2>
            <Button
              variant="ghost"
              size="icon"
              className="size-8"
              aria-label={labels.undo}
              aria-keyshortcuts="Control+Z Meta+Z"
              disabled={!history.canUndo}
              onClick={history.undo}
            >
              <Undo2Icon />
            </Button>
            <Button
              variant="ghost"
              size="icon"
              className="size-8"
              aria-label={labels.redo}
              aria-keyshortcuts="Control+Shift+Z Meta+Shift+Z"
              disabled={!history.canRedo}
              onClick={history.redo}
            >
              <Redo2Icon />
            </Button>
            <Button
              size="sm"
              className="ms-2"
              onClick={() =>
                setShowing(
                  Math.max(
                    0,
                    slides.findIndex((sl) => sl.id === slide?.id),
                  ),
                )
              }
            >
              <PresentationIcon />
              {labels.present}
            </Button>
          </header>

          <div className="grid @3xl:grid-cols-[12rem_minmax(0,1fr)]">
            <nav
              aria-labelledby={`${id}-slides`}
              className="order-2 border-t p-2 @3xl:order-none @3xl:border-t-0 @3xl:border-e"
            >
              <div className="flex items-center px-1 pb-2">
                <h3 id={`${id}-slides`} className="me-auto font-medium text-sm">
                  {labels.slides}
                </h3>
                <Button
                  variant="ghost"
                  size="icon"
                  className="size-7"
                  aria-label={labels.addSlide}
                  onClick={addSlide}
                >
                  <PlusIcon />
                </Button>
                <Button
                  variant="ghost"
                  size="icon"
                  className="size-7"
                  aria-label={labels.deleteSlide}
                  disabled={slides.length < 2}
                  onClick={() => slide && removeSlide(slide.id)}
                >
                  <Trash2Icon />
                </Button>
              </div>
              <Sortable
                items={slides.map((sl) => sl.id)}
                onReorder={(ids) =>
                  history.edit(ids.flatMap((sid) => slides.find((sl) => sl.id === sid) ?? []))
                }
                aria-labelledby={`${id}-slides`}
                className="flex max-h-64 flex-col gap-2 overflow-y-auto p-1 @3xl:max-h-[32rem]"
              >
                {(sid, index) => {
                  const item = slides.find((sl) => sl.id === sid)
                  if (!item) return null
                  return (
                    <SortableItem
                      key={sid}
                      id={sid}
                      data-slide-id={sid}
                      aria-label={labels.slide(index + 1)}
                      aria-current={sid === slide?.id ? 'true' : undefined}
                      onClick={() => setSlideId(sid)}
                      onFocus={() => setSlideId(sid)}
                      className="items-start gap-2 border-transparent bg-transparent p-1 aria-[current]:bg-accent"
                    >
                      <span className="w-4 pt-0.5 text-end text-muted-foreground text-xs tabular-nums">
                        {index + 1}
                      </span>
                      <div className="pointer-events-none overflow-hidden rounded border shadow-xs">
                        <SlideView slide={item} scale={128 / W} />
                      </div>
                    </SortableItem>
                  )
                }}
              </Sortable>
            </nav>

            <div className="order-1 flex min-w-0 flex-col @3xl:order-none">
              <div
                role="toolbar"
                aria-label={labels.format}
                className="flex flex-wrap items-center gap-1 border-b px-2 py-1.5"
              >
                {(
                  [
                    ['text', labels.addText, TypeIcon],
                    ['rect', labels.addRect, SquareIcon],
                    ['ellipse', labels.addEllipse, CircleIcon],
                  ] as const
                ).map(([kind, label, Icon]) => (
                  <Button
                    key={kind}
                    variant="ghost"
                    size="icon"
                    className="size-8"
                    aria-label={label}
                    onClick={() => add(kind)}
                  >
                    <Icon />
                  </Button>
                ))}
                {selected && (
                  <>
                    <span aria-hidden className="mx-1 h-5 w-px bg-border" />
                    {selected.kind === 'text' && (
                      <>
                        <NumberField
                          aria-label={labels.fontSize}
                          value={selected.fontSize ?? 32}
                          min={8}
                          max={160}
                          step={2}
                          onValueChange={(v) =>
                            v !== null && setElement(selected.id, { fontSize: v })
                          }
                          className="h-8 w-28"
                        />
                        <ToggleGroup
                          type="multiple"
                          size="sm"
                          value={[
                            selected.bold ? 'bold' : '',
                            selected.italic ? 'italic' : '',
                          ].filter(Boolean)}
                          onValueChange={(v) =>
                            setElement(selected.id, {
                              bold: v.includes('bold'),
                              italic: v.includes('italic'),
                            })
                          }
                        >
                          <ToggleGroupItem value="bold" aria-label={labels.bold}>
                            <BoldIcon />
                          </ToggleGroupItem>
                          <ToggleGroupItem value="italic" aria-label={labels.italic}>
                            <ItalicIcon />
                          </ToggleGroupItem>
                        </ToggleGroup>
                        <ToggleGroup
                          type="single"
                          size="sm"
                          aria-label={labels.align}
                          value={selected.align ?? 'left'}
                          onValueChange={(v) =>
                            v && setElement(selected.id, { align: v as SlideElement['align'] })
                          }
                        >
                          <ToggleGroupItem value="left" aria-label={labels.alignments.left}>
                            <AlignLeftIcon />
                          </ToggleGroupItem>
                          <ToggleGroupItem value="center" aria-label={labels.alignments.center}>
                            <AlignCenterIcon />
                          </ToggleGroupItem>
                          <ToggleGroupItem value="right" aria-label={labels.alignments.right}>
                            <AlignRightIcon />
                          </ToggleGroupItem>
                        </ToggleGroup>
                      </>
                    )}
                    <ToggleGroup
                      type="single"
                      size="sm"
                      aria-label={labels.color}
                      value={selected.color}
                      onValueChange={(v) => v && setElement(selected.id, { color: v })}
                    >
                      {COLORS.map((color) => (
                        <ToggleGroupItem
                          key={color}
                          value={color}
                          aria-label={labels.colors[color] ?? color}
                        >
                          <span
                            className="size-4 rounded-full border"
                            style={{ background: color }}
                          />
                        </ToggleGroupItem>
                      ))}
                    </ToggleGroup>
                    <Select
                      value={selected.entrance}
                      onValueChange={(v) =>
                        setElement(selected.id, { entrance: v as SlideEntrance })
                      }
                    >
                      <SelectTrigger size="sm" aria-label={labels.entrance} className="w-40">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {(Object.keys(labels.entrances) as SlideEntrance[])
                          .filter((k) => k !== 'draw' || selected.kind !== 'text')
                          .map((k) => (
                            <SelectItem key={k} value={k}>
                              {labels.entrances[k]}
                            </SelectItem>
                          ))}
                      </SelectContent>
                    </Select>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="size-8"
                      aria-label={labels.preview}
                      disabled={selected.entrance === 'none'}
                      onClick={() => setPreview({ id: selected.id, run: (preview?.run ?? 0) + 1 })}
                    >
                      <PlayIcon />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="size-8"
                      aria-label={labels.deleteElement}
                      aria-keyshortcuts="Delete"
                      onClick={removeElement}
                    >
                      <Trash2Icon />
                    </Button>
                  </>
                )}
              </div>

              <div className="bg-muted/40 p-3 @xl:p-6">
                <section
                  ref={setCanvas}
                  tabIndex={-1}
                  aria-label={labels.canvas}
                  className="relative aspect-video w-full overflow-hidden rounded-md border bg-background shadow-sm outline-none"
                  onPointerDown={(e) => {
                    if (e.target === e.currentTarget) {
                      setSelectedId(null)
                      setEditingId(null)
                    }
                  }}
                >
                  {slide?.elements.map((el) =>
                    el.id === editingId ? (
                      <div
                        key={el.id}
                        className="absolute outline-2 outline-primary"
                        style={{
                          left: el.x * s,
                          top: el.y * s,
                          width: el.width * s,
                          height: el.height * s,
                          transform: `rotate(${el.rotation}deg)`,
                        }}
                      >
                        <EditableText
                          element={el}
                          scale={s}
                          onDone={(value) => {
                            setEditingId(null)
                            if (value !== el.text) setElement(el.id, { text: value })
                          }}
                        />
                      </div>
                    ) : (
                      <TransformBox
                        key={el.id}
                        aria-label={el.kind === 'text' ? (el.text ?? '') : labels.shapes[el.kind]}
                        value={toBox(el)}
                        selected={el.id === selectedId}
                        onSelectedChange={(on) => on && setSelectedId(el.id)}
                        onValueChange={(box) =>
                          setElement(el.id, {
                            x: Math.round(box.x / s),
                            y: Math.round(box.y / s),
                            width: Math.round(box.width / s),
                            height: Math.round(box.height / s),
                            rotation: Math.round(box.rotation),
                          })
                        }
                        onDoubleClick={() => el.kind === 'text' && setEditingId(el.id)}
                        minSize={12}
                      >
                        <ElementView
                          key={preview?.id === el.id ? preview.run : 0}
                          element={el}
                          scale={s}
                          animate={preview?.id === el.id}
                        />
                      </TransformBox>
                    ),
                  )}
                </section>
              </div>

              <div className="border-t p-3">
                <label htmlFor={`${id}-notes`} className="mb-1.5 block font-medium text-sm">
                  {labels.notes}
                </label>
                <Textarea
                  id={`${id}-notes`}
                  // Remounts on undo and on another slide, so the field shows that slide's notes.
                  key={`${slide?.id}:${slide?.notes}`}
                  defaultValue={slide?.notes}
                  placeholder={labels.notesPlaceholder}
                  rows={2}
                  onBlur={(e) =>
                    e.currentTarget.value !== slide?.notes &&
                    setSlide({ notes: e.currentTarget.value })
                  }
                />
              </div>
            </div>
          </div>
        </div>
      </div>

      <Show slides={slides} index={showing} onIndexChange={setShowing} labels={labels} />
    </section>
  )
}

/** A text being typed in. It reports its words when it loses focus or on Escape. */
function EditableText({
  element,
  scale,
  onDone,
}: {
  element: SlideElement
  scale: number
  onDone: (text: string) => void
}) {
  const ref = React.useRef<HTMLDivElement>(null)
  React.useEffect(() => {
    const el = ref.current
    if (!el) return
    el.focus()
    // Puts the caret at the end, where typing usually picks up.
    const range = document.createRange()
    range.selectNodeContents(el)
    range.collapse(false)
    window.getSelection()?.removeAllRanges()
    window.getSelection()?.addRange(range)
  }, [])
  return (
    // biome-ignore lint/a11y/useSemanticElements: typing in place keeps the text's own size, weight and alignment
    <div
      ref={ref}
      role="textbox"
      aria-multiline
      tabIndex={0}
      contentEditable
      suppressContentEditableWarning
      onBlur={(e) =>
        onDone((e.currentTarget.innerText ?? e.currentTarget.textContent ?? '').replace(/\n$/, ''))
      }
      onKeyDown={(e) => {
        if (e.key === 'Escape') {
          e.preventDefault()
          e.currentTarget.blur()
        }
      }}
      className="size-full cursor-text whitespace-pre-wrap break-words leading-tight outline-none"
      style={{
        fontSize: (element.fontSize ?? 32) * scale,
        fontWeight: element.bold ? 700 : 400,
        fontStyle: element.italic ? 'italic' : undefined,
        textAlign: element.align,
        color: element.color,
      }}
    >
      {element.text}
    </div>
  )
}

/** The deck full screen, one slide at a time, each playing its entrances as it opens. */
function Show({
  slides,
  index,
  onIndexChange,
  labels,
}: {
  slides: Slide[]
  index: number | null
  onIndexChange: (index: number | null) => void
  labels: Editor05Labels
}) {
  const [setFrame, width] = useWidth(W)
  const slide = index === null ? undefined : slides[index]
  const go = (by: number) =>
    index !== null && onIndexChange(clamp(index + by, 0, slides.length - 1))
  return (
    <Dialog open={index !== null} onOpenChange={(open) => !open && onIndexChange(null)}>
      <DialogContent
        // No zoom as it opens: Motion Path measures where the slide sits, and a scaling dialog throws it off.
        className="flex h-[100dvh] max-h-none w-screen max-w-none flex-col gap-3 rounded-none border-0 bg-black p-4 text-white data-[state=open]:zoom-in-100! sm:max-w-none"
        onKeyDown={(e) => {
          // The show takes every key, so none of them edits the deck behind it.
          e.stopPropagation()
          const by = {
            ArrowRight: 1,
            ArrowDown: 1,
            PageDown: 1,
            ' ': 1,
            ArrowLeft: -1,
            ArrowUp: -1,
            PageUp: -1,
          }[e.key]
          // Space on a button presses it; everything else moves through the deck.
          if (by && !(e.key === ' ' && (e.target as Element).closest('button'))) {
            e.preventDefault()
            go(by)
          } else if (e.key === 'Home' || e.key === 'End') {
            e.preventDefault()
            onIndexChange(e.key === 'Home' ? 0 : slides.length - 1)
          }
        }}
      >
        <DialogTitle className="sr-only">{labels.presenting}</DialogTitle>
        <DialogDescription className="sr-only">{labels.presentingHint}</DialogDescription>
        <div className="flex min-h-0 flex-1 items-center justify-center">
          <div ref={setFrame} className="aspect-video w-full max-w-[calc((100dvh-7rem)*16/9)]">
            {slide && <SlideView key={slide.id} slide={slide} scale={width / W} animate />}
          </div>
        </div>
        <div className="flex items-center justify-center gap-3">
          <Button
            variant="ghost"
            size="icon"
            className="text-white hover:bg-white/10 hover:text-white"
            aria-label={labels.previous}
            disabled={!index}
            onClick={() => go(-1)}
          >
            <ChevronLeftIcon />
          </Button>
          <span aria-live="polite" className="text-sm text-white/70 tabular-nums">
            {index !== null && labels.counter(index + 1, slides.length)}
          </span>
          <Button
            variant="ghost"
            size="icon"
            className="text-white hover:bg-white/10 hover:text-white"
            aria-label={labels.next}
            disabled={index === null || index >= slides.length - 1}
            onClick={() => go(1)}
          >
            <ChevronRightIcon />
          </Button>
        </div>
        {slide?.notes && (
          <p className="mx-auto max-w-2xl text-center text-sm text-white/60">{slide.notes}</p>
        )}
      </DialogContent>
    </Dialog>
  )
}

export { Editor05 }
