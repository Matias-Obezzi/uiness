import { fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { JellyButton } from './jelly-button'

let animate: ReturnType<typeof vi.fn>

beforeEach(() => {
  animate = vi.fn()
  Element.prototype.animate = animate as unknown as Element['animate']
  Element.prototype.getAnimations = () => []
})

afterEach(() => {
  // @ts-expect-error jsdom has none; put it back the way it was
  delete Element.prototype.animate
  // @ts-expect-error same
  delete Element.prototype.getAnimations
})

describe('JellyButton', () => {
  it('squishes the surface on press and wobbles back on release, never the label', () => {
    const onClick = vi.fn()
    render(<JellyButton onClick={onClick}>Press me</JellyButton>)
    const button = screen.getByRole('button', { name: 'Press me' })
    expect(button.getAttribute('type')).toBe('button')

    fireEvent.pointerDown(button, { pointerType: 'mouse', button: 0 })
    expect(animate).toHaveBeenCalledTimes(1)
    const surface = button.querySelector('[data-slot=jelly-button-surface]')
    expect(animate.mock.contexts[0]).toBe(surface)
    expect(animate.mock.calls[0]?.[0].at(-1).scale).toBe('1.1 0.86')

    // Released off the button, it still wobbles back to rest.
    fireEvent.pointerUp(window)
    expect(animate).toHaveBeenCalledTimes(2)
    expect(animate.mock.calls[1]?.[0].at(-1).scale).toBe('1 1')
    fireEvent.pointerUp(window)
    expect(animate).toHaveBeenCalledTimes(2)

    fireEvent.click(button, { detail: 1 })
    expect(onClick).toHaveBeenCalledTimes(1)
    expect(animate).toHaveBeenCalledTimes(2)
  })

  it('squishes and wobbles in one go from the keyboard', () => {
    render(<JellyButton>Go</JellyButton>)
    fireEvent.click(screen.getByRole('button'), { detail: 0 })
    expect(animate).toHaveBeenCalledTimes(1)
    expect(animate.mock.calls[0]?.[0][1].scale).toBe('1.1 0.86')
  })

  it('holds still with reduced motion', () => {
    window.matchMedia = ((query: string) => ({
      matches: true,
      media: query,
      addEventListener() {},
      removeEventListener() {},
    })) as unknown as typeof window.matchMedia
    render(<JellyButton>Go</JellyButton>)
    fireEvent.pointerDown(screen.getByRole('button'), { pointerType: 'mouse', button: 0 })
    fireEvent.pointerUp(window)
    expect(animate).not.toHaveBeenCalled()
    // @ts-expect-error put it back the way it was
    delete window.matchMedia
  })
})
