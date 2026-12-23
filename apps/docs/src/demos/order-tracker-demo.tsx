import { useState } from 'react'
import { Button } from '@/components/ui/button'
import {
  type OrderEvent,
  OrderTracker,
  type OrderTrackerProps,
} from '@/components/ui/order-tracker'

const day = (d: number, h: number) => new Date(2026, 11, d, h)

const events: OrderEvent[] = [
  { time: day(18, 10), stage: 'ordered', description: 'Order placed', location: 'Online' },
  { time: day(19, 14), stage: 'packed', description: 'Packed and labeled', location: 'Reno, NV' },
  { time: day(20, 7), stage: 'shipped', description: 'Left the warehouse', location: 'Reno, NV' },
  { time: day(21, 18), description: 'Arrived at the sorting center', location: 'Denver, CO' },
  {
    time: day(22, 6),
    description: 'Held by a snowstorm on I-80',
    location: 'Denver, CO',
    exception: 'delayed',
  },
  { time: day(23, 8), stage: 'outForDelivery', description: 'On the van', location: 'Chicago, IL' },
]

/** Each press of "Next update" plays the next of these. */
const updates: (Pick<OrderTrackerProps, 'stage' | 'exception' | 'estimate' | 'route'> & {
  /** How many of the events have happened by then. */
  seen: number
})[] = [
  {
    seen: 4,
    stage: 'shipped',
    estimate: { from: day(23, 0), to: day(24, 0) },
    route: { origin: [-119.81, 39.53], current: [-104.99, 39.74], destination: [-87.63, 41.88] },
  },
  {
    seen: 5,
    stage: 'shipped',
    exception: {
      type: 'delayed',
      reason: 'A snowstorm closed the highway. It moves again tonight.',
    },
    estimate: { from: day(26, 0), to: day(27, 0) },
    route: { origin: [-119.81, 39.53], current: [-104.99, 39.74], destination: [-87.63, 41.88] },
  },
  {
    seen: 6,
    stage: 'outForDelivery',
    estimate: { from: day(26, 14), to: day(26, 18) },
    route: { origin: [-119.81, 39.53], current: [-87.7, 41.9], destination: [-87.63, 41.88] },
  },
  {
    seen: 6,
    stage: 'outForDelivery',
    exception: {
      type: 'failedAttempt',
      reason: 'No one was home to sign. We will try again tomorrow.',
    },
    estimate: { from: day(27, 9), to: day(27, 13) },
    route: { origin: [-119.81, 39.53], current: [-87.7, 41.9], destination: [-87.63, 41.88] },
  },
  { seen: 6, stage: 'delivered' },
]

export default function OrderTrackerDemo() {
  const [step, setStep] = useState(0)
  const { seen, ...update } = updates[step] ?? { seen: 0, stage: 'ordered' }
  return (
    <div className="flex w-full max-w-3xl flex-col gap-4">
      <OrderTracker
        {...update}
        events={
          update.stage === 'delivered'
            ? [
                ...events,
                {
                  time: day(27, 11),
                  stage: 'delivered',
                  description: 'Left at the front door',
                  location: 'Chicago, IL',
                },
              ]
            : events.slice(0, seen)
        }
        carrier="Northwind Freight"
        trackingNumber="NW4829 1173 0056"
      />
      <Button
        variant="outline"
        className="self-start"
        onClick={() => setStep((s) => (s + 1) % updates.length)}
      >
        Next update
      </Button>
    </div>
  )
}
