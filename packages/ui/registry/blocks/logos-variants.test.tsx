import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeAll, describe, expect, it } from 'vitest'
import { Logos03 } from './logos-03'
import { Logos04 } from './logos-04'
import { Logos05 } from './logos-05'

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
})

describe('Logos03', () => {
  it('reads the names as a list, hides the rings and splits the logos two to three', () => {
    const { container } = render(
      <Logos03
        title="Teams everywhere"
        stat={{ value: 120, suffix: '+', label: 'studios' }}
        logos={['Acme', 'Globex', 'Initech', 'Umbrella', 'Hooli'].map((name) => ({ name }))}
      />,
    )
    const region = screen.getByRole('region', { name: 'Teams everywhere' })
    expect(
      within(region)
        .getAllByRole('listitem')
        .map((li) => li.textContent),
    ).toEqual(['Acme', 'Globex', 'Initech', 'Umbrella', 'Hooli'])
    const rings = container.querySelectorAll('[data-slot=orbit]')
    expect(rings).toHaveLength(2)
    for (const ring of rings) expect(ring.getAttribute('aria-hidden')).toBe('true')
    expect(rings[0]?.querySelectorAll('[data-slot=orbit-item]')).toHaveLength(2)
    expect(rings[1]?.querySelectorAll('[data-slot=orbit-item]')).toHaveLength(3)
    expect(rings[1]?.hasAttribute('data-reverse')).toBe(true)
    // The badge falls back to the first letter and names itself on hover.
    expect(rings[0]?.querySelector('[title=Acme]')?.textContent).toBe('A')
    expect(region.textContent).toContain('studios')
    expect(region.querySelector('[data-slot=number-ticker]')?.textContent).toContain('120')
  })
})

describe('Logos04', () => {
  it('makes each card a link named after its company, over its metric', () => {
    render(
      <Logos04
        linkLabel="See how"
        studies={[
          { name: 'Acme', metric: '−42%', label: 'churn', href: '/acme' },
          { name: 'Globex', metric: '3×', label: 'speed', href: '/globex' },
        ]}
      />,
    )
    expect(screen.getByRole('heading', { level: 2, name: 'Results, not logos' })).toBeTruthy()
    const link = screen.getByRole('link', { name: 'See how: Acme' })
    expect(link.getAttribute('href')).toBe('/acme')
    const card = screen.getAllByRole('listitem')[0] as HTMLElement
    expect(card.textContent).toContain('−42%')
    expect(card.textContent).toContain('churn')
  })

  it('slides the highlight to the focused card', async () => {
    const user = userEvent.setup()
    const { container } = render(<Logos04 />)
    const block = container.querySelector<HTMLElement>('[data-slot=hover-highlight-block]')
    expect(block?.style.opacity).toBe('')
    await user.tab()
    expect(document.activeElement).toBe(screen.getByRole('link', { name: /Northwind/ }))
    expect(block?.style.opacity).toBe('1')
  })
})

describe('Logos05', () => {
  it('switches the cloud by category with counts on the tabs', async () => {
    const user = userEvent.setup()
    render(
      <Logos05
        categories={[
          { label: 'Banks', description: 'Money', logos: [{ name: 'Acme' }, { name: 'Globex' }] },
          { label: 'Shops', logos: [{ name: 'Initech', mark: 'I' }] },
        ]}
      />,
    )
    expect(screen.getByRole('tab', { name: 'Banks 2' }).getAttribute('aria-selected')).toBe('true')
    let panel = screen.getByRole('tabpanel')
    expect(within(panel).getByText('Money')).toBeTruthy()
    expect(
      within(panel)
        .getAllByRole('listitem')
        .map((li) => li.textContent),
    ).toEqual(['Acme', 'Globex'])
    await user.click(screen.getByRole('tab', { name: 'Shops 1' }))
    panel = screen.getByRole('tabpanel')
    expect(within(panel).getByRole('listitem').textContent).toBe('IInitech')
    expect(screen.queryByText('Acme')).toBeNull()
  })

  it('staggers the logos and drops the motion with reduced motion', () => {
    render(<Logos05 />)
    const items = within(screen.getByRole('tabpanel')).getAllByRole('listitem')
    expect(items[2]?.style.transitionDelay).toBe('100ms')
    expect(items[0]?.className).toContain('motion-reduce:transition-none')
  })
})
