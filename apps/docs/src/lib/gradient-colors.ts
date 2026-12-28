import type { GradientSurfaceFinish, GradientSurfaceShape } from '@/components/ui/gradient-surface'
import { formatOklch, hexToOklch, parseOklch } from './color'

/**
 * Colors for the gradient studio, worked out in OKLCH: its lightness steps look even and a hue
 * turn keeps the lightness, which HSL does not. Plus the code and the prompt the studio copies.
 */

export const harmonies = {
  theme: 'From the theme',
  monochromatic: 'Monochromatic',
  analogous: 'Analogous',
  complementary: 'Complementary',
  accent: 'Accent',
} as const

export type Harmony = keyof typeof harmonies

/** What a gradient surface takes when no colors are passed. */
export const themeColors = [1, 2, 3, 4, 5].map((i) => `var(--chart-${i})`)

const clamp = (x: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, x))

// Past about 0.22 most hues leave sRGB, and the browser would clip them to a different color.
const color = (l: number, c: number, h: number) =>
  formatOklch({ l: clamp(l, 0.15, 0.96), c: clamp(c, 0, 0.22), h: (h + 360) % 360 })

/** Three to five colors from one base color, `#rrggbb` as a color input gives it. */
export function harmonyColors(harmony: Harmony, base: string): string[] {
  const { l, c, h } = parseOklch(hexToOklch(base)) ?? { l: 0.6, c: 0.15, h: 260 }
  // A gray base has no hue to turn, so give it a little color to work with.
  const chroma = Math.max(c, 0.06)
  const mid = clamp(l, 0.45, 0.8)
  switch (harmony) {
    case 'theme':
      return themeColors
    case 'monochromatic':
      return [0.3, 0.48, 0.66, 0.86].map((step, i) =>
        color(step, chroma * ([0.7, 1, 0.9, 0.45][i] ?? 1), h),
      )
    case 'analogous':
      return [-50, -25, 0, 25, 50].map((turn, i) => color(mid + (i - 2) * 0.05, chroma, h + turn))
    case 'complementary':
      return [
        color(mid - 0.22, chroma * 0.8, h),
        color(mid, chroma, h),
        color(mid + 0.06, chroma, h + 180),
        color(mid + 0.2, chroma * 0.6, h + 180),
      ]
    case 'accent':
      return [color(0.2, 0.02, h), color(mid, Math.max(chroma, 0.14), h), color(0.93, 0.015, h)]
  }
}

export interface GradientSettings {
  /** Leave out for the theme's chart colors. */
  colors?: string[]
  shape: GradientSurfaceShape
  surface: GradientSurfaceFinish
  texture: number
  scale: number
  speed: number
  seed: number
}

const defaults: Omit<GradientSettings, 'colors'> = {
  shape: 'mesh',
  surface: 'grain',
  texture: 0.5,
  scale: 1,
  speed: 1,
  seed: 0,
}

/** The props that differ from the component's defaults, in the order the props table lists them. */
function changedProps(s: GradientSettings): string[] {
  const props: string[] = []
  if (s.colors && s.colors.join() !== themeColors.join()) {
    props.push(`colors={[${s.colors.map((c) => `'${c}'`).join(', ')}]}`)
  }
  for (const key of Object.keys(defaults) as (keyof typeof defaults)[]) {
    const value = s[key]
    if (typeof value === 'string') {
      if (value !== defaults[key]) props.push(`${key}="${value}"`)
      continue
    }
    // Slider steps add float noise, like 0.35000000000000003.
    const rounded = Math.round(value * 100) / 100
    if (rounded !== defaults[key]) props.push(`${key}={${rounded}}`)
  }
  return props
}

/** The JSX for these settings, sized with a class so it shows before it is placed. */
export function gradientCode(s: GradientSettings): string {
  const props = [...changedProps(s), 'className="h-96 rounded-xl"']
  return `<GradientSurface\n${props.map((p) => `  ${p}\n`).join('')}/>`
}

/** A short request for a coding agent that pins the exact props. */
export function gradientPrompt(s: GradientSettings): string {
  return [
    'Add a textured gradient background with the gradient-surface component from uiness (install: npx shadcn@latest add @uiness/gradient-surface). Use exactly these props:',
    '',
    gradientCode(s),
    '',
    'Keep the surface texture: a perfectly smooth gradient looks like plastic and bands on wide screens, and the texture is what makes it look made. Size it with className and put content inside it. Check that text on it reaches 4.5:1 contrast against its lightest and darkest parts, and use one gradient like this per page.',
  ].join('\n')
}
