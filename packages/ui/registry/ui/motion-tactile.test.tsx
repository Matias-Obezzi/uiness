import { act, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { GooeyMenu, gooeyOffsets } from './gooey-menu'
import { HoverImageList, HoverImageListItem } from './hover-image-list'
import { Marquee3D } from './marquee-3d'
import { foldAt, StickerPeel } from './sticker-peel'

/** Under a reduced motion preference, or not. */
function prefersReducedMotion(reduce: boolean) {
  vi.stubGlobal(
    'matchMedia',
    vi.fn(() => ({ matches: reduce, addEventListener: vi.fn(), removeEventListener: vi.fn() })),
  )
}

afterEach(() => {
  vi.unstubAllGlobals()
})

const items = [
  { id: 'mail', label: 'Email', icon: <span>M</span> },
  { id: 'link', label: 'Copy link', icon: <span>L</span> },
  { id: 'print', label: 'Print', icon: <span>P</span> },
]

describe('gooeyOffsets', () => {
  it('fans out left to right over the top, or stacks straight up', () => {
    expect(gooeyOffsets(3, 'radial')).toEqual([
      { x: -84, y: -0 },
      { x: 0, y: -84 },
      { x: 84, y: -0 },
    ])
    expect(gooeyOffsets(1, 'radial')).toEqual([{ x: 0, y: -84 }])
    expect(gooeyOffsets(2, 'linear')).toEqual([
      { x: 0, y: -60 },
      { x: 0, y: -120 },
    ])
  })
})

describe('GooeyMenu', () => {
  beforeEach(() => {
    // Focus moves to the first action on the next frame; run it straight away.
    vi.stubGlobal('requestAnimationFrame', (cb: FrameRequestCallback) => {
      cb(0)
      return 0
    })
  })

  it('is a menu button whose menu stays inert until opened', () => {
    render(<GooeyMenu items={items} onSelect={() => {}} />)
    const trigger = screen.getByRole('button', { name: 'Actions' })
    expect(trigger.getAttribute('aria-haspopup')).toBe('menu')
    expect(trigger.getAttribute('aria-expanded')).toBe('false')
    expect(screen.queryByRole('menuitem')).toBeNull()
    fireEvent.click(trigger)
    expect(trigger.getAttribute('aria-expanded')).toBe('true')
    expect(screen.getAllByRole('menuitem')).toHaveLength(3)
    expect(document.activeElement).toBe(screen.getByRole('menuitem', { name: 'Email' }))
  })

  it('moves focus with the arrows, wraps, and closes on Escape', () => {
    render(<GooeyMenu items={items} onSelect={() => {}} />)
    const trigger = screen.getByRole('button', { name: 'Actions' })
    fireEvent.keyDown(trigger, { key: 'ArrowUp' })
    expect(document.activeElement).toBe(screen.getByRole('menuitem', { name: 'Print' }))
    fireEvent.keyDown(document.activeElement as Element, { key: 'ArrowRight' })
    expect(document.activeElement).toBe(screen.getByRole('menuitem', { name: 'Email' }))
    fireEvent.keyDown(document.activeElement as Element, { key: 'End' })
    expect(document.activeElement).toBe(screen.getByRole('menuitem', { name: 'Print' }))
    fireEvent.keyDown(document.activeElement as Element, { key: 'Escape' })
    expect(trigger.getAttribute('aria-expanded')).toBe('false')
    expect(document.activeElement).toBe(trigger)
  })

  it('picks an action, closes, and drops the goo with reduced motion', () => {
    prefersReducedMotion(true)
    const onSelect = vi.fn()
    const { container } = render(<GooeyMenu items={items} onSelect={onSelect} layout="linear" />)
    const goo = container.querySelector('[data-slot=gooey-menu-goo]') as HTMLElement
    expect(goo.style.filter).toBe('')
    fireEvent.click(screen.getByRole('button', { name: 'Actions' }))
    fireEvent.click(screen.getByRole('menuitem', { name: 'Copy link' }))
    expect(onSelect).toHaveBeenCalledWith('link')
    expect(screen.getByRole('button', { name: 'Actions' }).getAttribute('aria-expanded')).toBe(
      'false',
    )
  })

  it('closes on a press outside', () => {
    render(<GooeyMenu items={items} onSelect={() => {}} />)
    const trigger = screen.getByRole('button', { name: 'Actions' })
    fireEvent.click(trigger)
    fireEvent.pointerDown(document.body)
    expect(trigger.getAttribute('aria-expanded')).toBe('false')
  })
})

describe('StickerPeel', () => {
  it('folds halfway between the corner and the pointer, within limits', () => {
    expect(foldAt(200, 100, 200, 100)).toBe(300)
    expect(foldAt(150, 50, 200, 100)).toBe(250)
    expect(foldAt(0, 0, 200, 100)).toBe(150)
    expect(foldAt(400, 400, 200, 100)).toBe(300)
  })

  it('draws a hidden mirrored copy for the back and a corner handle', () => {
    const { container } = render(
      <StickerPeel>
        <img src="/a.png" alt="Rocket" />
      </StickerPeel>,
    )
    expect(screen.getAllByRole('img', { name: 'Rocket' })).toHaveLength(1)
    const back = container.querySelector('[data-slot=sticker-peel-back]')
    expect(back?.getAttribute('aria-hidden')).toBe('true')
    expect(back?.querySelector('img')).not.toBeNull()
    expect(container.querySelector('[data-slot=sticker-peel-handle]')).not.toBeNull()
  })

  it('peels while dragged and lies flat with reduced motion', () => {
    const { container, unmount } = render(
      <StickerPeel>
        <div style={{ width: 200, height: 100 }} />
      </StickerPeel>,
    )
    const root = container.querySelector('[data-slot=sticker-peel]') as HTMLElement
    const front = container.querySelector('[data-slot=sticker-peel-front]') as HTMLElement
    Object.defineProperty(root, 'offsetWidth', { value: 200 })
    Object.defineProperty(root, 'offsetHeight', { value: 100 })
    fireEvent.pointerDown(root, { pointerId: 1, button: 0 })
    // jsdom leaves offsets out of pointer events, so the drag is built by hand.
    const drag = new MouseEvent('pointermove', { bubbles: true })
    Object.defineProperties(drag, {
      pointerId: { value: 1 },
      offsetX: { value: 150 },
      offsetY: { value: 50 },
    })
    act(() => {
      root.dispatchEvent(drag)
    })
    expect(front.style.clipPath).toContain('250.0px')
    unmount()

    prefersReducedMotion(true)
    const reduced = render(
      <StickerPeel>
        <span>Hi</span>
      </StickerPeel>,
    )
    expect(reduced.container.querySelector('[data-slot=sticker-peel-handle]')).toBeNull()
  })
})

describe('Marquee3D', () => {
  it('deals the children into columns in turn', () => {
    const { container } = render(
      <Marquee3D columns={3}>
        {[0, 1, 2, 3, 4, 5].map((n) => (
          <span key={n}>card {n}</span>
        ))}
      </Marquee3D>,
    )
    const columns = container.querySelectorAll('[data-slot=marquee]')
    expect(columns).toHaveLength(3)
    const first = columns[0]?.querySelector('[data-slot=marquee-group]')
    expect(first?.textContent).toBe('card 0card 3')
    expect(columns[1]?.getAttribute('data-orientation')).toBe('vertical')
  })
})

describe('HoverImageList', () => {
  it('shows the row image under the pointer and hides it on leave', () => {
    const { container } = render(
      <HoverImageList>
        <HoverImageListItem href="/a" image="/a.png" meta="2024">
          Northwind
        </HoverImageListItem>
        <HoverImageListItem href="/b" image="/b.png">
          Lumen
        </HoverImageListItem>
      </HoverImageList>,
    )
    const image = container.querySelector('[data-slot=hover-image-list-image]') as HTMLElement
    const row = screen.getByRole('link', { name: /Northwind/ })
    fireEvent.pointerEnter(row, { clientX: 10, clientY: 10 })
    expect(image.hasAttribute('data-visible')).toBe(true)
    expect(image.querySelector('img')?.getAttribute('src')).toBe('/a.png')
    fireEvent.pointerLeave(row)
    expect(image.hasAttribute('data-visible')).toBe(false)
    expect(screen.getAllByRole('link')).toHaveLength(2)
  })
})
