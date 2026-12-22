import { Button } from '@/components/ui/button'
import { Kbd } from '@/components/ui/kbd'
import {
  type ShortcutSection,
  ShortcutsDialog,
  useShortcutsDialog,
} from '@/components/ui/shortcuts-dialog'

const sections: ShortcutSection[] = [
  {
    title: 'General',
    shortcuts: [
      { keys: 'mod+k', description: 'Open the command menu' },
      { keys: 'mod+,', description: 'Open settings' },
      { keys: '?', description: 'Show keyboard shortcuts' },
    ],
  },
  {
    title: 'Editing',
    shortcuts: [
      { keys: 'mod+z', description: 'Undo' },
      { keys: 'mod+shift+z', description: 'Redo' },
      { keys: 'mod+b', description: 'Bold' },
      { keys: 'mod+i', description: 'Italic' },
    ],
  },
  {
    title: 'Navigation',
    shortcuts: [
      { keys: 'up', description: 'Previous item' },
      { keys: 'down', description: 'Next item' },
      { keys: 'esc', description: 'Close a panel' },
    ],
  },
]

export default function ShortcutsDialogDemo() {
  const dialog = useShortcutsDialog()
  return (
    <div className="flex flex-col items-center gap-2">
      <Button variant="outline" onClick={() => dialog.onOpenChange(true)}>
        Keyboard shortcuts
      </Button>
      <p className="text-muted-foreground text-sm">
        Or press <Kbd>?</Kbd> anywhere on the page.
      </p>
      <ShortcutsDialog {...dialog} sections={sections} />
    </div>
  )
}
