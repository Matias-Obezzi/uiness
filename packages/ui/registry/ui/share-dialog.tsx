'use client'

import { GlobeIcon, LockIcon } from 'lucide-react'
import * as React from 'react'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { Button } from '@/components/ui/button'
import { CopyButton } from '@/components/ui/copy-button'
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectSeparator,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Textarea } from '@/components/ui/textarea'
import { useLabels } from '@/lib/labels'
import { cn } from '@/lib/utils'

export type ShareRole = 'viewer' | 'commenter' | 'editor'
export type ShareAccess = 'restricted' | 'link'

export interface ShareMember {
  /** Stable id, passed back by `onRoleChange` and `onRemove`. */
  id: string
  name: string
  email: string
  /** Picture URL. Initials stand in while it loads or when it fails. */
  src?: string
  /** The owner's row shows the word instead of a menu. */
  role: ShareRole | 'owner'
}

export interface ShareDialogLabels {
  /** Title when no `title` is passed. */
  title: string
  /** Placeholder and name of the email field. */
  emails: string
  /** Shown under the email field when an address does not look like one. */
  invalidEmail: string
  /** Name of the role menu next to the email field. */
  inviteRole: string
  invite: string
  /** Heading of the list of people. */
  people: string
  /** Name of the role menu of one person. */
  roleOf: (name: string) => string
  viewer: string
  commenter: string
  editor: string
  owner: string
  /** Last item of a person's role menu. */
  remove: string
  /** Heading of the link access section. */
  generalAccess: string
  restricted: string
  anyone: string
  restrictedHint: string
  anyoneHint: string
  /** Name of the menu that picks who can open the link. */
  access: string
  /** Name of the role menu for anyone with the link. */
  linkRole: string
  copyLink: string
  /** Tab with the people, when there is an embed tab. */
  share: string
  embed: string
  /** Name of the embed code field. */
  embedCode: string
  copyCode: string
  done: string
}

export const defaultShareDialogLabels: ShareDialogLabels = {
  title: 'Share',
  emails: 'Add people by email',
  invalidEmail: 'Enter valid email addresses, separated by commas.',
  inviteRole: 'Role for the people you invite',
  invite: 'Invite',
  people: 'People with access',
  roleOf: (name) => `Role of ${name}`,
  viewer: 'Viewer',
  commenter: 'Commenter',
  editor: 'Editor',
  owner: 'Owner',
  remove: 'Remove access',
  generalAccess: 'General access',
  restricted: 'Restricted',
  anyone: 'Anyone with the link',
  restrictedHint: 'Only people with access can open it.',
  anyoneHint: 'Anyone on the internet with the link can open it.',
  access: 'Who can open the link',
  linkRole: 'Role for anyone with the link',
  copyLink: 'Copy link',
  share: 'Share',
  embed: 'Embed',
  embedCode: 'Embed code',
  copyCode: 'Copy code',
  done: 'Done',
}

export interface ShareDialogProps extends React.ComponentProps<typeof Dialog> {
  /** The button that opens the dialog. Leave it out and control `open` yourself. */
  children?: React.ReactNode
  /** Default "Share". Name the thing: `Share "Q3 roadmap"`. */
  title?: React.ReactNode
  description?: React.ReactNode
  /** What "Copy link" copies. */
  link: string
  /** Everyone with access, owner included. */
  members: ShareMember[]
  /** Who can open the link besides the members. Default `restricted`. */
  access?: ShareAccess
  /** What anyone with the link can do when `access` is `link`. Default `viewer`. */
  linkRole?: ShareRole
  /** Called with the addresses typed, already checked, and the role picked for them. */
  onInvite?: (emails: string[], role: ShareRole) => void
  onRoleChange?: (id: string, role: ShareRole) => void
  /** Adds "Remove access" to each role menu. */
  onRemove?: (id: string) => void
  onAccessChange?: (access: ShareAccess, linkRole: ShareRole) => void
  /** Adds an Embed tab that shows this code with a copy button. */
  embedCode?: string
  /** Words to use instead of the English ones. A `LabelsProvider` sets them for the whole app. */
  labels?: Partial<ShareDialogLabels>
}

const ROLES: ShareRole[] = ['viewer', 'commenter', 'editor']
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

const initialsOf = (name: string) =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join('')

/**
 * A share dialog: invite people by email with a role, change or remove who has access, open
 * the link to anyone who has it, and copy the link. With `embedCode`, an Embed tab too. It
 * holds no data: everything comes in through props and every change goes out through a
 * callback, so you update the list when your server agrees.
 */
function ShareDialog({
  children,
  title,
  description,
  link,
  members,
  access = 'restricted',
  linkRole = 'viewer',
  onInvite,
  onRoleChange,
  onRemove,
  onAccessChange,
  embedCode,
  labels: labelsProp,
  ...props
}: ShareDialogProps) {
  const labels = useLabels('share-dialog', defaultShareDialogLabels, labelsProp)
  const [emails, setEmails] = React.useState('')
  const [role, setRole] = React.useState<ShareRole>('viewer')
  const [invalid, setInvalid] = React.useState(false)
  const errorId = React.useId()

  const invite = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const list = emails.split(/[\s,;]+/).filter(Boolean)
    if (list.length === 0 || !list.every((email) => EMAIL.test(email))) {
      setInvalid(true)
      return
    }
    onInvite?.([...new Set(list)], role)
    setEmails('')
    setInvalid(false)
  }

  const share = (
    <div className="grid grid-cols-1 gap-5">
      <form onSubmit={invite} className="grid grid-cols-1 gap-1.5">
        {/* The field keeps room to type: on a narrow screen the role and the button wrap below it. */}
        <div className="flex flex-wrap gap-2">
          <Input
            type="text"
            inputMode="email"
            autoComplete="email"
            value={emails}
            onChange={(e) => {
              setEmails(e.target.value)
              setInvalid(false)
            }}
            placeholder={labels.emails}
            aria-label={labels.emails}
            aria-invalid={invalid || undefined}
            aria-describedby={invalid ? errorId : undefined}
            className="min-w-48 flex-1"
          />
          <Select value={role} onValueChange={(value) => setRole(value as ShareRole)}>
            <SelectTrigger aria-label={labels.inviteRole}>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {ROLES.map((r) => (
                <SelectItem key={r} value={r}>
                  {labels[r]}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Button type="submit" disabled={!emails.trim()}>
            {labels.invite}
          </Button>
        </div>
        {invalid && (
          <p id={errorId} role="alert" className="text-destructive text-sm">
            {labels.invalidEmail}
          </p>
        )}
      </form>

      <section className="grid grid-cols-1 gap-2">
        <h3 className="font-medium text-sm">{labels.people}</h3>
        <ul className="-mx-2 max-h-60 overflow-y-auto">
          {members.map((member) => (
            <li
              key={member.id}
              data-slot="share-dialog-member"
              className="flex items-center gap-3 rounded-md px-2 py-1.5"
            >
              <Avatar className="size-8 text-xs">
                {member.src && <AvatarImage src={member.src} alt="" />}
                <AvatarFallback className="text-[length:inherit]">
                  {initialsOf(member.name)}
                </AvatarFallback>
              </Avatar>
              <div className="min-w-0 flex-1">
                <div className="truncate font-medium text-sm">{member.name}</div>
                <div className="truncate text-muted-foreground text-xs">{member.email}</div>
              </div>
              {member.role === 'owner' ? (
                <span className="px-3 text-muted-foreground text-sm">{labels.owner}</span>
              ) : (
                <Select
                  value={member.role}
                  onValueChange={(value) =>
                    value === 'remove'
                      ? onRemove?.(member.id)
                      : onRoleChange?.(member.id, value as ShareRole)
                  }
                >
                  <SelectTrigger
                    size="sm"
                    aria-label={labels.roleOf(member.name)}
                    className="border-transparent shadow-none hover:bg-accent dark:bg-transparent"
                  >
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent align="end">
                    {ROLES.map((r) => (
                      <SelectItem key={r} value={r}>
                        {labels[r]}
                      </SelectItem>
                    ))}
                    {onRemove && (
                      <>
                        <SelectSeparator />
                        <SelectItem
                          value="remove"
                          className="text-destructive focus:text-destructive"
                        >
                          {labels.remove}
                        </SelectItem>
                      </>
                    )}
                  </SelectContent>
                </Select>
              )}
            </li>
          ))}
        </ul>
      </section>

      <section className="grid grid-cols-1 gap-2">
        <h3 className="font-medium text-sm">{labels.generalAccess}</h3>
        <div className="flex items-center gap-3">
          <span
            className={cn(
              'grid size-8 shrink-0 place-items-center rounded-full',
              access === 'link'
                ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-400'
                : 'bg-muted text-muted-foreground',
            )}
          >
            {access === 'link' ? (
              <GlobeIcon aria-hidden="true" className="size-4" />
            ) : (
              <LockIcon aria-hidden="true" className="size-4" />
            )}
          </span>
          <div className="min-w-0 flex-1">
            <Select
              value={access}
              onValueChange={(value) => onAccessChange?.(value as ShareAccess, linkRole)}
            >
              <SelectTrigger
                size="sm"
                aria-label={labels.access}
                className="-ms-3 border-transparent font-medium shadow-none hover:bg-accent dark:bg-transparent"
              >
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="restricted">{labels.restricted}</SelectItem>
                <SelectItem value="link">{labels.anyone}</SelectItem>
              </SelectContent>
            </Select>
            <p className="text-muted-foreground text-xs">
              {access === 'link' ? labels.anyoneHint : labels.restrictedHint}
            </p>
          </div>
          {access === 'link' && (
            <Select
              value={linkRole}
              onValueChange={(value) => onAccessChange?.('link', value as ShareRole)}
            >
              <SelectTrigger
                size="sm"
                aria-label={labels.linkRole}
                className="border-transparent shadow-none hover:bg-accent dark:bg-transparent"
              >
                <SelectValue />
              </SelectTrigger>
              <SelectContent align="end">
                {ROLES.map((r) => (
                  <SelectItem key={r} value={r}>
                    {labels[r]}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          )}
        </div>
      </section>
    </div>
  )

  return (
    <Dialog {...props}>
      {children && <DialogTrigger asChild>{children}</DialogTrigger>}
      <DialogContent
        data-slot="share-dialog"
        // Without a description there is nothing to point at, and Radix would warn.
        {...(description ? {} : { 'aria-describedby': undefined })}
        className="sm:max-w-lg"
      >
        <DialogHeader>
          <DialogTitle>{title ?? labels.title}</DialogTitle>
          {description && <DialogDescription>{description}</DialogDescription>}
        </DialogHeader>
        {embedCode === undefined ? (
          share
        ) : (
          <Tabs defaultValue="share">
            <TabsList className="mb-3">
              <TabsTrigger value="share">{labels.share}</TabsTrigger>
              <TabsTrigger value="embed">{labels.embed}</TabsTrigger>
            </TabsList>
            <TabsContent value="share">{share}</TabsContent>
            <TabsContent value="embed" className="grid gap-2">
              <Textarea
                readOnly
                value={embedCode}
                aria-label={labels.embedCode}
                onFocus={(e) => e.currentTarget.select()}
                className="min-h-28 resize-none font-mono text-xs"
              />
              <CopyButton value={embedCode} variant="outline" className="justify-self-start">
                {labels.copyCode}
              </CopyButton>
            </TabsContent>
          </Tabs>
        )}
        <DialogFooter className="sm:justify-between">
          <CopyButton value={link} variant="outline">
            {labels.copyLink}
          </CopyButton>
          <DialogClose asChild>
            <Button>{labels.done}</Button>
          </DialogClose>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

export { ShareDialog }
