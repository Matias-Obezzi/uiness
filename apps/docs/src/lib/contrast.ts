import { parseOklch } from './color'

/**
 * Contrast between theme colors, straight from their oklch values: the WCAG 2 ratio the law
 * and most audits still use, APCA's Lc that reads closer to how eyes see text, and the OKLab
 * distance that tells chart colors apart. Pure functions, so tests can check every theme.
 */

type Rgb = [number, number, number]

const toGamma = (x: number) => (x <= 0.0031308 ? 12.92 * x : 1.055 * x ** (1 / 2.4) - 0.055)
const toLinear = (x: number) => (x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4)
const clamp = (x: number) => Math.min(1, Math.max(0, x))

const alphaOf = (alpha?: string) =>
  alpha === undefined ? 1 : alpha.endsWith('%') ? Number.parseFloat(alpha) / 100 : Number(alpha)

/** OKLab coordinates, for distances between colors. */
export function oklab(value: string): Rgb {
  const c = parseOklch(value)
  if (!c) throw new Error(`Not an oklch color: ${value}`)
  const rad = (c.h * Math.PI) / 180
  return [c.l, c.c * Math.cos(rad), c.c * Math.sin(rad)]
}

/** Gamma encoded sRGB in 0..1, clipped to the gamut the way a screen shows it. */
function srgb(value: string): Rgb {
  const [L, a, b] = oklab(value)
  const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3
  const m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3
  const s = (L - 0.0894841775 * a - 1.291485548 * b) ** 3
  return [
    4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
    -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
    -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s,
  ].map((x) => clamp(toGamma(x))) as Rgb
}

/**
 * The color as it lands on `background`: a translucent border or a tinted surface is mixed
 * in gamma space, like browsers composite. `background` itself must be opaque.
 */
function onto(value: string, background: string): Rgb {
  const alpha = alphaOf(parseOklch(value)?.alpha)
  const fg = srgb(value)
  if (alpha >= 1) return fg
  const bg = srgb(background)
  return fg.map((x, i) => x * alpha + (bg[i] ?? 0) * (1 - alpha)) as Rgb
}

const luminance = ([r, g, b]: Rgb) =>
  0.2126 * toLinear(r) + 0.7152 * toLinear(g) + 0.0722 * toLinear(b)

/** WCAG 2 contrast ratio, 1 to 21. Text needs 4.5 (3 when large), controls and focus rings 3. */
export function contrastRatio(foreground: string, background: string) {
  const a = luminance(onto(foreground, background))
  const b = luminance(srgb(background))
  return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05)
}

// APCA-W3 0.0.98G-4g constants, from the reference implementation.
const apcaY = ([r, g, b]: Rgb) => {
  const y = 0.2126729 * r ** 2.4 + 0.7151522 * g ** 2.4 + 0.072175 * b ** 2.4
  // biome-ignore lint/suspicious/noApproximativeNumericConstant: APCA's exponent is 1.414 exactly, not √2
  return y < 0.022 ? y + (0.022 - y) ** 1.414 : y
}

/** APCA Lc from gamma encoded sRGB: positive for dark text on light, negative for light on dark. */
export function apcaFromRgb(text: Rgb, background: Rgb) {
  const t = apcaY(text)
  const b = apcaY(background)
  if (Math.abs(b - t) < 0.0005) return 0
  if (b > t) {
    const s = (b ** 0.56 - t ** 0.57) * 1.14
    return s < 0.1 ? 0 : (s - 0.027) * 100
  }
  const s = (b ** 0.65 - t ** 0.62) * 1.14
  return s > -0.1 ? 0 : (s + 0.027) * 100
}

/** APCA Lc between two theme colors. Body text wants |Lc| 75, large text 60, UI parts 45. */
export function apca(text: string, background: string) {
  return apcaFromRgb(onto(text, background), srgb(background))
}

/** Distance in OKLab, times 100. About 2 is the smallest step people notice side by side. */
export function deltaEOK(a: string, b: string) {
  const [l1, a1, b1] = oklab(a)
  const [l2, a2, b2] = oklab(b)
  return Math.hypot(l1 - l2, a1 - a2, b1 - b2) * 100
}

/**
 * Chart colors closer than this read as one series in a legend. 8 lets a five step ramp of one
 * hue pass (lightness 0.1 apart is about 10) and catches near twins, like the amber next to
 * yellow (7.5) the default light theme used to ship.
 */
export const MIN_CHART_DELTA = 8

export interface ContrastPair {
  label: string
  fg: string
  bg: string
  /** 4.5 for text, 3 for focus rings and other non-text parts. */
  min: number
}

/** The pairs a theme has to get right, by variable name. */
export const contrastPairs: ContrastPair[] = [
  { label: 'Text on background', fg: 'foreground', bg: 'background', min: 4.5 },
  { label: 'Muted text on background', fg: 'muted-foreground', bg: 'background', min: 4.5 },
  { label: 'Muted text on muted', fg: 'muted-foreground', bg: 'muted', min: 4.5 },
  { label: 'Text on card', fg: 'card-foreground', bg: 'card', min: 4.5 },
  { label: 'Text on popover', fg: 'popover-foreground', bg: 'popover', min: 4.5 },
  { label: 'Primary button', fg: 'primary-foreground', bg: 'primary', min: 4.5 },
  { label: 'Secondary button', fg: 'secondary-foreground', bg: 'secondary', min: 4.5 },
  { label: 'Accent', fg: 'accent-foreground', bg: 'accent', min: 4.5 },
  { label: 'Error text', fg: 'destructive', bg: 'background', min: 4.5 },
  { label: 'Sidebar text', fg: 'sidebar-foreground', bg: 'sidebar', min: 4.5 },
  { label: 'Focus ring', fg: 'ring', bg: 'background', min: 3 },
]

export interface ContrastResult extends ContrastPair {
  ratio: number
  lc: number
  pass: boolean
}

export function checkContrast(vars: Record<string, string>): ContrastResult[] {
  return contrastPairs.map((pair) => {
    const fg = vars[pair.fg] ?? ''
    const bg = vars[pair.bg] ?? ''
    const ratio = contrastRatio(fg, bg)
    return { ...pair, ratio, lc: apca(fg, bg), pass: ratio >= pair.min }
  })
}

/** The closest two chart colors, to compare with MIN_CHART_DELTA. */
export function closestCharts(vars: Record<string, string>) {
  const charts = [1, 2, 3, 4, 5].map((i) => vars[`chart-${i}`] ?? '')
  let closest = { a: 0, b: 0, delta: Number.POSITIVE_INFINITY }
  charts.forEach((x, i) => {
    charts.slice(i + 1).forEach((y, j) => {
      const delta = deltaEOK(x, y)
      if (delta < closest.delta) closest = { a: i + 1, b: i + j + 2, delta }
    })
  })
  return closest
}
