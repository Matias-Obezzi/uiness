import { Timer } from '@/components/ui/timer'

export default function TimerDemo() {
  return <Timer defaultDuration={25 * 60} onComplete={() => navigator.vibrate?.(200)} />
}
