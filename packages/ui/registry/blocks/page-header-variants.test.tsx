import { act, fireEvent, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest'
import { PageHeader02 } from './page-header-02'
import { PageHeader03 } from './page-header-03'
import { PageHeader04 } from './page-header-04'
import { PageHeader05 } from './page-header-05'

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

afterEach(() => {
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})

/** The number a rolling counter reads out, without the digits drawn for the eye. */
const spoken = (el: Element | null | undefined) =>
  el?.querySelector('[data-slot=odometer] > .sr-only')?.textContent

/** Scroll frames run at once, so a scroll event updates in the same tick. Handle 0 reads as
 * no frame pending, so the next scroll schedules again. */
const syncFrames = () =>
  vi.stubGlobal('requestAnimationFrame', (cb: FrameRequestCallback) => {
    cb(0)
    return 0
  })

const reducedMotion = () =>
  vi.stubGlobal(
    'matchMedia',
    vi.fn(() => ({ matches: true, addEventListener: vi.fn(), removeEventListener: vi.fn() })),
  )

const scrollTo = (el: HTMLElement, top: number, scrollHeight = 2000, clientHeight = 500) => {
  Object.defineProperty(el, 'scrollHeight', { configurable: true, value: scrollHeight })
  Object.defineProperty(el, 'clientHeight', { configurable: true, value: clientHeight })
  Object.defineProperty(el, 'scrollTop', { configurable: true, value: top })
  fireEvent.scroll(el)
}

describe('PageHeader02', () => {
  it('renders the profile with a cover, a verified mark, facts, counts and tabs', () => {
    render(<PageHeader02 />)
    expect(screen.getByRole('region', { name: 'Inés Duarte' })).toBeTruthy()
    expect(screen.getByRole('img', { name: 'Verified' })).toBeTruthy()
    expect(screen.getByRole('img', { name: /granite peaks/ })).toBeTruthy()
    expect(screen.getByRole('link', { name: 'ines.photo' })).toBeTruthy()
    expect(screen.getByRole('tablist', { name: 'Profile sections' })).toBeTruthy()
    expect(screen.getByRole('tab', { name: /Photos/ }).getAttribute('aria-selected')).toBe('true')
  })

  it('follows with a rolling count and reports it', async () => {
    const user = userEvent.setup()
    const onFollowChange = vi.fn()
    const { container } = render(<PageHeader02 followers={99} onFollowChange={onFollowChange} />)
    const follow = screen.getByRole('button', { name: 'Follow' })
    expect(spoken(container)).toBe('99')
    await user.click(follow)
    expect(follow.getAttribute('aria-pressed')).toBe('true')
    expect(follow.textContent).toBe('Following')
    expect(spoken(container)).toBe('100')
    expect(onFollowChange).toHaveBeenCalledWith(true)
  })

  it('slides the underline to the picked tab', async () => {
    const user = userEvent.setup()
    vi.spyOn(HTMLElement.prototype, 'offsetLeft', 'get').mockImplementation(function (
      this: HTMLElement,
    ) {
      return this.textContent?.startsWith('Collections') ? 120 : 0
    })
    vi.spyOn(HTMLElement.prototype, 'offsetWidth', 'get').mockReturnValue(100)
    render(<PageHeader02 />)
    const indicator = document.querySelector('[data-slot=page-header-indicator]') as HTMLElement
    expect(indicator.style.transform).toBe('translateX(8px)')
    await user.click(screen.getByRole('tab', { name: /Collections/ }))
    expect(indicator.style.transform).toBe('translateX(128px)')
    expect(indicator.style.width).toBe('84px')
  })

  it('drifts the cover as its box scrolls, and holds it still under reduced motion', () => {
    syncFrames()
    const { unmount } = render(<PageHeader02 />)
    const section = screen.getByRole('region', { name: 'Inés Duarte' })
    const cover = screen.getByRole('img', { name: /granite peaks/ }) as HTMLImageElement
    Object.defineProperty(cover, 'offsetHeight', { configurable: true, value: 200 })
    scrollTo(section, 100)
    expect(cover.style.transform).toBe('translate3d(0, 40.0px, 0)')
    unmount()

    reducedMotion()
    render(<PageHeader02 />)
    const still = screen.getByRole('img', { name: /granite peaks/ }) as HTMLImageElement
    scrollTo(screen.getByRole('region', { name: 'Inés Duarte' }), 100)
    expect(still.style.transform).toBe('')
  })
})

describe('PageHeader03', () => {
  it('renders the title, live badge, period picker, actions and metric chips', () => {
    render(<PageHeader03 />)
    expect(screen.getByRole('region', { name: 'Store overview' })).toBeTruthy()
    expect(screen.getByText('Live')).toBeTruthy()
    expect(screen.getByRole('button', { name: /New report/ })).toBeTruthy()
    const group = screen.getByRole('radiogroup', { name: 'Key metrics' })
    const chips = within(group).getAllByRole('radio')
    expect(chips).toHaveLength(4)
    expect(chips[0]?.getAttribute('aria-checked')).toBe('true')
    expect(screen.getAllByText('vs the previous period').length).toBeGreaterThan(0)
  })

  it('picks a metric for the content, and keeps one picked', async () => {
    const user = userEvent.setup()
    const onMetricChange = vi.fn()
    render(
      <PageHeader03 onMetricChange={onMetricChange}>
        {({ kpi }) => <p>Charting {kpi?.label}</p>}
      </PageHeader03>,
    )
    const orders = screen.getByRole('radio', { name: /Orders/ })
    await user.click(orders)
    expect(screen.getByText('Charting Orders')).toBeTruthy()
    expect(onMetricChange).toHaveBeenCalledWith('orders')
    await user.click(orders)
    expect(orders.getAttribute('aria-checked')).toBe('true')
  })

  it('feeds the period to the metrics and colors a fall green where down is good', () => {
    const range = { from: new Date(2026, 0, 1), to: new Date(2026, 0, 7) }
    const kpis = vi.fn(() => [
      { id: 'refunds', label: 'Refunds', value: 3, delta: -0.1, lowerIsBetter: true },
    ])
    render(<PageHeader03 range={range} kpis={kpis} status={null} breadcrumbs={[]} actions={[]} />)
    expect(kpis).toHaveBeenCalledWith(range)
    expect(screen.queryByText('Live')).toBeNull()
    expect(screen.queryByRole('navigation')).toBeNull()
    const delta = screen.getByText('-10%')
    expect(delta.className).toMatch(/emerald/)
  })
})

describe('PageHeader04', () => {
  it('renders the category, title, authors, dates, reading time and actions', () => {
    render(<PageHeader04 locale="en-US" />)
    expect(
      screen.getByRole('region', { name: 'Designing motion that respects the reader' }),
    ).toBeTruthy()
    expect(screen.getByRole('link', { name: 'Guides' })).toBeTruthy()
    expect(screen.getByText('Maya Chen and Leo Park')).toBeTruthy()
    expect(screen.getByText('Nov 4, 2026').getAttribute('dateTime')).toBe('2026-11-04')
    expect(screen.getByText('Updated Dec 1, 2026')).toBeTruthy()
    expect(screen.getByText('6 min read')).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Copy link' })).toBeTruthy()
    expect(screen.getByRole('link', { name: 'Edit on GitHub' }).getAttribute('href')).toBe('#')
  })

  it('counts down the minutes left while reading, then says it is done', () => {
    syncFrames()
    render(<PageHeader04 readingTime={8} />)
    const section = screen.getByRole('region', { name: /Designing motion/ })
    const pill = document.querySelector('[data-slot=page-header-reading]') as HTMLElement
    expect(pill.getAttribute('aria-hidden')).toBe('true')
    expect(pill.dataset.state).toBe('idle')
    act(() => scrollTo(section, 750))
    expect(pill.dataset.state).toBe('reading')
    expect(pill.textContent).toBe('4 min left')
    expect(pill.style.getPropertyValue('--read')).toBe('0.500')
    act(() => scrollTo(section, 1500))
    expect(pill.textContent).toBe('Finished')
  })

  it('hides what is turned off and copies the given link', async () => {
    const user = userEvent.setup()
    const writeText = vi.fn(() => Promise.resolve())
    Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText } })
    render(
      <PageHeader04
        category={null}
        description={null}
        updated={null}
        image={null}
        editHref={null}
        url="https://example.com/post"
      >
        <p>Body</p>
      </PageHeader04>,
    )
    expect(screen.queryByRole('link')).toBeNull()
    expect(screen.queryByText(/Updated/)).toBeNull()
    expect(screen.queryByRole('img')).toBeNull()
    expect(screen.getByText('Body')).toBeTruthy()
    await user.click(screen.getByRole('button', { name: 'Copy link' }))
    expect(writeText).toHaveBeenCalledWith('https://example.com/post')
  })
})

describe('PageHeader05', () => {
  it('renders the banner, title, count, subcategories, filters and sort', () => {
    const { container } = render(<PageHeader05 />)
    expect(screen.getByRole('region', { name: 'Trail and camp' })).toBeTruthy()
    expect(screen.getByRole('img', { name: /orange evening sky/ })).toBeTruthy()
    expect(spoken(container)).toBe('12')
    const cats = within(screen.getByRole('radiogroup', { name: 'Subcategories' })).getAllByRole(
      'radio',
    )
    expect(cats).toHaveLength(7)
    expect(cats[0]?.getAttribute('aria-checked')).toBe('true')
    expect(screen.getByRole('group', { name: 'Filters' })).toBeTruthy()
    expect(screen.getByRole('combobox', { name: /Sort by/ })).toBeTruthy()
    expect(screen.queryByRole('button', { name: /Clear all/ })).toBeNull()
  })

  it('re-counts on every pick and clears back to everything', async () => {
    const user = userEvent.setup()
    const onChange = vi.fn()
    const { container } = render(<PageHeader05 onChange={onChange} />)
    await user.click(screen.getByRole('radio', { name: 'Tents' }))
    expect(spoken(container)).toBe('2')
    await user.click(screen.getByRole('button', { name: 'On sale' }))
    expect(spoken(container)).toBe('1')
    expect(screen.getByText(/product$/)).toBeTruthy()
    expect(onChange).toHaveBeenLastCalledWith({
      category: 'tents',
      filters: ['sale'],
      sort: 'featured',
    })
    await user.click(screen.getByRole('button', { name: /Clear all/ }))
    expect(spoken(container)).toBe('12')
    expect(screen.getByRole('radio', { name: 'All' }).getAttribute('aria-checked')).toBe('true')
  })

  it('sorts the products and hands the state to custom content', async () => {
    const user = userEvent.setup()
    const { container, unmount } = render(<PageHeader05 />)
    await user.selectOptions(screen.getByRole('combobox'), 'price-asc')
    expect(container.querySelector('ul li')?.textContent).toMatch(/Beam headlamp/)
    unmount()

    render(
      <PageHeader05 count={40} defaultValue={{ sort: 'price-desc' }}>
        {(state) => <p>Sorted {state.sort}</p>}
      </PageHeader05>,
    )
    expect(screen.getByText('Sorted price-desc')).toBeTruthy()
    expect(spoken(document.body)).toBe('40')
  })
})
