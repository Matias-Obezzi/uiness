import { Foldout } from '@/components/ui/foldout'

const panels = [
  { kicker: 'Issue 12', title: 'The coast road', body: 'Three days, one map, no plan.' },
  { kicker: 'Day one', title: 'Fog till noon', body: 'Coffee in a harbor that wakes up slowly.' },
  { kicker: 'Day two', title: 'Cliffs and wind', body: 'A path that is mostly sky.' },
  { kicker: 'Day three', title: 'Home by dark', body: 'Salt in everything we packed.' },
]

export default function FoldoutDemo() {
  return (
    <Foldout className="max-w-3xl [--foldout-height:14rem]">
      {panels.map((p) => (
        <div key={p.title} className="flex size-full flex-col justify-end gap-1 border p-5">
          <p className="text-muted-foreground text-xs uppercase tracking-widest">{p.kicker}</p>
          <p className="font-semibold text-xl">{p.title}</p>
          <p className="text-muted-foreground text-sm">{p.body}</p>
        </div>
      ))}
    </Foldout>
  )
}
