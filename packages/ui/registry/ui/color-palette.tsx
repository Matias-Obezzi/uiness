'use client'

import { LockIcon, LockOpenIcon, ShuffleIcon } from 'lucide-react'
import * as React from 'react'
import { Button } from '@/components/ui/button'
import {
  ColorPicker,
  formatColor,
  parseColor,
  type RGBA,
  contrastRatio as rgbaContrast,
} from '@/components/ui/color-picker'
import { CopyButton } from '@/components/ui/copy-button'
import { KbdGroup } from '@/components/ui/kbd'
import { SegmentedControl, SegmentedControlItem } from '@/components/ui/segmented-control'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { useLabels } from '@/lib/labels'
import { cn } from '@/lib/utils'

/* -------------------------------------------------------------------------------------------------
 * Color math. Strings in, hex out, with OKLCH in between. No library.
 * -----------------------------------------------------------------------------------------------*/

/** Lightness 0 to 1, chroma from 0 (about 0.37 at most in sRGB), hue 0 to 360. */
export interface Oklch {
  l: number
  c: number
  h: number
}

export type HarmonyKind =
  | 'complementary'
  | 'analogous'
  | 'triadic'
  | 'split'
  | 'tetradic'
  | 'monochrome'

export const TONE_STEPS = [50, 100, 200, 300, 400, 500, 600, 700, 800, 900, 950] as const
export type ToneStep = (typeof TONE_STEPS)[number]

function rgba(color: string): RGBA {
  const parsed = parseColor(color)
  if (!parsed) throw new TypeError(`Not a color: ${color}`)
  return parsed
}

const toLinear = (c: number) => {
  const x = c / 255
  return x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4
}
const fromLinear = (x: number) =>
  Math.min(1, Math.max(0, x <= 0.0031308 ? 12.92 * x : 1.055 * x ** (1 / 2.4) - 0.055)) * 255

/** A color in OKLCH. Greys get hue 0. Throws on a string that is not a color. */
export function toOklch(color: string): Oklch {
  const { r, g, b } = rgba(color)
  const [lr, lg, lb] = [toLinear(r), toLinear(g), toLinear(b)]
  const l = Math.cbrt(0.4122214708 * lr + 0.5363325363 * lg + 0.0514459929 * lb)
  const m = Math.cbrt(0.2119034982 * lr + 0.6806995451 * lg + 0.1073969566 * lb)
  const s = Math.cbrt(0.0883024619 * lr + 0.2817188376 * lg + 0.6299787005 * lb)
  const L = 0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s
  const A = 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s
  const B = 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s
  const C = Math.sqrt(A * A + B * B)
  const H = ((Math.atan2(B, A) * 180) / Math.PI + 360) % 360
  return { l: L, c: C, h: C < 1e-4 ? 0 : H }
}

/** Linear sRGB, not clipped, so out of gamut colors show as channels past 0 or 1. */
function oklchToLinear({ l, c, h }: Oklch): [number, number, number] {
  const hr = (h * Math.PI) / 180
  const A = c * Math.cos(hr)
  const B = c * Math.sin(hr)
  const lc = (l + 0.3963377774 * A + 0.2158037573 * B) ** 3
  const mc = (l - 0.1055613458 * A - 0.0638541728 * B) ** 3
  const sc = (l - 0.0894841775 * A - 1.291485548 * B) ** 3
  return [
    4.0767416621 * lc - 3.3077115913 * mc + 0.2309699292 * sc,
    -1.2684380046 * lc + 2.6097574011 * mc - 0.3413193965 * sc,
    -0.0041960863 * lc - 0.7034186147 * mc + 1.707614701 * sc,
  ]
}

const inGamut = (rgb: number[]) => rgb.every((v) => v >= -1e-4 && v <= 1 + 1e-4)

/**
 * Hex of an OKLCH color. Past the edge of sRGB the chroma is lowered until it fits, which keeps
 * the lightness and hue; clipping each channel would shift both.
 */
function oklchToHex(color: Oklch): string {
  const l = Math.min(1, Math.max(0, color.l))
  let c = color.c
  if (!inGamut(oklchToLinear({ ...color, l }))) {
    let lo = 0
    let hi = c
    for (let i = 0; i < 20; i++) {
      const mid = (lo + hi) / 2
      if (inGamut(oklchToLinear({ l, c: mid, h: color.h }))) lo = mid
      else hi = mid
    }
    c = lo
  }
  const [r, g, b] = oklchToLinear({ l, c, h: color.h })
  return formatColor({ r: fromLinear(r), g: fromLinear(g), b: fromLinear(b), a: 1 }, 'hex')
}

const hexOf = (color: string) => formatColor({ ...rgba(color), a: 1 }, 'hex')

/** The index of the value nearest to `target`. */
const nearest = (values: readonly number[], target: number) =>
  values.reduce(
    (best, v, i) => (Math.abs(v - target) < Math.abs((values[best] as number) - target) ? i : best),
    0,
  )

/** WCAG 2 contrast ratio of a text color on a background, 1 to 21. */
export function contrastRatio(foreground: string, background: string): number {
  return rgbaContrast(rgba(foreground), { ...rgba(background), a: 1 })
}

/**
 * APCA lightness contrast (Lc) of text on a background, the candidate for WCAG 3. Positive for
 * dark text on light, negative for light on dark; about 60 suits body text, 75 or more is better.
 */
export function apcaContrast(text: string, background: string): number {
  // APCA 0.0.98G-4g constants.
  const y = ({ r, g, b }: RGBA) => {
    const v =
      0.2126729 * (r / 255) ** 2.4 + 0.7151522 * (g / 255) ** 2.4 + 0.072175 * (b / 255) ** 2.4
    // biome-ignore lint/suspicious/noApproximativeNumericConstant: APCA's own constant, not the square root of 2
    return v > 0.022 ? v : v + (0.022 - v) ** 1.414
  }
  const yt = y(rgba(text))
  const yb = y(rgba(background))
  if (Math.abs(yb - yt) < 0.0005) return 0
  if (yb > yt) {
    const sapc = (yb ** 0.56 - yt ** 0.57) * 1.14
    return sapc < 0.1 ? 0 : (sapc - 0.027) * 100
  }
  const sapc = (yb ** 0.65 - yt ** 0.62) * 1.14
  return sapc > -0.1 ? 0 : (sapc + 0.027) * 100
}

// Lightness of each step, close to Tailwind's own scales.
const TONE_L = [0.97, 0.93, 0.88, 0.81, 0.71, 0.62, 0.55, 0.49, 0.42, 0.38, 0.28]
// Chroma peaks mid scale and thins toward white and black, as in hand made scales.
const TONE_C = [0.1, 0.25, 0.45, 0.7, 0.9, 1, 1, 0.9, 0.75, 0.6, 0.45]

/**
 * Eleven shades of a color, 50 (lightest) to 950, as hex. Lightness is set per step in OKLCH and
 * the hue kept, so every step reads as the same color. The step nearest the color's own lightness
 * is the color itself.
 */
export function tonalScale(base: string): Record<ToneStep, string> {
  const o = toOklch(base)
  const own = nearest(TONE_L, o.l)
  const peak = o.c / (TONE_C[own] as number)
  return Object.fromEntries(
    TONE_STEPS.map((step, i) => [
      step,
      i === own
        ? hexOf(base)
        : oklchToHex({ l: TONE_L[i] as number, c: peak * (TONE_C[i] as number), h: o.h }),
    ]),
  ) as Record<ToneStep, string>
}

const HUE_OFFSETS: Record<Exclude<HarmonyKind, 'monochrome'>, number[]> = {
  complementary: [0, 180],
  analogous: [-30, 0, 30],
  triadic: [0, 120, 240],
  split: [0, 150, 210],
  tetradic: [0, 90, 180, 270],
}
const MONO_L = [0.3, 0.45, 0.6, 0.75, 0.9]

/**
 * Colors that go with a base, as hex: turned around the OKLCH hue wheel, or for monochrome five
 * lightnesses of one hue. Lightness and chroma stay, so the colors carry the same weight. The base
 * is always one of them, as given.
 */
export function harmony(base: string, kind: HarmonyKind): string[] {
  const o = toOklch(base)
  if (kind === 'monochrome') {
    const own = nearest(MONO_L, o.l)
    return MONO_L.map((l, i) => (i === own ? hexOf(base) : oklchToHex({ ...o, l })))
  }
  return HUE_OFFSETS[kind].map((d) =>
    d === 0 ? hexOf(base) : oklchToHex({ ...o, h: (o.h + d + 360) % 360 }),
  )
}

/* -------------------------------------------------------------------------------------------------
 * Props
 * -----------------------------------------------------------------------------------------------*/

export interface ColorPaletteLabels {
  base: string
  harmony: string
  complementary: string
  analogous: string
  triadic: string
  split: string
  tetradic: string
  monochrome: string
  palette: string
  shuffle: string
  /** Name of a swatch's lock toggle. */
  lock: (color: string) => string
  /** Name of a copy button. */
  copy: (value: string) => string
  scale: string
  contrast: string
  text: string
  background: string
  white: string
  black: string
  normalText: string
  largeText: string
  pass: string
  fail: string
  export: string
}

export const defaultColorPaletteLabels: ColorPaletteLabels = {
  base: 'Base color',
  harmony: 'Harmony',
  complementary: 'Complementary',
  analogous: 'Analogous',
  triadic: 'Triadic',
  split: 'Split complementary',
  tetradic: 'Tetradic',
  monochrome: 'Monochrome',
  palette: 'Palette',
  shuffle: 'Shuffle',
  lock: (color: string) => `Lock ${color}`,
  copy: (value: string) => `Copy ${value}`,
  scale: 'Tonal scale',
  contrast: 'Contrast',
  text: 'Text',
  background: 'Background',
  white: 'White',
  black: 'Black',
  normalText: 'Normal text',
  largeText: 'Large text',
  pass: 'Pass',
  fail: 'Fail',
  export: 'Export',
}

const KINDS: HarmonyKind[] = [
  'complementary',
  'analogous',
  'triadic',
  'split',
  'tetradic',
  'monochrome',
]

type ExportFormat = 'css' | 'tailwind' | 'json'

export interface ColorPaletteProps extends Omit<React.ComponentProps<'div'>, 'onChange'> {
  /** The color the palette and the tonal scale grow from. Default violet. */
  defaultBase?: string
  /** The starting harmony. Default analogous. */
  defaultHarmony?: HarmonyKind
  /** Called with the palette, as hex, whenever it changes. */
  onValueChange?: (palette: string[]) => void
  /** Show the APCA lightness contrast next to the WCAG 2 ratio. */
  apca?: boolean
  /** Words to use instead of the English ones. A `LabelsProvider` sets them for the whole app. */
  labels?: Partial<ColorPaletteLabels>
}

function exportText(format: ExportFormat, palette: string[], scale: Record<ToneStep, string>) {
  if (format === 'json') return JSON.stringify({ palette, scale }, null, 2)
  const prefix = format === 'tailwind' ? '--color-' : '--'
  const lines = [
    ...palette.map((c, i) => `  ${prefix}palette-${i + 1}: ${c};`),
    ...TONE_STEPS.map((step) => `  ${prefix}primary-${step}: ${scale[step]};`),
  ]
  return `${format === 'tailwind' ? '@theme' : ':root'} {\n${lines.join('\n')}\n}`
}

/** Black or white, whichever reads better on a color. */
const inkOn = (color: string) =>
  contrastRatio('#ffffff', color) >= contrastRatio('#000000', color) ? '#ffffff' : '#000000'

/* -------------------------------------------------------------------------------------------------
 * ColorPalette
 * -----------------------------------------------------------------------------------------------*/

/**
 * Grows a palette from one color: a harmony around the OKLCH hue wheel and a tonal scale from 50
 * to 950. Lock the swatches you like and shuffle the rest with Space, check the contrast of any
 * two colors against WCAG, and export it all as CSS variables, a Tailwind theme or JSON.
 */
function ColorPalette({
  defaultBase = '#6d28d9',
  defaultHarmony = 'analogous',
  onValueChange,
  apca = false,
  labels: labelsProp,
  className,
  ...props
}: ColorPaletteProps) {
  const labels = useLabels('color-palette', defaultColorPaletteLabels, labelsProp)
  const [base, setBase] = React.useState(defaultBase)
  const [kind, setKind] = React.useState(defaultHarmony)
  const [colors, setColors] = React.useState(() => harmony(defaultBase, defaultHarmony))
  const [locked, setLocked] = React.useState<boolean[]>([])
  const [text, setText] = React.useState('white')
  const [background, setBackground] = React.useState('p0')
  const [format, setFormat] = React.useState<ExportFormat>('css')
  const scale = React.useMemo(() => tonalScale(base), [base])
  const baseId = React.useId()
  const harmonyId = React.useId()

  // A locked swatch keeps its color through every change.
  const regenerate = (nextBase: string, nextKind: HarmonyKind) => {
    const next = harmony(nextBase, nextKind).map((c, i) => (locked[i] ? (colors[i] ?? c) : c))
    setBase(nextBase)
    setKind(nextKind)
    setColors(next)
    setLocked(locked.slice(0, next.length))
    onValueChange?.(next)
  }

  const shuffle = () =>
    regenerate(
      oklchToHex({
        l: 0.5 + Math.random() * 0.3,
        c: 0.08 + Math.random() * 0.12,
        h: Math.random() * 360,
      }),
      kind,
    )

  // The colors the contrast check can compare, by a key that stays unique when two match.
  const options = [
    ...colors.map((c, i) => ({ key: `p${i}`, name: c, color: c })),
    ...TONE_STEPS.map((step) => ({
      key: `s${step}`,
      name: `${step} ${scale[step]}`,
      color: scale[step],
    })),
    { key: 'white', name: labels.white, color: '#ffffff' },
    { key: 'black', name: labels.black, color: '#000000' },
  ]
  // A pick that left with a shorter harmony falls back to the defaults.
  const textKey = options.some((o) => o.key === text) ? text : 'white'
  const backgroundKey = options.some((o) => o.key === background) ? background : 'p0'
  const fg = options.find((o) => o.key === textKey)?.color ?? '#ffffff'
  const bg = options.find((o) => o.key === backgroundKey)?.color ?? '#000000'
  const ratio = contrastRatio(fg, bg)
  const checks = [
    { name: `AA ${labels.normalText}`, pass: ratio >= 4.5 },
    { name: `AA ${labels.largeText}`, pass: ratio >= 3 },
    { name: `AAA ${labels.normalText}`, pass: ratio >= 7 },
    { name: `AAA ${labels.largeText}`, pass: ratio >= 4.5 },
  ]
  const output = exportText(format, colors, scale)

  return (
    <div
      data-slot="color-palette"
      className={cn('@container flex w-full flex-col gap-5', className)}
      {...props}
    >
      <div className="flex flex-wrap items-end gap-3">
        <div className="flex flex-col gap-1.5">
          <label htmlFor={baseId} className="font-medium text-muted-foreground text-xs">
            {labels.base}
          </label>
          <ColorPicker
            id={baseId}
            value={base}
            alpha={false}
            onValueChange={(next) => regenerate(next, kind)}
          />
        </div>
        <div className="flex flex-col gap-1.5">
          <span id={harmonyId} className="font-medium text-muted-foreground text-xs">
            {labels.harmony}
          </span>
          <Select value={kind} onValueChange={(next) => regenerate(base, next as HarmonyKind)}>
            <SelectTrigger aria-labelledby={harmonyId} className="w-48">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {KINDS.map((k) => (
                <SelectItem key={k} value={k}>
                  {labels[k]}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <Button variant="outline" onClick={shuffle} className="ml-auto">
          <ShuffleIcon />
          {labels.shuffle}
          <KbdGroup keys="space" aria-hidden />
        </Button>
      </div>

      {/* Focusable so Space shuffles once you click into it, as in Coolors, without taking Space
          from the rest of the page. */}
      <ul
        // biome-ignore lint/a11y/noNoninteractiveTabindex: it holds the Space shortcut
        tabIndex={0}
        aria-label={labels.palette}
        aria-keyshortcuts="Space"
        data-slot="color-palette-swatches"
        onKeyDown={(e) => {
          if (e.key !== ' ' || e.target !== e.currentTarget) return
          e.preventDefault()
          shuffle()
        }}
        className="grid grid-cols-[repeat(auto-fit,minmax(9rem,1fr))] gap-2 rounded-lg outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50"
      >
        {colors.map((color, i) => {
          const oklch = formatColor(rgba(color), 'oklch')
          return (
            <li
              // biome-ignore lint/suspicious/noArrayIndexKey: a swatch is its slot, and a lock belongs to the slot
              key={i}
              data-slot="color-palette-swatch"
              data-locked={locked[i] ? '' : undefined}
              className="flex flex-col overflow-hidden rounded-lg border bg-card"
            >
              <div className="relative h-24 @lg:h-32" style={{ background: color }}>
                <Button
                  variant="ghost"
                  size="icon"
                  aria-label={labels.lock(color)}
                  aria-pressed={!!locked[i]}
                  onClick={() =>
                    setLocked(colors.map((_, j) => (j === i ? !locked[j] : !!locked[j])))
                  }
                  className="absolute top-1.5 right-1.5 size-8 hover:bg-transparent aria-pressed:bg-background/30"
                  style={{ color: inkOn(color) }}
                >
                  {locked[i] ? <LockIcon /> : <LockOpenIcon />}
                </Button>
              </div>
              <div className="flex flex-col gap-0.5 p-1.5 pl-2.5">
                {[color, oklch].map((v, j) => (
                  <div key={v} className="flex items-center gap-1">
                    <span
                      className={cn(
                        'min-w-0 flex-1 truncate font-mono',
                        j === 0 ? 'text-sm' : 'text-[0.7rem] text-muted-foreground',
                      )}
                    >
                      {v}
                    </span>
                    <CopyButton value={v} label={labels.copy(v)} size="icon" className="size-7" />
                  </div>
                ))}
              </div>
            </li>
          )
        })}
      </ul>

      <section aria-label={labels.scale} className="flex flex-col gap-2">
        <h3 className="font-medium text-muted-foreground text-xs">{labels.scale}</h3>
        <ol
          data-slot="color-palette-scale"
          className="grid grid-cols-[repeat(auto-fit,minmax(3.25rem,1fr))] gap-1"
        >
          {TONE_STEPS.map((step) => (
            <li key={step} className="flex flex-col gap-1">
              <span
                className="flex h-12 items-end rounded-md p-1 font-medium text-[0.65rem] ring-1 ring-foreground/10 ring-inset"
                style={{ background: scale[step], color: inkOn(scale[step]) }}
              >
                {step}
              </span>
              <span className="truncate font-mono text-[0.6rem] text-muted-foreground">
                {scale[step]}
              </span>
            </li>
          ))}
        </ol>
      </section>

      <section
        aria-label={labels.contrast}
        data-slot="color-palette-contrast"
        className="grid gap-3 rounded-lg border p-3 @lg:grid-cols-2"
      >
        <div className="flex flex-col gap-3">
          <h3 className="font-medium text-muted-foreground text-xs">{labels.contrast}</h3>
          <div className="flex flex-wrap gap-3">
            <SwatchSelect
              label={labels.text}
              value={textKey}
              onChange={setText}
              options={options}
            />
            <SwatchSelect
              label={labels.background}
              value={backgroundKey}
              onChange={setBackground}
              options={options}
            />
          </div>
          <div className="flex items-baseline gap-3">
            <span className="font-semibold text-2xl tabular-nums" data-slot="color-palette-ratio">
              {ratio.toFixed(2)}:1
            </span>
            {apca && (
              <span className="text-muted-foreground text-sm tabular-nums">
                APCA Lc {apcaContrast(fg, bg).toFixed(1)}
              </span>
            )}
          </div>
          <ul className="grid grid-cols-2 gap-1.5">
            {checks.map((c) => (
              <li
                key={c.name}
                data-pass={c.pass ? '' : undefined}
                className="flex items-center justify-between gap-2 rounded-md bg-muted px-2 py-1 text-xs data-[pass]:bg-primary/10"
              >
                <span className="truncate">{c.name}</span>
                <span className="font-medium">{c.pass ? labels.pass : labels.fail}</span>
              </li>
            ))}
          </ul>
        </div>
        <div
          className="flex flex-col justify-center gap-2 rounded-md p-4 ring-1 ring-foreground/10 ring-inset"
          style={{ background: bg, color: fg }}
        >
          <p className="font-bold text-2xl">{labels.largeText}</p>
          <p className="text-sm">{labels.normalText}</p>
        </div>
      </section>

      <section aria-label={labels.export} className="flex flex-col gap-2">
        <SegmentedControl
          aria-label={labels.export}
          value={format}
          onValueChange={(next) => setFormat(next as ExportFormat)}
          size="sm"
        >
          <SegmentedControlItem value="css">CSS</SegmentedControlItem>
          <SegmentedControlItem value="tailwind">Tailwind</SegmentedControlItem>
          <SegmentedControlItem value="json">JSON</SegmentedControlItem>
        </SegmentedControl>
        <div className="flex items-start gap-2 rounded-md border bg-muted/50 p-2">
          <pre
            data-slot="color-palette-output"
            className="max-h-56 min-w-0 flex-1 overflow-auto font-mono text-xs"
          >
            {output}
          </pre>
          <CopyButton value={output} size="icon" className="size-8 shrink-0" />
        </div>
      </section>
    </div>
  )
}

function SwatchSelect({
  label,
  value,
  onChange,
  options,
}: {
  label: string
  value: string
  onChange: (key: string) => void
  options: { key: string; name: string; color: string }[]
}) {
  const id = React.useId()
  return (
    <div className="flex flex-col gap-1.5">
      <span id={id} className="text-xs">
        {label}
      </span>
      <Select value={value} onValueChange={onChange}>
        <SelectTrigger aria-labelledby={id} size="sm" className="w-44">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {options.map((o) => (
            <SelectItem key={o.key} value={o.key}>
              <span
                aria-hidden
                className="size-3.5 rounded-sm ring-1 ring-foreground/15 ring-inset"
                style={{ background: o.color }}
              />
              <span className="font-mono text-xs">{o.name}</span>
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  )
}

export { ColorPalette }
