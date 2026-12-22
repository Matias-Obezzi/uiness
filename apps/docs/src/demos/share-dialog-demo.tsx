import { Share2Icon } from 'lucide-react'
import * as React from 'react'
import { Button } from '@/components/ui/button'
import {
  type ShareAccess,
  ShareDialog,
  type ShareMember,
  type ShareRole,
} from '@/components/ui/share-dialog'

const link = 'https://example.com/d/q3-roadmap'

export default function ShareDialogDemo() {
  const [members, setMembers] = React.useState<ShareMember[]>([
    {
      id: 'ana',
      name: 'Ana Lima',
      email: 'ana@example.com',
      role: 'owner',
      src: '/img/gallery-1.png',
    },
    { id: 'ben', name: 'Ben Cho', email: 'ben@example.com', role: 'editor' },
    {
      id: 'cleo',
      name: 'Cleo Park',
      email: 'cleo@example.com',
      role: 'commenter',
      src: '/img/gallery-2.png',
    },
  ])
  const [access, setAccess] = React.useState<ShareAccess>('restricted')
  const [linkRole, setLinkRole] = React.useState<ShareRole>('viewer')

  return (
    <ShareDialog
      title='Share "Q3 roadmap"'
      link={link}
      members={members}
      access={access}
      linkRole={linkRole}
      embedCode={`<iframe src="${link}/embed" width="800" height="450" allowfullscreen></iframe>`}
      onInvite={(emails, role) =>
        setMembers((list) => [
          ...list,
          ...emails
            .filter((email) => !list.some((m) => m.email === email))
            .map((email) => ({ id: email, name: email.split('@')[0] ?? email, email, role })),
        ])
      }
      onRoleChange={(id, role) =>
        setMembers((list) => list.map((m) => (m.id === id ? { ...m, role } : m)))
      }
      onRemove={(id) => setMembers((list) => list.filter((m) => m.id !== id))}
      onAccessChange={(next, role) => {
        setAccess(next)
        setLinkRole(role)
      }}
    >
      <Button variant="outline">
        <Share2Icon />
        Share
      </Button>
    </ShareDialog>
  )
}
