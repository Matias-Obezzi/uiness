import { fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { StaggerGrid } from './stagger-grid'

type Fake = { playState: string; pause: () => void; play: () => void; cancel: () => void }
let calls: { anim: Fake; keyframes: Keyframe[]; options: KeyframeAnimationOptions }[] = []

beforeEach(() => {
  calls = []
  Element.prototype.animate = (keyframes, options) => {
    const anim: Fake = {
      playState: 'running',
      pause: vi.fn(() => {
        anim.playState = 'paused'
      }),
      play: vi.fn(() => {
        anim.playState = 'running'
      }),
      cancel: vi.fn(),
    }
    calls.push({
      anim,
      keyframes: keyframes as Keyframe[],
      options: options as KeyframeAnimationOptions,
    })
    return anim as unknown as Animation
  }
})

afterEach(() => {
  // @ts-expect-error jsdom has no animate; put it back the way it was
  delete Element.prototype.animate
})

const cells = ['A', 'B', 'C', 'D'].map((c) => (
  <button key={c} type="button">
    {c}
  </button>
))

describe('StaggerGrid', () => {
  it('hides the cells on mount and plays them in when the grid is seen', () => {
    render(<StaggerGrid className="grid-cols-2">{cells}</StaggerGrid>)
    expect(calls).toHaveLength(4)
    expect(calls[0]?.options.fill).toBe('backwards')
    // Without IntersectionObserver the grid counts as seen right away.
    for (const { anim } of calls) {
      expect(anim.pause).toHaveBeenCalled()
      expect(anim.play).toHaveBeenCalled()
    }
  })

  it('plays again when the trigger changes, and not on mount', () => {
    const { rerender } = render(<StaggerGrid trigger={0}>{cells}</StaggerGrid>)
    expect(calls).toHaveLength(0)
    rerender(<StaggerGrid trigger={1}>{cells}</StaggerGrid>)
    expect(calls).toHaveLength(4)
    expect(calls[0]?.keyframes[0]?.opacity).toBe(0)
  })

  it('sends a ripple from the clicked cell', () => {
    render(
      <StaggerGrid trigger={0} ripple>
        {cells}
      </StaggerGrid>,
    )
    fireEvent.click(screen.getByText('C'))
    expect(calls).toHaveLength(4)
    expect(calls[0]?.keyframes[0]?.opacity).toBe(1)
  })
})
