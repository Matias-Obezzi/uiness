'use client'

import * as React from 'react'
import { useReducedMotion } from '@/hooks/use-reduced-motion'
import { cn } from '@/lib/utils'

/** How much of the code can be lost and still scan: about 7%, 15%, 25% and 30%. */
export type QRErrorCorrection = 'L' | 'M' | 'Q' | 'H'

// The tables of the QR standard (ISO/IEC 18004), indexed by level, then version (index 0 unused).
const LEVELS = { L: 0, M: 1, Q: 2, H: 3 } as const
// The two format bits each level writes into the code.
const FORMAT_BITS = [1, 0, 3, 2]
const ECC_PER_BLOCK = [
  [
    -1, 7, 10, 15, 20, 26, 18, 20, 24, 30, 18, 20, 24, 26, 30, 22, 24, 28, 30, 28, 28, 28, 28, 30,
    30, 26, 28, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30,
  ],
  [
    -1, 10, 16, 26, 18, 24, 16, 18, 22, 22, 26, 30, 22, 22, 24, 24, 28, 28, 26, 26, 26, 26, 28, 28,
    28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28,
  ],
  [
    -1, 13, 22, 18, 26, 18, 24, 18, 22, 20, 24, 28, 26, 24, 20, 30, 24, 28, 28, 26, 30, 28, 30, 30,
    30, 30, 28, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30,
  ],
  [
    -1, 17, 28, 22, 16, 22, 28, 26, 26, 24, 28, 24, 28, 22, 24, 24, 30, 28, 28, 26, 28, 30, 24, 30,
    30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30,
  ],
]
const BLOCKS = [
  [
    -1, 1, 1, 1, 1, 1, 2, 2, 2, 2, 4, 4, 4, 4, 4, 6, 6, 6, 6, 7, 8, 8, 9, 9, 10, 12, 12, 12, 13, 14,
    15, 16, 17, 18, 19, 19, 20, 21, 22, 24, 25,
  ],
  [
    -1, 1, 1, 1, 2, 2, 4, 4, 4, 5, 5, 5, 8, 9, 9, 10, 10, 11, 13, 14, 16, 17, 17, 18, 20, 21, 23,
    25, 26, 28, 29, 31, 33, 35, 37, 38, 40, 43, 45, 47, 49,
  ],
  [
    -1, 1, 1, 2, 2, 4, 4, 6, 6, 8, 8, 8, 10, 12, 16, 12, 17, 16, 18, 21, 20, 23, 23, 25, 27, 29, 34,
    34, 35, 38, 40, 43, 45, 48, 51, 53, 56, 59, 62, 65, 68,
  ],
  [
    -1, 1, 1, 2, 4, 4, 4, 5, 6, 8, 8, 11, 11, 16, 16, 18, 16, 19, 21, 25, 25, 25, 34, 30, 32, 35,
    37, 40, 42, 45, 48, 51, 54, 57, 60, 63, 66, 70, 74, 77, 81,
  ],
]

/** Modules left for data and error correction once the fixed patterns are drawn. */
function rawModules(ver: number) {
  let n = (16 * ver + 128) * ver + 64
  if (ver >= 2) {
    const align = Math.floor(ver / 7) + 2
    n -= (25 * align - 10) * align - 55
    if (ver >= 7) n -= 36
  }
  return n
}

const dataCodewords = (ver: number, ecl: number) =>
  Math.floor(rawModules(ver) / 8) - (ECC_PER_BLOCK[ecl]?.[ver] ?? 0) * (BLOCKS[ecl]?.[ver] ?? 0)

/** Multiplication in GF(2^8) with the QR polynomial 0x11d. */
function gfMul(x: number, y: number) {
  let z = 0
  for (let i = 7; i >= 0; i--) {
    z = (z << 1) ^ ((z >>> 7) * 0x11d)
    z ^= ((y >>> i) & 1) * x
  }
  return z
}

function rsDivisor(degree: number) {
  const out = new Array<number>(degree).fill(0)
  out[degree - 1] = 1
  let root = 1
  for (let i = 0; i < degree; i++) {
    for (let j = 0; j < degree; j++) {
      out[j] = gfMul(out[j] as number, root) ^ (j + 1 < degree ? (out[j + 1] as number) : 0)
    }
    root = gfMul(root, 2)
  }
  return out
}

function rsRemainder(data: number[], divisor: number[]) {
  const out = divisor.map(() => 0)
  for (const b of data) {
    const factor = b ^ (out.shift() as number)
    out.push(0)
    divisor.forEach((c, i) => {
      out[i] = (out[i] as number) ^ gfMul(c, factor)
    })
  }
  return out
}

/** Centers of the alignment patterns along one axis. */
function alignmentPositions(ver: number, size: number) {
  if (ver === 1) return []
  const count = Math.floor(ver / 7) + 2
  const step = Math.floor((ver * 8 + count * 3 + 5) / (count * 4 - 4)) * 2
  const out = [6]
  for (let pos = size - 7; out.length < count; pos -= step) out.splice(1, 0, pos)
  return out
}

const MASKS: ((x: number, y: number) => boolean)[] = [
  (x, y) => (x + y) % 2 === 0,
  (_, y) => y % 2 === 0,
  (x) => x % 3 === 0,
  (x, y) => (x + y) % 3 === 0,
  (x, y) => (Math.floor(x / 3) + Math.floor(y / 2)) % 2 === 0,
  (x, y) => ((x * y) % 2) + ((x * y) % 3) === 0,
  (x, y) => (((x * y) % 2) + ((x * y) % 3)) % 2 === 0,
  (x, y) => (((x + y) % 2) + ((x * y) % 3)) % 2 === 0,
]

/** The penalty score of the standard, lower scans better. Counts the space around as light. */
function penalty(m: boolean[][]) {
  const size = m.length
  let score = 0
  const finderLike = (h: number[]) => {
    const n = h[1] as number
    const core = n > 0 && h[2] === n && h[3] === n * 3 && h[4] === n && h[5] === n
    return (
      (core && (h[0] as number) >= n * 4 && (h[6] as number) >= n ? 1 : 0) +
      (core && (h[6] as number) >= n * 4 && (h[0] as number) >= n ? 1 : 0)
    )
  }
  const push = (run: number, h: number[]) => {
    h.pop()
    h.unshift(h[0] === 0 ? run + size : run)
  }
  for (const transposed of [false, true]) {
    for (let a = 0; a < size; a++) {
      let color = false
      let run = 0
      const history = [0, 0, 0, 0, 0, 0, 0]
      for (let b = 0; b < size; b++) {
        const cell = transposed ? (m[b]?.[a] as boolean) : (m[a]?.[b] as boolean)
        if (cell === color) {
          run++
          if (run === 5) score += 3
          else if (run > 5) score++
        } else {
          push(run, history)
          if (!color) score += finderLike(history) * 40
          color = cell
          run = 1
        }
      }
      if (color) {
        push(run, history)
        run = 0
      }
      push(run + size, history)
      score += finderLike(history) * 40
    }
  }
  let dark = 0
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const c = m[y]?.[x]
      if (c) dark++
      const block = c === m[y]?.[x + 1] && c === m[y + 1]?.[x] && c === m[y + 1]?.[x + 1]
      if (y < size - 1 && x < size - 1 && block) score += 3
    }
  }
  const total = size * size
  return score + (Math.ceil(Math.abs(dark * 20 - total * 10) / total) - 1) * 10
}

/**
 * Encodes text as a QR code in byte mode (UTF-8), in the smallest of the 40 versions it fits,
 * with the mask that scores best. Returns the modules row by row, `true` for dark, without the
 * quiet zone. Throws when the text is too long for version 40 at that level.
 */
export function encodeQR(text: string, ecLevel: QRErrorCorrection = 'M'): boolean[][] {
  const ecl = LEVELS[ecLevel]
  const bytes = new TextEncoder().encode(text)

  let ver = 1
  const countBits = (v: number) => (v < 10 ? 8 : 16)
  while (4 + countBits(ver) + bytes.length * 8 > dataCodewords(ver, ecl) * 8) {
    if (++ver > 40) throw new RangeError('Text too long for a QR code')
  }
  const capacity = dataCodewords(ver, ecl) * 8

  // Mode, length, the bytes, a terminator, then padding to fill the version.
  const bits: number[] = []
  const put = (value: number, length: number) => {
    for (let i = length - 1; i >= 0; i--) bits.push((value >>> i) & 1)
  }
  put(0b0100, 4)
  put(bytes.length, countBits(ver))
  for (const b of bytes) put(b, 8)
  put(0, Math.min(4, capacity - bits.length))
  put(0, (8 - (bits.length % 8)) % 8)
  for (let pad = 0xec; bits.length < capacity; pad ^= 0xec ^ 0x11) put(pad, 8)
  const data: number[] = []
  for (let i = 0; i < bits.length; i += 8)
    data.push(Number.parseInt(bits.slice(i, i + 8).join(''), 2))

  // Split into blocks, add error correction to each, then interleave them.
  const blockCount = BLOCKS[ecl]?.[ver] as number
  const eccLen = ECC_PER_BLOCK[ecl]?.[ver] as number
  const raw = Math.floor(rawModules(ver) / 8)
  const shortBlocks = blockCount - (raw % blockCount)
  const shortLen = Math.floor(raw / blockCount)
  const divisor = rsDivisor(eccLen)
  const blocks: number[][] = []
  for (let i = 0, k = 0; i < blockCount; i++) {
    const dat = data.slice(k, k + shortLen - eccLen + (i < shortBlocks ? 0 : 1))
    k += dat.length
    const ecc = rsRemainder(dat, divisor)
    if (i < shortBlocks) dat.push(0)
    blocks.push(dat.concat(ecc))
  }
  const codewords: number[] = []
  for (let i = 0; i < (blocks[0]?.length ?? 0); i++) {
    blocks.forEach((block, j) => {
      // Short blocks carry a placeholder where long blocks have one more data byte.
      if (i !== shortLen - eccLen || j >= shortBlocks) codewords.push(block[i] as number)
    })
  }

  // The fixed patterns.
  const size = ver * 4 + 17
  const grid = Array.from({ length: size }, () => new Array<boolean>(size).fill(false))
  const fixed = Array.from({ length: size }, () => new Array<boolean>(size).fill(false))
  const set = (x: number, y: number, dark: boolean) => {
    ;(grid[y] as boolean[])[x] = dark
    ;(fixed[y] as boolean[])[x] = true
  }
  for (let i = 0; i < size; i++) {
    set(6, i, i % 2 === 0)
    set(i, 6, i % 2 === 0)
  }
  for (const [cx, cy] of [
    [3, 3],
    [size - 4, 3],
    [3, size - 4],
  ] as const) {
    for (let dy = -4; dy <= 4; dy++) {
      for (let dx = -4; dx <= 4; dx++) {
        const d = Math.max(Math.abs(dx), Math.abs(dy))
        const x = cx + dx
        const y = cy + dy
        if (x >= 0 && x < size && y >= 0 && y < size) set(x, y, d !== 2 && d !== 4)
      }
    }
  }
  const align = alignmentPositions(ver, size)
  const last = align.length - 1
  align.forEach((ay, i) => {
    align.forEach((ax, j) => {
      if ((i === 0 && j === 0) || (i === 0 && j === last) || (i === last && j === 0)) return
      for (let dy = -2; dy <= 2; dy++)
        for (let dx = -2; dx <= 2; dx++)
          set(ax + dx, ay + dy, Math.max(Math.abs(dx), Math.abs(dy)) !== 1)
    })
  })
  const drawFormat = (mask: number) => {
    const value = ((FORMAT_BITS[ecl] as number) << 3) | mask
    let rem = value
    for (let i = 0; i < 10; i++) rem = (rem << 1) ^ ((rem >>> 9) * 0x537)
    const f = ((value << 10) | rem) ^ 0x5412
    const bit = (i: number) => ((f >>> i) & 1) === 1
    for (let i = 0; i <= 5; i++) set(8, i, bit(i))
    set(8, 7, bit(6))
    set(8, 8, bit(7))
    set(7, 8, bit(8))
    for (let i = 9; i < 15; i++) set(14 - i, 8, bit(i))
    for (let i = 0; i < 8; i++) set(size - 1 - i, 8, bit(i))
    for (let i = 8; i < 15; i++) set(8, size - 15 + i, bit(i))
    set(8, size - 8, true)
  }
  drawFormat(0)
  if (ver >= 7) {
    let rem = ver
    for (let i = 0; i < 12; i++) rem = (rem << 1) ^ ((rem >>> 11) * 0x1f25)
    const v = (ver << 12) | rem
    for (let i = 0; i < 18; i++) {
      const dark = ((v >>> i) & 1) === 1
      const a = size - 11 + (i % 3)
      const b = Math.floor(i / 3)
      set(a, b, dark)
      set(b, a, dark)
    }
  }

  // The codewords, in two module wide columns zigzagging up and down from the right.
  let i = 0
  for (let right = size - 1; right >= 1; right -= 2) {
    if (right === 6) right = 5
    for (let vert = 0; vert < size; vert++) {
      for (let j = 0; j < 2; j++) {
        const x = right - j
        const y = ((right + 1) & 2) === 0 ? size - 1 - vert : vert
        if (!fixed[y]?.[x] && i < codewords.length * 8) {
          ;(grid[y] as boolean[])[x] =
            (((codewords[i >>> 3] as number) >>> (7 - (i & 7))) & 1) === 1
          i++
        }
      }
    }
  }

  const masked = (mask: number) => {
    drawFormat(mask)
    const rule = MASKS[mask] as (x: number, y: number) => boolean
    return grid.map((row, y) => row.map((dark, x) => (fixed[y]?.[x] ? dark : dark !== rule(x, y))))
  }
  let best = masked(0)
  let bestScore = penalty(best)
  for (let mask = 1; mask < 8; mask++) {
    const candidate = masked(mask)
    const score = penalty(candidate)
    if (score < bestScore) {
      best = candidate
      bestScore = score
    }
  }
  return best
}

export interface QRCodeProps extends Omit<React.ComponentProps<'svg'>, 'children'> {
  /** The text or URL to encode. */
  value: string
  /** Error correction. Default `M`, and always `H` with a `logo`, which covers part of the code. */
  level?: QRErrorCorrection
  /** Width and height in pixels. Default 160. */
  size?: number
  /** Round dots and rounded finder squares instead of square modules. Default false. */
  rounded?: boolean
  /** An image drawn in the middle, like a brand mark. */
  logo?: string
  /** What screen readers say. Defaults to the value. */
  label?: string
  /** Ripple the dots in from the center on mount. Default true; off with reduced motion. */
  animate?: boolean
}

/**
 * A QR code drawn as SVG in the current text color. Leave empty space around it: scanners need a
 * quiet zone about four modules wide, and dark on light reads on every scanner.
 */
function QRCode({
  value,
  level = 'M',
  size = 160,
  rounded = false,
  logo,
  label,
  animate = true,
  className,
  ...props
}: QRCodeProps) {
  const svgRef = React.useRef<SVGSVGElement>(null)
  const reduced = useReducedMotion()
  const modules = React.useMemo(() => encodeQR(value, logo ? 'H' : level), [value, level, logo])
  const n = modules.length

  // Clear a centered square for the logo, about a fifth of the side; level H restores what it hides.
  const hole = logo ? Math.floor(n * 0.22) | 1 : 0
  const holeStart = (n - hole) / 2
  const inHole = (x: number, y: number) =>
    hole > 0 && x >= holeStart && x < holeStart + hole && y >= holeStart && y < holeStart + hole
  const inFinder = (x: number, y: number) =>
    (x < 8 && (y < 8 || y >= n - 8)) || (x >= n - 8 && y < 8)

  // Dots grouped in rings by distance from the center, one path per ring, so the ripple animates
  // a few dozen paths instead of every module.
  const rings: string[] = []
  const r = 0.42
  modules.forEach((row, y) => {
    row.forEach((dark, x) => {
      if (!dark || inFinder(x, y) || inHole(x, y)) return
      const ring = Math.round(Math.hypot(x + 0.5 - n / 2, y + 0.5 - n / 2))
      rings[ring] =
        (rings[ring] ?? '') +
        (rounded
          ? `M${x + 0.5 - r} ${y + 0.5}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0`
          : // A hair of overlap, so neighbours in different rings show no seam between them.
            `M${x} ${y}h1.02v1.02h-1.02z`)
    })
  })

  // Settled by the first render, so toggling `animate` later does nothing.
  const [ripple] = React.useState(animate && !reduced)
  React.useEffect(() => {
    const svg = svgRef.current
    if (!svg || !ripple || typeof svg.animate !== 'function') return
    svg.querySelectorAll<SVGPathElement>('[data-qr-ring]').forEach((ring) => {
      ring.animate(
        [
          { opacity: 0, transform: 'scale(0.9)' },
          { opacity: 1, transform: 'scale(1)' },
        ],
        {
          duration: 480,
          delay: Number(ring.dataset.qrRing) * 24,
          easing: 'cubic-bezier(0.16, 1, 0.3, 1)',
          fill: 'backwards',
        },
      )
    })
  }, [ripple])

  return (
    <svg
      ref={svgRef}
      data-slot="qr-code"
      role="img"
      aria-label={label ?? value}
      width={size}
      height={size}
      viewBox={`0 0 ${n} ${n}`}
      fill="currentColor"
      className={cn('shrink-0', className)}
      {...props}
    >
      {[
        [0, 0],
        [n - 7, 0],
        [0, n - 7],
      ].map(([fx = 0, fy = 0]) => (
        <g key={`${fx}-${fy}`} data-qr-finder="">
          <rect
            x={fx + 0.5}
            y={fy + 0.5}
            width={6}
            height={6}
            rx={rounded ? 1.6 : 0}
            fill="none"
            stroke="currentColor"
          />
          <rect x={fx + 2} y={fy + 2} width={3} height={3} rx={rounded ? 0.9 : 0} />
        </g>
      ))}
      {rings.map((d, ring) =>
        d ? (
          <path
            // biome-ignore lint/suspicious/noArrayIndexKey: a ring is its distance from the center
            key={ring}
            data-qr-ring={ring}
            d={d}
            style={{ transformBox: 'view-box', transformOrigin: 'center' }}
          />
        ) : null,
      )}
      {logo ? (
        <image
          href={logo}
          x={holeStart + 0.5}
          y={holeStart + 0.5}
          width={hole - 1}
          height={hole - 1}
          preserveAspectRatio="xMidYMid meet"
        />
      ) : null}
    </svg>
  )
}

export { QRCode }
