import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { RevealButton } from './reveal-button'

describe('RevealButton', () => {
  it('keeps the children as the name and hides the revealed label', () => {
    const onClick = vi.fn()
    render(
      <RevealButton revealLabel="Let's go" onClick={onClick}>
        Get started
      </RevealButton>,
    )
    const button = screen.getByRole('button', { name: 'Get started' })
    expect(button.dataset.reveal).toBe('curtain')
    for (const el of screen.getAllByText("Let's go")) {
      expect(el.closest('[aria-hidden=true]')).toBeTruthy()
    }
    fireEvent.click(button)
    expect(onClick).toHaveBeenCalledTimes(1)
  })

  it('keeps the Button variants and sizes, and inverts the label over the fill', () => {
    render(
      <RevealButton variant="outline" size="lg" reveal="iris">
        Hover
      </RevealButton>,
    )
    const button = screen.getByRole('button', { name: 'Hover' })
    expect(button.className).toContain('border-input')
    expect(button.className).toContain('h-10')
    const reveal = button.querySelector('[data-slot=reveal-button-reveal]')
    expect(reveal?.className).toContain('bg-current')
    expect(reveal?.firstElementChild?.className).toContain('text-background')
  })

  it('aims the iris at the pointer', () => {
    render(<RevealButton reveal="iris">Aim</RevealButton>)
    const button = screen.getByRole('button', { name: 'Aim' })
    fireEvent.pointerEnter(button, { clientX: 12, clientY: 7 })
    expect(button.style.getPropertyValue('--x')).toBe('12px')
    expect(button.style.getPropertyValue('--y')).toBe('7px')
  })

  it('splices with a hidden second half and no fill', () => {
    render(<RevealButton reveal="splice">Split</RevealButton>)
    const button = screen.getByRole('button', { name: 'Split' })
    expect(button.querySelector('[data-slot=reveal-button-reveal]')?.className).not.toContain(
      'bg-current',
    )
    // The accessible half plus the hidden half, the width reserver and the revealed copy.
    expect(screen.getAllByText('Split')).toHaveLength(4)
  })

  it('renders its child with asChild', () => {
    render(
      <RevealButton asChild revealLabel="Open">
        <a href="/docs">Docs</a>
      </RevealButton>,
    )
    const link = screen.getByRole('link', { name: 'Docs' })
    expect(link.getAttribute('href')).toBe('/docs')
    expect(link.dataset.slot).toBe('button')
    expect(link.querySelector('[data-slot=reveal-button-reveal]')).toBeTruthy()
  })
})
