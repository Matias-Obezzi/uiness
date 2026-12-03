import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { LiquidGlass } from './liquid-glass'

const glass = (text: string) =>
  screen.getByText(text).closest('[data-slot=liquid-glass]') as HTMLElement

describe('LiquidGlass', () => {
  it('renders its children on a div', () => {
    render(<LiquidGlass className="rounded-2xl">Now playing</LiquidGlass>)
    expect(glass('Now playing').tagName).toBe('DIV')
    expect(glass('Now playing').className).toContain('rounded-2xl')
  })

  it('becomes its child with asChild', () => {
    render(
      <LiquidGlass asChild>
        <a href="/plans">Plans</a>
      </LiquidGlass>,
    )
    const link = screen.getByRole('link', { name: 'Plans' })
    expect(link.dataset.slot).toBe('liquid-glass')
    expect(link.querySelector('filter')).not.toBeNull()
  })

  it('gives each instance its own filter', () => {
    const { container } = render(
      <>
        <LiquidGlass>One</LiquidGlass>
        <LiquidGlass>Two</LiquidGlass>
      </>,
    )
    const ids = [...container.querySelectorAll('filter')].map((filter) => filter.id)
    expect(ids).toHaveLength(2)
    expect(new Set(ids).size).toBe(2)
  })

  it('draws no filter with refraction 0', () => {
    const { container } = render(<LiquidGlass refraction={0}>Flat</LiquidGlass>)
    expect(container.querySelector('filter')).toBeNull()
    expect(glass('Flat').style.getPropertyValue('--glass-filter')).not.toContain('url(')
  })

  it('passes blur and tint to the style', () => {
    render(
      <LiquidGlass blur={20} tint="rgb(255 0 0 / 0.2)">
        Frost
      </LiquidGlass>,
    )
    expect(glass('Frost').style.getPropertyValue('--glass-filter')).toContain('blur(20px)')
    expect(glass('Frost').style.getPropertyValue('--glass-tint')).toBe('rgb(255 0 0 / 0.2)')
  })
})
