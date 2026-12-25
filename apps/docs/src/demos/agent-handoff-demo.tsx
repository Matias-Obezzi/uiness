import { useState } from 'react'
import { AgentHandoff, type AgentHandoffState } from '@/components/ui/agent-handoff'
import { Button } from '@/components/ui/button'

const planner = { name: 'Research Agent', role: 'Planner' }
const coder = { name: 'Coder', role: 'Implementer', avatar: '/img/gallery-2.png' }

export default function AgentHandoffDemo() {
  const [state, setState] = useState<AgentHandoffState>('pending')

  return (
    <div className="flex w-full max-w-lg flex-col gap-4">
      <AgentHandoff
        from={planner}
        to={coder}
        state={state}
        reason="The plan is settled and needs building."
        summary="Compared three rate limiting designs and picked a token bucket per API key, stored in Redis."
        files={['plan.md', 'src/middleware/limits.ts', 'benchmarks.csv']}
        questions={['Should admins skip the limit?', 'What status code on reject: 429 or 503?']}
        onAccept={() => setState('accepted')}
        onDecline={() => setState('declined')}
      />
      {state !== 'pending' && (
        <Button
          variant="outline"
          size="sm"
          className="self-start"
          onClick={() => setState('pending')}
        >
          Reset
        </Button>
      )}
      <AgentHandoff
        variant="inline"
        from={coder}
        to={{ name: 'Reviewer', role: 'Code review' }}
        reason="Ready for review"
        state="accepted"
      />
    </div>
  )
}
