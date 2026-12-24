import { render } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { SvgDraw } from './svg-draw'

const realAnimate = Element.prototype.animate
const realMatchMedia = window.matchMedia
let calls: {
  el: Element
  keyframes: Keyframe[]
  options: KeyframeAnimationOptions
  run: Animation
}[]

beforeEach(() => {
  calls = []
  Object.defineProperty(SVGElement.prototype, 'getTotalLength', {
    configurable: true,
    value: () => 100,
  })
  Element.prototype.animate = vi.fn(function (this: Element, keyframes, options) {
    const run = { pause: vi.fn(), cancel: vi.fn(), currentTime: 0 } as unknown as Animation
    calls.push({
      el: this,
      keyframes: keyframes as Keyframe[],
      options: options as KeyframeAnimationOptions,
      run,
    })
    return run
  })
})

afterEach(() => {
  Element.prototype.animate = realAnimate
  window.matchMedia = realMatchMedia
  delete (SVGElement.prototype as { getTotalLength?: unknown }).getTotalLength
})

const drawing = (
  <svg aria-hidden viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}>
    <defs>
      <path d="M0 0" />
    </defs>
    {/* jsdom computes no presentation attributes, so the test styles the shapes inline. */}
    <path d="M4 12l5 5L20 6" style={{ fill: 'none', strokeWidth: 2 }} />
    <circle cx="12" cy="12" r="10" pathLength={1} style={{ fill: 'red', strokeWidth: 2 }} />
  </svg>
)

describe('SvgDraw', () => {
  it('draws each painted shape in turn and fades a fill in after its stroke', () => {
    const { container } = render(<SvgDraw stagger={0.2}>{drawing}</SvgDraw>)
    expect(container.firstElementChild?.getAttribute('data-slot')).toBe('svg-draw')
    // The path in <defs> is skipped; the circle draws in its own pathLength units.
    const [check, circle, fill] = calls
    expect(calls).toHaveLength(3)
    expect(check?.el.tagName).toBe('path')
    expect(check?.keyframes[0]).toMatchObject({ strokeDasharray: '100 104', strokeDashoffset: 102 })
    expect(check?.keyframes[1]).toMatchObject({ strokeDashoffset: 0 })
    expect(check?.options).toMatchObject({ duration: 1500, delay: 0, fill: 'both' })
    expect(circle?.keyframes[0]).toMatchObject({ strokeDasharray: '1 5', strokeDashoffset: 3 })
    expect(circle?.options.delay).toBe(200)
    expect(fill?.keyframes).toEqual([{ fillOpacity: 0 }, { fillOpacity: 1 }])
    expect(fill?.options.delay).toBe(1700)
    expect(check?.run.pause).not.toHaveBeenCalled()
  })

  it('draws from the end with reverse, and cancels on unmount', () => {
    const { unmount } = render(<SvgDraw reverse>{drawing}</SvgDraw>)
    expect(calls[0]?.keyframes[0]?.strokeDashoffset).toBe(-102)
    unmount()
    for (const { run } of calls) expect(run.cancel).toHaveBeenCalled()
  })

  it('follows the scroll with trigger="scroll"', () => {
    render(<SvgDraw trigger="scroll">{drawing}</SvgDraw>)
    for (const { run } of calls) expect(run.pause).toHaveBeenCalled()
    // jsdom lays nothing out, so the drawing counts as scrolled all the way through.
    expect(calls[0]?.run.currentTime).toBe(150 + 1500 + 400)
  })

  it('leaves the drawing finished with reduced motion', () => {
    window.matchMedia = ((query: string) => ({
      matches: true,
      media: query,
      addEventListener() {},
      removeEventListener() {},
    })) as unknown as typeof window.matchMedia
    render(<SvgDraw>{drawing}</SvgDraw>)
    expect(calls).toHaveLength(0)
  })
})
