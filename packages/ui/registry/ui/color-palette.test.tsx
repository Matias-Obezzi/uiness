import { act, fireEvent, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'
import {
  apcaContrast,
  ColorPalette,
  contrastRatio,
  harmony,
  TONE_STEPS,
  tonalScale,
  toOklch,
} from './color-palette'

afterEach(() => {
  vi.restoreAllMocks()
})

const hueGap = (a: number, b: number) => Math.abs(((a - b + 540) % 360) - 180)

describe('contrastRatio', () => {
  it('matches the WCAG reference values', () => {
    expect(contrastRatio('#000000', '#ffffff')).toBeCloseTo(21, 5)
    expect(contrastRatio('#ffffff', '#000000')).toBeCloseTo(21, 5)
    expect(contrastRatio('#ffffff', '#ffffff')).toBe(1)
    // The well known edge of AA on white: #767676 passes, #777777 does not.
    expect(contrastRatio('#767676', '#ffffff')).toBeCloseTo(4.54, 2)
    expect(contrastRatio('#777777', '#ffffff')).toBeCloseTo(4.48, 2)
  })

  it('throws on something that is not a color', () => {
    expect(() => contrastRatio('nope', '#fff')).toThrow(TypeError)
  })
})

describe('apcaContrast', () => {
  it('matches the APCA reference values', () => {
    expect(apcaContrast('#000000', '#ffffff')).toBeCloseTo(106.04, 1)
    expect(apcaContrast('#ffffff', '#000000')).toBeCloseTo(-107.88, 1)
    expect(apcaContrast('#888888', '#888888')).toBe(0)
  })
})

describe('toOklch', () => {
  it('matches the reference values for white, black and red', () => {
    const white = toOklch('#ffffff')
    expect(white.l).toBeCloseTo(1, 3)
    expect(white.c).toBeCloseTo(0, 3)
    expect(toOklch('#000000')).toEqual({ l: 0, c: 0, h: 0 })
    const red = toOklch('#ff0000')
    expect(red.l).toBeCloseTo(0.628, 3)
    expect(red.c).toBeCloseTo(0.2577, 3)
    expect(red.h).toBeCloseTo(29.23, 1)
  })
})

describe('tonalScale', () => {
  it('runs from light to dark, keeps the hue and holds the base itself', () => {
    const scale = tonalScale('#3b82f6')
    expect(Object.keys(scale).map(Number)).toEqual([...TONE_STEPS])
    expect(Object.values(scale)).toContain('#3b82f6')
    const tones = TONE_STEPS.map((step) => toOklch(scale[step]))
    for (let i = 1; i < tones.length; i++) {
      expect(tones[i]?.l).toBeLessThan(tones[i - 1]?.l as number)
    }
    const hue = toOklch('#3b82f6').h
    for (const step of [200, 300, 400, 600, 700, 800] as const) {
      expect(hueGap(toOklch(scale[step]).h, hue)).toBeLessThan(3)
    }
    for (const hex of Object.values(scale)) expect(hex).toMatch(/^#[0-9a-f]{6}$/)
  })

  it('keeps a grey grey', () => {
    for (const hex of Object.values(tonalScale('#808080'))) {
      expect(hex.slice(1, 3)).toBe(hex.slice(3, 5))
      expect(hex.slice(3, 5)).toBe(hex.slice(5, 7))
    }
  })
})

describe('harmony', () => {
  it('turns the hue by the right amounts and keeps the base', () => {
    const base = '#ff0000'
    const h = toOklch(base).h
    const offsets = {
      complementary: [0, 180],
      analogous: [-30, 0, 30],
      triadic: [0, 120, 240],
      split: [0, 150, 210],
      tetradic: [0, 90, 180, 270],
    } as const
    for (const [kind, degrees] of Object.entries(offsets)) {
      const colors = harmony(base, kind as keyof typeof offsets)
      expect(colors).toHaveLength(degrees.length)
      expect(colors).toContain(base)
      colors.forEach((c, i) => {
        expect(hueGap(toOklch(c).h, h + (degrees[i] as number))).toBeLessThan(2)
      })
    }
  })

  it('gives five lightnesses of one hue for monochrome', () => {
    const colors = harmony('#3b82f6', 'monochrome')
    expect(colors).toHaveLength(5)
    expect(colors).toContain('#3b82f6')
    const ls = colors.map((c) => toOklch(c).l)
    expect([...ls].sort((a, b) => a - b)).toEqual(ls)
  })
})

describe('ColorPalette', () => {
  const swatchHexes = () =>
    screen
      .getAllByRole('button', { name: /^Lock / })
      .map((b) => b.getAttribute('aria-label')?.slice(5))

  it('shows the harmony with hex and oklch to copy', () => {
    render(<ColorPalette defaultBase="#ff0000" defaultHarmony="complementary" />)
    const [first, second] = harmony('#ff0000', 'complementary')
    expect(swatchHexes()).toEqual([first, second])
    expect(screen.getByRole('button', { name: 'Copy #ff0000' })).toBeTruthy()
    expect(screen.getByRole('button', { name: /^Copy oklch\(0\.628 0\.258 29\.2/ })).toBeTruthy()
  })

  it('shuffles the unlocked swatches with Space and keeps the locked one', async () => {
    const onValueChange = vi.fn()
    render(
      <ColorPalette defaultBase="#ff0000" defaultHarmony="triadic" onValueChange={onValueChange} />,
    )
    const before = swatchHexes()
    const lock = screen.getByRole('button', { name: `Lock ${before[1]}` })
    await userEvent.click(lock)
    expect(lock.getAttribute('aria-pressed')).toBe('true')

    vi.spyOn(Math, 'random').mockReturnValue(0.5)
    const list = screen.getByRole('list', { name: 'Palette' })
    act(() => list.focus())
    fireEvent.keyDown(list, { key: ' ' })
    const after = onValueChange.mock.lastCall?.[0] as string[]
    expect(after).toHaveLength(3)
    expect(after[1]).toBe(before[1])
    expect(after[0]).not.toBe(before[0])
    expect(after[2]).not.toBe(before[2])
    expect(swatchHexes()).toEqual(after)
  })

  it('leaves Space alone when a button inside has focus', () => {
    const onValueChange = vi.fn()
    render(<ColorPalette onValueChange={onValueChange} />)
    fireEvent.keyDown(screen.getAllByRole('button', { name: /^Lock / })[0] as HTMLElement, {
      key: ' ',
    })
    expect(onValueChange).not.toHaveBeenCalled()
  })

  it('checks contrast, with APCA when asked', () => {
    render(<ColorPalette defaultBase="#000000" defaultHarmony="complementary" apca />)
    // White text on the first swatch, black, by default.
    expect(screen.getByText('21.00:1')).toBeTruthy()
    expect(screen.getByText('APCA Lc -107.9')).toBeTruthy()
    const checks = screen.getAllByRole('listitem').filter((li) => li.hasAttribute('data-pass'))
    expect(checks).toHaveLength(4)
  })

  it('exports CSS variables, a Tailwind theme and JSON', async () => {
    render(<ColorPalette defaultBase="#ff0000" defaultHarmony="complementary" />)
    const output = () => document.querySelector('[data-slot=color-palette-output]')?.textContent
    expect(output()).toMatch(/^:root \{\n {2}--palette-1: #ff0000;/)
    expect(output()).toContain('--primary-950: #')
    await userEvent.click(screen.getByRole('radio', { name: 'Tailwind' }))
    expect(output()).toMatch(/^@theme \{\n {2}--color-palette-1: #ff0000;/)
    await userEvent.click(screen.getByRole('radio', { name: 'JSON' }))
    const json = JSON.parse(output() ?? '')
    expect(json.palette[0]).toBe('#ff0000')
    expect(Object.keys(json.scale)).toHaveLength(11)
  })
})
