import { useState } from 'react'
import { NpsSurvey } from '@/components/ui/nps-survey'

export default function NpsSurveyDemo() {
  const [last, setLast] = useState<string | null>(null)
  return (
    <div className="flex w-full max-w-xl flex-col gap-3">
      <NpsSurvey
        onSubmit={({ score, comment }) => setLast(`${score}${comment ? `, "${comment}"` : ''}`)}
      />
      {last && <p className="text-muted-foreground text-sm">Sent: {last}</p>}
    </div>
  )
}
