'use client'

import * as React from 'react'
import { ChartEmpty, seriesColor } from '@/components/ui/chart'
import { useInView } from '@/hooks/use-in-view'
import { useReducedMotion } from '@/hooks/use-reduced-motion'
import { useLabels, useLocale } from '@/lib/labels'
import { cn } from '@/lib/utils'

export interface WordCloudLabels {
  /** Name of the cloud, from the number of words. */
  summary: (count: number) => string
  /** What a word reads out. The value comes formatted. */
  word: (text: string, value: string) => string
  /** The note under the cloud when some words did not fit. */
  more: (count: number) => string
}

export const defaultWordCloudLabels: WordCloudLabels = {
  summary: (count) => `Word cloud of ${count} ${count === 1 ? 'word' : 'words'}`,
  word: (text, value) => `${text}: ${value}`,
  more: (count) => `+${count} more`,
}

export interface WordCloudWord {
  text: string
  /** Weight of the word: its size grows with it. */
  value: number
  /** Words of the same group share a color, `var(--chart-1)` to `var(--chart-5)` in order of appearance. */
  group?: string
}

export interface PlacedWord {
  word: WordCloudWord
  /** Position of the word in the input, its identity. */
  index: number
  /** Center of the word, in pixels from the top left of the cloud. */
  x: number
  y: number
  /** Font size in pixels. */
  size: number
  /** Rotation in degrees. */
  rotate: number
  /** Where the value sits between the smallest and the largest, 0 to 1. */
  weight: number
}

export interface WordCloudLayoutOptions {
  /** Angles in degrees to pick from, one per word, at random from the seed. Default `[0]`. */
  rotations?: number[]
  /** Same seed, same words, same size: same layout. Default 1. */
  seed?: number
  /** Width of a text at a font size, in pixels. Defaults to a guess from its length. */
  measure?: (text: string, size: number) => number
  /** Smallest and largest font size. Default `[12, 48]`. */
  sizes?: [number, number]
}

// Room around each word, and the height of a line of text as a share of its font size.
const PAD = 2
const LINE = 1.1

/** A small seeded random generator (mulberry32), so a layout is the same on every run. */
function random(seed: number) {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

/**
 * Places the heaviest words first, each at the first free spot on an Archimedean spiral out from
 * the center, stretched to the shape of the box. A spot is free when the word's box, rotated,
 * stays inside and touches no word already placed. Words that find no spot come back in `overflow`.
 */
// shortcut: checks every placed box at every step, fine for a couple hundred words; use a grid or quadtree past that
export function layoutWordCloud(
  words: WordCloudWord[],
  width: number,
  height: number,
  {
    rotations = [0],
    seed = 1,
    measure = (text, size) => text.length * size * 0.6,
    sizes = [12, 48],
  }: WordCloudLayoutOptions = {},
): { placed: PlacedWord[]; overflow: WordCloudWord[] } {
  const items = words
    .map((word, index) => ({ word, index }))
    .filter(({ word }) => word.text && Number.isFinite(word.value))
    .sort((a, b) => b.word.value - a.word.value)
  const values = items.map((i) => i.word.value)
  const min = Math.min(...values)
  const max = Math.max(...values)
  const next = random(seed)
  const ratio = width / (height || 1)
  const boxes: { x0: number; y0: number; x1: number; y1: number }[] = []
  const placed: PlacedWord[] = []
  const overflow: WordCloudWord[] = []

  for (const { word, index } of items) {
    const weight = max === min ? 0.5 : (word.value - min) / (max - min)
    // Area, not height, follows the weight, so heavy words do not drown the rest.
    const size = sizes[0] + (sizes[1] - sizes[0]) * Math.sqrt(weight)
    const rotate = rotations[Math.floor(next() * rotations.length)] ?? 0
    const start = next() * Math.PI * 2
    const rad = (rotate * Math.PI) / 180
    const w = measure(word.text, size) + PAD * 2
    const h = size * LINE + PAD * 2
    const bw = Math.abs(w * Math.cos(rad)) + Math.abs(h * Math.sin(rad))
    const bh = Math.abs(w * Math.sin(rad)) + Math.abs(h * Math.cos(rad))
    let spot: { x: number; y: number } | null = null
    // Far enough out for the spiral to have swept the corners of the box.
    for (let t = 0; t < height * 0.75 && bw <= width && bh <= height; t += 0.1) {
      const x = width / 2 + ratio * t * Math.cos(start + t)
      const y = height / 2 + t * Math.sin(start + t)
      const box = { x0: x - bw / 2, y0: y - bh / 2, x1: x + bw / 2, y1: y + bh / 2 }
      if (box.x0 < 0 || box.y0 < 0 || box.x1 > width || box.y1 > height) continue
      if (boxes.some((b) => b.x0 < box.x1 && box.x0 < b.x1 && b.y0 < box.y1 && box.y0 < b.y1))
        continue
      boxes.push(box)
      spot = { x, y }
      break
    }
    if (spot) placed.push({ word, index, ...spot, size, rotate, weight })
    else overflow.push(word)
  }
  return { placed, overflow }
}

let context: CanvasRenderingContext2D | null | undefined
/** Width of a text in the font it is drawn in, from a canvas made once. */
function textWidth(text: string, size: number, font: string) {
  if (context === undefined) {
    try {
      context = document.createElement('canvas').getContext('2d')
    } catch {
      context = null
    }
  }
  if (!context) return text.length * size * 0.6
  context.font = `600 ${size}px ${font}`
  return context.measureText(text).width
}

const NO_ROTATION = [0]

export interface WordCloudProps extends Omit<React.ComponentProps<'div'>, 'children' | 'onSelect'> {
  words: WordCloudWord[]
  /** Height of the cloud in pixels. Default 320. */
  height?: number
  /** Angles in degrees to turn words by, picked per word: `[0, 90]` or `[-30, 0, 30]`. Default `[0]`. */
  rotations?: number[]
  /** Change it for another layout of the same words. Default 1. */
  seed?: number
  /** Called with a word when it is clicked, or pressed with Enter or Space. */
  onSelect?: (word: WordCloudWord) => void
  /** Called with the words that found no room, after every layout. */
  onOverflow?: (words: WordCloudWord[]) => void
  /** Extra Intl.NumberFormat options for values, for currency or units. */
  format?: Intl.NumberFormatOptions
  /** Locale of the formats. Defaults to the browser's. */
  locale?: string
  /** Shown in place of the cloud when there is no word. Default "No data". */
  empty?: React.ReactNode
  /** Words to use instead of the English ones. A `LabelsProvider` sets them for the whole app. */
  labels?: Partial<WordCloudLabels>
}

/**
 * Words sized by weight, packed in a spiral out from the center without overlapping, drawn as SVG
 * text. Color follows group when words have one, weight otherwise. Hovering or focusing a word
 * shows its value; clicking selects it. Words fly in from the center, and lay out again when the
 * box changes size.
 */
function WordCloud({
  words,
  height = 320,
  rotations = NO_ROTATION,
  seed = 1,
  onSelect,
  onOverflow,
  format,
  locale: localeProp,
  empty,
  labels: labelsProp,
  className,
  'aria-label': ariaLabel,
  ...props
}: WordCloudProps) {
  const labels = useLabels('word-cloud', defaultWordCloudLabels, labelsProp)
  const locale = useLocale(localeProp)
  const reduced = useReducedMotion()
  const root = React.useRef<HTMLDivElement>(null)
  const svg = React.useRef<SVGSVGElement>(null)
  const inView = useInView(root)
  const [box, setBox] = React.useState<{ width: number; font: string } | null>(null)
  const [active, setActive] = React.useState<number | null>(null)
  const [selected, setSelected] = React.useState<number | null>(null)
  const played = React.useRef<unknown>(null)
  const onOverflowRef = React.useRef(onOverflow)
  React.useLayoutEffect(() => {
    onOverflowRef.current = onOverflow
  })

  const numberFormat = React.useMemo(
    () => new Intl.NumberFormat(locale, { maximumFractionDigits: 2, ...format }),
    [locale, format],
  )
  const valid = words.filter((w) => w.text && Number.isFinite(w.value))
  const groups = [...new Set(valid.flatMap((w) => (w.group === undefined ? [] : [w.group])))]

  // Width and font are read after layout, then again (debounced) on every resize and once the fonts load.
  React.useEffect(() => {
    const el = root.current
    if (!el) return
    let timer = 0
    let alive = true
    const read = (force?: boolean) => {
      if (!alive) return
      const width = el.clientWidth
      const font = getComputedStyle(el).fontFamily
      setBox((b) => (!force && b?.width === width && b.font === font ? b : { width, font }))
    }
    const frame = requestAnimationFrame(() => read())
    const resize = new ResizeObserver(() => {
      window.clearTimeout(timer)
      timer = window.setTimeout(read, 150)
    })
    resize.observe(el)
    document.fonts?.ready.then(() => read(true))
    return () => {
      alive = false
      cancelAnimationFrame(frame)
      window.clearTimeout(timer)
      resize.disconnect()
    }
  }, [])

  const angles = rotations.join(',')
  const layout = React.useMemo(() => {
    if (!box?.width) return null
    const largest = Math.min(56, Math.max(20, box.width / 9))
    return layoutWordCloud(words, box.width, height, {
      rotations: angles.split(',').map(Number),
      seed,
      sizes: [12, largest],
      measure: (text, size) => textWidth(text, size, box.font),
    })
  }, [words, box, height, angles, seed])

  React.useEffect(() => {
    if (layout) onOverflowRef.current?.(layout.overflow)
  }, [layout])

  // Played once per set of words, before the first paint so they never flash in place.
  React.useLayoutEffect(() => {
    if (!layout || !box || !inView || reduced || played.current === words) return
    played.current = words
    const step = Math.min(20, 600 / Math.max(1, layout.placed.length))
    svg.current?.querySelectorAll<SVGGElement>('[data-slot=word-cloud-word]').forEach((el, i) => {
      const p = layout.placed[i]
      if (!p) return
      el.animate?.(
        [
          {
            transform: `translate(${box.width / 2 - p.x}px, ${height / 2 - p.y}px) scale(0.2)`,
            opacity: 0,
          },
          { transform: 'none', opacity: 1 },
        ],
        {
          duration: 700,
          delay: i * step,
          easing: 'cubic-bezier(0.22, 1, 0.36, 1)',
          fill: 'backwards',
        },
      )
    })
  }, [layout, box, height, inView, reduced, words])

  if (valid.length === 0) {
    return (
      <ChartEmpty height={height} className={className} {...props}>
        {empty}
      </ChartEmpty>
    )
  }

  const colorOf = (p: PlacedWord) =>
    groups.length
      ? seriesColor(Math.max(0, groups.indexOf(p.word.group ?? '')))
      : `color-mix(in oklab, var(--chart-1) ${Math.round(45 + 55 * p.weight)}%, var(--muted-foreground))`
  const readout = layout?.placed.find((p) => p.index === active)
  const hidden = layout?.overflow.length ?? 0
  const select = (p: PlacedWord) => {
    setSelected(p.index)
    onSelect?.(p.word)
  }

  return (
    <div
      ref={root}
      data-slot="word-cloud"
      className={cn('relative flex w-full min-w-0 flex-col gap-2', className)}
      {...props}
    >
      {/* biome-ignore lint/a11y/useSemanticElements: a fieldset cannot hold SVG; the words inside each carry their own name */}
      <svg
        ref={svg}
        role="group"
        aria-label={ariaLabel ?? labels.summary(valid.length)}
        width="100%"
        height={height}
        viewBox={box?.width ? `0 0 ${box.width} ${height}` : undefined}
        className="block overflow-visible"
        onPointerLeave={() => setActive(null)}
      >
        {layout?.placed.map((p) => (
          // biome-ignore lint/a11y/useSemanticElements: SVG text cannot sit in an HTML button; the group takes its role and keys
          <g
            key={p.index}
            role="button"
            tabIndex={0}
            aria-label={labels.word(p.word.text, numberFormat.format(p.word.value))}
            aria-pressed={selected === p.index}
            data-slot="word-cloud-word"
            data-selected={selected === p.index ? '' : undefined}
            opacity={active === null || active === p.index ? 1 : 0.3}
            style={{ transformBox: 'fill-box', transformOrigin: 'center' }}
            className="cursor-pointer outline-none transition-opacity duration-(--duration-fast,150ms) [&:focus-visible>text]:stroke-ring [&:focus-visible>text]:[stroke-width:2px] [&[data-selected]>text]:underline"
            onPointerEnter={() => setActive(p.index)}
            onFocus={() => setActive(p.index)}
            onBlur={() => setActive(null)}
            onClick={() => select(p)}
            onKeyDown={(event) => {
              if (event.key !== 'Enter' && event.key !== ' ') return
              event.preventDefault()
              select(p)
            }}
          >
            <text
              x={p.x}
              y={p.y}
              textAnchor="middle"
              dominantBaseline="central"
              fontSize={p.size}
              fontWeight={600}
              fill={colorOf(p)}
              paintOrder="stroke"
              transform={p.rotate ? `rotate(${p.rotate} ${p.x} ${p.y})` : undefined}
              className="select-none"
            >
              {p.word.text}
            </text>
          </g>
        ))}
      </svg>
      {readout && (
        <div
          aria-hidden
          data-slot="word-cloud-readout"
          className="pointer-events-none absolute top-2 left-2 rounded-md border bg-background/90 px-2 py-1 text-xs shadow-sm"
        >
          <span className="font-medium">{readout.word.text}</span>
          <span className="ml-2 text-muted-foreground tabular-nums">
            {numberFormat.format(readout.word.value)}
          </span>
        </div>
      )}
      {hidden > 0 && (
        <p data-slot="word-cloud-more" className="text-muted-foreground text-xs">
          {labels.more(hidden)}
        </p>
      )}
      <ul className="sr-only">
        {[...valid]
          .sort((a, b) => b.value - a.value)
          .map((w, i) => (
            // biome-ignore lint/suspicious/noArrayIndexKey: the same word may repeat
            <li key={i}>{labels.word(w.text, numberFormat.format(w.value))}</li>
          ))}
      </ul>
    </div>
  )
}

export { WordCloud }
