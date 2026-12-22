import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { GlassCard } from './glass-card'

const card = (text: string) =>
  screen.getByText(text).closest('[data-slot=glass-card]') as HTMLElement

describe('GlassCard', () => {
  it('renders its children over a grain layer hidden from screen readers', () => {
    const { container } = render(<GlassCard className="p-6">Balance</GlassCard>)
    expect(card('Balance').className).toContain('p-6')
    const grain = container.querySelector('[data-slot=glass-card-grain]')
    expect(grain?.getAttribute('aria-hidden')).toBe('true')
  })

  it('frosts more and tints thicker at each depth, never under 65%', () => {
    render(
      <>
        <GlassCard>One</GlassCard>
        <GlassCard depth={3}>Three</GlassCard>
      </>,
    )
    expect(card('One').dataset.depth).toBe('1')
    expect(card('One').style.getPropertyValue('--glass-blur')).toBe('12px')
    expect(card('One').style.getPropertyValue('--glass-bg')).toContain('65%')
    expect(card('Three').style.getPropertyValue('--glass-blur')).toBe('24px')
    expect(card('Three').style.getPropertyValue('--glass-bg')).toContain('80%')
  })

  it('moves the highlight to the pointer and back, still calling your handlers', () => {
    const onPointerMove = vi.fn()
    render(<GlassCard onPointerMove={onPointerMove}>Shine</GlassCard>)
    fireEvent.pointerMove(card('Shine'), { clientX: 30, clientY: 12 })
    expect(onPointerMove).toHaveBeenCalled()
    expect(card('Shine').style.getPropertyValue('--glass-x')).toBe('30px')
    expect(card('Shine').style.getPropertyValue('--glass-y')).toBe('12px')
    fireEvent.pointerLeave(card('Shine'))
    expect(card('Shine').style.getPropertyValue('--glass-x')).toBe('')
  })

  it('turns solid for reduced transparency, more contrast and no backdrop-filter', () => {
    render(<GlassCard>Solid</GlassCard>)
    const { className } = card('Solid')
    expect(className).toContain('[@media(prefers-reduced-transparency:reduce)]:bg-background')
    expect(className).toContain('contrast-more:bg-background')
    expect(className).toContain('[@supports_not_')
  })
})
