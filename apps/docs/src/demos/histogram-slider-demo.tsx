import { HistogramSlider } from '@/components/ui/histogram-slider'
import { Label } from '@/components/ui/label'

// Made up prices of 400 products, bunched around $60 and $180, the same on every render.
const prices = Array.from({ length: 400 }, (_, i) => {
  const t = Math.sin(i * 12.9898) * 43758.5453
  const r = t - Math.floor(t)
  const center = i % 3 === 0 ? 180 : 60
  return Math.round(Math.min(300, Math.max(0, center + (r - 0.5) * (i % 5 === 0 ? 260 : 90))))
})

const usd = { style: 'currency', currency: 'USD', maximumFractionDigits: 0 } as const

export default function HistogramSliderDemo() {
  return (
    <div className="grid w-full max-w-sm gap-3">
      <Label id="price-filter">Price</Label>
      <HistogramSlider
        aria-labelledby="price-filter"
        data={prices}
        min={0}
        max={300}
        step={5}
        defaultValue={[40, 220]}
        formatOptions={usd}
        locale="en-US"
        showCount
      />
    </div>
  )
}
