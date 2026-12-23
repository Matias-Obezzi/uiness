import { render } from '@testing-library/react'
import * as React from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { MotionPath } from './motion-path'

const realAnimate = Element.prototype.animate
const realMatchMedia = window.matchMedia
let calls: { keyframes: Keyframe[]; options: KeyframeAnimationOptions; run: Animation }[]

beforeEach(() => {
  calls = []
  Element.prototype.animate = vi.fn((keyframes, options) => {
    const run = { cancel: vi.fn() } as unknown as Animation
    calls.push({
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
})

const items = (root: HTMLElement) =>
  Array.from(root.querySelectorAll<HTMLElement>('[data-slot=motion-path-item]'))

describe('MotionPath', () => {
  it('puts each child on the path and runs it round, the followers spread behind', () => {
    const { container, unmount } = render(
      <MotionPath path="M0 0L100 0" duration={4} spacing={0.25}>
        <span>a</span>
        <span>b</span>
      </MotionPath>,
    )
    const root = container.firstElementChild as HTMLElement
    expect(root.style.getPropertyValue('--motion-path')).toBe('path("M0 0L100 0")')
    const [a, b] = items(root)
    expect(a?.textContent).toBe('a')
    expect(a?.className).toContain('[offset-rotate:auto]')
    expect(calls).toHaveLength(2)
    expect(calls[0]?.keyframes).toEqual([{ offsetDistance: '0%' }, { offsetDistance: '100%' }])
    expect(calls[0]?.options).toMatchObject({ duration: 4000, iterations: Infinity })
    expect(calls[0]?.options.delay).toBeCloseTo(0)
    // A quarter behind on a loop is three quarters round.
    expect(calls[1]?.options.delay).toBe(-3000)
    expect(b?.style.getPropertyValue('--motion-distance')).toBe('-25%')
    unmount()
    for (const { run } of calls) expect(run.cancel).toHaveBeenCalled()
  })

  it('makes one trip with loop off, there and back with alternate', () => {
    render(
      <MotionPath path="M0 0L100 0" loop={false} alternate spacing={0.1}>
        <span>a</span>
        <span>b</span>
      </MotionPath>,
    )
    expect(calls[0]?.options).toMatchObject({ iterations: 2, direction: 'alternate' })
    expect(calls[1]?.options.delay).toBe(600)
  })

  it('sits at progress instead of moving, and keeps upright without rotate', () => {
    const { container } = render(
      <MotionPath path="M0 0L100 0" progress={0.4} rotate={false} guide>
        <span>a</span>
      </MotionPath>,
    )
    expect(calls).toHaveLength(0)
    const [a] = items(container)
    expect(a?.style.getPropertyValue('--motion-distance')).toBe('40%')
    expect(a?.className).toContain('[offset-rotate:0deg]')
    const guide = container.querySelector('[data-slot=motion-path-guide]')
    expect(guide?.getAttribute('stroke')).toBe('currentColor')
    expect(guide?.closest('svg')?.getAttribute('aria-hidden')).toBe('true')
  })

  it('follows a path already on the page through pathRef', () => {
    function Shared() {
      const ref = React.useRef<SVGPathElement>(null)
      return (
        <>
          <svg aria-hidden>
            <path ref={ref} d="M0 0L50 50" />
          </svg>
          <MotionPath pathRef={ref}>
            <span>a</span>
          </MotionPath>
        </>
      )
    }
    const { container } = render(<Shared />)
    const root = container.querySelector('[data-slot=motion-path]') as HTMLElement
    expect(root.style.getPropertyValue('--motion-path')).toBe('path("M0 0L50 50")')
    expect(root.querySelector('svg')).toBeNull()
  })

  it('parks halfway with reduced motion', () => {
    window.matchMedia = ((query: string) => ({
      matches: true,
      media: query,
      addEventListener() {},
      removeEventListener() {},
    })) as unknown as typeof window.matchMedia
    const { container } = render(
      <MotionPath path="M0 0L100 0">
        <span>a</span>
      </MotionPath>,
    )
    expect(calls).toHaveLength(0)
    expect(items(container)[0]?.style.getPropertyValue('--motion-distance')).toBe('50%')
  })
})
