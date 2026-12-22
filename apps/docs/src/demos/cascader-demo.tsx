import { useState } from 'react'
import { Cascader, type CascaderOption } from '@/components/ui/cascader'
import { Label } from '@/components/ui/label'

const places: CascaderOption[] = [
  {
    value: 'es',
    label: 'Spain',
    children: [
      {
        value: 'ct',
        label: 'Catalonia',
        children: [
          { value: 'bcn', label: 'Barcelona' },
          { value: 'gir', label: 'Girona' },
          { value: 'tar', label: 'Tarragona' },
        ],
      },
      {
        value: 'an',
        label: 'Andalusia',
        children: [
          { value: 'sev', label: 'Seville' },
          { value: 'mal', label: 'Málaga' },
          { value: 'gra', label: 'Granada' },
        ],
      },
    ],
  },
  {
    value: 'ar',
    label: 'Argentina',
    children: [
      {
        value: 'ba',
        label: 'Buenos Aires',
        children: [
          { value: 'lp', label: 'La Plata' },
          { value: 'mdp', label: 'Mar del Plata' },
        ],
      },
      {
        value: 'cb',
        label: 'Córdoba',
        children: [
          { value: 'cba', label: 'Córdoba' },
          { value: 'vcp', label: 'Villa Carlos Paz' },
        ],
      },
    ],
  },
  {
    value: 'jp',
    label: 'Japan',
    children: [
      {
        value: 'kt',
        label: 'Kantō',
        children: [
          { value: 'tyo', label: 'Tokyo' },
          { value: 'yok', label: 'Yokohama' },
        ],
      },
      {
        value: 'ks',
        label: 'Kansai',
        children: [
          { value: 'osa', label: 'Osaka' },
          { value: 'kyo', label: 'Kyoto' },
        ],
      },
    ],
  },
  { value: 'aq', label: 'Antarctica', disabled: true },
]

export default function CascaderDemo() {
  const [value, setValue] = useState(['es', 'ct', 'bcn'])
  return (
    <div className="flex flex-col gap-2">
      <Label htmlFor="cascader-city">City</Label>
      <Cascader
        id="cascader-city"
        options={places}
        value={value}
        onValueChange={setValue}
        labels={{ placeholder: 'Pick a city' }}
      />
      <p className="text-muted-foreground text-xs">
        Value: <code>{JSON.stringify(value)}</code>
      </p>
    </div>
  )
}
