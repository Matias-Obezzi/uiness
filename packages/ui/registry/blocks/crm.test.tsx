import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeAll, describe, expect, it, vi } from 'vitest'
import { Crm01 } from './crm-01'
import { Crm02 } from './crm-02'
import { Crm03 } from './crm-03'
import { Crm04 } from './crm-04'
import { Crm05 } from './crm-05'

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
})

describe('Crm01', () => {
  const rows = () => within(screen.getAllByRole('table')[0] as HTMLElement).getAllByRole('row')

  it('switches saved views with their counts', async () => {
    const user = userEvent.setup()
    render(<Crm01 />)
    expect(screen.getByRole('tab', { name: /^All contacts\s*8$/ })).toBeTruthy()
    expect(rows()).toHaveLength(9)
    await user.click(screen.getByRole('tab', { name: /^New leads\s*2$/ }))
    expect(rows()).toHaveLength(3)
  })

  it('deletes the picked contacts in bulk and reports the list', async () => {
    const user = userEvent.setup()
    const onContactsChange = vi.fn()
    render(<Crm01 onContactsChange={onContactsChange} />)
    await user.click(screen.getByRole('checkbox', { name: /Daniel Okoro/ }))
    expect(screen.getByText('1 selected')).toBeTruthy()
    await user.click(screen.getByRole('button', { name: 'Delete' }))
    expect(onContactsChange).toHaveBeenCalledWith(
      expect.not.arrayContaining([expect.objectContaining({ id: 'c2' })]),
    )
    expect(screen.getByRole('tab', { name: /^All contacts\s*7$/ })).toBeTruthy()
    expect(screen.queryByText('1 selected')).toBeNull()
  })

  it('hides a column from the picker and opens a contact in the drawer', async () => {
    const user = userEvent.setup()
    render(<Crm01 />)
    expect(screen.getByRole('columnheader', { name: /Owner/ })).toBeTruthy()
    await user.click(screen.getByRole('button', { name: 'Columns' }))
    await user.click(screen.getByRole('menuitemcheckbox', { name: 'Owner' }))
    await user.keyboard('{Escape}')
    expect(screen.queryByRole('columnheader', { name: /Owner/ })).toBeNull()
    await user.click(screen.getByRole('button', { name: 'Maya Chen' }))
    const drawer = screen.getByRole('dialog', { name: 'Maya Chen' })
    expect(within(drawer).getByText('Head of Operations · Northwind')).toBeTruthy()
    expect(within(drawer).getByRole('link', { name: 'Send email' }).getAttribute('href')).toBe(
      'mailto:maya@northwind.io',
    )
  })
})

describe('Crm02', () => {
  const feed = () => within(screen.getByRole('list', { name: 'Activity' })).getAllByRole('listitem')

  it('logs an activity at the top of the feed', async () => {
    const user = userEvent.setup()
    const onActivityAdd = vi.fn()
    render(<Crm02 author="Ana Ruiz" onActivityAdd={onActivityAdd} />)
    // The composer's type picker comes before the filter chips, which share its names.
    await user.click(screen.getAllByRole('radio', { name: 'Call' })[0] as HTMLElement)
    await user.type(screen.getByRole('textbox', { name: /this call/ }), 'Agreed on a pilot.')
    await user.click(screen.getByRole('button', { name: 'Log call' }))
    expect(feed()).toHaveLength(5)
    expect(feed()[0]?.textContent).toContain('Agreed on a pilot.')
    expect(onActivityAdd).toHaveBeenCalledWith(
      expect.objectContaining({ type: 'call', author: 'Ana Ruiz', body: 'Agreed on a pilot.' }),
    )
  })

  it('filters the feed by kind', async () => {
    const user = userEvent.setup()
    render(<Crm02 />)
    await user.click(screen.getAllByRole('radio', { name: 'Meeting' })[1] as HTMLElement)
    expect(feed()).toHaveLength(1)
    expect(feed()[0]?.textContent).toContain('Rollout review')
  })

  it('edits a property in place', async () => {
    const user = userEvent.setup()
    const onPropertyChange = vi.fn()
    render(<Crm02 onPropertyChange={onPropertyChange} />)
    await user.click(screen.getByRole('button', { name: 'City San Francisco' }))
    await user.clear(screen.getByRole('textbox', { name: 'City' }))
    await user.type(screen.getByRole('textbox', { name: 'City' }), 'Oakland{Enter}')
    expect(onPropertyChange).toHaveBeenCalledWith('city', 'Oakland')
    expect(screen.getByRole('button', { name: 'City Oakland' })).toBeTruthy()
  })
})

describe('Crm03', () => {
  const figure = (term: string) =>
    screen.getByText(term, { selector: 'dt' }).nextSibling?.textContent

  it('adds the amount up from the products and follows the stage', async () => {
    const user = userEvent.setup()
    const onStageChange = vi.fn()
    render(<Crm03 onStageChange={onStageChange} />)
    expect(figure('Amount')).toBe('$25,100')
    expect(figure('Probability')).toBe('60%')
    expect(screen.getByRole('button', { name: 'Proposal' }).getAttribute('aria-current')).toBe(
      'step',
    )
    await user.click(screen.getByRole('button', { name: 'Negotiation' }))
    expect(onStageChange).toHaveBeenCalledWith('negotiation')
    expect(figure('Probability')).toBe('80%')
    await user.click(screen.getByRole('button', { name: 'Remove Onboarding package' }))
    expect(figure('Amount')).toBe('$21,600')
  })

  it('asks why when the deal is lost, and reopens it', async () => {
    const user = userEvent.setup()
    const onOutcomeChange = vi.fn()
    render(<Crm03 onOutcomeChange={onOutcomeChange} />)
    await user.click(screen.getByRole('button', { name: 'Mark lost' }))
    const dialog = screen.getByRole('dialog', { name: 'Mark the deal lost' })
    await user.click(within(dialog).getByRole('radio', { name: 'No budget' }))
    await user.type(within(dialog).getByRole('textbox', { name: 'Note' }), 'Frozen until Q3.')
    await user.click(within(dialog).getByRole('button', { name: 'Close deal' }))
    expect(onOutcomeChange).toHaveBeenCalledWith('lost', 'No budget', 'Frozen until Q3.')
    expect(screen.getByText('Lost · No budget')).toBeTruthy()
    expect(figure('Probability')).toBe('0%')
    await user.click(screen.getByRole('button', { name: 'Reopen' }))
    expect(onOutcomeChange).toHaveBeenLastCalledWith(null)
    expect(figure('Probability')).toBe('60%')
  })

  it('ticks off and adds next steps', async () => {
    const user = userEvent.setup()
    const onTasksChange = vi.fn()
    render(<Crm03 onTasksChange={onTasksChange} />)
    await user.click(screen.getByRole('checkbox', { name: /Book a call with IT/ }))
    expect(onTasksChange).toHaveBeenLastCalledWith(
      expect.arrayContaining([expect.objectContaining({ id: 't2', done: true })]),
    )
    await user.type(screen.getByRole('textbox', { name: 'New task' }), 'Send the contract{Enter}')
    expect(screen.getByRole('checkbox', { name: 'Send the contract' })).toBeTruthy()
  })
})

describe('Crm04', () => {
  const reps = () =>
    within(screen.getByRole('list', { name: 'By rep' }))
      .getAllByRole('listitem')
      .map((li) => li.textContent?.match(/^[A-Z]{2}(.+?)\d/)?.[1])

  it('ranks reps by attainment and recomputes for the period', async () => {
    const user = userEvent.setup()
    render(<Crm04 />)
    expect(reps()).toEqual(['Tom Becker', 'Ana Ruiz', 'Priya Natarajan', 'Sara Okafor'])
    expect(screen.getByText('$150,000')).toBeTruthy()
    expect(screen.getByText('$225,000', { exact: false })).toBeTruthy()
    await user.click(screen.getByRole('radio', { name: 'Q4' }))
    expect(screen.getByText('$539,000')).toBeTruthy()
    expect(screen.getByText('2.2×')).toBeTruthy()
  })
})

describe('Crm05', () => {
  const headings = () =>
    within(screen.getByRole('list', { name: 'Steps' }))
      .getAllByRole('heading', { level: 4 })
      .map((h) => `${h.textContent} ${h.nextSibling?.textContent}`)

  it('lays the steps out by day and keeps the days in step with moves', async () => {
    const user = userEvent.setup()
    const onStepsChange = vi.fn()
    render(<Crm05 onStepsChange={onStepsChange} />)
    expect(headings()).toEqual([
      'Email Step 1 · Day 1',
      'Wait Step 2 · Day 1',
      'Call Step 3 · Day 4',
      'Wait Step 4 · Day 4',
      'Email Step 5 · Day 6',
      'Task Step 6 · Day 6',
    ])
    await user.click(screen.getByRole('button', { name: 'Move step 3 up' }))
    expect(headings()[1]).toBe('Call Step 2 · Day 1')
    expect(headings()[4]).toBe('Email Step 5 · Day 6')
    await user.click(screen.getByRole('button', { name: 'Remove step 4' }))
    expect(headings()).toHaveLength(5)
    await user.click(screen.getByRole('button', { name: 'Add step' }))
    await user.click(screen.getByRole('menuitem', { name: 'Call' }))
    expect(headings()[5]).toBe('Call Step 6 · Day 4')
    expect(onStepsChange).toHaveBeenCalledTimes(3)
  })

  it('marks the A/B version ahead on replies and starts a new test', async () => {
    const user = userEvent.setup()
    render(<Crm05 />)
    expect(screen.getAllByText('Leading')).toHaveLength(1)
    expect(screen.getByText('Leading').parentElement?.textContent).toContain(
      'An idea for your support team',
    )
    await user.click(screen.getByRole('button', { name: 'Add A/B test' }))
    expect(screen.queryByRole('button', { name: 'Add A/B test' })).toBeNull()
    expect(screen.getAllByText('The case study I mentioned')).toHaveLength(2)
  })

  it('filters the enrolled people and pauses the sequence', async () => {
    const user = userEvent.setup()
    const onActiveChange = vi.fn()
    render(<Crm05 onActiveChange={onActiveChange} />)
    await user.click(screen.getByRole('radio', { name: 'Replied' }))
    const people = within(screen.getByRole('list', { name: 'Enrolled' })).getAllByRole('listitem')
    expect(people).toHaveLength(1)
    expect(people[0]?.textContent).toContain('Daniel Okoro')
    await user.click(screen.getByRole('switch', { name: 'Active' }))
    expect(onActiveChange).toHaveBeenCalledWith(false)
    expect(screen.getByRole('switch', { name: 'Paused' })).toBeTruthy()
  })
})
