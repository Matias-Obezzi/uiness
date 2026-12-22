import { useState } from 'react'
import { PullToRefresh } from '@/components/ui/pull-to-refresh'

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms))

export default function PullToRefreshDemo() {
  const [messages, setMessages] = useState(() =>
    Array.from({ length: 12 }, (_, i) => `Message ${12 - i}`),
  )
  return (
    <PullToRefresh
      className="h-96 w-full max-w-sm rounded-xl border bg-background"
      onRefresh={async () => {
        await wait(1200)
        setMessages((list) => [`Message ${list.length + 1}`, ...list])
      }}
    >
      <ul className="divide-y">
        {messages.map((message) => (
          <li key={message} className="px-4 py-3 text-sm">
            {message}
          </li>
        ))}
      </ul>
    </PullToRefresh>
  )
}
