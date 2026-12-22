import { HeatmapChart } from '@/components/ui/heatmap-chart'

const hours = ['8am', '10am', '12pm', '2pm', '4pm', '6pm', '8pm']
const columns = hours.map((key) => ({ key }))

// Made up visits per weekday and hour, the same on every render.
const data = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((day, d) => ({
  day,
  ...Object.fromEntries(
    hours.map((hour, h) => [
      hour,
      Math.round(
        20 +
          60 * Math.sin(((h + 1) / hours.length) * Math.PI) * (d < 5 ? 1 : 0.45) +
          ((d * 7 + h * 3) % 11),
      ),
    ]),
  ),
}))

export default function HeatmapChartDemo() {
  return (
    <HeatmapChart
      className="w-full"
      data={data}
      x="day"
      columns={columns}
      showValues
      locale="en-US"
    />
  )
}
