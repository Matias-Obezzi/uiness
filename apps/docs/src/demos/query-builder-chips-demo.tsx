import { useState } from 'react'
import {
  QueryBuilder,
  type QueryField,
  type QueryGroup,
  toPredicate,
} from '@/components/ui/query-builder'

const people = [
  { name: 'Ada Ruiz', team: 'design', role: 'Lead', projects: 4, remote: true },
  { name: 'Bo Chen', team: 'eng', role: 'Engineer', projects: 7, remote: false },
  { name: 'Cleo Park', team: 'eng', role: 'Engineer', projects: 2, remote: true },
  { name: 'Dev Patel', team: 'sales', role: 'Manager', projects: 5, remote: false },
  { name: 'Eli Moreau', team: 'design', role: 'Designer', projects: 3, remote: true },
  { name: 'Fay Okafor', team: 'eng', role: 'Lead', projects: 9, remote: true },
]

const teams = [
  { value: 'design', label: 'Design' },
  { value: 'eng', label: 'Engineering' },
  { value: 'sales', label: 'Sales' },
]

const fields: QueryField[] = [
  { id: 'name', label: 'Name', type: 'text' },
  { id: 'team', label: 'Team', type: 'select', options: teams },
  { id: 'projects', label: 'Projects', type: 'number' },
  { id: 'remote', label: 'Remote', type: 'boolean' },
]

export default function QueryBuilderChipsDemo() {
  const [query, setQuery] = useState<QueryGroup>({
    id: 'root',
    combinator: 'and',
    rules: [
      { id: 'a', field: 'team', operator: 'is', value: 'eng' },
      { id: 'b', field: 'remote', operator: 'is', value: true },
    ],
  })
  const shown = people.filter(toPredicate(query, fields))

  return (
    <div className="flex w-full max-w-xl flex-col gap-4">
      <QueryBuilder layout="chips" fields={fields} value={query} onValueChange={setQuery} />
      <ul className="divide-y rounded-lg border text-sm">
        {shown.map((p) => (
          <li key={p.name} className="flex items-center justify-between gap-3 px-4 py-2.5">
            <span className="font-medium">{p.name}</span>
            <span className="text-muted-foreground">
              {p.role}, {teams.find((t) => t.value === p.team)?.label}
              {p.remote ? ', remote' : ''}
            </span>
          </li>
        ))}
        {shown.length === 0 && (
          <li className="px-4 py-6 text-center text-muted-foreground">Nobody matches.</li>
        )}
      </ul>
    </div>
  )
}
