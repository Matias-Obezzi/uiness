import { act, fireEvent, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeAll, describe, expect, it, vi } from 'vitest'
import { Navbar02 } from './navbar-02'
import { Navbar03 } from './navbar-03'
import { Navbar04 } from './navbar-04'
import { Navbar05 } from './navbar-05'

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

const viewportBreakpoints = /\s(sm|md|lg|xl):/

describe('Navbar02', () => {
  it('renders a glass pill with the links and the action, laid out by container', () => {
    const { container } = render(<Navbar02 />)
    const header = screen.getByRole('banner')
    expect(header.dataset.slot).toBe('block-navbar-02')
    expect(header.className).toContain('@container')
    expect(header.className).toContain('sticky')
    // Reduced motion: it still hides and shows, but jumps instead of sliding.
    expect(header.className).toContain('motion-reduce:transition-none')
    expect(container.querySelector('[data-slot=glass-card]')?.className).toContain('rounded-full')
    const nav = screen.getByRole('navigation', { name: 'Main' })
    expect(within(nav).getByRole('link', { name: 'Product' }).getAttribute('aria-current')).toBe(
      'page',
    )
    expect(screen.getByRole('link', { name: 'Get the app' })).toBeTruthy()
    expect(container.innerHTML).not.toMatch(viewportBreakpoints)
  })

  it('shrinks once scrolled, hides scrolling down and comes back scrolling up', () => {
    const scroller = document.createElement('div')
    document.body.append(scroller)
    render(<Navbar02 />, { container: scroller })
    const header = screen.getByRole('banner')
    const scrollTo = (y: number) =>
      act(() => {
        Object.defineProperty(scroller, 'scrollTop', { value: y, configurable: true })
        fireEvent.scroll(scroller)
      })

    scrollTo(0)
    expect(header.hasAttribute('data-shrunk')).toBe(false)
    scrollTo(200)
    expect(header.hasAttribute('data-shrunk')).toBe(true)
    expect(header.hasAttribute('data-hidden')).toBe(true)
    expect(header.className).toContain('-translate-y-')
    scrollTo(120)
    expect(header.hasAttribute('data-hidden')).toBe(false)
    expect(header.hasAttribute('data-shrunk')).toBe(true)
    scrollTo(0)
    expect(header.hasAttribute('data-shrunk')).toBe(false)
    scroller.remove()
  })

  it('stays put with hideOnScroll off', () => {
    const scroller = document.createElement('div')
    document.body.append(scroller)
    render(<Navbar02 hideOnScroll={false} />, { container: scroller })
    act(() => {
      Object.defineProperty(scroller, 'scrollTop', { value: 0, configurable: true })
      fireEvent.scroll(scroller)
      Object.defineProperty(scroller, 'scrollTop', { value: 300, configurable: true })
      fireEvent.scroll(scroller)
    })
    const header = screen.getByRole('banner')
    expect(header.hasAttribute('data-shrunk')).toBe(true)
    expect(header.hasAttribute('data-hidden')).toBe(false)
    scroller.remove()
  })

  it('opens the menu panel and closes it after picking a link', async () => {
    const user = userEvent.setup()
    render(<Navbar02 />)
    const button = screen.getByRole('button', { name: 'Menu' })
    await user.click(button)
    const panel = screen.getByRole('dialog', { name: 'Menu' })
    expect(
      within(panel)
        .getAllByRole('link')
        .map((a) => a.textContent),
    ).toEqual(['Product', 'Stories', 'Pricing', 'Docs', 'Get the app'])
    await user.click(within(panel).getByRole('link', { name: 'Pricing' }))
    expect(screen.queryByRole('dialog')).toBeNull()
  })
})

describe('Navbar03', () => {
  it('renders triggers for panels and plain links', () => {
    render(<Navbar03 />)
    expect(screen.getByRole('banner').dataset.slot).toBe('block-navbar-03')
    const nav = screen.getByRole('navigation', { name: 'Main' })
    expect(within(nav).getByRole('button', { name: 'Product' })).toBeTruthy()
    expect(within(nav).getByRole('button', { name: 'Resources' })).toBeTruthy()
    expect(within(nav).getByRole('link', { name: 'Pricing' })).toBeTruthy()
    expect(screen.getByRole('link', { name: 'Book a demo' })).toBeTruthy()
  })

  it('opens a panel with columns and the featured card', async () => {
    const user = userEvent.setup()
    render(<Navbar03 />)
    const trigger = screen.getByRole('button', { name: 'Product' })
    await user.click(trigger)
    expect(trigger.getAttribute('aria-expanded')).toBe('true')
    expect(screen.getByText('Platform')).toBeTruthy()
    expect(screen.getByRole('link', { name: /Workflows/ })).toBeTruthy()
    const featured = screen.getByRole('link', { name: /Agents that ship/ })
    expect(featured.querySelector('img')?.getAttribute('alt')).toBe('')
  })

  it('folds into a drawer with a section per panel', async () => {
    const user = userEvent.setup()
    render(<Navbar03 />)
    await user.click(screen.getByRole('button', { name: 'Menu' }))
    const drawer = screen.getByRole('dialog', { name: 'Menu' })
    const section = within(drawer).getByRole('button', { name: 'Solutions' })
    expect(section.getAttribute('aria-expanded')).toBe('false')
    await user.click(section)
    expect(section.getAttribute('aria-expanded')).toBe('true')
    await user.click(within(drawer).getByRole('link', { name: 'Enterprise' }))
    expect(screen.queryByRole('dialog', { name: 'Menu' })).toBeNull()
  })
})

describe('Navbar04', () => {
  it('renders the sections, search, the bell with the unread count and the account', () => {
    const { container } = render(<Navbar04 />)
    expect(screen.getByRole('banner').dataset.slot).toBe('block-navbar-04')
    const nav = screen.getByRole('navigation', { name: 'Main' })
    expect(within(nav).getByRole('link', { name: 'Overview' }).getAttribute('aria-current')).toBe(
      'page',
    )
    expect(screen.getAllByRole('button', { name: 'Search' })).toHaveLength(2)
    expect(container.querySelector('[data-slot=notification-badge]')?.textContent).toBe('2')
    expect(screen.getByRole('button', { name: 'Account: Rosa Diaz' })).toBeTruthy()
    expect(container.innerHTML).not.toMatch(viewportBreakpoints)
  })

  it('opens the palette from the button and on mod+k, and goes where an item points', async () => {
    const user = userEvent.setup()
    const assign = vi.fn()
    const location = window.location
    Object.defineProperty(window, 'location', {
      value: { ...location, assign },
      configurable: true,
    })
    render(<Navbar04 links={[{ label: 'Projects', href: '/projects' }]} />)

    await user.keyboard('{Control>}k{/Control}')
    const dialog = screen.getByRole('dialog')
    expect(within(dialog).getByText('Pages')).toBeTruthy()
    await user.type(within(dialog).getByRole('combobox'), 'proj')
    await user.keyboard('{Enter}')
    expect(assign).toHaveBeenCalledWith('/projects')
    expect(screen.queryByRole('dialog')).toBeNull()

    await user.click(screen.getAllByRole('button', { name: 'Search' })[0] as HTMLElement)
    expect(screen.getByRole('dialog')).toBeTruthy()
    Object.defineProperty(window, 'location', { value: location, configurable: true })
  })

  it('signs out from the account menu', async () => {
    const user = userEvent.setup()
    const onSignOut = vi.fn()
    render(<Navbar04 onSignOut={onSignOut} />)
    await user.click(screen.getByRole('button', { name: 'Account: Rosa Diaz' }))
    expect(screen.getByRole('menuitem', { name: 'Billing' })).toBeTruthy()
    await user.click(screen.getByRole('menuitem', { name: 'Sign out' }))
    expect(onSignOut).toHaveBeenCalledOnce()
  })

  it('moves the sections into a drawer', async () => {
    const user = userEvent.setup()
    render(<Navbar04 />)
    await user.click(screen.getByRole('button', { name: 'Menu' }))
    const drawer = screen.getByRole('dialog', { name: 'Atlas' })
    await user.click(within(drawer).getByRole('link', { name: 'Usage' }))
    expect(screen.queryByRole('dialog', { name: 'Atlas' })).toBeNull()
  })
})

describe('Navbar05', () => {
  it('splits the tabs around the raised action and announces badges', () => {
    const { container } = render(<Navbar05 />)
    const nav = screen.getByRole('navigation', { name: 'Main' })
    expect(nav.dataset.slot).toBe('block-navbar-05')
    expect(nav.className).toContain('sticky')
    const items = within(nav).getAllByRole('listitem')
    expect(items.map((li) => li.textContent?.trim())).toEqual([
      'Home',
      'Explore',
      '',
      '3Inbox, 3 new',
      'Profile',
    ])
    expect(screen.getByRole('link', { name: 'Inbox, 3 new' })).toBeTruthy()
    expect(screen.getByRole('link', { name: 'Home' }).getAttribute('aria-current')).toBe('page')
    expect(container.innerHTML).not.toMatch(viewportBreakpoints)
  })

  it('moves the current tab to the one pressed', async () => {
    const user = userEvent.setup()
    render(<Navbar05 />)
    await user.click(screen.getByRole('link', { name: 'Explore' }))
    expect(screen.getByRole('link', { name: 'Explore' }).getAttribute('aria-current')).toBe('page')
    expect(screen.getByRole('link', { name: 'Home' }).hasAttribute('aria-current')).toBe(false)
  })

  it('opens the create list above the action', async () => {
    const user = userEvent.setup()
    render(<Navbar05 />)
    const action = screen.getByRole('button', { name: 'Create' })
    await user.click(action)
    expect(action.getAttribute('aria-expanded')).toBe('true')
    const panel = screen.getByRole('dialog', { name: 'Create' })
    await user.click(within(panel).getByRole('link', { name: 'Photo' }))
    expect(screen.queryByRole('dialog')).toBeNull()
  })

  it('makes the action a link without items, and drops it with null', () => {
    const { rerender } = render(
      <Navbar05 action={{ label: 'Compose', href: '/compose' }} sticky={false} />,
    )
    expect(screen.getByRole('link', { name: 'Compose' }).getAttribute('href')).toBe('/compose')
    expect(screen.getByRole('navigation').className).not.toContain('sticky')
    rerender(<Navbar05 action={null} />)
    expect(screen.queryByRole('link', { name: 'Compose' })).toBeNull()
    expect(screen.getAllByRole('listitem')).toHaveLength(4)
  })
})
