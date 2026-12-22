import { CandlestickChart } from '@/components/ui/candlestick-chart'

// Thirty made up trading days, the same on every render.
const data = Array.from({ length: 30 }, (_, i) => {
  const open = 100 + Math.sin(i / 4) * 12 + i * 0.6
  const close = open + Math.sin(i * 1.9) * 4
  return {
    date: new Date(2026, 8, i + 1),
    open: Number(open.toFixed(2)),
    close: Number(close.toFixed(2)),
    high: Number((Math.max(open, close) + 1 + Math.abs(Math.cos(i)) * 2).toFixed(2)),
    low: Number((Math.min(open, close) - 1 - Math.abs(Math.sin(i * 1.3)) * 2).toFixed(2)),
    volume: Math.round(40000 + Math.abs(Math.sin(i * 0.7)) * 60000),
  }
})

export default function CandlestickChartDemo() {
  return (
    <CandlestickChart
      className="w-full"
      data={data}
      x="date"
      yFormat={(v) => `$${v.toFixed(2)}`}
      locale="en-US"
    />
  )
}
