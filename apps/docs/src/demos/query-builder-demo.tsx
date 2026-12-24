import { useMemo, useState } from 'react'
import { Badge } from '@/components/ui/badge'
import { DataTable, type DataTableColumn } from '@/components/ui/data-table'
import {
  QueryBuilder,
  type QueryField,
  type QueryGroup,
  toPredicate,
  toText,
} from '@/components/ui/query-builder'

interface Issue {
  id: string
  title: string
  status: string
  labels: string[]
  points: number | null
  updated: Date
  blocked: boolean
}

const ago = (days: number) => {
  const d = new Date()
  d.setDate(d.getDate() - days)
  return d
}

const issues: Issue[] = [
  {
    id: 'UI-101',
    title: 'Fix login redirect',
    status: 'todo',
    labels: ['bug'],
    points: 3,
    updated: ago(1),
    blocked: false,
  },
  {
    id: 'UI-102',
    title: 'Dark mode for charts',
    status: 'doing',
    labels: ['design'],
    points: 8,
    updated: ago(4),
    blocked: false,
  },
  {
    id: 'UI-103',
    title: 'Fix date picker focus',
    status: 'done',
    labels: ['bug', 'a11y'],
    points: 2,
    updated: ago(12),
    blocked: false,
  },
  {
    id: 'UI-104',
    title: 'Keyboard shortcuts sheet',
    status: 'todo',
    labels: ['a11y'],
    points: null,
    updated: ago(20),
    blocked: true,
  },
  {
    id: 'UI-105',
    title: 'Upload progress',
    status: 'doing',
    labels: [],
    points: 5,
    updated: ago(2),
    blocked: false,
  },
  {
    id: 'UI-106',
    title: 'Fix chart tooltip clipping',
    status: 'todo',
    labels: ['bug', 'design'],
    points: 1,
    updated: ago(35),
    blocked: false,
  },
  {
    id: 'UI-107',
    title: 'Onboarding checklist',
    status: 'done',
    labels: ['design'],
    points: 5,
    updated: ago(6),
    blocked: false,
  },
  {
    id: 'UI-108',
    title: 'Screen reader labels',
    status: 'doing',
    labels: ['a11y'],
    points: 3,
    updated: ago(9),
    blocked: true,
  },
]

const statuses = [
  { value: 'todo', label: 'Todo' },
  { value: 'doing', label: 'In progress' },
  { value: 'done', label: 'Done' },
]

const fields: QueryField[] = [
  { id: 'title', label: 'Title', type: 'text' },
  { id: 'status', label: 'Status', type: 'select', options: statuses },
  {
    id: 'labels',
    label: 'Labels',
    type: 'multi-select',
    options: [
      { value: 'bug', label: 'Bug' },
      { value: 'design', label: 'Design' },
      { value: 'a11y', label: 'Accessibility' },
    ],
  },
  { id: 'points', label: 'Points', type: 'number' },
  { id: 'updated', label: 'Updated', type: 'date' },
  { id: 'blocked', label: 'Blocked', type: 'boolean' },
]

const day = new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric' })

const columns: DataTableColumn<Issue>[] = [
  { id: 'id', header: 'Issue', className: 'font-medium' },
  { id: 'title', header: 'Title' },
  {
    id: 'status',
    header: 'Status',
    card: 'badge',
    cell: (row) => (
      <Badge variant="outline">{statuses.find((s) => s.value === row.status)?.label}</Badge>
    ),
  },
  { id: 'points', header: 'Points', align: 'right' },
  { id: 'updated', header: 'Updated', cell: (row) => day.format(row.updated) },
]

export default function QueryBuilderDemo() {
  const [query, setQuery] = useState<QueryGroup>({
    id: 'root',
    combinator: 'and',
    rules: [
      { id: 'a', field: 'status', operator: 'anyOf', value: ['todo', 'doing'] },
      {
        id: 'b',
        combinator: 'or',
        rules: [
          { id: 'c', field: 'labels', operator: 'anyOf', value: ['bug'] },
          { id: 'd', field: 'updated', operator: 'withinLast', value: 7 },
        ],
      },
    ],
  })
  const rows = useMemo(() => issues.filter(toPredicate(query, fields)), [query])
  const sentence = toText(query, fields)

  return (
    <div className="flex w-full flex-col gap-4">
      <QueryBuilder fields={fields} value={query} onValueChange={setQuery} />
      <p className="text-muted-foreground text-sm" aria-live="polite">
        {sentence ? `Showing issues where ${sentence}.` : 'Showing every issue.'}
      </p>
      <DataTable data={rows} columns={columns} searchable={false} pageSize={false} />
    </div>
  )
}
