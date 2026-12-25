import { act, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { FitText } from './fit-text'
import { Foldout } from './foldout'
import { ImageFan } from './image-fan'

const photos = [
  { src: '/a.png', alt: 'Harbor at dawn' },
  { src: '/b.png', alt: 'Market stalls' },
  { src: '/c.png', alt: 'Old town roofs' },
]

describe('ImageFan', () => {
  it('is a labelled group of photo buttons named by their alt text', () => {
    render(<ImageFan images={photos} />)
    const group = screen.getByRole('group', { name: 'Photos' })
    expect(screen.getAllByRole('button')).toHaveLength(3)
    expect(
      screen.getByRole('button', { name: 'Old town roofs' }).getAttribute('aria-pressed'),
    ).toBe('true')
    expect(group.getAttribute('data-state')).toBe('closed')
  })

  it('fans out on hover and keyboard focus, and closes when they leave', () => {
    render(<ImageFan images={photos} />)
    const group = screen.getByRole('group')
    fireEvent.pointerEnter(group, { pointerType: 'mouse' })
    expect(group.getAttribute('data-state')).toBe('open')
    fireEvent.pointerLeave(group, { pointerType: 'mouse' })
    expect(group.getAttribute('data-state')).toBe('closed')
    fireEvent.focus(screen.getByRole('button', { name: 'Harbor at dawn' }))
    expect(group.getAttribute('data-state')).toBe('open')
    fireEvent.blur(screen.getByRole('button', { name: 'Harbor at dawn' }))
    expect(group.getAttribute('data-state')).toBe('closed')
  })

  it('picks a photo on click and puts it on top', () => {
    const onSelect = vi.fn()
    render(<ImageFan images={photos} onSelect={onSelect} />)
    const first = screen.getByRole('button', { name: 'Harbor at dawn' })
    fireEvent.click(first)
    expect(onSelect).toHaveBeenCalledWith(0)
    expect(first.getAttribute('aria-pressed')).toBe('true')
  })

  it('opens on the first tap and picks on the second', () => {
    const onSelect = vi.fn()
    render(<ImageFan images={photos} onSelect={onSelect} />)
    const group = screen.getByRole('group')
    const second = screen.getByRole('button', { name: 'Market stalls' })
    fireEvent.pointerDown(second, { pointerType: 'touch' })
    fireEvent.click(second)
    expect(group.getAttribute('data-state')).toBe('open')
    expect(onSelect).not.toHaveBeenCalled()
    fireEvent.pointerDown(second, { pointerType: 'touch' })
    fireEvent.click(second)
    expect(onSelect).toHaveBeenCalledWith(1)
    expect(group.getAttribute('data-state')).toBe('closed')
  })
})

describe('Foldout', () => {
  const foldout = (onOpenChange?: (open: boolean) => void) => (
    <Foldout onOpenChange={onOpenChange}>
      <p>Cover</p>
      <p>Inside left</p>
      <p>Inside right</p>
    </Foldout>
  )

  it('is a disclosure that hides folded panels until it opens', () => {
    const onOpenChange = vi.fn()
    render(foldout(onOpenChange))
    const button = screen.getByRole('button', { name: 'Unfold' })
    expect(button.getAttribute('aria-expanded')).toBe('false')
    expect(document.getElementById(button.getAttribute('aria-controls') ?? '')).not.toBeNull()
    expect(screen.getByText('Cover')).toBeTruthy()
    expect(screen.queryByText('Inside left')?.closest('[inert]')).not.toBeNull()
    expect(screen.queryByText('Inside right')?.closest('[inert]')).not.toBeNull()
    fireEvent.click(button)
    expect(onOpenChange).toHaveBeenCalledWith(true)
    expect(screen.getByRole('button', { name: 'Fold' }).getAttribute('aria-expanded')).toBe('true')
    expect(screen.getByText('Inside right').closest('[inert]')).toBeNull()
  })

  it('splits one image across the panels and describes it once', () => {
    const { container } = render(<Foldout src="/pano.png" alt="A wide bay" panels={4} />)
    expect(container.querySelectorAll('img')).toHaveLength(4)
    expect(screen.getAllByRole('img')).toHaveLength(1)
    expect(screen.getByRole('img', { name: 'A wide bay' })).toBeTruthy()
  })
})

describe('FitText', () => {
  afterEach(() => {
    vi.restoreAllMocks()
  })

  // Lines are 0.5em per character wide, in a 600px container.
  const layout = () => {
    vi.spyOn(HTMLElement.prototype, 'clientWidth', 'get').mockReturnValue(600)
    vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(function (
      this: HTMLElement,
    ) {
      const width = (this.textContent?.length ?? 0) * 0.5 * parseFloat(this.style.fontSize)
      return { width } as DOMRect
    })
  }

  it('sizes each line to fill the width, within min and max', async () => {
    layout()
    render(
      <FitText min={25} max={100}>
        {'Ship it\nfaster than ever\nA line long enough to hit the floor of the size range'}
      </FitText>,
    )
    await act(async () => {})
    const heading = screen.getByRole('heading', { level: 2 })
    const sizes = Array.from(heading.children).map((s) => (s as HTMLElement).style.fontSize)
    // 600 / (7 * 0.5) = 171, held to 100; 600 / (16 * 0.5) = 75; the last is held to 25.
    expect(sizes).toEqual(['100px', '75px', '25px'])
  })

  it('stays one heading with the whole text', () => {
    render(<FitText as="h1">{'Make it\nbig'}</FitText>)
    expect(screen.getByRole('heading', { level: 1, name: 'Make it big' })).toBeTruthy()
  })
})
