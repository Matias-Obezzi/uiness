import { describe, expect, it } from 'vitest'
import { createRandom, type EffectEnv, type Pixels } from '../types'
import { halftone } from './retro'
import { fluted, grain, lines } from './texture'

const pixels = (width: number, height: number, fill: (x: number, y: number) => number): Pixels => {
  const data = new Uint8ClampedArray(width * height * 4)
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const i = (y * width + x) * 4
      data.fill(fill(x, y), i, i + 3)
      data[i + 3] = 255
    }
  }
  return { data, width, height }
}

/** A 2D context that only records the points and circles drawn. */
const recorder = () => {
  const points: [number, number][] = []
  const arcs: [number, number, number][] = []
  const ctx = {
    fillStyle: '',
    fillRect() {},
    beginPath() {},
    closePath() {},
    fill() {},
    moveTo: (x: number, y: number) => points.push([x, y]),
    lineTo: (x: number, y: number) => points.push([x, y]),
    arc: (x: number, y: number, r: number) => arcs.push([x, y, r]),
  }
  return { ctx: ctx as unknown as CanvasRenderingContext2D, points, arcs }
}

const env = (p: Pixels, ctx = recorder().ctx, seed = 1): EffectEnv =>
  ({
    ctx,
    width: p.width,
    height: p.height,
    time: 0,
    frame: 0,
    seed,
    random: createRandom(seed),
    read: () => p,
    scratch: () => {
      throw new Error('no canvas')
    },
  }) as EffectEnv

const spread = (p: Pixels) => {
  const values = Array.from({ length: p.width * p.height }, (_, i) => p.data[i * 4] as number)
  const mean = values.reduce((a, b) => a + b, 0) / values.length
  return Math.sqrt(values.reduce((a, b) => a + (b - mean) ** 2, 0) / values.length)
}

describe('grain', () => {
  it('is deterministic for a seed and static unless asked', () => {
    const a = pixels(16, 16, () => 128)
    const b = pixels(16, 16, () => 128)
    grain(0.3).pixel?.(a, env(a, undefined, 7))
    grain(0.3).pixel?.(b, env(b, undefined, 7))
    expect(Array.from(a.data)).toEqual(Array.from(b.data))
    expect(spread(a)).toBeGreaterThan(0)
    expect(grain().animated).toBe(false)
    expect(grain(0.1, { animated: true }).animated).toBe(true)
  })

  it('is stronger in the midtones than in the shadows', () => {
    const mid = pixels(32, 32, () => 128)
    const dark = pixels(32, 32, () => 30)
    grain(0.3).pixel?.(mid, env(mid))
    grain(0.3).pixel?.(dark, env(dark))
    expect(spread(mid)).toBeGreaterThan(spread(dark) * 1.5)
  })
})

describe('fluted', () => {
  const ramp = () => pixels(48, 2, (x) => x * 5)

  it('does nothing at strength 0', () => {
    const p = ramp()
    const before = Array.from(p.data)
    fluted({ strength: 0 }).pixel?.(p, env(p))
    expect(Array.from(p.data)).toEqual(before)
  })

  it('keeps the middle of each flute and bends its edges outward', () => {
    const p = ramp()
    fluted({ width: 24, strength: 0.5 }).pixel?.(p, env(p))
    // x = 12 is the middle of the first flute: no offset, almost no shading.
    expect(Math.abs((p.data[12 * 4] as number) - 60)).toBeLessThan(3)
    // Near the right edge it shows the image further right, so the ramp reads higher there.
    expect(p.data[21 * 4] as number).toBeGreaterThan(21 * 5)
  })
})

describe('lines', () => {
  it('draws hairlines on white and lines that touch on black', () => {
    const white = pixels(12, 12, () => 255)
    const a = recorder()
    lines({ spacing: 6 }).draw?.(env(white, a.ctx))
    expect(new Set(a.points.map(([, y]) => Math.round(y * 1000) / 1000))).toEqual(new Set([3, 9]))

    const black = pixels(12, 12, () => 0)
    const b = recorder()
    lines({ spacing: 6 }).draw?.(env(black, b.ctx))
    expect(new Set(b.points.map(([, y]) => Math.round(y * 1000) / 1000))).toEqual(
      new Set([0, 6, 12]),
    )
  })
})

describe('halftone', () => {
  it('puts one dot per cell on a square screen at angle 0, none on white', () => {
    const black = pixels(12, 12, () => 0)
    const a = recorder()
    halftone({ size: 6, angle: 0 }).draw?.(env(black, a.ctx))
    expect(a.arcs.map(([x, y]) => [x, y])).toEqual([
      [3, 3],
      [9, 3],
      [3, 9],
      [9, 9],
    ])

    const white = pixels(12, 12, () => 255)
    const b = recorder()
    halftone({ size: 6 }).draw?.(env(white, b.ctx))
    expect(b.arcs).toHaveLength(0)
  })

  it('rotates the screen and still covers the image', () => {
    const black = pixels(24, 24, () => 0)
    const { ctx, arcs } = recorder()
    halftone({ size: 6, angle: 45 }).draw?.(env(black, ctx))
    // Centers off the square grid, all of them on or next to the image.
    expect(arcs.some(([x]) => x % 3 !== 0)).toBe(true)
    for (const [x, y] of arcs) {
      expect(x).toBeGreaterThan(-3)
      expect(x).toBeLessThan(27)
      expect(y).toBeGreaterThan(-3)
      expect(y).toBeLessThan(27)
    }
    expect(arcs.length).toBeGreaterThanOrEqual(16)
  })
})
