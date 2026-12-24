import { SvgDraw } from '@/components/ui/svg-draw'

export default function SvgDrawScrollDemo() {
  return (
    <SvgDraw trigger="scroll" stagger={0.3} className="w-full max-w-md p-6 text-primary">
      <svg
        role="img"
        aria-label="A route from home to the flag"
        viewBox="0 0 300 120"
        className="w-full"
        fill="none"
        stroke="currentColor"
        strokeWidth={3}
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <circle cx="24" cy="96" r="10" fill="currentColor" fillOpacity={0.2} />
        <path d="M34 96C90 96 70 30 130 30S170 100 220 90S260 40 270 30" />
        <path d="M270 30V8L290 14L270 20" />
      </svg>
    </SvgDraw>
  )
}
