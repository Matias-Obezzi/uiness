import { act, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeAll, describe, expect, it } from 'vitest'
import { Faq02 } from './faq-02'
import { Faq03, highlight, searchTerms } from './faq-03'
import { Faq04, rankQuestions } from './faq-04'
import { Faq05 } from './faq-05'

let reduced = false
beforeAll(() => {
  window.matchMedia = ((query: string) => ({
    matches: query.includes('reduce') && reduced,
    media: query,
    onchange: null,
    addEventListener() {},
    removeEventListener() {},
    addListener() {},
    removeListener() {},
    dispatchEvent: () => false,
  })) as typeof window.matchMedia
  Element.prototype.scrollIntoView ??= () => {}
})

describe('Faq02', () => {
  it('lists the topics and marks the one being read', () => {
    render(<Faq02 />)
    const nav = screen.getByRole('navigation', { name: 'Topics' })
    const links = within(nav).getAllByRole('link')
    expect(links).toHaveLength(4)
    // Nothing is laid out in jsdom, so every section is above the reading line: the last wins.
    expect(links[3]?.getAttribute('aria-current')).toBe('true')
    expect(screen.getAllByRole('heading', { level: 3 })).toHaveLength(4)
  })

  it('moves focus to a topic heading when its link is clicked', async () => {
    render(<Faq02 />)
    await userEvent.click(screen.getByRole('link', { name: /Billing/ }))
    expect(document.activeElement?.textContent).toBe('Billing')
    expect(screen.getByRole('link', { name: /Billing/ }).getAttribute('aria-current')).toBe('true')
  })

  it('prints FAQPage JSON-LD only when asked, with < escaped', () => {
    const { container, rerender } = render(<Faq02 />)
    expect(container.querySelector('script')).toBeNull()
    rerender(
      <Faq02
        jsonLd
        categories={[
          {
            title: 'A',
            items: [
              { question: 'Q1', answer: 'a </script> b' },
              { question: 'Q2', answer: <b>node</b> },
            ],
          },
        ]}
      />,
    )
    const script = container.querySelector('script[type="application/ld+json"]') as HTMLElement
    expect(script.innerHTML).not.toContain('</script>')
    const data = JSON.parse(script.innerHTML)
    expect(data['@type']).toBe('FAQPage')
    expect(data.mainEntity).toEqual([
      {
        '@type': 'Question',
        name: 'Q1',
        acceptedAnswer: { '@type': 'Answer', text: 'a </script> b' },
      },
    ])
  })
})

describe('Faq03', () => {
  it('highlights every term, ignoring case and accents', () => {
    const { container } = render(<p>{highlight('Café au lait, CAFE noir', searchTerms('cafe'))}</p>)
    const marks = [...container.querySelectorAll('mark')].map((m) => m.textContent)
    expect(marks).toEqual(['Café', 'CAFE'])
    expect(container.textContent).toBe('Café au lait, CAFE noir')
  })

  it('filters to questions holding every word, opens them and announces the count', async () => {
    render(<Faq03 />)
    await userEvent.type(screen.getByRole('searchbox'), 'refund card')
    expect(screen.getByText('1 question')).toBeTruthy()
    const details = document.querySelectorAll('details')
    expect(details).toHaveLength(1)
    expect(details[0]?.open).toBe(true)
    expect(details[0]?.querySelectorAll('mark').length).toBeGreaterThan(1)
  })

  it('offers contact and a way back when nothing matches', async () => {
    render(<Faq03 contact={{ label: 'Email us', href: 'mailto:hi@example.com' }} />)
    await userEvent.type(screen.getByRole('searchbox'), 'zzz')
    expect(screen.getByText('Nothing about “zzz” yet')).toBeTruthy()
    expect(screen.getByRole('link', { name: 'Email us' }).getAttribute('href')).toBe(
      'mailto:hi@example.com',
    )
    const empty = document.querySelector('[data-slot="empty-state"]') as HTMLElement
    await userEvent.click(within(empty).getByRole('button', { name: 'Clear search' }))
    expect(document.querySelectorAll('details')).toHaveLength(7)
  })

  it('searches a suggestion with one click', async () => {
    render(<Faq03 />)
    await userEvent.click(screen.getByRole('button', { name: 'password' }))
    expect((screen.getByRole('searchbox') as HTMLInputElement).value).toBe('password')
    expect(screen.getByRole('button', { name: 'password' }).getAttribute('aria-pressed')).toBe(
      'true',
    )
    expect(document.querySelectorAll('details')).toHaveLength(1)
  })
})

describe('Faq04', () => {
  const items = [
    { question: 'Is there a free plan?', answer: 'Yes, free for three projects.' },
    { question: 'Where is my data stored?', answer: 'In the EU or the US.' },
    { question: 'Can I cancel?', answer: 'Yes, any time.' },
  ]

  it('ranks the closest questions first, and words every item has weigh little', () => {
    expect(rankQuestions('where do you store data', items)[0]).toBe(1)
    expect(rankQuestions('is the plan free', items)[0]).toBe(0)
    expect(rankQuestions('zebra', items)).toEqual([])
  })

  it('streams an answer from `ask` and links its sources to the list', async () => {
    async function* ask() {
      yield 'Data stays '
      yield 'in **your** region.'
    }
    render(<Faq04 items={items} ask={ask} />)
    await userEvent.type(screen.getByRole('textbox', { name: 'Ask a question' }), 'data stored?')
    await userEvent.click(screen.getByRole('button', { name: 'Ask' }))
    const answer = await waitFor(() => {
      const el = document.querySelector('[data-slot="block-faq-04-answer"]') as HTMLElement
      expect(el.textContent).toContain('Data stays in your region.')
      return el
    })
    expect(within(answer).getByText('your').tagName).toBe('STRONG')
    const source = within(answer).getByRole('link', { name: /Where is my data stored/ })
    await userEvent.click(source)
    const target = document.getElementById(
      (source.getAttribute('href') as string).slice(1),
    ) as HTMLDetailsElement
    expect(target.open).toBe(true)
    expect(document.activeElement).toBe(target.querySelector('summary'))
  })

  it('quotes the closest question at once with reduced motion', async () => {
    reduced = true
    render(<Faq04 items={items} />)
    await userEvent.click(screen.getByRole('button', { name: 'Can I cancel?' }))
    await waitFor(() =>
      expect(document.querySelector('[data-slot="block-faq-04-answer"]')?.textContent).toContain(
        'Yes, any time.',
      ),
    )
    reduced = false
  })

  it('shows an error when `ask` fails, and stops on demand', async () => {
    // biome-ignore lint/correctness/useYield: fails before the first chunk on purpose
    async function* failing(): AsyncGenerator<string> {
      throw new Error('down')
    }
    const { rerender } = render(<Faq04 items={items} ask={failing} />)
    await userEvent.click(screen.getByRole('button', { name: 'Can I cancel?' }))
    expect((await screen.findByRole('alert')).textContent).toBe(
      'Something went wrong. Try again in a moment.',
    )

    async function* hanging(_q: string, signal: AbortSignal) {
      yield 'Thinking'
      await new Promise((resolve) => signal.addEventListener('abort', resolve))
    }
    rerender(<Faq04 items={items} ask={hanging} />)
    await userEvent.click(screen.getByRole('button', { name: 'Can I cancel?' }))
    await act(async () => {
      await userEvent.click(await screen.findByRole('button', { name: 'Stop' }))
    })
    expect(screen.getByRole('button', { name: 'Ask' })).toBeTruthy()
  })
})

describe('Faq05', () => {
  it('opens a card in a dialog, steps through, and returns focus to the last card read', async () => {
    render(<Faq05 />)
    const cards = screen.getAllByRole('button', { name: /\?/ })
    expect(cards).toHaveLength(6)
    await userEvent.click(cards[0] as HTMLElement)
    const dialog = screen.getByRole('dialog', { name: 'Is there a free plan?' })
    expect(within(dialog).getByText('1 of 6')).toBeTruthy()
    await userEvent.click(within(dialog).getByRole('button', { name: 'Next question' }))
    expect(screen.getByRole('dialog', { name: 'How does billing work?' })).toBeTruthy()
    await userEvent.keyboard('{ArrowLeft}{ArrowLeft}')
    expect(screen.getByRole('dialog', { name: 'Can I choose where data lives?' })).toBeTruthy()
    await userEvent.keyboard('{Escape}')
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
    expect(document.activeElement).toBe(cards[5])
  })
})
