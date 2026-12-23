import { useState } from 'react'
import { WordCloud, type WordCloudWord } from '@/components/ui/word-cloud'

const words: WordCloudWord[] = [
  { text: 'React', value: 96 },
  { text: 'TypeScript', value: 82 },
  { text: 'Tailwind', value: 70 },
  { text: 'Accessibility', value: 64 },
  { text: 'SVG', value: 52 },
  { text: 'Canvas', value: 45 },
  { text: 'Motion', value: 41 },
  { text: 'Radix', value: 38 },
  { text: 'Vite', value: 34 },
  { text: 'Testing', value: 31 },
  { text: 'Keyboard', value: 28 },
  { text: 'Themes', value: 26 },
  { text: 'Charts', value: 24 },
  { text: 'Forms', value: 22 },
  { text: 'Layout', value: 20 },
  { text: 'Tokens', value: 18 },
  { text: 'Icons', value: 17 },
  { text: 'Focus', value: 15 },
  { text: 'Grid', value: 14 },
  { text: 'Labels', value: 13 },
  { text: 'Dark mode', value: 12 },
  { text: 'Hooks', value: 11 },
  { text: 'Popover', value: 10 },
  { text: 'Tooltip', value: 9 },
  { text: 'WAAPI', value: 8 },
  { text: 'Contrast', value: 8 },
  { text: 'Locale', value: 7 },
  { text: 'Pointer', value: 6 },
  { text: 'Spiral', value: 5 },
  { text: 'Seed', value: 4 },
]

export default function WordCloudDemo() {
  const [picked, setPicked] = useState<WordCloudWord | null>(null)
  return (
    <div className="flex w-full flex-col gap-2">
      <WordCloud
        words={words}
        rotations={[0, 90]}
        onSelect={setPicked}
        locale="en-US"
        aria-label="Topics mentioned in feedback"
      />
      <p className="text-muted-foreground text-sm" aria-live="polite">
        {picked ? `${picked.text}: mentioned ${picked.value} times` : 'Click a word to pick it.'}
      </p>
    </div>
  )
}
