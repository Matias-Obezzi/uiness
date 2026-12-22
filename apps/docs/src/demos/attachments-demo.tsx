import { PaperclipIcon } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { type Attachment, Attachments } from '@/components/ui/attachments'
import { Button } from '@/components/ui/button'

const start: Attachment[] = [
  { id: 'photo', name: 'harbor.png', size: 482_000, type: 'image/png', url: '/img/gallery-1.png' },
  { id: 'brief', name: 'brief.pdf', size: 1_250_000, type: 'application/pdf' },
  { id: 'data', name: 'sales-2026.csv', size: 86_000, type: 'text/csv', progress: 35 },
  {
    id: 'video',
    name: 'walkthrough.mp4',
    size: 48_000_000,
    type: 'video/mp4',
    progress: 60,
    error: 'Upload failed',
  },
]

export default function AttachmentsDemo() {
  const [items, setItems] = useState(start)
  const input = useRef<HTMLInputElement>(null)
  const uploading = items.some((item) => !item.error && (item.progress ?? 100) < 100)

  // A pretend upload: every file in progress moves forward a little, and some fail once.
  useEffect(() => {
    if (!uploading) return
    const timer = setInterval(() => {
      setItems((list) =>
        list.map((item) => {
          if (item.error || (item.progress ?? 100) >= 100) return item
          const progress = Math.min(100, (item.progress ?? 0) + 4 + Math.random() * 8)
          return item.id.endsWith('-fail') && progress > 50
            ? { ...item, id: item.id.replace('-fail', ''), progress, error: 'Connection lost' }
            : { ...item, progress }
        }),
      )
    }, 200)
    return () => clearInterval(timer)
  }, [uploading])

  return (
    <div className="flex w-full max-w-xl flex-col gap-3">
      <Attachments
        items={items}
        onRemove={(id) => setItems((list) => list.filter((item) => item.id !== id))}
        onRetry={(id) =>
          setItems((list) =>
            list.map((item) =>
              item.id === id ? { ...item, error: undefined, progress: 0 } : item,
            ),
          )
        }
      />
      <input
        ref={input}
        type="file"
        multiple
        hidden
        onChange={(event) => {
          const files = Array.from(event.target.files ?? [])
          setItems((list) => [
            ...list,
            ...files.map((file, i) => ({
              // Every third new file fails halfway, to show the retry.
              id: `${Date.now()}-${i}${(list.length + i) % 3 === 2 ? '-fail' : ''}`,
              file,
              progress: 0,
            })),
          ])
          event.target.value = ''
        }}
      />
      <Button
        variant="outline"
        size="sm"
        className="self-start"
        onClick={() => input.current?.click()}
      >
        <PaperclipIcon />
        Add files
      </Button>
    </div>
  )
}
