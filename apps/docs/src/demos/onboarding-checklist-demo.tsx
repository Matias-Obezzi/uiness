import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { OnboardingChecklist } from '@/components/ui/onboarding-checklist'

const tasks = [
  {
    id: 'profile',
    title: 'Fill in your profile',
    description: 'Add a photo and a name so your team knows who you are.',
    action: { label: 'Edit profile' },
  },
  {
    id: 'project',
    title: 'Create a project',
    description: 'Projects keep your work and your files together.',
    action: { label: 'New project' },
  },
  {
    id: 'invite',
    title: 'Invite a teammate',
    description: 'Work is better together.',
    action: { label: 'Invite' },
  },
  {
    id: 'docs',
    title: 'Read the guide',
    description: 'Five minutes to learn the basics.',
    action: { label: 'Open', href: '#guide' },
  },
]

export default function OnboardingChecklistDemo() {
  const [done, setDone] = useState<string[]>(['profile'])
  const [key, setKey] = useState(0)
  const [dismissed, setDismissed] = useState(false)

  const reset = () => {
    setDone(['profile'])
    setDismissed(false)
    setKey(key + 1)
  }

  return (
    <div className="flex w-full max-w-md flex-col items-center gap-4">
      <OnboardingChecklist
        key={key}
        className="w-full"
        // In an app the work marks a task done; here the action does it.
        tasks={tasks.map((task) => ({ ...task, done: done.includes(task.id) }))}
        onTaskAction={(id) => setDone((d) => [...d, id])}
        onDismiss={() => setDismissed(true)}
      />
      {(dismissed || done.length > 1) && (
        <Button variant="outline" size="sm" onClick={reset}>
          Start over
        </Button>
      )}
    </div>
  )
}
