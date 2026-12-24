import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { DecisionInbox, type DecisionItem } from '@/components/ui/decision-inbox'

const seed = (): DecisionItem[] => [
  {
    id: 'refund',
    agent: 'Support',
    action: 'Refund order #4821 ($129.00)',
    reason: 'The parcel was lost in transit and the carrier confirmed it.',
    risk: 'high',
    expiresAt: Date.now() + 4 * 60000,
    preview: (
      <dl className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 text-xs">
        <dt className="text-muted-foreground">Customer</dt>
        <dd>Dana Whitfield</dd>
        <dt className="text-muted-foreground">Paid</dt>
        <dd>Visa, 12 Dec</dd>
        <dt className="text-muted-foreground">Carrier</dt>
        <dd>Case 88-104, lost</dd>
      </dl>
    ),
  },
  {
    id: 'labels',
    agent: 'Triage',
    action: 'Add “bug” to 6 issues',
    reason: 'Each one has a stack trace and steps to reproduce.',
    risk: 'low',
  },
  {
    id: 'stale',
    agent: 'Triage',
    action: 'Close 3 stale pull requests',
    reason: 'No activity for 90 days and the branches are gone.',
    risk: 'low',
  },
  {
    id: 'merge',
    agent: 'Release',
    action: 'Merge #312 into main',
    reason: 'Two approvals and green checks.',
    risk: 'medium',
    options: [{ id: 'squash', label: 'Squash' }],
    preview: (
      <pre className="font-mono text-xs leading-5">
        {'feat: tax on cart totals\n\n 4 files changed, 38 insertions(+), 9 deletions(-)'}
      </pre>
    ),
  },
  {
    id: 'tag',
    agent: 'Release',
    action: 'Name the release',
    risk: 'low',
    question: 'What should the tag be?',
  },
]

export default function DecisionInboxDemo() {
  const [items, setItems] = useState(seed)
  return (
    <div className="flex w-full max-w-xl flex-col gap-3">
      <DecisionInbox
        items={items}
        onDecide={(id) => setItems((list) => list.filter((i) => i.id !== id))}
      />
      {items.length === 0 && (
        <Button
          variant="outline"
          size="sm"
          className="self-center"
          onClick={() => setItems(seed())}
        >
          Start over
        </Button>
      )}
    </div>
  )
}
