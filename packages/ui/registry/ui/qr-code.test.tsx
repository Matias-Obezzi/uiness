import { render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { encodeQR, QRCode } from './qr-code'

// 'https://uiness.vercel.app' at level M, as the `qrcode` npm package draws it with the same mask.
const REFERENCE = `
#######...##..#.#.#######
#.....#...#.##.##.#.....#
#.###.#.###....##.#.###.#
#.###.#.###..###..#.###.#
#.###.#.#...#...#.#.###.#
#.....#.######.#..#.....#
#######.#.#.#.#.#.#######
........###...#.#........
#.#####......####.#####..
#..#.#.#####....#..#...#.
...#.##..#.#..##...#.#.##
.#.....###..#.#.####....#
.#..#.#....####..####.###
###.#...#....#.....#.#.#.
#...#.#...###.####.###.##
#.#..#..##.#.......##...#
#.....#..#.###.######.#..
........#...##..#...##...
#######..##.###.#.#.#.###
#.....#.##..#...#...##.##
#.###.#.#....########.#..
#.###.#.#.##....###.#####
#.###.#.#...#..#.....##.#
#.....#..##.#.#.######..#
#######.##...##..########`
  .trim()
  .split('\n')

const draw = (m: boolean[][]) => m.map((row) => row.map((d) => (d ? '#' : '.')).join(''))

/** The 15 format bits around the top left finder, most significant first. */
function formatBits(m: boolean[][]) {
  const cells = [
    ...[0, 1, 2, 3, 4, 5, 7, 8].map((y) => m[y]?.[8]),
    ...[7, 5, 4, 3, 2, 1, 0].map((x) => m[8]?.[x]),
  ]
  return cells
    .reverse()
    .map((d) => (d ? 1 : 0))
    .join('')
}

describe('encodeQR', () => {
  it('matches a reference encoder module for module', () => {
    expect(draw(encodeQR('https://uiness.vercel.app', 'M'))).toEqual(REFERENCE)
  })

  it('picks the smallest version: 17 + 4 modules a side per version', () => {
    expect(encodeQR('HELLO', 'M')).toHaveLength(21)
    // Version 1 at M holds 14 bytes, version 40 at L holds 2953.
    expect(encodeQR('a'.repeat(14), 'M')).toHaveLength(21)
    expect(encodeQR('a'.repeat(15), 'M')).toHaveLength(25)
    expect(encodeQR('a'.repeat(2953), 'L')).toHaveLength(177)
    expect(() => encodeQR('a'.repeat(2954), 'L')).toThrow(RangeError)
  })

  it('fits a short URL in version 2 or 3 at level M', () => {
    expect([25, 29]).toContain(encodeQR('https://example.com/shop', 'M').length)
  })

  it('draws the three finders, the timing lines and the dark module', () => {
    const m = encodeQR('https://example.com', 'Q')
    const n = m.length
    const finder = ['#######', '#.....#', '#.###.#', '#.###.#', '#.###.#', '#.....#', '#######']
    const at = (x: number, y: number) =>
      m.slice(y, y + 7).map((row) => draw([row.slice(x, x + 7)])[0])
    expect(at(0, 0)).toEqual(finder)
    expect(at(n - 7, 0)).toEqual(finder)
    expect(at(0, n - 7)).toEqual(finder)
    for (let i = 8; i < n - 8; i++) {
      expect(m[6]?.[i]).toBe(i % 2 === 0)
      expect(m[i]?.[6]).toBe(i % 2 === 0)
    }
    expect(m[n - 8]?.[8]).toBe(true)
  })

  it('writes the level and a valid BCH code into the format bits, twice', () => {
    // Level bits after the 0x5412 mask: L 01, M 00, Q 11, H 10.
    const levelBits = { L: 1, M: 0, Q: 3, H: 2 }
    for (const level of ['L', 'M', 'Q', 'H'] as const) {
      const m = encodeQR('uiness', level)
      const n = m.length
      const bits = Number.parseInt(formatBits(m), 2) ^ 0x5412
      expect(bits >> 13).toBe(levelBits[level])
      let rem = bits >> 10
      for (let i = 0; i < 10; i++) rem = (rem << 1) ^ ((rem >>> 9) * 0x537)
      expect(bits & 0x3ff).toBe(rem & 0x3ff)
      const second = [
        ...[0, 1, 2, 3, 4, 5, 6, 7].map((i) => m[8]?.[n - 1 - i]),
        ...[8, 9, 10, 11, 12, 13, 14].map((i) => m[n - 15 + i]?.[8]),
      ]
        .reverse()
        .map((d) => (d ? 1 : 0))
        .join('')
      expect(second).toBe(formatBits(m))
    }
  })

  it('counts UTF-8 bytes, not characters', () => {
    // é is two bytes: 8 of them fill 16 of the 17 bytes of version 1 at L, 9 do not fit.
    expect(encodeQR('é'.repeat(8), 'L')).toHaveLength(21)
    expect(encodeQR('é'.repeat(9), 'L')).toHaveLength(25)
  })
})

describe('QRCode', () => {
  it('is an image named by its value, or by a label', () => {
    const { rerender } = render(<QRCode value="https://example.com" animate={false} />)
    expect(screen.getByRole('img').getAttribute('aria-label')).toBe('https://example.com')
    rerender(<QRCode value="https://example.com" label="Our website" animate={false} />)
    expect(screen.getByRole('img', { name: 'Our website' })).toBeTruthy()
  })

  it('switches to level H and clears the middle for a logo', () => {
    const { container } = render(
      <QRCode value="https://example.com" logo="/logo.svg" animate={false} />,
    )
    expect(container.querySelector('image')?.getAttribute('href')).toBe('/logo.svg')
    // H turns https://example.com into version 3: 29 modules.
    expect(container.querySelector('svg')?.getAttribute('viewBox')).toBe('0 0 29 29')
  })

  describe('ripple', () => {
    const animate = vi.fn(() => ({}) as Animation)
    beforeEach(() => {
      animate.mockClear()
      Element.prototype.animate = animate
    })
    afterEach(() => {
      // @ts-expect-error restore jsdom, which has no animate
      delete Element.prototype.animate
    })

    it('ripples each ring of dots in on mount, later rings later', () => {
      const { container } = render(<QRCode value="https://example.com" />)
      const rings = container.querySelectorAll('[data-qr-ring]').length
      expect(animate).toHaveBeenCalledTimes(rings)
      const delays = animate.mock.calls.map((c) => (c as unknown[])[1] as { delay: number })
      expect(delays[delays.length - 1]?.delay).toBeGreaterThan(delays[0]?.delay ?? 0)
    })

    it('holds still with animate off', () => {
      render(<QRCode value="https://example.com" animate={false} />)
      expect(animate).not.toHaveBeenCalled()
    })
  })
})
