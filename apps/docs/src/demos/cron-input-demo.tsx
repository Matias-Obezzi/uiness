import * as React from 'react'
import { CronInput } from '@/components/ui/cron-input'

export default function CronInputDemo() {
  const [value, setValue] = React.useState('0 9 * * 1,5')
  return (
    <div className="flex w-full max-w-md flex-col gap-4">
      <CronInput value={value} onValueChange={setValue} />
      <p className="text-muted-foreground text-sm">
        Saved: <code className="font-mono">{value}</code>
      </p>
    </div>
  )
}
