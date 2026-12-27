import { type FontName, fontPackages, fontUrl, fontVars } from './fonts'

/**
 * Theme presets for the themes page: a gray to build on, a color for primary actions and a
 * radius. Values are Tailwind's palette in oklch, the same scales shadcn/ui themes use, so a
 * copied theme drops into either. One exception: light muted text sits at 0.52 lightness, a
 * step darker than the 500 shade, so it reads at 4.5:1 on the soft surface as well.
 */

interface BaseColor {
  label: string
  /** Swatch shown in the picker. */
  swatch: string
  light: {
    fg: string
    primary: string
    soft: string
    mutedFg: string
    border: string
    ring: string
    sidebar: string
  }
  dark: { bg: string; card: string; primary: string; soft: string; mutedFg: string; ring: string }
}

export const baseColors = {
  neutral: {
    label: 'Neutral',
    swatch: 'oklch(0.556 0 0)',
    light: {
      fg: 'oklch(0.145 0 0)',
      primary: 'oklch(0.205 0 0)',
      soft: 'oklch(0.97 0 0)',
      mutedFg: 'oklch(0.52 0 0)',
      border: 'oklch(0.922 0 0)',
      ring: 'oklch(0.62 0 0)',
      sidebar: 'oklch(0.985 0 0)',
    },
    dark: {
      bg: 'oklch(0.145 0 0)',
      card: 'oklch(0.205 0 0)',
      primary: 'oklch(0.922 0 0)',
      soft: 'oklch(0.269 0 0)',
      mutedFg: 'oklch(0.708 0 0)',
      ring: 'oklch(0.556 0 0)',
    },
  },
  stone: {
    label: 'Stone',
    swatch: 'oklch(0.553 0.013 58.071)',
    light: {
      fg: 'oklch(0.147 0.004 49.25)',
      primary: 'oklch(0.216 0.006 56.043)',
      soft: 'oklch(0.97 0.001 106.424)',
      mutedFg: 'oklch(0.52 0.013 58.071)',
      border: 'oklch(0.923 0.003 48.717)',
      ring: 'oklch(0.62 0.01 56.259)',
      sidebar: 'oklch(0.985 0.001 106.423)',
    },
    dark: {
      bg: 'oklch(0.147 0.004 49.25)',
      card: 'oklch(0.216 0.006 56.043)',
      primary: 'oklch(0.923 0.003 48.717)',
      soft: 'oklch(0.268 0.007 34.298)',
      mutedFg: 'oklch(0.709 0.01 56.259)',
      ring: 'oklch(0.553 0.013 58.071)',
    },
  },
  zinc: {
    label: 'Zinc',
    swatch: 'oklch(0.552 0.016 285.938)',
    light: {
      fg: 'oklch(0.141 0.005 285.823)',
      primary: 'oklch(0.21 0.006 285.885)',
      soft: 'oklch(0.967 0.001 286.375)',
      mutedFg: 'oklch(0.52 0.016 285.938)',
      border: 'oklch(0.92 0.004 286.32)',
      ring: 'oklch(0.62 0.015 286.067)',
      sidebar: 'oklch(0.985 0 0)',
    },
    dark: {
      bg: 'oklch(0.141 0.005 285.823)',
      card: 'oklch(0.21 0.006 285.885)',
      primary: 'oklch(0.92 0.004 286.32)',
      soft: 'oklch(0.274 0.006 286.033)',
      mutedFg: 'oklch(0.705 0.015 286.067)',
      ring: 'oklch(0.552 0.016 285.938)',
    },
  },
  slate: {
    label: 'Slate',
    swatch: 'oklch(0.554 0.046 257.417)',
    light: {
      fg: 'oklch(0.129 0.042 264.695)',
      primary: 'oklch(0.208 0.042 265.755)',
      soft: 'oklch(0.968 0.007 247.896)',
      mutedFg: 'oklch(0.52 0.046 257.417)',
      border: 'oklch(0.929 0.013 255.508)',
      ring: 'oklch(0.62 0.04 256.788)',
      sidebar: 'oklch(0.984 0.003 247.858)',
    },
    dark: {
      bg: 'oklch(0.129 0.042 264.695)',
      card: 'oklch(0.208 0.042 265.755)',
      primary: 'oklch(0.929 0.013 255.508)',
      soft: 'oklch(0.279 0.041 260.031)',
      mutedFg: 'oklch(0.704 0.04 256.788)',
      ring: 'oklch(0.551 0.027 264.364)',
    },
  },
  gray: {
    label: 'Gray',
    swatch: 'oklch(0.551 0.027 264.364)',
    light: {
      fg: 'oklch(0.13 0.028 261.692)',
      primary: 'oklch(0.21 0.034 264.665)',
      soft: 'oklch(0.967 0.003 264.542)',
      mutedFg: 'oklch(0.52 0.027 264.364)',
      border: 'oklch(0.928 0.006 264.531)',
      ring: 'oklch(0.62 0.022 261.325)',
      sidebar: 'oklch(0.985 0.002 247.839)',
    },
    dark: {
      bg: 'oklch(0.13 0.028 261.692)',
      card: 'oklch(0.21 0.034 264.665)',
      primary: 'oklch(0.928 0.006 264.531)',
      soft: 'oklch(0.278 0.033 256.848)',
      mutedFg: 'oklch(0.707 0.022 261.325)',
      ring: 'oklch(0.551 0.027 264.364)',
    },
  },
} satisfies Record<string, BaseColor>

interface AccentColor {
  label: string
  light: { primary: string; fg: string }
  dark: { primary: string; fg: string }
  /** Light focus ring, when the primary is too pale to show on white. */
  ring?: string
  /** Hue and chroma of the scale the chart colors are drawn from. */
  hue: number
  chroma: number
}

export const accentColors = {
  blue: {
    label: 'Blue',
    light: { primary: 'oklch(0.546 0.245 262.881)', fg: 'oklch(0.97 0.014 254.604)' },
    dark: { primary: 'oklch(0.546 0.245 262.881)', fg: 'oklch(0.97 0.014 254.604)' },
    hue: 262,
    chroma: 0.2,
  },
  green: {
    label: 'Green',
    light: { primary: 'oklch(0.517 0.17 149.214)', fg: 'oklch(0.982 0.018 155.826)' },
    dark: { primary: 'oklch(0.723 0.219 149.579)', fg: 'oklch(0.266 0.065 152.934)' },
    hue: 150,
    chroma: 0.17,
  },
  orange: {
    label: 'Orange',
    light: { primary: 'oklch(0.566 0.2 41.116)', fg: 'oklch(0.98 0.016 73.684)' },
    dark: { primary: 'oklch(0.566 0.2 41.116)', fg: 'oklch(0.98 0.016 73.684)' },
    hue: 45,
    chroma: 0.19,
  },
  rose: {
    label: 'Rose',
    light: { primary: 'oklch(0.546 0.235 17.585)', fg: 'oklch(0.969 0.015 12.422)' },
    dark: { primary: 'oklch(0.546 0.235 17.585)', fg: 'oklch(0.969 0.015 12.422)' },
    hue: 16,
    chroma: 0.2,
  },
  violet: {
    label: 'Violet',
    light: { primary: 'oklch(0.541 0.281 293.009)', fg: 'oklch(0.969 0.016 293.756)' },
    dark: { primary: 'oklch(0.541 0.281 293.009)', fg: 'oklch(0.969 0.016 293.756)' },
    hue: 293,
    chroma: 0.22,
  },
  yellow: {
    label: 'Yellow',
    light: { primary: 'oklch(0.795 0.184 86.047)', fg: 'oklch(0.421 0.095 57.708)' },
    dark: { primary: 'oklch(0.795 0.184 86.047)', fg: 'oklch(0.421 0.095 57.708)' },
    // Yellow is too light to outline anything on white, so its light ring is a deep amber.
    ring: 'oklch(0.554 0.135 66.442)',
    hue: 86,
    chroma: 0.17,
  },
  red: {
    label: 'Red',
    light: { primary: 'oklch(0.55 0.23 27.325)', fg: 'oklch(0.971 0.013 17.38)' },
    dark: { primary: 'oklch(0.55 0.23 27.325)', fg: 'oklch(0.971 0.013 17.38)' },
    hue: 27,
    chroma: 0.2,
  },
} satisfies Record<string, AccentColor>

export type BaseColorName = keyof typeof baseColors
export type AccentColorName = keyof typeof accentColors | 'none'

export const radii = [0, 0.3, 0.5, 0.625, 0.75, 1] as const

export type ThemeVars = Record<string, string>
export type ThemeMode = 'light' | 'dark'

export const motionLevels = ['full', 'reduced', 'none'] as const
export type MotionLevel = (typeof motionLevels)[number]

export interface ThemeChoice {
  base: BaseColorName
  accent: AccentColorName
  radius: number
  /** Colors edited by hand, per mode. They win over what base and accent give. */
  custom: Record<ThemeMode, ThemeVars>
  /** Heading, body and mono faces. System fonts when absent. */
  font?: FontName
  /** How much things move. Full when absent. */
  motion?: MotionLevel
  /** A direction's own colors, per mode: over base and accent, under hand edits. */
  palette?: Record<ThemeMode, ThemeVars>
}

const noCustom = () => ({ light: {}, dark: {} })

/** What the site ships with: neutral, no accent, 0.75rem. */
export const defaultTheme: ThemeChoice = {
  base: 'neutral',
  accent: 'none',
  radius: 0.75,
  custom: noCustom(),
}

export interface ThemePreset {
  name: string
  theme: ThemeChoice
}

/** Ready made starting points. Each one is a base, a color, a radius and a few hand tuned surfaces. */
export const presets: ThemePreset[] = [
  { name: 'Default', theme: defaultTheme },
  {
    name: 'Ocean',
    theme: {
      base: 'slate',
      accent: 'blue',
      radius: 0.5,
      custom: {
        light: { background: 'oklch(0.99 0.004 240)', muted: 'oklch(0.96 0.012 240)' },
        dark: { background: 'oklch(0.15 0.035 255)', card: 'oklch(0.2 0.04 255)' },
      },
    },
  },
  {
    name: 'Forest',
    theme: {
      base: 'stone',
      accent: 'green',
      radius: 0.625,
      custom: {
        light: { background: 'oklch(0.99 0.006 130)', secondary: 'oklch(0.95 0.025 145)' },
        dark: { background: 'oklch(0.16 0.015 150)', card: 'oklch(0.21 0.02 150)' },
      },
    },
  },
  {
    name: 'Sunset',
    theme: {
      base: 'stone',
      accent: 'orange',
      radius: 1,
      custom: {
        light: { background: 'oklch(0.99 0.008 70)', secondary: 'oklch(0.95 0.03 60)' },
        dark: { background: 'oklch(0.16 0.012 50)', card: 'oklch(0.21 0.016 50)' },
      },
    },
  },
  {
    name: 'Grape',
    theme: {
      base: 'zinc',
      accent: 'violet',
      radius: 0.75,
      custom: {
        light: { secondary: 'oklch(0.95 0.025 295)', accent: 'oklch(0.95 0.025 295)' },
        dark: { background: 'oklch(0.15 0.03 295)', card: 'oklch(0.2 0.035 295)' },
      },
    },
  },
  { name: 'Rosé', theme: { base: 'zinc', accent: 'rose', radius: 1, custom: noCustom() } },
  { name: 'Lemon', theme: { base: 'gray', accent: 'yellow', radius: 0.3, custom: noCustom() } },
  { name: 'Mono', theme: { base: 'neutral', accent: 'none', radius: 0, custom: noCustom() } },
  {
    // For games: an electric cyan on deep violet, sharp corners, and charts that read as
    // rarities (blue rare, magenta epic, gold legendary) and as win and loss.
    name: 'Neon',
    theme: {
      base: 'zinc',
      accent: 'none',
      radius: 0.3,
      custom: {
        // Light colors are deep enough to be text on the background, at 4.5:1 or more.
        light: {
          background: 'oklch(0.985 0.006 285)',
          primary: 'oklch(0.52 0.14 215)',
          'primary-foreground': 'oklch(0.985 0.01 200)',
          ring: 'oklch(0.52 0.14 215)',
          'chart-1': 'oklch(0.55 0.2 255)',
          'chart-2': 'oklch(0.52 0.18 150)',
          'chart-3': 'oklch(0.55 0.17 75)',
          'chart-4': 'oklch(0.55 0.26 320)',
          'chart-5': 'oklch(0.57 0.23 15)',
          'sidebar-primary': 'oklch(0.52 0.14 215)',
          'sidebar-ring': 'oklch(0.52 0.14 215)',
        },
        dark: {
          background: 'oklch(0.14 0.035 285)',
          card: 'oklch(0.18 0.045 285)',
          popover: 'oklch(0.18 0.045 285)',
          primary: 'oklch(0.86 0.16 195)',
          'primary-foreground': 'oklch(0.18 0.05 220)',
          secondary: 'oklch(0.24 0.05 285)',
          muted: 'oklch(0.24 0.05 285)',
          'muted-foreground': 'oklch(0.72 0.05 285)',
          accent: 'oklch(0.24 0.05 285)',
          border: 'oklch(0.75 0.12 300 / 18%)',
          input: 'oklch(0.75 0.12 300 / 24%)',
          ring: 'oklch(0.86 0.16 195)',
          'chart-1': 'oklch(0.7 0.19 245)',
          'chart-2': 'oklch(0.84 0.22 150)',
          'chart-3': 'oklch(0.86 0.17 85)',
          'chart-4': 'oklch(0.7 0.28 320)',
          'chart-5': 'oklch(0.68 0.25 15)',
          sidebar: 'oklch(0.18 0.045 285)',
          'sidebar-primary': 'oklch(0.86 0.16 195)',
          'sidebar-accent': 'oklch(0.24 0.05 285)',
          'sidebar-border': 'oklch(0.75 0.12 300 / 18%)',
          'sidebar-ring': 'oklch(0.86 0.16 195)',
        },
      },
    },
  },
]

// Field by field, so a choice saved before fonts and motion existed still matches its preset.
const fingerprint = (c: ThemeChoice) =>
  JSON.stringify([
    c.base,
    c.accent,
    c.radius,
    c.custom,
    c.font ?? 'system',
    c.motion ?? 'full',
    c.palette ?? null,
  ])

export const sameTheme = (a: ThemeChoice, b: ThemeChoice) => fingerprint(a) === fingerprint(b)

/** The theme's durations, as theme.css ships them. */
export const durations = { instant: 100, fast: 150, normal: 200, slow: 300, slower: 500 }

/**
 * Durations for a motion level, in ms. Reduced halves them; none keeps 1ms rather than 0 so
 * `transitionend` still fires for components that wait on it. Full sets nothing.
 */
export function motionDurations(level: MotionLevel = 'full'): Record<string, number> {
  if (level === 'full') return {}
  return Object.fromEntries(
    Object.entries(durations).map(([k, ms]) => [k, level === 'none' ? 1 : ms / 2]),
  )
}

const motionVars = (level?: MotionLevel): ThemeVars =>
  Object.fromEntries(
    Object.entries(motionDurations(level)).map(([k, ms]) => [`duration-${k}`, `${ms}ms`]),
  )

/** The variables people can edit by hand, grouped the way the editor shows them. */
export const editableGroups: { label: string; vars: string[] }[] = [
  {
    label: 'Surfaces',
    vars: ['background', 'foreground', 'card', 'card-foreground', 'popover', 'popover-foreground'],
  },
  {
    label: 'Actions',
    vars: [
      'primary',
      'primary-foreground',
      'secondary',
      'secondary-foreground',
      'accent',
      'accent-foreground',
      'destructive',
    ],
  },
  { label: 'Text and lines', vars: ['muted', 'muted-foreground', 'border', 'input', 'ring'] },
  { label: 'Charts', vars: ['chart-1', 'chart-2', 'chart-3', 'chart-4', 'chart-5'] },
  {
    label: 'Sidebar',
    vars: [
      'sidebar',
      'sidebar-foreground',
      'sidebar-primary',
      'sidebar-primary-foreground',
      'sidebar-accent',
      'sidebar-accent-foreground',
      'sidebar-border',
      'sidebar-ring',
    ],
  },
]

// The theme's own chart colors, used while no accent is picked.
const defaultCharts = {
  light: [
    'oklch(0.646 0.222 41.116)',
    'oklch(0.6 0.118 184.704)',
    'oklch(0.398 0.07 227.392)',
    'oklch(0.828 0.189 84.429)',
    // Purple, not the amber shadcn ships: amber next to yellow read as one series.
    'oklch(0.627 0.265 303.9)',
  ],
  dark: [
    'oklch(0.488 0.243 264.376)',
    'oklch(0.696 0.17 162.48)',
    'oklch(0.769 0.188 70.08)',
    'oklch(0.627 0.265 303.9)',
    'oklch(0.645 0.246 16.439)',
  ],
}

/** Five steps of the accent, light to dark and 0.1 apart, so charts read as one family. */
const accentCharts = ({ hue, chroma }: AccentColor) =>
  [0.84, 0.74, 0.64, 0.54, 0.44].map(
    (l, i) => `oklch(${l} ${(chroma * ([0.6, 0.85, 1, 1, 0.9][i] ?? 1)).toFixed(3)} ${hue})`,
  )

export function themeVars({ base, accent, radius, custom, palette }: ThemeChoice): {
  light: ThemeVars
  dark: ThemeVars
} {
  const b = baseColors[base]
  const a: AccentColor | null = accent === 'none' ? null : accentColors[accent]
  const lightPrimary = a?.light.primary ?? b.light.primary
  const lightPrimaryFg = a?.light.fg ?? 'oklch(0.985 0 0)'
  const darkPrimary = a?.dark.primary ?? b.dark.primary
  const darkPrimaryFg = a?.dark.fg ?? b.dark.card
  const charts = a ? { light: accentCharts(a), dark: accentCharts(a) } : defaultCharts

  const light: ThemeVars = {
    radius: `${radius}rem`,
    background: 'oklch(1 0 0)',
    foreground: b.light.fg,
    card: 'oklch(1 0 0)',
    'card-foreground': b.light.fg,
    popover: 'oklch(1 0 0)',
    'popover-foreground': b.light.fg,
    primary: lightPrimary,
    'primary-foreground': lightPrimaryFg,
    secondary: b.light.soft,
    'secondary-foreground': b.light.primary,
    muted: b.light.soft,
    'muted-foreground': b.light.mutedFg,
    accent: b.light.soft,
    'accent-foreground': b.light.primary,
    destructive: 'oklch(0.53 0.245 27.325)',
    border: b.light.border,
    input: b.light.border,
    ring: a ? (a.ring ?? lightPrimary) : b.light.ring,
    ...Object.fromEntries(charts.light.map((c, i) => [`chart-${i + 1}`, c])),
    sidebar: b.light.sidebar,
    'sidebar-foreground': b.light.fg,
    'sidebar-primary': lightPrimary,
    'sidebar-primary-foreground': lightPrimaryFg,
    'sidebar-accent': b.light.soft,
    'sidebar-accent-foreground': b.light.primary,
    'sidebar-border': b.light.border,
    'sidebar-ring': a ? (a.ring ?? lightPrimary) : b.light.ring,
  }

  const dark: ThemeVars = {
    background: b.dark.bg,
    foreground: 'oklch(0.985 0 0)',
    card: b.dark.card,
    'card-foreground': 'oklch(0.985 0 0)',
    popover: b.dark.card,
    'popover-foreground': 'oklch(0.985 0 0)',
    primary: darkPrimary,
    'primary-foreground': darkPrimaryFg,
    secondary: b.dark.soft,
    'secondary-foreground': 'oklch(0.985 0 0)',
    muted: b.dark.soft,
    'muted-foreground': b.dark.mutedFg,
    accent: b.dark.soft,
    'accent-foreground': 'oklch(0.985 0 0)',
    destructive: 'oklch(0.704 0.191 22.216)',
    border: 'oklch(1 0 0 / 10%)',
    input: 'oklch(1 0 0 / 15%)',
    ring: a ? darkPrimary : b.dark.ring,
    ...Object.fromEntries(charts.dark.map((c, i) => [`chart-${i + 1}`, c])),
    sidebar: b.dark.card,
    'sidebar-foreground': 'oklch(0.985 0 0)',
    'sidebar-primary': darkPrimary,
    'sidebar-primary-foreground': darkPrimaryFg,
    'sidebar-accent': b.dark.soft,
    'sidebar-accent-foreground': 'oklch(0.985 0 0)',
    'sidebar-border': 'oklch(1 0 0 / 10%)',
    'sidebar-ring': a ? darkPrimary : b.dark.ring,
  }

  return {
    light: { ...light, ...palette?.light, ...custom.light },
    dark: { ...dark, ...palette?.dark, ...custom.dark },
  }
}

const block = (selector: string, vars: ThemeVars, indent = '  ') =>
  `${selector} {\n${Object.entries(vars)
    .map(([k, v]) => `${indent}--${k}: ${v};`)
    .join('\n')}\n}`

export const HEADINGS = 'h1, h2, h3, h4, h5, h6'

/** The font imports a project needs, with the install line, or nothing for system fonts. */
export function packageImports(choice: ThemeChoice) {
  const packages = fontPackages(choice.font)
  if (!packages.length) return ''
  return `/* Fonts: npm i ${packages.join(' ')}\n * Keep these imports at the top of the stylesheet. */\n${packages
    .map((p) => `@import "${p}";`)
    .join('\n')}\n\n`
}

/**
 * The CSS to paste into a project's global stylesheet. Fonts go in `@theme inline`, where the
 * theme keeps its stacks, so `font-sans` and `font-mono` pick them up; the heading face is a
 * plain variable that headings read.
 */
export function themeCss(choice: ThemeChoice) {
  const { light, dark } = themeVars(choice)
  const { 'font-heading': heading, ...faces } = fontVars(choice.font)
  const parts = [
    block(':root', {
      ...light,
      ...(heading && { 'font-heading': heading }),
      ...motionVars(choice.motion),
    }),
    block('.dark', dark),
  ]
  if (heading) {
    parts.push(
      block('@theme inline', faces),
      `@layer base {\n  ${HEADINGS} {\n    font-family: var(--font-heading);\n  }\n}`,
    )
  }
  return `${packageImports(choice)}${parts.join('\n\n')}\n`
}

/**
 * Spread on an element whose subtree wears the reader's theme: component previews, block
 * previews, the bento grid on the themes page. The site around them keeps its own look.
 */
export const themeScope = { 'data-theme-scope': '' } as const

/**
 * Class for the site's own overlays: the search, the menu, the Customize drawer, header
 * tooltips. They render straight into <body> like the menus and dialogs a demo opens, and this
 * class is what tells them apart.
 */
export const siteChrome = 'site-chrome'

const SCOPE = '[data-theme-scope]'

/**
 * What a demo opens outside its preview. Radix portals menus, popovers, dialogs and sheets
 * straight into <body>, next to the app root, so everything there wears the theme except the
 * site's own overlays (marked on the element, or inside it for a popper wrapper).
 */
const PORTALS = `body > :not(#root, script, style, .${siteChrome}, :has(.${siteChrome}))`

/**
 * Fonts and motion for scoped previews. Tailwind inlines the site's stacks into `font-sans`
 * and `font-mono`, so a scope cannot just redefine the variables: it sets its own font and
 * points those two classes back at the variables. Headings sit in the base layer, so a
 * heading that asks for `font-mono` or `font-serif` keeps it.
 */
function extrasCss(scope: string, choice: ThemeChoice) {
  const fonts = fontVars(choice.font)
  const vars = { ...fonts, ...motionVars(choice.motion) }
  const rules = Object.keys(vars).length ? [block(scope, vars)] : []
  if (fonts['font-sans']) {
    rules.push(
      `${scope}, ${scope} .font-sans {\n  font-family: var(--font-sans);\n}`,
      `${scope} .font-mono {\n  font-family: var(--font-mono);\n}`,
      `@layer base {\n  ${scope} :where(${HEADINGS}) {\n    font-family: var(--font-heading);\n  }\n  ${scope} :where(code, kbd, pre, samp) {\n    font-family: var(--font-mono);\n  }\n}`,
    )
  }
  return rules
}

/** `@import` rules for a choice's web fonts. They have to open the stylesheet. */
export const fontImports = (choice: ThemeChoice) =>
  fontPackages(choice.font).map((p) => `@import url("${fontUrl(p)}");`)

/**
 * A preset worn by one preview, through `data-preset`, while the reader keeps the default
 * theme: a block made for a look can show in it without changing anyone's choice.
 */
export function presetCss(preset: ThemePreset) {
  const { light, dark } = themeVars(preset.theme)
  const scope = `[data-preset="${preset.name}"]`
  return [
    ...fontImports(preset.theme),
    block(scope, light),
    block(`.dark ${scope}`, dark),
    `${scope} {\n  color: var(--foreground);\n}`,
    ...extrasCss(scope, preset.theme),
  ].join('\n')
}

/**
 * The reader's theme, scoped to previews and to what demos open in portals. The site's chrome
 * never gets these variables, so a radius of 0 or a loud accent leaves the header, the search
 * and the sidebar as they were. Each dark selector outranks its light one.
 */
export function scopedCss(choice: ThemeChoice) {
  const { light, dark } = themeVars(choice)
  // Separate rules on purpose: a browser without :has() drops only the portal ones.
  return [
    ...fontImports(choice),
    block(SCOPE, light),
    block(`.dark ${SCOPE}`, dark),
    block(PORTALS, light),
    block(`.dark ${PORTALS}`, dark),
    // Text that sets no color of its own follows the theme, not the page around the preview.
    `${SCOPE} {\n  color: var(--foreground);\n}`,
    ...extrasCss(SCOPE, choice),
    ...extrasCss(PORTALS, choice),
  ].join('\n')
}
