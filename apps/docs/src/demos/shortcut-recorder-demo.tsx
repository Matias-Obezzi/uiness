import { useState } from 'react'
import { Label } from '@/components/ui/label'
import { ShortcutRecorder } from '@/components/ui/shortcut-recorder'

export default function ShortcutRecorderDemo() {
  const [search, setSearch] = useState('mod+k')
  return (
    <div className="flex flex-col gap-2">
      <Label id="shortcut-search">Open search</Label>
      <ShortcutRecorder
        aria-labelledby="shortcut-search"
        value={search}
        onValueChange={setSearch}
        reserved={['mod+s', 'mod+p', 'mod+shift+p']}
      />
      <p className="text-muted-foreground text-sm">
        Backspace clears it. Save and print are taken.
      </p>
    </div>
  )
}
