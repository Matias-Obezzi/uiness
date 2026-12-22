import { HorizontalScroll, HorizontalScrollPanel } from '@/components/ui/horizontal-scroll'

const panels = [
  { title: 'Plan', text: 'Write down what the page has to say, and for whom.' },
  { title: 'Design', text: 'Sketch the sections in the order a reader meets them.' },
  { title: 'Build', text: 'Compose the blocks, wire the data, ship a preview.' },
  { title: 'Launch', text: 'Share the link and watch the numbers come in.' },
  { title: 'Learn', text: 'Read what people did, then start the next round.' },
]

export default function HorizontalScrollDemo() {
  return (
    <div className="w-full min-w-0">
      <p className="py-10 text-center text-muted-foreground text-sm">Scroll down the page.</p>
      <HorizontalScroll labels={{ region: 'How it works' }} trackClassName="gap-6 px-2">
        {panels.map((panel, i) => (
          <HorizontalScrollPanel
            key={panel.title}
            className="flex h-80 w-[min(80vw,20rem)] flex-col justify-between rounded-2xl border bg-card p-6 shadow-sm"
          >
            <span className="font-mono text-muted-foreground text-sm">0{i + 1}</span>
            <div>
              <h3 className="font-semibold text-2xl tracking-tight">{panel.title}</h3>
              <p className="mt-1 text-muted-foreground">{panel.text}</p>
            </div>
          </HorizontalScrollPanel>
        ))}
      </HorizontalScroll>
      <p className="py-10 text-center text-muted-foreground text-sm">Back to scrolling down.</p>
    </div>
  )
}
