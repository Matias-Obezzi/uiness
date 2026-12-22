import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeAll, describe, expect, it, vi } from 'vitest'
import { Careers01, type CareersRole } from './careers-01'
import { Roadmap01, type RoadmapItem } from './roadmap-01'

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

const items: RoadmapItem[] = [
  { id: 'a', title: 'Alpha', status: 'planned', tags: ['API'], votes: 5, quarter: 'Q2 2027' },
  { id: 'b', title: 'Beta', status: 'planned', tags: ['Mobile'], votes: 9, quarter: 'Q1 2027' },
  {
    id: 'c',
    title: 'Gamma',
    status: 'shipped',
    tags: ['API'],
    votes: 2,
    voted: true,
    quarter: 'Q4 2026',
    href: '/changelog/gamma',
  },
]

const column = (name: string) => screen.getByRole('region', { name: new RegExp(`^${name}`) })
const titles = (el: HTMLElement) =>
  within(el)
    .queryAllByRole('heading', { level: 4 })
    .map((h) => h.textContent)

describe('Roadmap01', () => {
  it('renders three columns of glass cards with the default items', () => {
    const { container } = render(<Roadmap01 />)
    expect(column('Planned')).toBeTruthy()
    expect(column('In progress')).toBeTruthy()
    expect(column('Shipped')).toBeTruthy()
    expect(container.querySelectorAll('[data-slot=roadmap-card]').length).toBeGreaterThan(3)
  })

  it('moves the count at once, calls onVote and takes the vote back when saving fails', async () => {
    const user = userEvent.setup()
    const onVote = vi.fn().mockResolvedValueOnce(undefined).mockRejectedValueOnce(new Error('x'))
    render(<Roadmap01 items={items} onVote={onVote} onSuggest={null} />)
    const alpha = screen.getByRole('button', { name: 'Vote for Alpha, 5 votes' })
    expect(alpha.getAttribute('aria-pressed')).toBe('false')
    await user.click(alpha)
    expect(onVote).toHaveBeenLastCalledWith('a', true)
    expect(alpha.getAttribute('aria-pressed')).toBe('true')
    expect(alpha.getAttribute('aria-label')).toBe('Vote for Alpha, 6 votes')

    const gamma = screen.getByRole('button', { name: 'Vote for Gamma, 2 votes' })
    await user.click(gamma)
    expect(onVote).toHaveBeenLastCalledWith('c', false)
    expect(await screen.findByRole('alert')).toBeTruthy()
    expect(gamma.getAttribute('aria-pressed')).toBe('true')
    expect(gamma.getAttribute('aria-label')).toBe('Vote for Gamma, 2 votes')
  })

  it('filters by tag, sorts by votes and links shipped cards to the changelog', async () => {
    const user = userEvent.setup()
    render(<Roadmap01 items={items} onSuggest={null} />)
    expect(titles(column('Planned'))).toEqual(['Alpha', 'Beta'])
    await user.click(screen.getByRole('button', { name: 'Most votes' }))
    expect(titles(column('Planned'))).toEqual(['Beta', 'Alpha'])
    await user.click(screen.getByRole('button', { name: 'Mobile' }))
    expect(titles(column('Planned'))).toEqual(['Beta'])
    expect(within(column('Shipped')).getByText('Nothing here yet.')).toBeTruthy()
    await user.click(screen.getByRole('button', { name: 'All' }))
    expect(
      within(column('Shipped'))
        .getByRole('link', { name: /Changelog/ })
        .getAttribute('href'),
    ).toBe('/changelog/gamma')
  })

  it('groups by quarter, oldest first, on the timeline', async () => {
    const user = userEvent.setup()
    render(<Roadmap01 items={items} onSuggest={null} />)
    await user.click(screen.getByRole('radio', { name: 'Timeline' }))
    expect(screen.getAllByRole('heading', { level: 3 }).map((h) => h.textContent)).toEqual([
      'Q4 2026',
      'Q1 2027',
      'Q2 2027',
    ])
  })

  it('asks for a title before sending an idea, then thanks the author', async () => {
    const user = userEvent.setup()
    const onSuggest = vi.fn()
    render(<Roadmap01 items={items} onSuggest={onSuggest} />)
    await user.click(screen.getByRole('button', { name: 'Suggest a feature' }))
    const dialog = screen.getByRole('dialog')
    await user.click(within(dialog).getByRole('button', { name: 'Send idea' }))
    expect(within(dialog).getByText('This field is required.')).toBeTruthy()
    expect(onSuggest).not.toHaveBeenCalled()
    await user.type(within(dialog).getByLabelText('Feature'), 'Dark mode')
    await user.type(within(dialog).getByLabelText(/Details/), 'For late nights')
    await user.click(within(dialog).getByRole('button', { name: 'Send idea' }))
    expect(onSuggest).toHaveBeenCalledWith({ title: 'Dark mode', details: 'For late nights' })
    expect(await within(dialog).findByText('Thanks for the idea')).toBeTruthy()
  })
})

const roles: CareersRole[] = [
  {
    id: 'fe',
    title: 'Frontend Engineer',
    department: 'Engineering',
    location: 'Lisbon',
    remote: true,
  },
  { id: 'be', title: 'Backend Engineer', department: 'Engineering', location: 'Berlin' },
  { id: 'pd', title: 'Product Designer', department: 'Design', location: 'Lisbon' },
]

const roleTitles = () =>
  screen.queryAllByRole('heading', { level: 4 }).flatMap((h) => {
    const button = within(h).queryByRole('button')
    // The trigger holds the title first, then the summary and the details.
    return button ? [button.firstElementChild?.firstElementChild?.textContent] : []
  })

describe('Careers01', () => {
  it('renders the collage, the perks and the roles', () => {
    render(<Careers01 />)
    expect(screen.getAllByRole('img').length).toBe(5)
    expect(screen.getByRole('heading', { name: 'Why you will like it here' })).toBeTruthy()
    expect(screen.getAllByRole('button', { expanded: false }).length).toBeGreaterThan(3)
  })

  it('filters by search, department, location and remote, with counts on the chips', async () => {
    const user = userEvent.setup()
    render(<Careers01 roles={roles} photos={[]} perks={[]} />)
    const departments = screen.getByRole('group', { name: 'Department' })
    expect(within(departments).getByRole('button', { name: /^All/ }).textContent).toBe('All3')
    expect(within(departments).getByRole('button', { name: /Engineering/ }).textContent).toBe(
      'Engineering2',
    )

    await user.click(within(departments).getByRole('button', { name: /Design/ }))
    expect(roleTitles()).toEqual(['Product Designer'])
    await user.click(within(departments).getByRole('button', { name: /^All/ }))

    await user.selectOptions(screen.getByRole('combobox', { name: 'Location' }), 'Lisbon')
    expect(roleTitles()).toEqual(['Frontend Engineer', 'Product Designer'])
    expect(within(departments).getByRole('button', { name: /Engineering/ }).textContent).toBe(
      'Engineering1',
    )

    await user.click(screen.getByRole('switch', { name: 'Remote only' }))
    expect(roleTitles()).toEqual(['Frontend Engineer'])
    await user.click(screen.getByRole('switch', { name: 'Remote only' }))

    await user.type(screen.getByRole('searchbox'), 'design')
    expect(roleTitles()).toEqual(['Product Designer'])
    await user.type(screen.getByRole('searchbox'), 'zzz')
    expect(screen.getByText(/No roles match/)).toBeTruthy()
  })

  it('opens a role in place and checks the form before sending it', async () => {
    const user = userEvent.setup()
    const onApply = vi.fn()
    const { container } = render(
      <Careers01 roles={roles} photos={[]} perks={[]} onApply={onApply} />,
    )
    const trigger = screen.getByRole('button', { name: /Frontend Engineer/ })
    await user.click(trigger)
    expect(trigger.getAttribute('aria-expanded')).toBe('true')
    const form = screen.getByRole('form', { name: /Frontend Engineer/ })

    await user.click(within(form).getByRole('button', { name: 'Send application' }))
    expect(within(form).getAllByText('This field is required.')).toHaveLength(3)
    expect(onApply).not.toHaveBeenCalled()

    await user.type(within(form).getByLabelText('Full name'), 'Ada Lovelace')
    await user.type(within(form).getByLabelText('Email'), 'ada@')
    await user.type(within(form).getByLabelText(/Links/), 'not-a-link')
    const cv = new File(['cv'], 'ada.pdf', { type: 'application/pdf' })
    const input = form.querySelector<HTMLInputElement>('[data-slot=dropzone-input]')
    if (!input) throw new Error('no file input')
    await user.upload(input, cv)
    expect(within(form).getByText('ada.pdf')).toBeTruthy()

    await user.click(within(form).getByRole('button', { name: 'Send application' }))
    expect(within(form).getByText(/Enter an email address/)).toBeTruthy()
    expect(within(form).getByText(/start with https/)).toBeTruthy()

    await user.type(within(form).getByLabelText('Email'), 'math.org')
    await user.clear(within(form).getByLabelText(/Links/))
    await user.type(within(form).getByLabelText(/Links/), 'https://ada.dev')
    await user.click(within(form).getByRole('button', { name: 'Send application' }))
    expect(onApply).toHaveBeenCalledWith(roles[0], {
      name: 'Ada Lovelace',
      email: 'ada@math.org',
      cv,
      links: ['https://ada.dev'],
    })
    expect(await screen.findByText('Application sent')).toBeTruthy()
    expect(container.querySelector('[role=status]')?.textContent).toContain('Frontend Engineer')
  })
})
