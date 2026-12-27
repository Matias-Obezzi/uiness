import { oklchToHex, parseOklch } from './color'
import type { Direction } from './directions'
import { type FontPairing, fontPackages, fontPairings, fontVars } from './fonts'
import {
  durations,
  HEADINGS,
  motionDurations,
  packageImports,
  type ThemeChoice,
  themeVars,
} from './themes'

/**
 * The theme in other formats: a Tailwind v4 `@theme` block for projects without the uiness
 * theme, W3C design tokens (DTCG) for design tools and token pipelines, and the registry item
 * a direction installs as. Pure functions of the choice, like `themeCss`.
 */

/** Every duration at the choice's motion level, in ms. */
const durationsOf = (choice: ThemeChoice) => ({
  ...durations,
  ...motionDurations(choice.motion),
})

const decls = (vars: Record<string, string>) =>
  Object.entries(vars)
    .map(([k, v]) => `  --${k}: ${v};`)
    .join('\n')

const isColor = (name: string) => name !== 'radius'

/**
 * A Tailwind v4 stylesheet on its own: colors as `--color-*`, so `bg-primary` works with no
 * other theme file. `static` keeps every variable, even ones no class uses yet.
 */
export function tailwindTheme(choice: ThemeChoice) {
  const { light, dark } = themeVars(choice)
  const r = light.radius ?? '0.75rem'
  const fonts = fontPairings[choice.font ?? 'system'] as FontPairing
  const colors = (vars: Record<string, string>) =>
    Object.fromEntries(
      Object.entries(vars)
        .filter(([k]) => isColor(k))
        .map(([k, v]) => [`color-${k}`, v]),
    )
  const theme = {
    ...colors(light),
    'radius-sm': `calc(${r} - 4px)`,
    'radius-md': `calc(${r} - 2px)`,
    'radius-lg': r,
    'radius-xl': `calc(${r} + 4px)`,
    'font-heading': fonts.heading.join(', '),
    'font-sans': fonts.sans.join(', '),
    'font-mono': fonts.mono.join(', '),
    ...Object.fromEntries(
      Object.entries(durationsOf(choice)).map(([k, ms]) => [`duration-${k}`, `${ms}ms`]),
    ),
  }
  return `${packageImports(choice)}@theme static {\n${decls(theme)}\n}\n\n.dark {\n${decls(colors(dark))}\n}\n\n@layer base {\n  ${HEADINGS} {\n    font-family: var(--font-heading);\n  }\n}\n`
}

const alphaOf = (alpha?: string) =>
  alpha === undefined ? 1 : alpha.endsWith('%') ? Number.parseFloat(alpha) / 100 : Number(alpha)

/** A DTCG color value: oklch components, alpha when translucent, and a hex fallback. */
function dtcgColor(value: string) {
  const c = parseOklch(value)
  if (!c) return { $value: value }
  const alpha = alphaOf(c.alpha)
  return {
    $value: {
      colorSpace: 'oklch',
      components: [c.l, c.c, c.h],
      ...(alpha < 1 && { alpha }),
      hex: oklchToHex(value),
    },
  }
}

const unquote = (families: string[]) => families.map((f) => f.replace(/"/g, ''))

/** W3C design tokens (Format Module 2025.10): colors per mode, radius, fonts and durations. */
export function dtcgTokens(choice: ThemeChoice) {
  const { light, dark } = themeVars(choice)
  const colors = (vars: Record<string, string>) =>
    Object.fromEntries(
      Object.entries(vars)
        .filter(([k]) => isColor(k))
        .map(([k, v]) => [k, dtcgColor(v)]),
    )
  const fonts = fontPairings[choice.font ?? 'system'] as FontPairing
  const radius = Number.parseFloat(light.radius ?? '0.75')
  return {
    color: { $type: 'color', light: colors(light), dark: colors(dark) },
    radius: { $type: 'dimension', $value: { value: radius, unit: 'rem' } },
    font: {
      $type: 'fontFamily',
      heading: { $value: unquote(fonts.heading) },
      sans: { $value: unquote(fonts.sans) },
      mono: { $value: unquote(fonts.mono) },
    },
    duration: Object.fromEntries([
      ['$type', 'duration'],
      ...Object.entries(durationsOf(choice)).map(([k, ms]) => [
        k,
        { $value: { value: ms, unit: 'ms' } },
      ]),
    ]) as Record<string, unknown>,
  }
}

/**
 * The registry item a direction installs as. Colors go to `:root` and `.dark`, the body and
 * mono faces into `@theme inline` next to the theme's own, and the heading face and durations
 * into the base layer, like the theme keeps its durations.
 */
export function registryItem(d: Direction) {
  const choice = d.theme
  const { light, dark } = themeVars(choice)
  const { 'font-heading': heading, ...faces } = fontVars(choice.font)
  const packages = fontPackages(choice.font)
  const root = {
    ...(heading && { '--font-heading': heading }),
    ...Object.fromEntries(
      Object.entries(motionDurations(choice.motion)).map(([k, ms]) => [
        `--duration-${k}`,
        `${ms}ms`,
      ]),
    ),
  }
  return {
    name: `direction-${d.name.toLowerCase()}`,
    type: 'registry:theme',
    title: `${d.name} direction`,
    description: d.summary,
    ...(packages.length > 0 && { dependencies: packages }),
    registryDependencies: ['@uiness/theme'],
    css: Object.fromEntries([
      ...packages.map((p) => [`@import "${p}"`, {}]),
      ...(Object.keys(root).length > 0
        ? [
            [
              '@layer base',
              {
                ':root': root,
                ...(heading && { [HEADINGS]: { 'font-family': 'var(--font-heading)' } }),
              },
            ],
          ]
        : []),
    ]) as Record<string, unknown>,
    cssVars: { ...(heading && { theme: faces }), light, dark },
  }
}
