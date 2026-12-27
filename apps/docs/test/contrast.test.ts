import { describe, expect, it } from 'vitest'
import { hexToOklch } from '../src/lib/color'
import { apca, apcaFromRgb, contrastRatio, deltaEOK } from '../src/lib/contrast'

const rgb = (hex: string) =>
  [1, 3, 5].map((i) => Number.parseInt(hex.slice(i, i + 2), 16) / 255) as [number, number, number]

describe('contrastRatio', () => {
  it('gives 21 for black on white and 1 for a color on itself', () => {
    expect(contrastRatio('oklch(0 0 0)', 'oklch(1 0 0)')).toBeCloseTo(21, 2)
    expect(contrastRatio('oklch(0.5 0.1 200)', 'oklch(0.5 0.1 200)')).toBeCloseTo(1, 5)
  })

  it('is symmetric', () => {
    const a = contrastRatio('oklch(0.4 0.1 250)', 'oklch(0.95 0.02 90)')
    expect(contrastRatio('oklch(0.95 0.02 90)', 'oklch(0.4 0.1 250)')).toBeCloseTo(a, 10)
  })

  it('matches the WebAIM checker for #767676 on white (4.54)', () => {
    expect(contrastRatio(hexToOklch('#767676'), 'oklch(1 0 0)')).toBeCloseTo(4.54, 2)
  })

  it('mixes translucent colors onto the background first', () => {
    // 10% white on black lands near #1a1a1a.
    expect(contrastRatio('oklch(1 0 0 / 10%)', 'oklch(0 0 0)')).toBeCloseTo(1.21, 1)
    expect(contrastRatio('oklch(1 0 0 / 0.1)', 'oklch(0 0 0)')).toBeCloseTo(1.21, 1)
  })
})

describe('APCA', () => {
  // Expected values from the apca-w3 reference (0.0.98G-4g).
  it.each([
    ['#000000', '#ffffff', 106.04067321268862],
    ['#ffffff', '#000000', -107.88473318309848],
    ['#888888', '#ffffff', 63.056469930209424],
    ['#ffffff', '#888888', -68.54146436644962],
    ['#000000', '#aaaaaa', 58.146262578561334],
    ['#aaaaaa', '#000000', -56.24113336839742],
  ])('%s on %s is Lc %d', (text, bg, lc) => {
    expect(apcaFromRgb(rgb(text), rgb(bg))).toBeCloseTo(lc, 6)
  })

  it('reads oklch too, and gives 0 for identical colors', () => {
    expect(apca('oklch(0 0 0)', 'oklch(1 0 0)')).toBeCloseTo(106.04, 1)
    expect(apca('oklch(0.6 0 0)', 'oklch(0.6 0 0)')).toBe(0)
  })
})

describe('deltaEOK', () => {
  it('is the OKLab distance times 100', () => {
    expect(deltaEOK('oklch(0.5 0 0)', 'oklch(0.6 0 0)')).toBeCloseTo(10, 6)
    expect(deltaEOK('oklch(0.7 0.1 0)', 'oklch(0.7 0.1 180)')).toBeCloseTo(20, 6)
  })
})
