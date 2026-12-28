import { act, render } from '@testing-library/react'
import * as React from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import {
  GradientSurface,
  type GradientSurfaceHandle,
  gradientField,
  gradientShapes,
  gradientSurfaces,
  rampColor,
} from './gradient-surface'

const root = (container: HTMLElement) =>
  container.querySelector('[data-slot="gradient-surface"]') as HTMLElement

// jsdom has no WebGL and no 2D context. A fake 2D context stands in, so these tests run the
// canvas fallback, the path a browser without WebGL takes.
function fake2d() {
  return {
    canvas: null as unknown as HTMLCanvasElement,
    imageSmoothingEnabled: true,
    globalAlpha: 1,
    globalCompositeOperation: 'source-over',
    fillStyle: '',
    createImageData: (w: number, h: number) => ({ data: new Uint8ClampedArray(w * h * 4) }),
    putImageData: vi.fn(),
    getImageData: () => ({ data: [255, 0, 0, 255] }),
    drawImage: vi.fn(),
    fillRect: vi.fn(),
    createPattern: () => ({}),
    beginPath: vi.fn(),
    arc: vi.fn(),
    fill: vi.fn(),
  }
}

let contexts: ReturnType<typeof fake2d>[]
let frames: FrameRequestCallback[]
const realMatchMedia = window.matchMedia

function flush() {
  const queued = frames
  frames = []
  act(() => {
    for (const cb of queued) cb(performance.now() + 16)
  })
}

/** The context of the canvas the component shows, not the probes and scratch canvases. */
const shown = (container: HTMLElement) => {
  const canvas = container.querySelector('canvas')
  return contexts.find((c) => c.canvas === canvas) as ReturnType<typeof fake2d>
}

beforeEach(() => {
  contexts = []
  frames = []
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockImplementation(function (
    this: HTMLCanvasElement,
    type: string,
  ) {
    if (type !== '2d') return null
    const ctx = fake2d()
    ctx.canvas = this
    contexts.push(ctx)
    return ctx as unknown as CanvasRenderingContext2D
  } as unknown as HTMLCanvasElement['getContext'])
  vi.spyOn(HTMLElement.prototype, 'clientWidth', 'get').mockReturnValue(120)
  vi.spyOn(HTMLElement.prototype, 'clientHeight', 'get').mockReturnValue(80)
  vi.stubGlobal('requestAnimationFrame', (cb: FrameRequestCallback) => frames.push(cb))
  vi.stubGlobal('cancelAnimationFrame', () => {})
})

afterEach(() => {
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
  window.matchMedia = realMatchMedia
})

describe('GradientSurface', () => {
  it('renders its children over a decorative canvas and forwards div props', () => {
    const { container, getByText } = render(
      <GradientSurface id="hero" className="h-40" data-x="1">
        <h2>Title</h2>
      </GradientSurface>,
    )
    const el = root(container)
    expect(el.id).toBe('hero')
    expect(el.className).toContain('h-40')
    expect(el.dataset.x).toBe('1')
    expect(el.getAttribute('aria-hidden')).toBeNull()
    expect(el.contains(getByText('Title'))).toBe(true)
    expect(container.querySelector('canvas')?.getAttribute('aria-hidden')).toBe('true')
  })

  it('shows a CSS gradient of its colors before painting, the theme chart colors by default', () => {
    const { container, rerender } = render(<GradientSurface />)
    expect(root(container).style.backgroundImage).toContain('var(--chart-5)')
    rerender(<GradientSurface colors={['red', 'lime', '#000', '#111', '#222', '#333']} />)
    expect(root(container).style.backgroundImage).toContain('lime')
    expect(root(container).style.backgroundImage).not.toContain('#333')
  })

  it('paints the fallback and keeps animating', () => {
    const { container } = render(<GradientSurface surface="grain" />)
    flush()
    const ctx = shown(container)
    expect(ctx.drawImage).toHaveBeenCalled()
    // Grain lays a noise pattern over the colors.
    expect(ctx.fillRect).toHaveBeenCalled()
    expect(frames).toHaveLength(1)
  })

  it('draws real dots for halftone and hard squares for pixel', () => {
    const { container, rerender } = render(<GradientSurface surface="halftone" />)
    flush()
    expect(shown(container).arc).toHaveBeenCalled()
    rerender(<GradientSurface surface="pixel" />)
    flush()
    expect(shown(container).imageSmoothingEnabled).toBe(false)
  })

  it('holds one still frame with reduced motion', () => {
    window.matchMedia = ((query: string) => ({
      matches: query.includes('reduce'),
      addEventListener() {},
      removeEventListener() {},
    })) as unknown as typeof window.matchMedia
    const { container } = render(<GradientSurface />)
    flush()
    expect(shown(container).drawImage).toHaveBeenCalledTimes(1)
    expect(frames).toHaveLength(0)
  })

  it('holds still at speed 0', () => {
    render(<GradientSurface speed={0} />)
    flush()
    expect(frames).toHaveLength(0)
  })

  it('exports the frame through its ref', async () => {
    const toDataURL = vi
      .spyOn(HTMLCanvasElement.prototype, 'toDataURL')
      .mockReturnValue('data:image/png;base64,AAAA')
    vi.spyOn(HTMLCanvasElement.prototype, 'toBlob').mockImplementation((done) =>
      done(new Blob(['x'])),
    )
    const ref = React.createRef<GradientSurfaceHandle>()
    render(<GradientSurface ref={ref} />)
    expect(ref.current?.toDataURL('image/webp')).toBe('data:image/png;base64,AAAA')
    expect(toDataURL).toHaveBeenCalledWith('image/webp')
    expect(await ref.current?.toBlob()).toBeInstanceOf(Blob)
  })

  it('offers four shapes and ten surfaces', () => {
    expect(gradientShapes).toEqual(['linear', 'radial', 'mesh', 'ribbon'])
    expect(gradientSurfaces).toHaveLength(10)
  })
})

describe('rampColor', () => {
  const rgb = [1, 0, 0, 0, 1, 0, 0, 0, 1]
  it('runs through evenly spaced stops and clamps', () => {
    expect(rampColor(rgb, 0)).toEqual([1, 0, 0])
    expect(rampColor(rgb, 0.5)).toEqual([0, 1, 0])
    expect(rampColor(rgb, 1)).toEqual([0, 0, 1])
    expect(rampColor(rgb, 0.25)).toEqual([0.5, 0.5, 0])
    expect(rampColor(rgb, 2)).toEqual([0, 0, 1])
  })
})

describe('gradientField', () => {
  it('runs a linear ramp along the angle, edge to edge', () => {
    expect(gradientField('linear', 0, 0.5, { angle: 90 })[0]).toBeCloseTo(0)
    expect(gradientField('linear', 1, 0.5, { angle: 90 })[0]).toBeCloseTo(1)
    expect(gradientField('linear', 0.5, 1, { angle: 180 })[0]).toBeCloseTo(1)
  })

  it('runs a radial ramp from the center to the corners', () => {
    expect(gradientField('radial', 0.5, 0.5)[0]).toBeCloseTo(0)
    expect(gradientField('radial', 1, 0.5)[0]).toBeGreaterThan(0.6)
  })

  it('keeps the mesh on the ramp', () => {
    for (const [u, v] of [
      [0, 0],
      [0.3, 0.7],
      [1, 1],
    ] as const) {
      const [t, m] = gradientField('mesh', u, v, { time: 3, count: 4 })
      expect(t).toBeGreaterThanOrEqual(0)
      expect(t).toBeLessThanOrEqual(1)
      expect(m).toBe(1)
    }
  })

  it('covers only the band of the ribbon', () => {
    const across = [0, 0.25, 0.5, 0.75, 1].map((v) => gradientField('ribbon', 0.5, v)[1])
    expect(Math.max(...across)).toBe(1)
    expect(across[0]).toBe(0)
    expect(across[4]).toBe(0)
  })
})
