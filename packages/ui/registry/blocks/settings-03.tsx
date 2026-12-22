'use client'

import {
  BellOffIcon,
  CheckIcon,
  LockIcon,
  type LucideIcon,
  MailIcon,
  MessageSquareIcon,
  SmartphoneIcon,
} from 'lucide-react'
import * as React from 'react'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import { Label } from '@/components/ui/label'
import { Switch } from '@/components/ui/switch'
import { cn } from '@/lib/utils'

export interface NotificationChannel {
  id: string
  label: string
  icon?: LucideIcon
}

export interface NotificationEvent {
  id: string
  label: string
  description?: string
  /** A heading the event is listed under, such as "Activity". */
  group?: string
  /** Channels that stay on and cannot be turned off, such as security email. */
  required?: string[]
}

/** Which channels each event goes to, and the switches above them. */
export interface NotificationPrefs {
  /** Event id → the channel ids it is sent to. */
  matrix: Record<string, string[]>
  /** Channel ids switched off as a whole; their checkboxes keep their values for later. */
  off: string[]
  muted: boolean
}

export interface Settings03Labels {
  description: string
  muteAll: string
  muteAllDescription: string
  muted: string
  event: string
  channelOn: (channel: string) => string
  cell: (event: string, channel: string) => string
  required: string
  unsaved: string
  reset: string
  save: string
  saved: string
}

export interface Settings03Props extends Omit<React.ComponentProps<'section'>, 'title'> {
  title?: React.ReactNode
  channels?: NotificationChannel[]
  events?: NotificationEvent[]
  /** The saved preferences, where the page starts and what Reset goes back to. */
  value?: NotificationPrefs
  /** Called with the new preferences. Return a promise to keep the button busy until it settles. */
  onSave?: (prefs: NotificationPrefs) => unknown
  labels?: Partial<Settings03Labels>
}

const defaultLabels: Settings03Labels = {
  description: 'Pick where each kind of update reaches you.',
  muteAll: 'Mute all',
  muteAllDescription: 'Pause everything except what is required, without losing your choices.',
  muted: 'Notifications are paused. Required alerts still come through.',
  event: 'Event',
  channelOn: (channel) => `Send by ${channel}`,
  cell: (event, channel) => `${event} by ${channel}`,
  required: 'Required: always on.',
  unsaved: 'You have unsaved changes',
  reset: 'Reset',
  save: 'Save',
  saved: 'Notifications saved',
}

const defaultChannels: NotificationChannel[] = [
  { id: 'email', label: 'Email', icon: MailIcon },
  { id: 'push', label: 'Push', icon: SmartphoneIcon },
  { id: 'sms', label: 'SMS', icon: MessageSquareIcon },
]

const defaultEvents: NotificationEvent[] = [
  { id: 'mentions', group: 'Activity', label: 'Mentions', description: 'Someone mentions you.' },
  { id: 'comments', group: 'Activity', label: 'Comments', description: 'Replies on your tasks.' },
  {
    id: 'assigned',
    group: 'Activity',
    label: 'Assigned to you',
    description: 'A task lands on you.',
  },
  {
    id: 'security',
    group: 'Account',
    label: 'Security alerts',
    description: 'New sign-ins and password changes.',
    required: ['email'],
  },
  {
    id: 'billing',
    group: 'Account',
    label: 'Billing',
    description: 'Receipts and failed payments.',
  },
  {
    id: 'product',
    group: 'Product',
    label: 'Product updates',
    description: 'At most once a month.',
  },
]

const defaultValue: NotificationPrefs = {
  matrix: {
    mentions: ['email', 'push'],
    comments: ['push'],
    assigned: ['email', 'push'],
    security: ['email', 'sms'],
    billing: ['email'],
    product: [],
  },
  off: ['sms'],
  muted: false,
}

const key = (p: NotificationPrefs) =>
  JSON.stringify([
    Object.entries(p.matrix)
      .map(([event, list]) => [event, [...list].sort()])
      .sort(),
    [...p.off].sort(),
    p.muted,
  ])

/**
 * A notifications matrix: events down the side, channels across the top, a checkbox where they
 * meet. Each channel has its own switch, and Mute all pauses everything that is not required,
 * both keeping the checkboxes as they were. A bar slides up while there is something to save.
 */
function Settings03({
  title = 'Notifications',
  channels = defaultChannels,
  events = defaultEvents,
  value: saved = defaultValue,
  onSave,
  labels: labelsProp,
  className,
  ...props
}: Settings03Props) {
  const labels = { ...defaultLabels, ...labelsProp }
  const id = React.useId()
  const [prefs, setPrefs] = React.useState(saved)
  const [baseline, setBaseline] = React.useState(saved)
  const [saving, setSaving] = React.useState(false)
  const [justSaved, setJustSaved] = React.useState(false)
  const dirty = key(prefs) !== key(baseline)

  const update = (fn: (p: NotificationPrefs) => NotificationPrefs) => {
    setJustSaved(false)
    setPrefs(fn)
  }
  const toggle = (list: string[], item: string, on: boolean) =>
    on ? [...new Set([...list, item])] : list.filter((x) => x !== item)

  const save = async () => {
    setSaving(true)
    try {
      await onSave?.(prefs)
      setBaseline(prefs)
      setJustSaved(true)
    } finally {
      setSaving(false)
    }
  }

  // Events in their groups, in the order the groups first appear.
  const groups = [...new Set(events.map((e) => e.group ?? ''))].map((group) => ({
    group,
    events: events.filter((e) => (e.group ?? '') === group),
  }))

  return (
    <section
      data-slot="block-settings-03"
      aria-labelledby={`${id}-title`}
      className={cn('@container w-full', className)}
      {...props}
    >
      <div className="mx-auto max-w-4xl px-4 pt-10 pb-6 @xl:px-6">
        <h2 id={`${id}-title`} className="text-heading">
          {title}
        </h2>
        <p className="mt-1 text-muted-foreground text-sm">{labels.description}</p>

        <div className="mt-6 flex items-start justify-between gap-6 rounded-xl border bg-card p-4">
          <div>
            <Label htmlFor={`${id}-mute`} className="flex items-center gap-2">
              <BellOffIcon className="size-4" aria-hidden />
              {labels.muteAll}
            </Label>
            <p id={`${id}-mute-d`} className="mt-1 text-muted-foreground text-sm">
              {labels.muteAllDescription}
            </p>
          </div>
          <Switch
            id={`${id}-mute`}
            checked={prefs.muted}
            onCheckedChange={(muted) => update((p) => ({ ...p, muted }))}
            aria-describedby={`${id}-mute-d`}
          />
        </div>
        {prefs.muted && (
          <p
            role="status"
            className="mt-3 rounded-lg bg-muted px-4 py-2 text-muted-foreground text-sm motion-safe:animate-in motion-safe:fade-in-0"
          >
            {labels.muted}
          </p>
        )}

        <div className="mt-6 overflow-hidden rounded-xl border bg-card">
          <table aria-labelledby={`${id}-title`} className="w-full table-fixed text-left">
            <colgroup>
              <col />
              {channels.map((c) => (
                <col key={c.id} className="w-16 @md:w-24" />
              ))}
            </colgroup>
            <thead>
              <tr className="border-b">
                <th
                  scope="col"
                  className="px-4 py-3 align-bottom font-medium text-muted-foreground text-xs"
                >
                  {labels.event}
                </th>
                {channels.map((c) => {
                  const Icon = c.icon
                  return (
                    <th key={c.id} scope="col" className="px-1 py-3 font-medium text-xs">
                      <span className="flex flex-col items-center gap-2">
                        <span className="flex items-center gap-1.5">
                          {Icon && <Icon className="size-3.5 text-muted-foreground" aria-hidden />}
                          {c.label}
                        </span>
                        <Switch
                          checked={!prefs.off.includes(c.id)}
                          disabled={prefs.muted}
                          aria-label={labels.channelOn(c.label)}
                          onCheckedChange={(next) =>
                            update((p) => ({ ...p, off: toggle(p.off, c.id, !next) }))
                          }
                        />
                      </span>
                    </th>
                  )
                })}
              </tr>
            </thead>
            {groups.map(({ group, events: list }) => (
              <tbody key={group}>
                {group && (
                  <tr className="border-b bg-muted/40">
                    <th
                      scope="colgroup"
                      colSpan={channels.length + 1}
                      className="px-4 py-1.5 font-medium text-muted-foreground text-xs uppercase tracking-wide"
                    >
                      {group}
                    </th>
                  </tr>
                )}
                {list.map((event) => (
                  <tr key={event.id} className="border-b last:border-0">
                    <th scope="row" className="px-4 py-3 font-normal">
                      <span className="block font-medium text-sm">{event.label}</span>
                      {event.description && (
                        <span className="mt-0.5 block text-muted-foreground text-xs">
                          {event.description}
                        </span>
                      )}
                    </th>
                    {channels.map((c) => {
                      const required = event.required?.includes(c.id) ?? false
                      const checked = required || (prefs.matrix[event.id]?.includes(c.id) ?? false)
                      // Off for now, through the channel switch or Mute all, but still remembered.
                      const paused = !required && (prefs.muted || prefs.off.includes(c.id))
                      return (
                        <td key={c.id} className="px-1 py-3">
                          <span className="relative mx-auto flex w-fit items-center">
                            <Checkbox
                              checked={checked}
                              disabled={required || paused}
                              aria-label={labels.cell(event.label, c.label)}
                              aria-describedby={required ? `${id}-required` : undefined}
                              onCheckedChange={(next) =>
                                update((p) => ({
                                  ...p,
                                  matrix: {
                                    ...p.matrix,
                                    [event.id]: toggle(
                                      p.matrix[event.id] ?? [],
                                      c.id,
                                      next === true,
                                    ),
                                  },
                                }))
                              }
                            />
                            {required && (
                              <LockIcon
                                className="absolute left-full ml-1 size-3 text-muted-foreground"
                                aria-hidden
                              />
                            )}
                          </span>
                        </td>
                      )
                    })}
                  </tr>
                ))}
              </tbody>
            ))}
          </table>
        </div>
        {events.some((e) => e.required?.length) && (
          <p
            id={`${id}-required`}
            className="mt-2 flex items-center gap-1.5 text-muted-foreground text-xs"
          >
            <LockIcon className="size-3" aria-hidden />
            {labels.required}
          </p>
        )}
      </div>

      <div className="sticky bottom-4 z-10 mx-auto max-w-4xl px-4 pb-4 @xl:px-6" aria-live="polite">
        {dirty ? (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border bg-popover p-3 pl-4 text-popover-foreground shadow-lg motion-safe:animate-in motion-safe:fade-in-0 motion-safe:slide-in-from-bottom-2">
            <p className="font-medium text-sm">{labels.unsaved}</p>
            <div className="flex gap-2">
              <Button
                variant="ghost"
                disabled={saving}
                onClick={() => {
                  setPrefs(baseline)
                  setJustSaved(false)
                }}
              >
                {labels.reset}
              </Button>
              <Button loading={saving} onClick={save}>
                {labels.save}
              </Button>
            </div>
          </div>
        ) : (
          justSaved && (
            <p className="flex items-center justify-center gap-1 text-muted-foreground text-sm">
              <CheckIcon className="size-4" aria-hidden />
              {labels.saved}
            </p>
          )
        )}
      </div>
    </section>
  )
}

export { Settings03 }
