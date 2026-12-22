import { TextPath } from '@/components/ui/text-path'

export default function TextPathDemo() {
  return (
    <div className="flex w-full flex-col items-center gap-6 p-6 sm:flex-row sm:justify-center">
      <TextPath
        mode="loop"
        duration={14}
        className="w-48 text-primary text-[15px] font-semibold uppercase tracking-[0.3em]"
      >
        Made with care • Shipped with love •
      </TextPath>
      <TextPath path="wave" mode="loop" duration={8} className="w-72 text-3xl font-medium">
        Ride the wave
      </TextPath>
      <TextPath path="arc" className="w-64 text-4xl font-bold">
        Over the hill
      </TextPath>
    </div>
  )
}
