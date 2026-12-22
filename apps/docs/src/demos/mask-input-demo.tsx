import { useState } from 'react'
import { Label } from '@/components/ui/label'
import { MaskInput } from '@/components/ui/mask-input'

export default function MaskInputDemo() {
  const [phone, setPhone] = useState({ raw: '', formatted: '', complete: false })
  return (
    <div className="grid w-full max-w-sm gap-4">
      <div className="grid gap-2">
        <Label htmlFor="mask-phone">Phone</Label>
        <MaskInput
          id="mask-phone"
          mask="(999) 999-9999"
          onValueChange={(raw, formatted, complete) => setPhone({ raw, formatted, complete })}
        />
        <p className="text-muted-foreground text-xs">
          Raw <code>{phone.raw || '—'}</code> · Shown <code>{phone.formatted || '—'}</code> ·{' '}
          {phone.complete ? 'Complete' : 'Not complete'}
        </p>
      </div>
      <div className="grid gap-2">
        <Label htmlFor="mask-date">Date of birth</Label>
        <MaskInput id="mask-date" mask="99/99/9999" ghost="DD/MM/YYYY" />
      </div>
      <div className="grid gap-2">
        <Label htmlFor="mask-plate">License plate</Label>
        <MaskInput id="mask-plate" mask="aaa-999" />
      </div>
      <div className="grid gap-2">
        <Label htmlFor="mask-color">Hex color</Label>
        <MaskInput id="mask-color" mask="#hhhhhh" tokens={{ h: /[0-9a-fA-F]/ }} />
      </div>
    </div>
  )
}
