import { act, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest'
import { AsciiImage, asciiGlyph } from './ascii-image'
import { HoloCard } from './holo-card'
import { PixelImage } from './pixel-image'

beforeAll(() => {
  window.matchMedia ??= ((query: string) => ({
    matches: false,
    media: query,
    onchange: null,
    addEventListener() {},
    removeEventListener() {},
    addListener() {},
    removeListener() {},
    dispatchEvent: () => false,
  })) as typeof window.matchMedia
  // jsdom draws nothing: the canvases get no context and simply stay blank.
  HTMLCanvasElement.prototype.getContext = (() =>
    null) as typeof HTMLCanvasElement.prototype.getContext
})

afterEach(() => {
  vi.useRealTimers()
})

describe('AsciiImage', () => {
  it('maps coverage onto the ramp, emptiest to fullest', () => {
    expect(asciiGlyph(0, ' .#')).toBe(' ')
    expect(asciiGlyph(0.5, ' .#')).toBe('.')
    expect(asciiGlyph(1, ' .#')).toBe('#')
    expect(asciiGlyph(2, ' .#')).toBe('#')
  })

  it('is one image to screen readers, named by its alt text', () => {
    render(<AsciiImage src="/a.png" alt="A lighthouse" className="h-40" />)
    const img = screen.getByRole('img', { name: 'A lighthouse' })
    expect(img.querySelector('canvas')?.getAttribute('aria-hidden')).toBe('true')
  })
})

describe('PixelImage', () => {
  it('keeps a real image with its alt text', () => {
    render(<PixelImage src="/a.png" alt="A dog" />)
    expect(screen.getByRole('img', { name: 'A dog' }).getAttribute('src')).toBe('/a.png')
  })

  it('sharpens in steps on hover and pixelates back on leave', () => {
    vi.useFakeTimers()
    render(<PixelImage src="/a.png" alt="" trigger="hover" steps={3} duration={300} />)
    const root = document.querySelector<HTMLElement>('[data-slot=pixel-image]')
    if (!root) throw new Error('no root')
    expect(root.dataset.level).toBe('3')
    fireEvent.pointerEnter(root)
    act(() => vi.advanceTimersByTime(100))
    expect(root.dataset.level).toBe('2')
    act(() => vi.advanceTimersByTime(100))
    act(() => vi.advanceTimersByTime(100))
    expect(root.dataset.level).toBe('0')
    expect(root.querySelector('canvas')?.classList.contains('invisible')).toBe(true)
    fireEvent.pointerLeave(root)
    act(() => vi.advanceTimersByTime(100))
    expect(root.dataset.level).toBe('1')
  })

  it('is sharp in view, and pixelates on hover when asked', () => {
    vi.useFakeTimers()
    render(<PixelImage src="/a.png" alt="" pixelateOnHover steps={2} duration={200} />)
    const root = document.querySelector<HTMLElement>('[data-slot=pixel-image]')
    if (!root) throw new Error('no root')
    // No IntersectionObserver in jsdom, so it counts as in view: it steps down to sharp.
    act(() => vi.advanceTimersByTime(100))
    act(() => vi.advanceTimersByTime(100))
    expect(root.dataset.level).toBe('0')
    fireEvent.pointerEnter(root)
    act(() => vi.advanceTimersByTime(100))
    expect(root.dataset.level).toBe('1')
  })
})

describe('HoloCard', () => {
  it('moves the light and tilts towards the pointer, then settles', () => {
    render(
      <HoloCard max={10}>
        <p>Member</p>
      </HoloCard>,
    )
    const card = document.querySelector<HTMLElement>('[data-slot=holo-card]')
    if (!card) throw new Error('no card')
    vi.spyOn(card, 'getBoundingClientRect').mockReturnValue({
      x: 0,
      y: 0,
      left: 0,
      top: 0,
      width: 200,
      height: 100,
      right: 200,
      bottom: 100,
      toJSON() {},
    })
    fireEvent.pointerMove(card, { clientX: 200, clientY: 0 })
    expect(card.style.getPropertyValue('--holo-x')).toBe('100.0%')
    expect(card.style.getPropertyValue('--tilt-y')).toBe('10.00deg')
    expect(card.style.getPropertyValue('--tilt-x')).toBe('10.00deg')
    expect(card.hasAttribute('data-active')).toBe(true)
    fireEvent.pointerLeave(card)
    expect(card.style.getPropertyValue('--tilt-y')).toBe('0.00deg')
    expect(card.hasAttribute('data-active')).toBe(false)
    expect(screen.getByText('Member')).toBeTruthy()
    for (const layer of card.querySelectorAll('[data-slot^=holo-card-]'))
      expect(layer.getAttribute('aria-hidden')).toBe('true')
  })
})
