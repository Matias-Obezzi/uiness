import { useState } from 'react'
import { TransferList } from '@/components/ui/transfer-list'

const permissions = [
  { value: 'read', label: 'Read projects' },
  { value: 'write', label: 'Edit projects' },
  { value: 'delete', label: 'Delete projects' },
  { value: 'invite', label: 'Invite members' },
  { value: 'billing', label: 'Manage billing' },
  { value: 'deploy', label: 'Deploy to production' },
  { value: 'logs', label: 'View logs' },
  { value: 'secrets', label: 'Read secrets' },
  { value: 'owner', label: 'Transfer ownership', disabled: true },
]

export default function TransferListDemo() {
  const [value, setValue] = useState(['read', 'logs'])
  return (
    <div className="grid w-full max-w-2xl gap-3">
      <TransferList items={permissions} value={value} onValueChange={setValue} />
      <p className="text-muted-foreground text-xs">
        Granted: <code>{value.join(', ') || '—'}</code>
      </p>
    </div>
  )
}
