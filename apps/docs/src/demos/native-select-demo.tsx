import { Label } from '@/components/ui/label'
import { NativeSelect } from '@/components/ui/native-select'

export default function NativeSelectDemo() {
  return (
    <div className="grid w-full max-w-xs gap-2">
      <Label htmlFor="native-select-country">Country</Label>
      <NativeSelect id="native-select-country" defaultValue="ar" className="w-full">
        <optgroup label="South America">
          <option value="ar">Argentina</option>
          <option value="br">Brazil</option>
          <option value="uy">Uruguay</option>
        </optgroup>
        <optgroup label="Europe">
          <option value="es">Spain</option>
          <option value="it">Italy</option>
        </optgroup>
      </NativeSelect>
    </div>
  )
}
