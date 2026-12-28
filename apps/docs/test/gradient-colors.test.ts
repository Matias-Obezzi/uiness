import { describe, expect, it } from 'vitest'
import { parseOklch } from '../src/lib/color'
import {
  type GradientSettings,
  gradientCode,
  gradientPrompt,
  type Harmony,
  harmonies,
  harmonyColors,
  themeColors,
} from '../src/lib/gradient-colors'

const base = '#3b82f6'
const hueOf = (c: string) => parseOklch(c)?.h ?? Number.NaN
const turn = (a: number, b: number) => Math.abs(((a - b + 540) % 360) - 180)

describe('harmonyColors', () => {
  it('gives three to five valid oklch colors for every harmony but the theme', () => {
    for (const harmony of Object.keys(harmonies) as Harmony[]) {
      const colors = harmonyColors(harmony, base)
      expect(colors.length).toBeGreaterThanOrEqual(3)
      expect(colors.length).toBeLessThanOrEqual(5)
      if (harmony === 'theme') continue
      for (const c of colors) {
        const p = parseOklch(c)
        expect(p, c).not.toBeNull()
        expect(p?.c).toBeLessThanOrEqual(0.22)
      }
    }
  })

  it('uses the theme chart colors for the theme', () => {
    expect(harmonyColors('theme', base)).toEqual(themeColors)
  })

  it('keeps one hue and rises in lightness for monochromatic', () => {
    const colors = harmonyColors('monochromatic', base)
    const h = hueOf(colors[0] as string)
    for (const c of colors) expect(turn(hueOf(c), h)).toBeLessThan(1)
    const ls = colors.map((c) => parseOklch(c)?.l ?? 0)
    expect([...ls].sort((a, b) => a - b)).toEqual(ls)
  })

  it('puts the complement half a turn away', () => {
    const [, main, other] = harmonyColors('complementary', base)
    expect(turn(hueOf(main as string), hueOf(other as string))).toBeCloseTo(180, 0)
  })

  it('spreads analogous hues within 50 degrees of the base', () => {
    const colors = harmonyColors('analogous', base)
    const h = hueOf(colors[2] as string)
    for (const c of colors) expect(turn(hueOf(c), h)).toBeLessThanOrEqual(50.5)
  })

  it('still gives color for a gray base', () => {
    const colors = harmonyColors('analogous', '#808080')
    expect(parseOklch(colors[2] as string)?.c).toBeGreaterThan(0.05)
  })
})

const settings: GradientSettings = {
  shape: 'mesh',
  surface: 'grain',
  texture: 0.5,
  scale: 1,
  speed: 1,
  seed: 0,
}

describe('gradientCode', () => {
  it('writes only the class for the defaults', () => {
    expect(gradientCode(settings)).toBe('<GradientSurface\n  className="h-96 rounded-xl"\n/>')
    expect(gradientCode({ ...settings, colors: themeColors })).not.toContain('colors')
  })

  it('writes changed props, rounded, with colors as given', () => {
    const code = gradientCode({
      ...settings,
      colors: ['oklch(0.5 0.1 200)', 'var(--chart-2)'],
      shape: 'ribbon',
      texture: 0.35000000000000003,
      speed: 0,
    })
    expect(code).toContain(`colors={['oklch(0.5 0.1 200)', 'var(--chart-2)']}`)
    expect(code).toContain('shape="ribbon"')
    expect(code).toContain('texture={0.35}')
    expect(code).toContain('speed={0}')
    expect(code).not.toContain('surface=')
    expect(code).not.toContain('scale=')
  })
})

describe('gradientPrompt', () => {
  it('names the component and carries the code', () => {
    const prompt = gradientPrompt({ ...settings, surface: 'silk' })
    expect(prompt).toContain('@uiness/gradient-surface')
    expect(prompt).toContain('surface="silk"')
  })
})
