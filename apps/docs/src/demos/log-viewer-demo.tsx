import * as React from 'react'
import { Button } from '@/components/ui/button'
import { type LogLevel, type LogLine, LogViewer } from '@/components/ui/log-viewer'

const messages: [LogLevel, string][] = [
  ['info', 'GET /api/projects 200 in 42ms'],
  ['debug', 'cache hit for key project:list'],
  ['info', 'POST /api/sessions 201 in 87ms'],
  ['warn', 'slow query on orders (812ms): SELECT * FROM orders WHERE status = $1'],
  ['debug', 'websocket ping from client 7f3a'],
  ['info', 'worker 2 picked up job resize-image#4821'],
  ['error', 'Error: connect ECONNREFUSED 10.0.0.12:5432 at TCPConnectWrap.afterConnect'],
  ['info', 'GET /healthz 200 in 1ms'],
]

let next = 0
function makeLine(time: number): LogLine {
  const [level, message] = messages[next % messages.length] as [LogLevel, string]
  return { id: next++, level, message, time }
}

const start = Date.now() - 10_000 * 250
const seed = Array.from({ length: 10_000 }, (_, i) => makeLine(start + i * 250))

export default function LogViewerDemo() {
  const [lines, setLines] = React.useState(seed)
  const [streaming, setStreaming] = React.useState(true)

  React.useEffect(() => {
    if (!streaming) return
    const id = setInterval(() => setLines((l) => [...l, makeLine(Date.now())]), 400)
    return () => clearInterval(id)
  }, [streaming])

  return (
    <div className="flex w-full max-w-3xl flex-col gap-2">
      <LogViewer lines={lines} className="h-96" />
      <div className="flex items-center gap-3">
        <Button size="sm" variant="outline" onClick={() => setStreaming((s) => !s)}>
          {streaming ? 'Stop stream' : 'Start stream'}
        </Button>
        <p className="text-muted-foreground text-sm">
          {lines.length.toLocaleString('en-US')} lines. Scroll up to pause following.
        </p>
      </div>
    </div>
  )
}
