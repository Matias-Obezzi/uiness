import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { Docs01, Docs01Callout, Docs01Code } from './docs-01'
import { type ApiEndpoint, buildRequest, Docs02, toSnippet } from './docs-02'
import { Docs03 } from './docs-03'
import { Docs04 } from './docs-04'
import { Docs05, toJsx } from './docs-05'

beforeAll(() => {
  window.matchMedia = ((query: string) => ({
    matches: false,
    media: query,
    onchange: null,
    addEventListener() {},
    removeEventListener() {},
    addListener() {},
    removeListener() {},
    dispatchEvent: () => false,
  })) as typeof window.matchMedia
  Element.prototype.scrollIntoView ??= () => {}
  globalThis.ResizeObserver ??= class {
    observe() {}
    unobserve() {}
    disconnect() {}
  } as unknown as typeof ResizeObserver
})

beforeEach(() => localStorage.clear())

describe('Docs01', () => {
  it('marks the current page, folds nav groups and opens the menu when narrow', async () => {
    const user = userEvent.setup()
    render(<Docs01 />)
    const nav = screen.getByRole('navigation', { name: 'Documentation', hidden: true })
    expect(
      within(nav)
        .getByRole('link', { name: 'Authentication', hidden: true })
        .getAttribute('aria-current'),
    ).toBe('page')

    const menu = screen.getByRole('button', { name: 'Menu' })
    expect(menu.getAttribute('aria-expanded')).toBe('false')
    await user.click(menu)
    expect(menu.getAttribute('aria-expanded')).toBe('true')

    const group = within(nav).getByRole('button', { name: 'Guides' })
    await user.click(group)
    expect(group.getAttribute('aria-expanded')).toBe('false')
    expect(within(nav).queryByRole('link', { name: 'Webhooks' })).toBeNull()
  })

  it('lists the sections on this page and marks the one being read', () => {
    render(<Docs01 />)
    const toc = screen.getByRole('navigation', { name: 'On this page', hidden: true })
    const links = within(toc).getAllByRole('link', { hidden: true })
    expect(links.map((a) => a.textContent)).toEqual([
      'Overview',
      'Create a key',
      'Send a request',
      'Rotate keys',
      'Scopes',
    ])
    // jsdom lays everything out at the top, so every heading is past the line: the last wins.
    expect(links.at(-1)?.getAttribute('aria-current')).toBe('location')
  })

  it('records feedback and thanks the reader', async () => {
    const user = userEvent.setup()
    const onFeedback = vi.fn()
    render(<Docs01 onFeedback={onFeedback} />)
    await user.click(screen.getByRole('button', { name: 'No' }))
    expect(onFeedback).toHaveBeenCalledWith(false)
    expect(screen.getByRole('button', { name: 'No' }).getAttribute('aria-pressed')).toBe('true')
    expect(screen.getByText('Thanks for the feedback.')).toBeTruthy()
    expect(screen.getByRole('link', { name: /Next\s*Webhooks/ }).getAttribute('rel')).toBe('next')
  })

  it('switches every code tab on the page to the language picked in one', async () => {
    const user = userEvent.setup()
    const examples = [
      { language: 'js', label: 'JavaScript', code: 'js()' },
      { language: 'python', label: 'Python', code: 'py()' },
    ]
    render(
      <Docs01
        sections={[
          {
            id: 's1',
            title: 'One',
            body: (
              <>
                <Docs01Code examples={examples} />
                <Docs01Callout kind="tip">Short tip</Docs01Callout>
              </>
            ),
          },
          { id: 's2', title: 'Two', body: <Docs01Code examples={examples} /> },
        ]}
      />,
    )
    expect(screen.getByRole('note').textContent).toContain('Short tip')
    const first = screen.getAllByRole('tab', { name: 'Python' })[0] as HTMLElement
    await user.click(first)
    for (const tab of screen.getAllByRole('tab', { name: 'Python' }))
      expect(tab.getAttribute('aria-selected')).toBe('true')
  })
})

describe('Docs02', () => {
  const endpoint: ApiEndpoint = {
    id: 'e',
    resource: 'Things',
    method: 'PATCH',
    path: '/v1/things/{id}',
    title: 'Update a thing',
    description: 'd',
    params: [
      { name: 'id', in: 'path', type: 'string', required: true, description: 'id' },
      { name: 'expand', in: 'query', type: 'string', description: 'x' },
      { name: 'count', in: 'body', type: 'integer', description: 'c' },
      { name: 'live', in: 'body', type: 'boolean', description: 'l' },
      { name: 'note', in: 'body', type: 'string', description: 'n' },
    ],
    response: { ok: true },
  }

  it('builds the URL and a typed body, leaving empty values out', () => {
    const req = buildRequest('https://api.test/', endpoint, {
      id: 'a b',
      expand: 'owner',
      count: '3',
      live: 'true',
      note: '',
    })
    expect(req.url).toBe('https://api.test/v1/things/a%20b?expand=owner')
    expect(req.body).toEqual({ count: 3, live: true })
    expect(buildRequest('https://api.test', endpoint, {}).url).toBe(
      'https://api.test/v1/things/{id}',
    )
  })

  it('writes the request as cURL, JavaScript and Python', () => {
    const req = buildRequest('https://api.test', endpoint, { id: '1', live: 'false' })
    expect(toSnippet('curl', req)).toContain(`-X PATCH "https://api.test/v1/things/1"`)
    expect(toSnippet('curl', req)).toContain(`-d '{"live":false}'`)
    expect(toSnippet('js', req)).toContain('method: "PATCH"')
    expect(toSnippet('python', req)).toContain('requests.patch(')
    expect(toSnippet('python', req)).toContain('json={"live": False}')
  })

  it('opens an endpoint, flows try-it values into the snippet and shows the response', async () => {
    const user = userEvent.setup()
    const onSend = vi.fn(async () => ({ status: 201, body: { created: 'yes' } }))
    render(<Docs02 onSend={onSend} />)
    const list = screen.getByRole('navigation', { name: 'Endpoints', hidden: true })
    await user.click(within(list).getByRole('button', { name: /Invite a member/, hidden: true }))
    expect(screen.getByRole('heading', { level: 2 }).textContent).toBe('Invite a member')

    const email = screen.getByRole('textbox', { name: /^email/ })
    await user.clear(email)
    await user.type(email, 'kim@example.com')
    expect(screen.getByRole('region', { name: 'Request' }).textContent).toContain('kim@example.com')

    await user.click(screen.getByRole('button', { name: 'Send request' }))
    await waitFor(() => expect(screen.getByRole('heading', { name: 'Response' })).toBeTruthy())
    expect(onSend).toHaveBeenCalledWith(
      expect.objectContaining({
        method: 'POST',
        body: { email: 'kim@example.com', role: 'member' },
      }),
    )
    expect(screen.getByText('201')).toBeTruthy()
  })
})

describe('Docs03', () => {
  it('swaps snippets by framework and remembers it', async () => {
    const user = userEvent.setup()
    render(<Docs03 />)
    expect(screen.getByText('npx create-next-app@latest my-app')).toBeTruthy()
    await user.click(screen.getByRole('radio', { name: 'Vite' }))
    expect(screen.getByText('npm create vite@latest my-app -- --template react-ts')).toBeTruthy()
    expect(JSON.parse(localStorage.getItem('docs-03') ?? '{}').framework).toBe('vite')
  })

  it('tracks progress, persists done steps and celebrates the last one', async () => {
    const user = userEvent.setup()
    const onComplete = vi.fn()
    const steps = [
      { id: 'a', title: 'A', language: 'bash', code: 'one' },
      { id: 'b', title: 'B', language: 'bash', code: 'two' },
    ]
    const { unmount } = render(<Docs03 steps={steps} onComplete={onComplete} />)
    const boxes = screen.getAllByRole('checkbox')
    await user.click(boxes[0] as HTMLElement)
    expect(screen.getByText('1 of 2 done')).toBeTruthy()
    unmount()

    render(<Docs03 steps={steps} onComplete={onComplete} />)
    expect(screen.getByText('1 of 2 done')).toBeTruthy()
    await user.click(screen.getAllByRole('checkbox')[1] as HTMLElement)
    expect(onComplete).toHaveBeenCalledTimes(1)
    expect(screen.getByText('You are all set')).toBeTruthy()
  })
})

describe('Docs04', () => {
  it('counts articles per topic and opens a topic in place', async () => {
    const user = userEvent.setup()
    render(<Docs04 />)
    const billing = screen.getByRole('button', { name: /Billing and plans/ })
    expect(billing.textContent).toContain('4 articles')
    await user.click(billing)
    expect(screen.getByRole('heading', { name: 'Billing and plans' })).toBeTruthy()
    expect(screen.getByRole('link', { name: /Refunds/ })).toBeTruthy()
    await user.click(screen.getByRole('button', { name: 'All topics' }))
    expect(screen.getByRole('heading', { name: 'Popular articles' })).toBeTruthy()
  })

  it('ranks popular articles and filters as you type', async () => {
    const user = userEvent.setup()
    render(<Docs04 popular={2} />)
    const popular = screen.getByRole('heading', { name: 'Popular articles' })
      .nextElementSibling as HTMLElement
    expect(
      within(popular)
        .getAllByRole('link')
        .map((a) => a.querySelector('.font-medium')?.textContent),
    ).toEqual(['Create your workspace', 'Invite teammates'])

    await user.type(screen.getByRole('searchbox', { name: 'Search help articles' }), 'invoice')
    expect(screen.getByRole('status').textContent).toBe('1 results for “invoice”')
    expect(screen.getByRole('link', { name: /Download invoices/ })).toBeTruthy()
    await user.type(screen.getByRole('searchbox'), 'zzz')
    expect(screen.getByText(/No articles match/)).toBeTruthy()
  })
})

describe('Docs05', () => {
  const controls = [
    {
      name: 'variant',
      type: 'select' as const,
      options: ['default', 'outline'],
      default: 'default',
    },
    { name: 'disabled', type: 'boolean' as const },
    { name: 'children', type: 'text' as const, default: 'Go' },
  ]

  it('writes JSX without defaults, with bare booleans and children', () => {
    expect(toJsx('Button', {}, controls)).toBe('<Button>Go</Button>')
    expect(toJsx('Button', { variant: 'outline', disabled: true, children: '' }, controls)).toBe(
      '<Button variant="outline" disabled />',
    )
    expect(
      toJsx('VeryLongComponentName', { variant: 'outline', disabled: true }, [
        ...controls,
        { name: 'description', type: 'text', default: '' },
      ]),
    ).toContain('<VeryLongComponentName variant="outline" disabled>Go')
  })

  it('updates the preview and code from the controls, sizes the frame and resets', async () => {
    const user = userEvent.setup()
    render(<Docs05 />)
    const preview = screen.getByRole('region', { name: 'Preview' })
    expect(within(preview).getByRole('button', { name: 'Save changes' })).toBeTruthy()

    await user.selectOptions(screen.getByLabelText('variant'), 'outline')
    await user.click(screen.getByRole('switch', { name: 'disabled' }))
    const text = screen.getByLabelText('children')
    await user.clear(text)
    await user.type(text, 'Ship')
    const code = screen.getByRole('region', { name: 'Code' })
    expect(code.textContent).toContain('<Button variant="outline" disabled>Ship</Button>')
    expect(within(preview).getByRole('button', { name: 'Ship' }).hasAttribute('disabled')).toBe(
      true,
    )

    await user.click(screen.getByRole('radio', { name: 'Mobile' }))
    expect(preview.style.width).toBe('375px')

    await user.click(screen.getByRole('button', { name: 'Reset' }))
    expect(code.textContent).toContain('<Button>Save changes</Button>')
  })
})
