import { useState } from 'react'
import { type ChangeGroup, ChangeSummary } from '@/components/ui/change-summary'

const initial: ChangeGroup[] = [
  {
    id: 'files',
    label: 'Files',
    changes: [
      {
        id: 'total',
        name: 'src/cart/total.ts',
        type: 'modified',
        before:
          'export function total(items) {\n  return items.reduce((s, i) => s + i.price, 0)\n}',
        after:
          'export function total(items, tax = 0) {\n  const sum = items.reduce((s, i) => s + i.price * i.qty, 0)\n  return Math.round(sum * (1 + tax) * 100) / 100\n}',
      },
      {
        id: 'tax',
        name: 'src/cart/tax.ts',
        type: 'renamed',
        from: 'src/cart/vat.ts',
      },
      {
        id: 'test',
        name: 'src/cart/total.spec.ts',
        type: 'added',
        after:
          "it('adds tax', () => {\n  expect(total([{ price: 10, qty: 2 }], 0.21)).toBe(24.2)\n})",
      },
      { id: 'legacy', name: 'src/cart/legacy-total.js', type: 'deleted' },
    ],
  },
  {
    id: 'settings',
    label: 'Settings',
    changes: [
      {
        id: 'rate',
        name: 'tax.rate',
        type: 'modified',
        before: '0',
        after: '0.21',
        warning: 'Applies to every order from the next checkout.',
      },
      { id: 'round', name: 'tax.rounding', type: 'added', after: 'half-up' },
    ],
  },
]

export default function ChangeSummaryDemo() {
  const [groups, setGroups] = useState(initial)
  const [done, setDone] = useState<string>()
  return (
    <div className="flex w-full max-w-xl flex-col gap-2">
      <ChangeSummary
        headline="Added tax to the cart total, with a test and a new rate setting."
        stats={{
          files: 4,
          added: 38,
          removed: 9,
          tests: { passed: 48, total: 48 },
          duration: 134000,
          cost: 0.42,
          tokens: 48200,
        }}
        groups={groups}
        onAcceptAll={() => setDone('Accepted every change.')}
        onReview={() => setDone('Opened the review.')}
        onRevert={() => setDone('Reverted the run.')}
        onRevertChange={(id) =>
          setGroups((list) =>
            list.map((g) => ({ ...g, changes: g.changes.filter((c) => c.id !== id) })),
          )
        }
      />
      <p role="status" className="min-h-5 text-center text-muted-foreground text-sm">
        {done}
      </p>
    </div>
  )
}
