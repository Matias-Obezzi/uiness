import { Poll } from '@/components/ui/poll'

const inTwoHours = Date.now() + 2 * 3_600_000

export default function PollDemo() {
  return (
    <div className="grid w-full max-w-3xl gap-4 sm:grid-cols-2">
      <Poll
        question="Which should we build next?"
        endsAt={inTwoHours}
        options={[
          { id: 'dark', label: 'Dark mode for the editor', votes: 182 },
          { id: 'offline', label: 'Offline sync', votes: 141 },
          { id: 'api', label: 'Public API', votes: 96 },
        ]}
      />
      <Poll
        question="Which days work for the team offsite?"
        multiple
        options={[
          { id: 'thu', label: 'Thursday', votes: 6 },
          { id: 'fri', label: 'Friday', votes: 9 },
          { id: 'sat', label: 'Saturday', votes: 2 },
        ]}
      />
      <Poll
        question="Tabs or spaces?"
        closed
        defaultValue={['spaces']}
        options={[
          { id: 'tabs', label: 'Tabs', votes: 412 },
          { id: 'spaces', label: 'Spaces', votes: 538 },
        ]}
        className="sm:col-span-2"
      />
    </div>
  )
}
