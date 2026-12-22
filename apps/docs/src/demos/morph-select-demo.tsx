import { useState } from 'react'
import { Label } from '@/components/ui/label'
import { MorphSelect } from '@/components/ui/morph-select'

const regions = [
  { value: 'us-east', label: 'US East (Virginia)' },
  { value: 'us-west', label: 'US West (Oregon)' },
  { value: 'eu-central', label: 'EU Central (Frankfurt)' },
  { value: 'eu-west', label: 'EU West (Dublin)' },
  { value: 'ap-south', label: 'Asia Pacific (Mumbai)', disabled: true },
  { value: 'sa-east', label: 'South America (São Paulo)' },
]

export default function MorphSelectDemo() {
  const [region, setRegion] = useState('eu-central')
  return (
    <div className="flex h-80 flex-col gap-2">
      <Label id="region-label" htmlFor="region">
        Region
      </Label>
      <MorphSelect
        id="region"
        aria-labelledby="region-label"
        name="region"
        options={regions}
        value={region}
        onValueChange={setRegion}
      />
    </div>
  )
}
