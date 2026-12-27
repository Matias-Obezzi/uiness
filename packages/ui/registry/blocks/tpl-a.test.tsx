import { render, screen, within } from '@testing-library/react'
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { TemplateDevtool } from './template-devtool'
import { TemplateStore } from './template-store'
import { TemplateStudio } from './template-studio'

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

// A template is a whole page: React or a block complaining while it renders is a bug.
let consoleError: ReturnType<typeof vi.spyOn>
beforeEach(() => {
  consoleError = vi.spyOn(console, 'error')
})
afterEach(() => {
  expect(consoleError).not.toHaveBeenCalled()
  consoleError.mockRestore()
})

/** Heading levels in document order, so a skipped level or a second h1 shows up. */
const levels = () =>
  [...document.querySelectorAll('h1, h2, h3, h4, h5, h6')].map((h) => Number(h.tagName[1]))

const expectOrderedHeadings = () => {
  const list = levels()
  expect(list.filter((l) => l === 1)).toHaveLength(1)
  expect(list[0]).toBe(1)
  for (let i = 1; i < list.length; i++) {
    expect((list[i] as number) - (list[i - 1] as number)).toBeLessThanOrEqual(1)
  }
}

const expectLandmarks = () => {
  expect(screen.getByRole('banner')).toBeTruthy()
  expect(screen.getByRole('main')).toBeTruthy()
  expect(screen.getByRole('contentinfo')).toBeTruthy()
  expect(screen.getByRole('navigation', { name: 'Main' })).toBeTruthy()
}

describe('TemplateDevtool', () => {
  it('leads with the tool working and ends with the install command', () => {
    render(<TemplateDevtool />)
    expectLandmarks()
    expectOrderedHeadings()
    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe(
      'Find the flaky test, and the line that makes it flaky.',
    )
    expect(screen.getAllByRole('heading', { level: 2 }).map((h) => h.textContent)).toEqual([
      'What it found in other people’s suites',
      'How a run works',
      'The run that failed, line by line',
      'Try it on your suite',
      'Use it',
      'Project',
    ])
    // Every figure has the place it comes from.
    expect(screen.getByText(/^Source: shake-bench, March 2026/)).toBeTruthy()
    expect(screen.getAllByRole('button', { name: 'Copy command' })).toHaveLength(2)
    expect(screen.getAllByRole('link', { name: /Read the docs/ })).toHaveLength(2)
    // No newsletter and no logo wall.
    expect(screen.queryByRole('textbox', { name: /email/i })).toBeNull()
    expect(screen.queryByText(/trusted by/i)).toBeNull()
  })

  it('takes its name and words from props', () => {
    render(
      <TemplateDevtool
        brand="fuzz"
        title="Fuzz your API before your users do."
        command="npx fuzz run"
        docsHref="/docs"
      />,
    )
    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe(
      'Fuzz your API before your users do.',
    )
    expect(within(screen.getByRole('banner')).getByRole('link', { name: 'fuzz' })).toBeTruthy()
    for (const link of screen.getAllByRole('link', { name: /Read the docs/ })) {
      expect(link.getAttribute('href')).toBe('/docs')
    }
    expect(screen.getAllByText('npx fuzz run').length).toBeGreaterThan(0)
  })
})

describe('TemplateStudio', () => {
  it('sets the statement as the page heading and lists the work', () => {
    render(<TemplateStudio />)
    expectLandmarks()
    expectOrderedHeadings()
    expect(screen.getByRole('heading', { level: 1 }).textContent).toContain('and weather')
    expect(screen.getAllByRole('heading', { level: 2 }).map((h) => h.textContent)).toEqual([
      'Work, 2023 to now',
      'About',
      'Write to us',
    ])
    expect(
      screen.getByRole('img', { name: 'Looking up into a glass dome held by a steel grid' }),
    ).toBeTruthy()
    expect(screen.getByRole('link', { name: /Hanover Street Rooms/ })).toBeTruthy()
    // Contact is an address and links, not a form.
    expect(screen.getByRole('link', { name: 'Start a project' }).getAttribute('href')).toBe(
      'mailto:hello@ostra.studio',
    )
    expect(screen.queryByRole('textbox')).toBeNull()
  })

  it('takes projects and an address from props', () => {
    render(
      <TemplateStudio
        brand="Field"
        statement={'Field\nworks'}
        email="studio@field.works"
        projects={[
          {
            title: 'Harbour signs',
            meta: 'Wayfinding, 2026',
            image: '/a.png',
            alt: 'A harbour sign',
            href: '#a',
          },
        ]}
      />,
    )
    expect(screen.getByRole('img', { name: 'A harbour sign' })).toBeTruthy()
    expect(screen.getByRole('link', { name: /Harbour signs/ })).toBeTruthy()
    expect(screen.getByRole('link', { name: 'Start a project' }).getAttribute('href')).toBe(
      'mailto:studio@field.works',
    )
  })
})

describe('TemplateStore', () => {
  it('shows the product, the details and every review, without pressure', () => {
    render(<TemplateStore />)
    expectLandmarks()
    expectOrderedHeadings()
    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('Tidewater')
    expect(screen.getAllByRole('heading', { level: 2 }).map((h) => h.textContent)).toEqual([
      'Low Water',
      'Before you buy',
      'Customer reviews',
    ])
    expect(screen.getByRole('navigation', { name: 'Breadcrumb' })).toBeTruthy()
    expect(screen.getByRole('radio', { name: 'Night, sold out' })).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Shipping' })).toBeTruthy()
    expect(screen.getByRole('link', { name: '4.7 from 38 reviews' })).toBeTruthy()
    // The critical reviews stay in.
    expect(screen.getByText('Darker than I expected')).toBeTruthy()
    expect(screen.queryByText(/viewing this|left in stock|ends in/i)).toBeNull()
  })

  it('takes the series and product words from props', () => {
    render(<TemplateStore brand="Ink & Oar" series="Harbours" name="Slack Tide" />)
    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('Harbours')
    expect(screen.getByRole('heading', { level: 2, name: 'Slack Tide' })).toBeTruthy()
    expect(within(screen.getByRole('banner')).getByRole('link', { name: 'Ink & Oar' })).toBeTruthy()
  })
})
