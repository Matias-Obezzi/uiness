import { CopyIcon, MailIcon, PrinterIcon, Share2Icon } from 'lucide-react'
import { useState } from 'react'
import { GooeyMenu } from '@/components/ui/gooey-menu'

const items = [
  { id: 'mail', label: 'Email', icon: <MailIcon /> },
  { id: 'copy', label: 'Copy link', icon: <CopyIcon /> },
  { id: 'share', label: 'Share', icon: <Share2Icon /> },
  { id: 'print', label: 'Print', icon: <PrinterIcon /> },
]

export default function GooeyMenuDemo() {
  const [picked, setPicked] = useState<string | null>(null)
  return (
    <div className="flex w-full flex-col items-center gap-6 pt-48 pb-8">
      <div className="flex items-end gap-40">
        <GooeyMenu items={items} onSelect={setPicked} />
        <GooeyMenu items={items.slice(0, 3)} onSelect={setPicked} layout="linear" />
      </div>
      <p className="text-muted-foreground text-sm" aria-live="polite">
        {picked ? `Picked: ${items.find((i) => i.id === picked)?.label}` : 'Open a button'}
      </p>
    </div>
  )
}
