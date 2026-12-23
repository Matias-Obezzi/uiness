import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import * as React from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import {
  defaultQueryBuilderLabels,
  QueryBuilder,
  type QueryField,
  type QueryGroup,
  type QueryRule,
  toPredicate,
  toText,
} from './query-builder'

const fields: QueryField[] = [
  { id: 'title', label: 'Title', type: 'text' },
  { id: 'points', label: 'Points', type: 'number' },
  { id: 'due', label: 'Due', type: 'date' },
  {
    id: 'status',
    label: 'Status',
    type: 'select',
    options: [
      { value: 'todo', label: 'Todo' },
      { value: 'doing', label: 'Doing' },
      { value: 'done', label: 'Done' },
    ],
  },
  {
    id: 'tags',
    label: 'Tags',
    type: 'multi-select',
    options: [
      { value: 'bug', label: 'Bug' },
      { value: 'ui', label: 'UI' },
    ],
  },
  { id: 'urgent', label: 'Urgent', type: 'boolean' },
]

const rows = [
  {
    id: 1,
    title: 'Fix login',
    points: 3,
    due: '2026-12-20',
    status: 'todo',
    tags: ['bug'],
    urgent: true,
  },
  {
    id: 2,
    title: 'Dark mode',
    points: 8,
    due: new Date(2026, 11, 1),
    status: 'doing',
    tags: ['ui'],
    urgent: false,
  },
  { id: 3, title: 'fixtures', points: '5', due: null, status: 'done', tags: [], urgent: false },
  { id: 4, title: '', points: null, due: '2027-01-10T12:00:00', status: null, tags: ['bug', 'ui'] },
]

let n = 0
const rule = (field: string, operator: QueryRule['operator'], value?: unknown): QueryRule => ({
  id: `r${n++}`,
  field,
  operator,
  value,
})
const group = (combinator: 'and' | 'or', ...rules: (QueryRule | QueryGroup)[]): QueryGroup => ({
  id: `g${n++}`,
  combinator,
  rules,
})

const lastQuery = (fn: ReturnType<typeof vi.fn>) => fn.mock.lastCall?.[0] as QueryGroup

/** Ids of the rows a query keeps. */
const keep = (query: QueryGroup) => rows.filter(toPredicate(query, fields)).map((r) => r.id)
const one = (field: string, operator: QueryRule['operator'], value?: unknown) =>
  keep(group('and', rule(field, operator, value)))

describe('toPredicate', () => {
  afterEach(() => {
    vi.useRealTimers()
  })

  it('matches text without case and trims the query', () => {
    expect(one('title', 'contains', 'FIX')).toEqual([1, 3])
    expect(one('title', 'startsWith', ' fix')).toEqual([1, 3])
    expect(one('title', 'is', 'dark mode')).toEqual([2])
    // "Is not" lets the empty title through.
    expect(one('title', 'isNot', 'dark mode')).toEqual([1, 3, 4])
  })

  it('compares numbers, reading numeric strings', () => {
    expect(one('points', 'eq', 5)).toEqual([3])
    expect(one('points', 'gt', 4)).toEqual([2, 3])
    expect(one('points', 'lt', 4)).toEqual([1])
    // A row with no number passes "≠" only.
    expect(one('points', 'neq', 3)).toEqual([2, 3, 4])
    expect(one('points', 'between', [8, 3])).toEqual([1, 2, 3])
  })

  it('compares days, from strings, dates and timestamps', () => {
    expect(one('due', 'before', '2026-12-20')).toEqual([2])
    expect(one('due', 'after', '2026-12-20')).toEqual([4])
    expect(keep(group('and', rule('due', 'after', '2026-11-30')))).toEqual([1, 2, 4])
    expect(
      [{ due: new Date(2026, 0, 5).getTime() }].filter(
        toPredicate(group('and', rule('due', 'before', '2026-01-06')), fields),
      ),
    ).toHaveLength(1)
  })

  it('keeps days within the last N, up to today', () => {
    vi.useFakeTimers()
    vi.setSystemTime(new Date(2026, 11, 23, 15))
    expect(one('due', 'withinLast', 7)).toEqual([1])
    expect(one('due', 'withinLast', 30)).toEqual([1, 2])
    expect(one('due', 'withinLast', 0)).toEqual([])
  })

  it('matches options of single and multi-select fields', () => {
    expect(one('status', 'is', 'todo')).toEqual([1])
    expect(one('status', 'isNot', 'todo')).toEqual([2, 3, 4])
    expect(one('status', 'anyOf', ['todo', 'done'])).toEqual([1, 3])
    expect(one('status', 'noneOf', ['todo', 'done'])).toEqual([2, 4])
    expect(one('tags', 'anyOf', ['ui'])).toEqual([2, 4])
    expect(one('tags', 'noneOf', ['bug'])).toEqual([2, 3])
  })

  it('matches booleans, missing counting as false', () => {
    expect(one('urgent', 'is', true)).toEqual([1])
    expect(one('urgent', 'is', false)).toEqual([2, 3, 4])
  })

  it('treats null, "" and [] as empty', () => {
    expect(one('title', 'isEmpty')).toEqual([4])
    expect(one('points', 'isNotEmpty')).toEqual([1, 2, 3])
    expect(one('tags', 'isEmpty')).toEqual([3])
    expect(one('status', 'isEmpty')).toEqual([4])
  })

  it('joins with and/or and nests groups', () => {
    expect(keep(group('and', rule('tags', 'anyOf', ['bug']), rule('points', 'gt', 1)))).toEqual([1])
    expect(keep(group('or', rule('status', 'is', 'done'), rule('urgent', 'is', true)))).toEqual([
      1, 3,
    ])
    const nested = group(
      'and',
      rule('title', 'isNotEmpty'),
      group('or', rule('points', 'gt', 6), rule('status', 'is', 'todo')),
    )
    expect(keep(nested)).toEqual([1, 2])
  })

  it('ignores incomplete rules and empty groups', () => {
    const query = group(
      'and',
      rule('title', 'contains', '   '),
      rule('points', 'gt'),
      rule('points', 'between', [1, null]),
      rule('status', 'anyOf', []),
      rule('due', 'before', 'soon'),
      rule('due', 'withinLast', -1),
      rule('urgent', 'is'),
      rule('missing', 'is', 'x'),
      rule('title', 'gt', 3),
      group('or'),
      rule('status', 'is', 'doing'),
    )
    expect(keep(query)).toEqual([2])
  })

  it('lets every row through when nothing is complete', () => {
    expect(keep(group('or', rule('points', 'eq'), group('and')))).toEqual([1, 2, 3, 4])
    expect(keep(group('and'))).toEqual([1, 2, 3, 4])
  })
})

describe('toText', () => {
  it('reads as a sentence with option labels and parentheses', () => {
    const query = group(
      'and',
      rule('status', 'anyOf', ['todo', 'doing']),
      rule('title', 'contains', 'fix'),
      group('or', rule('points', 'between', [2, 5]), rule('due', 'withinLast', 1)),
      group('or', rule('urgent', 'is', false)),
      rule('points', 'gt'),
    )
    expect(toText(query, fields)).toBe(
      'Status is any of Todo, Doing and Title contains "fix" and (Points is between 2 and 5 or Due is within the last 1 day) and Urgent is unchecked',
    )
  })

  it('takes other words', () => {
    const query = group('or', rule('title', 'isEmpty'), rule('points', 'lt', 3))
    const labels = { ...defaultQueryBuilderLabels, or: 'o', isEmpty: 'está vacío' }
    expect(toText(query, fields, labels)).toBe('Title está vacío o Points < 3')
    expect(toText(group('and'), fields)).toBe('')
  })
})

function Controlled({
  initial,
  onValue,
  ...props
}: {
  initial: QueryGroup
  onValue?: (v: QueryGroup) => void
} & Omit<React.ComponentProps<typeof QueryBuilder>, 'fields' | 'value' | 'onValueChange'>) {
  const [value, setValue] = React.useState(initial)
  return (
    <QueryBuilder
      fields={fields}
      value={value}
      onValueChange={(v) => {
        setValue(v)
        onValue?.(v)
      }}
      {...props}
    />
  )
}

describe('QueryBuilder panel', () => {
  it('adds a rule with the first field and focuses its field menu', async () => {
    const onValue = vi.fn()
    render(<Controlled initial={group('and')} onValue={onValue} />)
    expect(screen.getByText('No filters yet.')).toBeTruthy()
    await userEvent.click(screen.getByRole('button', { name: 'Add filter' }))
    const added = onValue.mock.lastCall?.[0] as QueryGroup
    expect(added.rules[0]).toMatchObject({ field: 'title', operator: 'contains' })
    await waitFor(() =>
      expect(document.activeElement).toBe(screen.getByRole('combobox', { name: 'Field' })),
    )
    // Without a value it is marked and skipped.
    expect(
      document.querySelector('[data-slot=query-builder-rule]')?.hasAttribute('data-incomplete'),
    ).toBe(true)
    expect(screen.getByText('Incomplete, not applied')).toBeTruthy()
  })

  it('edits the value with the editor of the type', async () => {
    const onValue = vi.fn()
    render(<Controlled initial={group('and', rule('title', 'contains'))} onValue={onValue} />)
    await userEvent.type(screen.getByRole('textbox', { name: 'Value' }), 'fix')
    const query = onValue.mock.lastCall?.[0] as QueryGroup
    expect(rows.filter(toPredicate(query, fields)).map((r) => r.id)).toEqual([1, 3])
    expect(document.querySelector('[data-incomplete]')).toBeNull()
  })

  it('changes the operator and keeps a value of the same shape', async () => {
    const onValue = vi.fn()
    render(
      <Controlled initial={group('and', rule('title', 'contains', 'fix'))} onValue={onValue} />,
    )
    await userEvent.click(screen.getByRole('combobox', { name: 'Operator' }))
    await userEvent.click(await screen.findByRole('option', { name: 'is not' }))
    expect(lastQuery(onValue).rules[0]).toMatchObject({
      operator: 'isNot',
      value: 'fix',
    })
    await userEvent.click(screen.getByRole('combobox', { name: 'Operator' }))
    await userEvent.click(await screen.findByRole('option', { name: 'is empty' }))
    expect(screen.queryByRole('textbox', { name: 'Value' })).toBeNull()
  })

  it('changing the field resets the operator to one it offers', async () => {
    const onValue = vi.fn()
    render(
      <Controlled initial={group('and', rule('title', 'contains', 'fix'))} onValue={onValue} />,
    )
    await userEvent.click(screen.getByRole('combobox', { name: 'Field' }))
    await userEvent.click(await screen.findByRole('option', { name: 'Urgent' }))
    expect(lastQuery(onValue).rules[0]).toMatchObject({
      field: 'urgent',
      operator: 'is',
      value: true,
    })
    expect(screen.getByRole('switch', { name: 'Urgent' }).getAttribute('aria-checked')).toBe('true')
  })

  it('duplicates and removes rules, then focuses the add button', async () => {
    const onValue = vi.fn()
    render(<Controlled initial={group('and', rule('points', 'gt', 2))} onValue={onValue} />)
    await userEvent.click(screen.getByRole('button', { name: 'Duplicate filter' }))
    const copy = onValue.mock.lastCall?.[0] as QueryGroup
    expect(copy.rules).toHaveLength(2)
    expect(copy.rules[1]).toMatchObject({ field: 'points', operator: 'gt', value: 2 })
    expect(copy.rules[1]?.id).not.toBe(copy.rules[0]?.id)
    // The second row's joiner is the and/or menu.
    expect(screen.getByRole('combobox', { name: 'Match' })).toBeTruthy()
    await userEvent.click(
      screen.getAllByRole('button', { name: 'Remove filter' })[0] as HTMLElement,
    )
    expect(lastQuery(onValue).rules).toHaveLength(1)
    expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Add filter' }))
  })

  it('switches the combinator', async () => {
    const onValue = vi.fn()
    render(
      <Controlled
        initial={group('and', rule('points', 'gt', 2), rule('urgent', 'is', true))}
        onValue={onValue}
      />,
    )
    await userEvent.click(screen.getByRole('combobox', { name: 'Match' }))
    await userEvent.click(await screen.findByRole('option', { name: 'or' }))
    expect(lastQuery(onValue).combinator).toBe('or')
  })

  it('nests groups up to maxDepth', async () => {
    render(<Controlled initial={group('and')} maxDepth={1} />)
    await userEvent.click(screen.getByRole('button', { name: 'Add filter group' }))
    const nested = screen.getByRole('group', { name: 'Filter group' })
    expect(within(nested).getByRole('button', { name: 'Add filter' })).toBeTruthy()
    // One level is the limit, so the nested group cannot hold another.
    expect(within(nested).queryByRole('button', { name: 'Add filter group' })).toBeNull()
    expect(screen.getAllByRole('button', { name: 'Add filter group' })).toHaveLength(1)
  })

  it('offers no groups with maxDepth 0', () => {
    render(<QueryBuilder fields={fields} maxDepth={0} />)
    expect(screen.queryByRole('button', { name: 'Add filter group' })).toBeNull()
  })
})

describe('QueryBuilder chips', () => {
  it('shows each rule as a chip with a remove button', async () => {
    const onValue = vi.fn()
    render(
      <Controlled
        layout="chips"
        initial={group('and', rule('status', 'anyOf', ['todo', 'done']), rule('points', 'gt'))}
        onValue={onValue}
      />,
    )
    const chips = document.querySelectorAll('[data-slot=query-builder-chip]')
    expect(chips[0]?.textContent).toContain('Statusis any ofTodo, Done')
    expect(chips[1]?.hasAttribute('data-incomplete')).toBe(true)
    await userEvent.click(
      screen.getByRole('button', { name: 'Remove filter: Status is any of Todo, Done' }),
    )
    expect(lastQuery(onValue).rules).toHaveLength(1)
    expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Filter' }))
  })

  it('adds a rule and opens its popover to edit it', async () => {
    const onValue = vi.fn()
    render(<Controlled layout="chips" initial={group('and')} onValue={onValue} />)
    await userEvent.click(screen.getByRole('button', { name: 'Filter' }))
    const dialog = await screen.findByRole('dialog')
    await userEvent.type(within(dialog).getByRole('textbox', { name: 'Value' }), 'dark')
    expect(lastQuery(onValue).rules[0]).toMatchObject({ value: 'dark' })
    await userEvent.keyboard('{Escape}')
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
    expect(screen.getByTitle('Title contains "dark"')).toBeTruthy()
    await userEvent.click(screen.getByRole('button', { name: 'Clear' }))
    expect(lastQuery(onValue).rules).toEqual([])
  })
})
