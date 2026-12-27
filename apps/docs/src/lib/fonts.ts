/**
 * Font pairings for the theme: a heading face, a body face and a mono face. Every web font is a
 * Fontsource variable package, so a project installs the same files the docs load from the
 * CDN, under the same family names, and each stack ends in system fonts while they load.
 */

const sans = [
  'ui-sans-serif',
  'system-ui',
  '-apple-system',
  '"Segoe UI"',
  'Roboto',
  '"Helvetica Neue"',
  'sans-serif',
]
const serif = ['ui-serif', 'Georgia', 'Cambria', '"Times New Roman"', 'serif']
const mono = [
  'ui-monospace',
  'SFMono-Regular',
  '"SF Mono"',
  'Menlo',
  'Consolas',
  '"Liberation Mono"',
  'monospace',
]

const face = (family: string, fallback: string[]) => [`"${family} Variable"`, ...fallback]
const jetbrains = face('JetBrains Mono', mono)
const inter = face('Inter', sans)

export interface FontPairing {
  label: string
  heading: string[]
  sans: string[]
  mono: string[]
}

export const fontPairings = {
  system: { label: 'System', heading: sans, sans, mono },
  grotesk: {
    label: 'Inter Tight, Inter',
    heading: face('Inter Tight', sans),
    sans: inter,
    mono: jetbrains,
  },
  editorial: {
    label: 'Fraunces, Inter',
    heading: face('Fraunces', serif),
    sans: inter,
    mono: jetbrains,
  },
  mono: { label: 'JetBrains Mono', heading: jetbrains, sans: jetbrains, mono: jetbrains },
  humanist: {
    label: 'Source Sans 3',
    heading: face('Source Sans 3', sans),
    sans: face('Source Sans 3', sans),
    mono: jetbrains,
  },
  brutal: {
    label: 'Space Grotesk',
    heading: face('Space Grotesk', sans),
    sans: face('Space Grotesk', sans),
    mono: jetbrains,
  },
  soft: {
    label: 'DM Sans',
    heading: face('DM Sans', sans),
    sans: face('DM Sans', sans),
    mono: jetbrains,
  },
  luxe: {
    label: 'Cormorant, Manrope',
    heading: face('Cormorant', serif),
    sans: face('Manrope', sans),
    mono: jetbrains,
  },
  civic: {
    label: 'Public Sans',
    heading: face('Public Sans', sans),
    sans: face('Public Sans', sans),
    mono: jetbrains,
  },
  playful: {
    label: 'Fredoka, Nunito',
    heading: face('Fredoka', sans),
    sans: face('Nunito', sans),
    mono: jetbrains,
  },
} satisfies Record<string, FontPairing>

export type FontName = keyof typeof fontPairings

/** `"Source Sans 3 Variable"` → `@fontsource-variable/source-sans-3`. */
const packageOf = (family: string) =>
  `@fontsource-variable/${family
    .replace(/"| Variable/g, '')
    .toLowerCase()
    .replace(/ /g, '-')}`

/** The npm packages a pairing needs, none for system fonts. */
export function fontPackages(name: FontName = 'system') {
  const { heading, sans, mono } = fontPairings[name] as FontPairing
  const firsts = [heading[0], sans[0], mono[0]].filter(
    (f): f is string => !!f?.endsWith(' Variable"'),
  )
  return [...new Set(firsts)].map(packageOf)
}

/** Where the docs load a package's CSS from. Major pinned, so a new release cannot rename faces. */
export const fontUrl = (pkg: string) => `https://cdn.jsdelivr.net/npm/${pkg}@5/index.css`

export const fontStack = (families: string[]) => families.join(', ')

/** The variables a pairing sets. System fonts set none: the theme's own stacks stay. */
export function fontVars(name: FontName = 'system'): Record<string, string> {
  if (name === 'system') return {}
  const { heading, sans, mono } = fontPairings[name] as FontPairing
  return {
    'font-heading': fontStack(heading),
    'font-sans': fontStack(sans),
    'font-mono': fontStack(mono),
  }
}
