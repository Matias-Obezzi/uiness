import { existsSync, readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { type Direction, directions, findPreset } from '../src/lib/directions'
import { fontPackages } from '../src/lib/fonts'
import { defaultTheme, presetCss, sameTheme, themeCss } from '../src/lib/themes'
import { dtcgTokens, registryItem, tailwindTheme } from '../src/lib/token-export'

const terminal = findPreset('Terminal')?.theme ?? defaultTheme
const editorial = findPreset('Editorial')?.theme ?? defaultTheme

describe('themeCss', () => {
  it('keeps the plain :root and .dark output for system fonts and full motion', () => {
    const css = themeCss(defaultTheme)
    expect(css.startsWith(':root {\n  --radius: 0.75rem;')).toBe(true)
    expect(css).toContain('.dark {')
    expect(css).not.toMatch(/@import|font-|duration/)
  })

  it('adds font imports, faces, the heading rule and durations for a direction', () => {
    const css = themeCss(editorial)
    expect(css.startsWith('/* Fonts: npm i @fontsource-variable/fraunces')).toBe(true)
    expect(css).toContain('@import "@fontsource-variable/inter";')
    expect(css).toContain('--font-heading: "Fraunces Variable", ui-serif')
    expect(css).toMatch(/@theme inline \{\n {2}--font-sans: "Inter Variable"/)
    expect(css).toContain('font-family: var(--font-heading);')
    expect(css).toContain('--duration-normal: 100ms;')
  })
})

describe('tailwindTheme', () => {
  it('writes colors as --color-* in @theme and overrides them in .dark', () => {
    const css = tailwindTheme(defaultTheme)
    expect(css).toContain('@theme static {\n  --color-background: oklch(1 0 0);')
    expect(css).toContain('--radius-lg: 0.75rem;')
    expect(css).toContain('--duration-fast: 150ms;')
    expect(css).toMatch(/\.dark \{\n {2}--color-background: oklch\(0\.145 0 0\);/)
    expect(css).not.toContain('--color-radius')
  })

  it('collapses durations to 1ms when motion is none', () => {
    expect(tailwindTheme(terminal)).toContain('--duration-slower: 1ms;')
  })
})

describe('dtcgTokens', () => {
  const tokens = dtcgTokens(defaultTheme)

  it('gives colors in oklch with a hex fallback, and alpha only when translucent', () => {
    expect(tokens.color.light.background).toEqual({
      $value: { colorSpace: 'oklch', components: [1, 0, 0], hex: '#ffffff' },
    })
    expect(tokens.color.dark.border?.$value).toMatchObject({ components: [1, 0, 0], alpha: 0.1 })
  })

  it('types radius, fonts and durations', () => {
    expect(tokens.radius).toEqual({ $type: 'dimension', $value: { value: 0.75, unit: 'rem' } })
    expect(tokens.font.$type).toBe('fontFamily')
    expect(dtcgTokens(terminal).font.sans.$value[0]).toBe('JetBrains Mono Variable')
    expect(tokens.duration.normal).toEqual({ $value: { value: 200, unit: 'ms' } })
  })

  it('round trips through JSON', () => {
    expect(JSON.parse(JSON.stringify(tokens))).toEqual(tokens)
  })
})

describe('directions', () => {
  it('are found by name, like block previews ask for them', () => {
    expect(directions.map((d) => d.name)).toEqual([
      'Editorial',
      'Swiss',
      'Terminal',
      'Paper',
      'Brutal',
      'Soft',
      'Utility',
      'Luxe',
      'Civic',
      'Playful',
    ])
    expect(findPreset('Ocean')?.name).toBe('Ocean')
    expect(findPreset('nope')).toBeUndefined()
  })

  it('load their fonts inside a scoped preview', () => {
    const css = presetCss({ name: 'Terminal', theme: terminal })
    expect(
      css.startsWith(
        '@import url("https://cdn.jsdelivr.net/npm/@fontsource-variable/jetbrains-mono@5/index.css");',
      ),
    ).toBe(true)
    expect(css).toContain(
      '[data-preset="Terminal"], [data-preset="Terminal"] .font-sans {\n  font-family: var(--font-sans);',
    )
  })

  it('match a saved choice from before fonts and motion existed', () => {
    const { font: _f, motion: _m, palette: _p, ...old } = defaultTheme
    expect(sameTheme(old, defaultTheme)).toBe(true)
    expect(sameTheme({ ...defaultTheme, font: 'mono' }, defaultTheme)).toBe(false)
  })

  it('install with their fonts, colors and motion', () => {
    const item = registryItem(directions[0] as Direction)
    expect(item).toMatchObject({
      name: 'direction-editorial',
      type: 'registry:theme',
      dependencies: fontPackages('editorial'),
      registryDependencies: ['@uiness/theme'],
    })
    expect(item.css['@import "@fontsource-variable/fraunces"']).toEqual({})
    expect(item.cssVars.light.radius).toBe('0.3rem')
    expect(item.cssVars.theme?.['font-sans']).toContain('Inter Variable')
  })

  // Once the items are in registry.json, they must stay what the docs show.
  const registry = new URL('../../../packages/ui/registry.json', import.meta.url)
  const items: { name: string }[] = existsSync(registry)
    ? JSON.parse(readFileSync(registry, 'utf8')).items
    : []
  it.each(
    directions.filter((d) => items.some((i) => i.name === `direction-${d.name.toLowerCase()}`)),
  )('registry item for $name matches the docs', (d) => {
    const item = registryItem(d)
    expect(items.find((i) => i.name === item.name)).toMatchObject(item)
  })
})
