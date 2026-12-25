import { Foldout } from '@/components/ui/foldout'

export default function FoldoutImageDemo() {
  return (
    <Foldout
      src="/img/gallery-3.png"
      alt="Gallery photo three, split into three folded panels"
      className="max-w-3xl"
    />
  )
}
