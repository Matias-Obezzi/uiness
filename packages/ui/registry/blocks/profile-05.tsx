'use client'

import {
  CameraIcon,
  CheckIcon,
  EyeIcon,
  EyeOffIcon,
  LockIcon,
  PencilIcon,
  Trash2Icon,
  XIcon,
} from 'lucide-react'
import * as React from 'react'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { ImageCropper, type ImageCropperHandle } from '@/components/ui/image-cropper'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Toggle } from '@/components/ui/toggle'
import { cn } from '@/lib/utils'

export interface ProfileField {
  id: string
  label: string
  value: string
  /**
   * Who sees it: `true` for everyone, `false` for only you. Either adds a toggle. Leave it out
   * for fields everyone always sees, like the name.
   */
  public?: boolean
  /** A text box with room for lines, like a bio. Ctrl or Cmd with Enter saves it. */
  multiline?: boolean
  type?: 'text' | 'email' | 'url' | 'tel'
  placeholder?: string
  maxLength?: number
}

export interface ProfileChanges {
  values: Record<string, string>
  /** Field id to `true` for public, only for fields with a toggle. */
  visibility: Record<string, boolean>
  /** The new cropped photo, `null` when it was removed, or `undefined` when it did not change. */
  avatar: Blob | null | undefined
}

export interface Profile05Labels {
  title: string
  description: string
  photo: string
  changePhoto: string
  removePhoto: string
  cropTitle: string
  cropDescription: string
  cropAlt: string
  apply: string
  cancel: string
  edit: (field: string) => string
  done: string
  show: (field: string) => string
  onlyYou: string
  empty: string
  unsaved: string
  discard: string
  save: string
  saved: string
}

export interface Profile05Props extends Omit<React.ComponentProps<'section'>, 'children'> {
  /** The photo to start with. */
  avatar?: string
  fields?: ProfileField[]
  /** Called with everything at once. Return a promise to keep Save busy until it settles. */
  onSave?: (changes: ProfileChanges) => unknown
  labels?: Partial<Profile05Labels>
}

const defaultLabels: Profile05Labels = {
  title: 'Your profile',
  description: 'Edit any line in place. The eye decides who sees it.',
  photo: 'Photo',
  changePhoto: 'Change photo',
  removePhoto: 'Remove',
  cropTitle: 'Crop your photo',
  cropDescription: 'Drag the circle and zoom until your face fits.',
  cropAlt: 'Your new photo',
  apply: 'Use photo',
  cancel: 'Cancel',
  edit: (field) => `Edit ${field}`,
  done: 'Done',
  show: (field) => `Show ${field} on your profile`,
  onlyYou: 'Only you',
  empty: 'Not set',
  unsaved: 'You have unsaved changes',
  discard: 'Discard',
  save: 'Save changes',
  saved: 'Profile saved',
}

const defaultFields: ProfileField[] = [
  { id: 'name', label: 'Name', value: 'Ana Ruiz', maxLength: 50 },
  { id: 'username', label: 'Username', value: 'anaruiz', maxLength: 30 },
  { id: 'pronouns', label: 'Pronouns', value: 'she/her', public: true },
  { id: 'headline', label: 'Headline', value: 'Product lead at Fieldnote', public: true },
  { id: 'location', label: 'Location', value: 'Lisbon, Portugal', public: true },
  {
    id: 'website',
    label: 'Website',
    value: '',
    type: 'url',
    placeholder: 'https://',
    public: true,
  },
  { id: 'email', label: 'Email', value: 'ana@example.com', type: 'email', public: false },
  {
    id: 'bio',
    label: 'Bio',
    value: 'Planning the week so the team does not have to.',
    multiline: true,
    maxLength: 160,
    public: true,
  },
]

const initials = (name: string) =>
  name
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part.charAt(0))
    .join('')
    .toUpperCase()

const sameRecord = <T,>(a: Record<string, T>, b: Record<string, T>) =>
  Object.keys(a).every((key) => a[key] === b[key])

/**
 * An account profile you edit in place: each line turns into a field when you press its pencil,
 * Enter keeps it and Escape puts it back. An eye beside a line decides whether others see it.
 * A new photo opens a round cropper first. Nothing is sent until you press Save in the bar that
 * slides up once something changed, and Discard puts everything back.
 */
function Profile05({
  avatar: initialAvatar = '/img/gallery-1-tiny.png',
  fields = defaultFields,
  onSave,
  labels: labelsProp,
  className,
  ...props
}: Profile05Props) {
  const labels = { ...defaultLabels, ...labelsProp }
  const id = React.useId()
  const initial = React.useMemo(
    () => ({
      values: Object.fromEntries(fields.map((f) => [f.id, f.value])),
      visibility: Object.fromEntries(
        fields.flatMap((f) => (f.public === undefined ? [] : [[f.id, f.public]])),
      ) as Record<string, boolean>,
      avatar: initialAvatar as string | undefined,
    }),
    [fields, initialAvatar],
  )
  // What was last saved: the bar shows against it, not against the first props.
  const [baseline, setBaseline] = React.useState(initial)
  const [values, setValues] = React.useState(initial.values)
  const [visibility, setVisibility] = React.useState(initial.visibility)
  const [avatar, setAvatar] = React.useState<{ url?: string; blob?: Blob | null }>({
    url: initial.avatar,
  })
  const [editing, setEditing] = React.useState<string | null>(null)
  const [draft, setDraft] = React.useState('')
  const [cropSrc, setCropSrc] = React.useState<string | null>(null)
  const [saving, setSaving] = React.useState(false)
  const [saved, setSaved] = React.useState(false)
  const fileRef = React.useRef<HTMLInputElement>(null)
  const cropperRef = React.useRef<ImageCropperHandle>(null)
  const fieldRef = React.useRef<HTMLInputElement & HTMLTextAreaElement>(null)
  const lastEdited = React.useRef<string | null>(null)
  // shortcut: previews are freed when the block unmounts, not one by one; fine for a few photos.
  const madeUrls = React.useRef<string[]>([])

  const dirty =
    !sameRecord(values, baseline.values) ||
    !sameRecord(visibility, baseline.visibility) ||
    avatar.url !== baseline.avatar
  const name = values.name ?? ''

  React.useEffect(() => {
    const urls = madeUrls.current
    return () => {
      for (const url of urls) URL.revokeObjectURL(url)
    }
  }, [])

  // Focus follows the edit: into the field when it opens, back to its pencil when it closes.
  React.useEffect(() => {
    if (editing) {
      fieldRef.current?.focus()
      fieldRef.current?.select()
    } else if (lastEdited.current) {
      document.getElementById(`${id}-edit-${lastEdited.current}`)?.focus()
      lastEdited.current = null
    }
  }, [editing, id])

  const objectUrl = (blob: Blob) => {
    const url = URL.createObjectURL(blob)
    madeUrls.current.push(url)
    return url
  }

  const startEdit = (field: ProfileField) => {
    if (editing) commit()
    setDraft(values[field.id] ?? '')
    setEditing(field.id)
  }

  const commit = () => {
    if (!editing) return
    setValues((current) => ({ ...current, [editing]: draft.trim() }))
    setSaved(false)
    lastEdited.current = editing
    setEditing(null)
  }

  const cancel = () => {
    lastEdited.current = editing
    setEditing(null)
  }

  const pickFile = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (file) setCropSrc(objectUrl(file))
  }

  const applyCrop = async () => {
    const blob = await cropperRef.current?.getCroppedBlob()
    if (blob) {
      setAvatar({ url: objectUrl(blob), blob })
      setSaved(false)
    }
    setCropSrc(null)
  }

  const discard = () => {
    setValues(baseline.values)
    setVisibility(baseline.visibility)
    setAvatar({ url: baseline.avatar })
    setEditing(null)
  }

  const save = async () => {
    if (editing) commit()
    const next = {
      values: editing ? { ...values, [editing]: draft.trim() } : values,
      visibility,
      avatar: avatar.url,
    }
    setSaving(true)
    try {
      await onSave?.({
        values: next.values,
        visibility,
        avatar: avatar.url === baseline.avatar ? undefined : (avatar.blob ?? null),
      })
      setBaseline(next)
      setAvatar({ url: next.avatar })
      setSaved(true)
    } finally {
      setSaving(false)
    }
  }

  return (
    <section
      data-slot="block-profile-05"
      aria-labelledby={`${id}-title`}
      className={cn('@container w-full', className)}
      {...props}
    >
      <div className="mx-auto max-w-3xl px-4 py-10 @xl:px-6">
        <h2 id={`${id}-title`} className="text-heading">
          {labels.title}
        </h2>
        <p className="mt-1 text-muted-foreground">{labels.description}</p>

        <div className="mt-6 overflow-hidden rounded-xl border bg-card">
          <div className="flex flex-wrap items-center gap-4 border-b p-5 @xl:gap-6">
            <div className="relative">
              <Avatar className="size-20 @xl:size-24">
                {avatar.url && <AvatarImage src={avatar.url} alt="" />}
                <AvatarFallback className="bg-linear-to-br from-primary to-primary/60 font-semibold text-2xl text-primary-foreground">
                  {initials(name || '?')}
                </AvatarFallback>
              </Avatar>
              <span
                aria-hidden
                className="absolute right-0 bottom-0 flex size-7 items-center justify-center rounded-full border-2 border-card bg-primary text-primary-foreground"
              >
                <CameraIcon className="size-3.5" />
              </span>
            </div>
            <div className="flex flex-col gap-2">
              <p className="font-medium text-sm">{labels.photo}</p>
              <div className="flex flex-wrap gap-2">
                <Button variant="outline" size="sm" onClick={() => fileRef.current?.click()}>
                  <CameraIcon aria-hidden />
                  {labels.changePhoto}
                </Button>
                {avatar.url && (
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => {
                      setAvatar({ url: undefined, blob: null })
                      setSaved(false)
                    }}
                  >
                    <Trash2Icon aria-hidden />
                    {labels.removePhoto}
                  </Button>
                )}
              </div>
              <input
                ref={fileRef}
                type="file"
                accept="image/*"
                hidden
                data-slot="profile-photo-input"
                onChange={pickFile}
              />
            </div>
          </div>

          <ul className="divide-y">
            {fields.map((field) => {
              const value = values[field.id] ?? ''
              const isPublic = visibility[field.id]
              const inputId = `${id}-field-${field.id}`
              return (
                <li
                  key={field.id}
                  className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-x-3 gap-y-1 px-5 py-4 @xl:grid-cols-[9rem_minmax(0,1fr)_auto]"
                >
                  {editing === field.id ? (
                    <label
                      htmlFor={inputId}
                      className="col-span-2 pt-2 font-medium text-sm @xl:col-span-1"
                    >
                      {field.label}
                    </label>
                  ) : (
                    <span className="col-span-2 font-medium text-sm @xl:col-span-1 @xl:pt-2">
                      {field.label}
                    </span>
                  )}

                  {editing === field.id ? (
                    <div className="flex flex-col gap-2">
                      {field.multiline ? (
                        <Textarea
                          ref={fieldRef}
                          id={inputId}
                          value={draft}
                          maxLength={field.maxLength}
                          placeholder={field.placeholder}
                          rows={3}
                          onChange={(e) => setDraft(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === 'Escape') cancel()
                            if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) commit()
                          }}
                        />
                      ) : (
                        <Input
                          ref={fieldRef}
                          id={inputId}
                          type={field.type ?? 'text'}
                          value={draft}
                          maxLength={field.maxLength}
                          placeholder={field.placeholder}
                          onChange={(e) => setDraft(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === 'Escape') cancel()
                            if (e.key === 'Enter') {
                              e.preventDefault()
                              commit()
                            }
                          }}
                        />
                      )}
                      <div className="flex gap-2">
                        <Button size="sm" onClick={commit}>
                          <CheckIcon aria-hidden />
                          {labels.done}
                        </Button>
                        <Button size="sm" variant="ghost" onClick={cancel}>
                          <XIcon aria-hidden />
                          {labels.cancel}
                        </Button>
                      </div>
                    </div>
                  ) : (
                    <div className="flex min-w-0 items-start gap-1">
                      <p
                        className={cn(
                          'min-w-0 flex-1 whitespace-pre-line break-words py-1.5',
                          !value && 'text-muted-foreground italic',
                        )}
                      >
                        {value || labels.empty}
                        {isPublic === false && (
                          <span className="ms-2 inline-flex items-center gap-1 rounded-full bg-muted px-2 py-0.5 align-middle text-muted-foreground text-xs not-italic">
                            <LockIcon aria-hidden className="size-3" />
                            {labels.onlyYou}
                          </span>
                        )}
                      </p>
                      <Button
                        id={`${id}-edit-${field.id}`}
                        variant="ghost"
                        size="icon"
                        aria-label={labels.edit(field.label)}
                        onClick={() => startEdit(field)}
                        className="shrink-0"
                      >
                        <PencilIcon aria-hidden />
                      </Button>
                    </div>
                  )}

                  {isPublic === undefined ? (
                    <span aria-hidden className="size-9" />
                  ) : (
                    <Toggle
                      pressed={isPublic}
                      onPressedChange={(next) => {
                        setVisibility((current) => ({ ...current, [field.id]: next }))
                        setSaved(false)
                      }}
                      aria-label={labels.show(field.label)}
                      className="text-muted-foreground data-[state=on]:bg-transparent data-[state=on]:text-foreground"
                    >
                      {isPublic ? <EyeIcon aria-hidden /> : <EyeOffIcon aria-hidden />}
                    </Toggle>
                  )}
                </li>
              )
            })}
          </ul>
        </div>

        <p role="status" className="sr-only">
          {saved && !dirty ? labels.saved : ''}
        </p>
        {saved && !dirty && (
          <p aria-hidden className="mt-4 flex items-center gap-1.5 text-muted-foreground text-sm">
            <CheckIcon className="size-4" />
            {labels.saved}
          </p>
        )}

        {dirty && (
          <section
            data-slot="profile-save-bar"
            aria-label={labels.unsaved}
            className="sticky bottom-4 z-(--z-sticky,40) mt-6 flex flex-wrap items-center justify-between gap-3 rounded-xl border bg-popover/95 px-4 py-3 text-popover-foreground shadow-lg backdrop-blur-md transition-[translate,opacity] duration-(--duration-normal,200ms) starting:translate-y-4 starting:opacity-0 motion-reduce:transition-none"
          >
            <p className="font-medium text-sm">{labels.unsaved}</p>
            <div className="flex gap-2">
              <Button variant="ghost" onClick={discard} disabled={saving}>
                {labels.discard}
              </Button>
              <Button onClick={save} loading={saving}>
                {labels.save}
              </Button>
            </div>
          </section>
        )}
      </div>

      <Dialog open={cropSrc !== null} onOpenChange={(open) => !open && setCropSrc(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{labels.cropTitle}</DialogTitle>
            <DialogDescription>{labels.cropDescription}</DialogDescription>
          </DialogHeader>
          {cropSrc && (
            <ImageCropper ref={cropperRef} src={cropSrc} alt={labels.cropAlt} shape="circle" />
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setCropSrc(null)}>
              {labels.cancel}
            </Button>
            <Button onClick={applyCrop}>{labels.apply}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </section>
  )
}

export { Profile05 }
