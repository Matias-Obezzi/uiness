import { useState } from 'react'
import { CodeEditor } from '@/components/ui/code-editor'
import { NativeSelect } from '@/components/ui/native-select'

const samples: Record<'tsx' | 'css' | 'html' | 'json', string> = {
  tsx: `import { useState } from 'react'

// Select some lines and press Tab, or Cmd/Ctrl + / to comment them.
export function Counter({ start = 0 }: { start?: number }) {
  const [count, setCount] = useState(start)
  return (
    <button type="button" onClick={() => setCount(count + 1)}>
      Clicked {count} times
    </button>
  )
}
`,
  css: `/* Cards lift on hover. */
.card {
  border-radius: 12px;
  padding: 1.5rem;
  transition: transform 200ms ease;
}

.card:hover {
  transform: translateY(-2px);
}
`,
  html: `<!-- A small form -->
<form action="/subscribe" method="post">
  <label for="email">Email</label>
  <input id="email" type="email" required>
  <button>Subscribe</button>
</form>
`,
  json: `{
  "name": "my-app",
  "private": true,
  "version": "1.0.0",
  "scripts": { "dev": "vite" }
}
`,
}

export default function CodeEditorDemo() {
  const [language, setLanguage] = useState<keyof typeof samples>('tsx')
  const [code, setCode] = useState(samples)
  return (
    <div className="flex w-full max-w-xl flex-col gap-3">
      <NativeSelect
        aria-label="Language"
        size="sm"
        value={language}
        onChange={(e) => setLanguage(e.target.value as keyof typeof samples)}
      >
        <option value="tsx">TSX</option>
        <option value="css">CSS</option>
        <option value="html">HTML</option>
        <option value="json">JSON</option>
      </NativeSelect>
      <CodeEditor
        aria-label="Example code"
        language={language}
        value={code[language]}
        onChange={(value) => setCode((c) => ({ ...c, [language]: value }))}
        className="max-h-80"
      />
    </div>
  )
}
