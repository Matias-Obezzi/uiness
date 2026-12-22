import { WorldClock } from '@/components/ui/world-clock'

export default function WorldClockDemo() {
  return (
    <WorldClock
      zones={[
        { city: 'San Francisco', timeZone: 'America/Los_Angeles' },
        { city: 'New York', timeZone: 'America/New_York' },
        { city: 'Lisbon', timeZone: 'Europe/Lisbon' },
        { city: 'Bangalore', timeZone: 'Asia/Kolkata', workStart: 10, workEnd: 19 },
        { city: 'Tokyo', timeZone: 'Asia/Tokyo' },
      ]}
    />
  )
}
