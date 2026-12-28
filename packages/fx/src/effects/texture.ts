import { clamp255, defineEffect, type Effect, keyOf, luminance, type RGB, toRGB } from '../types'
import { areaLuminance } from './retro'

export interface GrainOptions {
  /** Grain size in px. 1 is a grain per pixel. Default 1.5. */
  size?: number
  /** New grain every frame, like projected film. Default false. */
  animated?: boolean
}

/**
 * Film grain. Unlike `noise`, the grain clumps over `size` px and is strongest in the midtones,
 * fading in deep shadows and highlights the way silver grain does. `amount` 0 to 1.
 */
export function grain(amount = 0.1, { size = 1.5, animated = false }: GrainOptions = {}): Effect {
  const step = Math.max(1, size)
  return defineEffect({
    name: 'grain',
    key: keyOf('grain', { amount, size, animated }),
    animated,
    pixel: ({ data, width, height }, env) => {
      // One random value per grain, then bilinear between them so grains are soft blobs.
      const gw = Math.ceil(width / step) + 2
      const gh = Math.ceil(height / step) + 2
      const field = new Float32Array(gw * gh)
      for (let i = 0; i < field.length; i++) field[i] = env.random() + env.random() - 1
      // Blending four values shrinks the spread, so scale back up for bigger grains.
      const range = amount * 255 * (step > 1 ? 1.6 : 1)
      for (let y = 0; y < height; y++) {
        const fy = y / step
        const y0 = Math.floor(fy)
        const ty = fy - y0
        for (let x = 0; x < width; x++) {
          const fx = x / step
          const x0 = Math.floor(fx)
          const tx = fx - x0
          const k = y0 * gw + x0
          const top = (field[k] as number) * (1 - tx) + (field[k + 1] as number) * tx
          const bottom = (field[k + gw] as number) * (1 - tx) + (field[k + gw + 1] as number) * tx
          const i = (y * width + x) * 4
          const l = luminance(data[i] as number, data[i + 1] as number, data[i + 2] as number) / 255
          const n = (top * (1 - ty) + bottom * ty) * range * (0.25 + 3 * l * (1 - l))
          data[i] = clamp255((data[i] as number) + n)
          data[i + 1] = clamp255((data[i + 1] as number) + n)
          data[i + 2] = clamp255((data[i + 2] as number) + n)
        }
      }
    },
  })
}

export interface FlutedOptions {
  /** Flute width in px. Default 24. */
  width?: number
  /** How far each flute bends the image, 0 to 1. Default 0.5. */
  strength?: number
  /** Flute angle in degrees. Default 0, vertical flutes. */
  angle?: number
}

/**
 * The image seen through fluted (reeded) glass. Each flute is a small cylinder lens: it squeezes
 * a wider strip of the image into its width, with light on one side and shade on the other.
 */
export function fluted({
  width: flute = 24,
  strength = 0.5,
  angle = 0,
}: FlutedOptions = {}): Effect {
  const a = (angle * Math.PI) / 180
  // Across the flutes: x for vertical ones.
  const ax = Math.cos(a)
  const ay = Math.sin(a)
  return defineEffect({
    name: 'fluted',
    key: keyOf('fluted', { width: flute, strength, angle }),
    pixel: ({ data, width, height }) => {
      const source = data.slice()
      const at = (x: number, y: number, c: number) =>
        source[
          ((y < 0 ? 0 : y >= height ? height - 1 : y) * width +
            (x < 0 ? 0 : x >= width ? width - 1 : x)) *
            4 +
            c
        ] as number
      for (let y = 0; y < height; y++) {
        for (let x = 0; x < width; x++) {
          const u = (x * ax + y * ay) / flute
          // -0.5 at one edge of the flute, 0 at its middle, 0.5 at the other edge.
          const s = u - Math.floor(u) - 0.5
          // A lens bends the edges more than the middle, so the offset follows a sine.
          const offset = 0.5 * strength * flute * Math.sin(Math.PI * s)
          const sx = x + offset * ax
          const sy = y + offset * ay
          const x0 = Math.floor(sx)
          const y0 = Math.floor(sy)
          const tx = sx - x0
          const ty = sy - y0
          // Light from the left: the rising side of each flute is lit, the far side in shade.
          const light =
            1 - strength * 0.4 * s + strength * 0.2 * Math.exp(-((s + 0.25) ** 2) / 0.006)
          const i = (y * width + x) * 4
          for (let c = 0; c < 3; c++) {
            const top = at(x0, y0, c) * (1 - tx) + at(x0 + 1, y0, c) * tx
            const bottom = at(x0, y0 + 1, c) * (1 - tx) + at(x0 + 1, y0 + 1, c) * tx
            data[i + c] = clamp255((top * (1 - ty) + bottom * ty) * light)
          }
        }
      }
    },
  })
}

export interface LinesOptions {
  /** Distance between lines in px. Default 6. */
  spacing?: number
  /** Line angle in degrees. Default 0, horizontal lines. */
  angle?: number
  /** Line color. Default black. */
  color?: string | RGB
  /** Paper color. Default white. */
  background?: string | RGB
}

/** The image engraved as parallel lines that swell where it is dark. */
export function lines({
  spacing = 6,
  angle = 0,
  color = '#000000',
  background = '#ffffff',
}: LinesOptions = {}): Effect {
  const ink = toRGB(color)
  const paper = toRGB(background)
  const a = (angle * Math.PI) / 180
  // Along the lines (dx, dy) and across them (nx, ny).
  const dx = Math.cos(a)
  const dy = Math.sin(a)
  const nx = -dy
  const ny = dx
  return defineEffect({
    name: 'lines',
    key: keyOf('lines', { spacing, angle, color, background }),
    draw: (env) => {
      const { ctx, width, height } = env
      const pixels = env.read()
      ctx.fillStyle = `rgb(${paper.join(',')})`
      ctx.fillRect(0, 0, width, height)
      ctx.fillStyle = `rgb(${ink.join(',')})`
      const corners = [0, width].flatMap((x) => [0, height].map((y) => [x, y] as const))
      const along = corners.map(([x, y]) => x * dx + y * dy)
      const across = corners.map(([x, y]) => x * nx + y * ny)
      const start = Math.min(...along)
      const end = Math.max(...along)
      const step = Math.max(1, spacing / 3)
      ctx.beginPath()
      for (
        let k = Math.floor(Math.min(...across) / spacing);
        k < Math.max(...across) / spacing;
        k++
      ) {
        const o = (k + 0.5) * spacing
        // Each line is one polygon: out along one edge, back along the other.
        const edge: number[] = []
        for (let t = start; t < end + step; t += step) {
          const x = t * dx + o * nx
          const y = t * dy + o * ny
          const l = areaLuminance(pixels, x, y, spacing) ?? 255
          // Ink covers the same share of the gap as the image is dark.
          const half = (spacing * (1 - l / 255)) / 2
          edge.push(x, y, half)
        }
        for (let p = 0; p < edge.length; p += 3) {
          const x = (edge[p] as number) + nx * (edge[p + 2] as number)
          const y = (edge[p + 1] as number) + ny * (edge[p + 2] as number)
          if (p === 0) ctx.moveTo(x, y)
          else ctx.lineTo(x, y)
        }
        for (let p = edge.length - 3; p >= 0; p -= 3) {
          ctx.lineTo(
            (edge[p] as number) - nx * (edge[p + 2] as number),
            (edge[p + 1] as number) - ny * (edge[p + 2] as number),
          )
        }
        ctx.closePath()
      }
      ctx.fill()
    },
  })
}
