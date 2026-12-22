import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { Hero05 } from './hero-05'
import { Hero06 } from './hero-06'

describe('Hero05', () => {
  it('renders a labelled section with the default copy, actions and faces', () => {
    render(<Hero05 />)
    const heading = screen.getByRole('heading', { level: 1 })
    expect(heading.textContent).toBe('Your whole stack, crystal clear')
    expect(screen.getByRole('region', { name: heading.textContent ?? '' })).toBeTruthy()
    expect(screen.getByRole('link', { name: /Start free/ }).getAttribute('href')).toBe('#')
    expect(screen.getByRole('group', { name: /Ana Ruiz/ })).toBeTruthy()
    expect(screen.getByText('Trusted by 12,000+ teams')).toBeTruthy()
  })

  it('takes its words from props and hides what is not given', () => {
    render(
      <Hero05
        title="Ship it"
        highlight={null}
        secondaryAction={null}
        trustedBy={null}
        image={{ src: '/shot.png', alt: 'The dashboard' }}
      />,
    )
    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('Ship it ')
    expect(screen.queryByRole('link', { name: 'Watch the tour' })).toBeNull()
    expect(screen.queryByRole('group')).toBeNull()
    expect(screen.getByRole('img', { name: 'The dashboard' })).toBeTruthy()
  })

  it('lays the window flat as a mouse comes near, and leans it back when it leaves', () => {
    const { container } = render(<Hero05 />)
    const section = container.querySelector('section') as HTMLElement
    const glass = container.querySelector('[data-slot="hero-05-window"]') as HTMLElement
    glass.getBoundingClientRect = () =>
      ({ left: 0, top: 0, right: 100, bottom: 100, width: 100, height: 100 }) as DOMRect
    fireEvent.pointerMove(section, { clientX: 50, clientY: 50, pointerType: 'mouse' })
    expect(glass.style.getPropertyValue('--hero-05-tilt')).toBe('0.000')
    fireEvent.pointerMove(section, { clientX: 400, clientY: 50, pointerType: 'mouse' })
    expect(glass.style.getPropertyValue('--hero-05-tilt')).toBe('1.000')
    fireEvent.pointerLeave(section)
    expect(glass.style.getPropertyValue('--hero-05-tilt')).toBe('')
  })
})

describe('Hero06', () => {
  it('renders the headline, the screenshot and the feature captions', () => {
    const { container } = render(<Hero06 />)
    // jsdom answers yes to every CSS.supports, so this is the scroll-timeline path.
    const section = container.querySelector('section') as HTMLElement
    expect(section.dataset.driver).toBe('css')
    expect(section.style.getPropertyValue('view-timeline')).toBe('--hero-06 block')
    const heading = screen.getByRole('heading', { level: 1 })
    expect(screen.getByRole('region', { name: heading.textContent ?? '' })).toBeTruthy()
    expect(screen.getByRole('img', { name: 'The editor' })).toBeTruthy()
    expect(screen.getAllByRole('listitem')).toHaveLength(3)
  })

  it('falls back to the JavaScript driver without scroll timelines', () => {
    vi.spyOn(CSS, 'supports').mockReturnValue(false)
    const { container } = render(<Hero06 features={[]} secondaryAction={null} />)
    const section = container.querySelector('section') as HTMLElement
    expect(section.dataset.driver).toBe('js')
    expect(section.style.getPropertyValue('--hero-06-progress')).not.toBe('')
    expect(screen.queryByRole('list')).toBeNull()
    expect(screen.queryByRole('link', { name: 'See pricing' })).toBeNull()
    vi.restoreAllMocks()
  })
})
