import { useEffect, useState } from 'react'
import { Button } from '@/components/ui/button'
import { StreamingMarkdown } from '@/components/ui/streaming-markdown'

const reply = `## Fixing the Safari checkout

The payment sheet fails because **\`session\` is undefined** on the first tap. Two changes fix it:

1. Wait for the session before opening the sheet
2. Show a *retry* when it cannot be created
   - on a timeout
   - on a declined card

\`\`\`ts
const session = await createSession()
if (!session) return showRetry()
sheet.open(session)
\`\`\`

| Browser | Before | After |
| :-- | :-: | --: |
| Safari | Fails | Works |
| Chrome | Works | Works |

> Tested on iOS 18 and macOS 15.

More in the [Apple Pay guide](https://developer.apple.com/apple-pay/).`

export default function StreamingMarkdownDemo() {
  const [length, setLength] = useState(0)
  const streaming = length < reply.length

  // A few characters at a time, unevenly, the way tokens arrive.
  useEffect(() => {
    if (!streaming) return
    const timer = setTimeout(() => setLength(length + 2 + Math.floor(Math.random() * 6)), 35)
    return () => clearTimeout(timer)
  }, [length, streaming])

  return (
    <div className="flex w-full max-w-lg flex-col gap-3">
      <div className="min-h-[34rem] rounded-xl border bg-card p-4">
        <StreamingMarkdown streaming={streaming}>{reply.slice(0, length)}</StreamingMarkdown>
      </div>
      <Button variant="outline" size="sm" className="self-start" onClick={() => setLength(0)}>
        Stream again
      </Button>
    </div>
  )
}
