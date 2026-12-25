import { FitText } from '@/components/ui/fit-text'

export default function FitTextDemo() {
  return (
    <div className="w-full max-w-2xl">
      <FitText className="font-black uppercase tracking-tight">
        {'Read\nthe whole\nstory first'}
      </FitText>
    </div>
  )
}
