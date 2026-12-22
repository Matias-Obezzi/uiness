import { useEffect, useState } from 'react'
import { GlowBorder } from '@/components/ui/glow-border'
import { PromptInput } from '@/components/ui/prompt-input'

export default function GlowBorderDemo() {
  const [working, setWorking] = useState(false)
  // A pretend agent that works for a few seconds after each message.
  useEffect(() => {
    if (!working) return
    const timer = setTimeout(() => setWorking(false), 5000)
    return () => clearTimeout(timer)
  }, [working])

  return (
    <div className="flex w-full max-w-lg flex-col gap-3">
      <p className="min-h-5 text-muted-foreground text-sm" aria-live="polite">
        {working ? 'The agent is working…' : 'Send a message to start the agent.'}
      </p>
      <GlowBorder active={working} className="grid w-full">
        <PromptInput
          streaming={working}
          onStop={() => setWorking(false)}
          onSubmit={() => setWorking(true)}
        />
      </GlowBorder>
    </div>
  )
}
