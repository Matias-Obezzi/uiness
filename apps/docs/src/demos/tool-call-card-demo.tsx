import { FileSearchIcon, GlobeIcon, TerminalIcon } from 'lucide-react'
import { useEffect, useState } from 'react'
import { ToolCallCard } from '@/components/ui/tool-call-card'

const files = Array.from({ length: 24 }, (_, i) => ({
  path: `src/routes/api/v1/handler-${i + 1}.ts`,
  matches: ((i * 7) % 5) + 1,
}))

export default function ToolCallCardDemo() {
  const [done, setDone] = useState(false)

  useEffect(() => {
    if (done) return
    const timer = setTimeout(() => setDone(true), 2500)
    return () => clearTimeout(timer)
  }, [done])

  return (
    <div className="flex w-full max-w-md flex-col gap-2">
      <ToolCallCard
        name="search_files"
        icon={<FileSearchIcon />}
        status="done"
        duration={840}
        args={{ query: 'rateLimit', include: 'src/**/*.ts' }}
        result={files}
        defaultOpen
      />
      <ToolCallCard
        name="run_command"
        icon={<TerminalIcon />}
        status={done ? 'done' : 'running'}
        duration={done ? 2500 : undefined}
        args={{ command: 'pnpm test --filter api' }}
        summary="pnpm test --filter api"
        result={done ? 'Test Files  12 passed (12)\n     Tests  86 passed (86)' : undefined}
      />
      <ToolCallCard
        name="fetch_url"
        icon={<GlobeIcon />}
        status="error"
        duration={10000}
        args={{ url: 'https://api.example.com/limits' }}
        error="Request timed out after 10s."
      />
    </div>
  )
}
