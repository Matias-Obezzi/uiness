'use client'

import { PlayIcon } from 'lucide-react'
import * as React from 'react'
import { Button } from '@/components/ui/button'
import { CodeBlock } from '@/components/ui/code-block'
import { Input } from '@/components/ui/input'
import { JsonViewer } from '@/components/ui/json-viewer'
import { NativeSelect } from '@/components/ui/native-select'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { cn } from '@/lib/utils'

export type HttpMethod = 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE'

export interface ApiParam {
  name: string
  /** Where it goes: into the path as `{name}`, the query string or the JSON body. */
  in: 'path' | 'query' | 'body'
  /** Shown in the table. `integer`, `number` and `boolean` body values are sent as such. */
  type: string
  required?: boolean
  description: string
  /** Fills the field in "Try it" at first. */
  example?: string
}

export interface ApiEndpoint {
  id: string
  /** The group in the list, like "Projects". */
  resource: string
  method: HttpMethod
  /** With path parameters in braces, like `/v1/projects/{id}`. */
  path: string
  title: string
  description: string
  params?: ApiParam[]
  /** A sample response, shown before the first request and returned by the default `onSend`. */
  response: unknown
  /** The sample's status. Default 200. */
  status?: number
}

export interface ApiRequest {
  endpoint: ApiEndpoint
  method: HttpMethod
  url: string
  body?: Record<string, unknown>
}

export interface ApiResponse {
  status: number
  body: unknown
}

export interface Docs02Labels {
  endpoints: string
  endpoint: string
  parameters: string
  name: string
  type: string
  description: string
  required: string
  optional: string
  noParameters: string
  request: string
  tryIt: string
  send: string
  response: string
  example: string
  /** `{ms}` is replaced. */
  took: string
  failed: string
}

export interface Docs02Props extends Omit<React.ComponentProps<'div'>, 'title'> {
  /** Joined with each endpoint's path. */
  baseUrl?: string
  endpoints?: ApiEndpoint[]
  /** The id of the endpoint open at first. Defaults to the first. */
  defaultEndpoint?: string
  /**
   * Sends a request from "Try it". Default waits a moment and answers with the endpoint's
   * sample, so the block runs without a server. Point it at a sandbox to make it real.
   */
  onSend?: (request: ApiRequest) => Promise<ApiResponse>
  labels?: Partial<Docs02Labels>
}

const defaultLabels: Docs02Labels = {
  endpoints: 'Endpoints',
  endpoint: 'Endpoint',
  parameters: 'Parameters',
  name: 'Name',
  type: 'Type',
  description: 'Description',
  required: 'required',
  optional: 'optional',
  noParameters: 'This endpoint takes no parameters.',
  request: 'Request',
  tryIt: 'Try it',
  send: 'Send request',
  response: 'Response',
  example: 'Example response',
  took: '{ms} ms',
  failed: 'The request failed. Check the values and try again.',
}

const project = {
  id: 'prj_8f2k',
  name: 'Marketing site',
  region: 'eu-west',
  archived: false,
  created_at: '2026-11-02T09:14:00Z',
}

const defaultEndpoints: ApiEndpoint[] = [
  {
    id: 'list-projects',
    resource: 'Projects',
    method: 'GET',
    path: '/v1/projects',
    title: 'List projects',
    description: 'Returns the projects in the workspace, newest first, a page at a time.',
    params: [
      {
        name: 'limit',
        in: 'query',
        type: 'integer',
        description: 'How many to return, 1 to 100. Default 20.',
        example: '2',
      },
      {
        name: 'cursor',
        in: 'query',
        type: 'string',
        description: 'The next_cursor of the previous page.',
      },
    ],
    response: {
      data: [project, { ...project, id: 'prj_3m9q', name: 'Docs', region: 'us-east' }],
      next_cursor: 'cur_91ab',
    },
  },
  {
    id: 'create-project',
    resource: 'Projects',
    method: 'POST',
    path: '/v1/projects',
    title: 'Create a project',
    description: 'Creates a project in the region you choose. The name must be unique.',
    params: [
      {
        name: 'name',
        in: 'body',
        type: 'string',
        required: true,
        description: 'Shown in the dashboard.',
        example: 'Marketing site',
      },
      {
        name: 'region',
        in: 'body',
        type: 'string',
        description: 'eu-west or us-east. Default us-east.',
        example: 'eu-west',
      },
    ],
    response: project,
    status: 201,
  },
  {
    id: 'get-project',
    resource: 'Projects',
    method: 'GET',
    path: '/v1/projects/{id}',
    title: 'Retrieve a project',
    description: 'Returns one project by its id.',
    params: [
      {
        name: 'id',
        in: 'path',
        type: 'string',
        required: true,
        description: 'The project id.',
        example: 'prj_8f2k',
      },
    ],
    response: project,
  },
  {
    id: 'update-project',
    resource: 'Projects',
    method: 'PATCH',
    path: '/v1/projects/{id}',
    title: 'Update a project',
    description: 'Changes the fields you send and leaves the rest alone.',
    params: [
      {
        name: 'id',
        in: 'path',
        type: 'string',
        required: true,
        description: 'The project id.',
        example: 'prj_8f2k',
      },
      { name: 'name', in: 'body', type: 'string', description: 'A new name.' },
      {
        name: 'archived',
        in: 'body',
        type: 'boolean',
        description: 'Hide it from lists.',
        example: 'true',
      },
    ],
    response: { ...project, archived: true },
  },
  {
    id: 'delete-project',
    resource: 'Projects',
    method: 'DELETE',
    path: '/v1/projects/{id}',
    title: 'Delete a project',
    description: 'Deletes the project and everything in it. This cannot be undone.',
    params: [
      {
        name: 'id',
        in: 'path',
        type: 'string',
        required: true,
        description: 'The project id.',
        example: 'prj_8f2k',
      },
    ],
    response: { id: 'prj_8f2k', deleted: true },
  },
  {
    id: 'list-members',
    resource: 'Members',
    method: 'GET',
    path: '/v1/members',
    title: 'List members',
    description: 'Returns the people in the workspace with their role.',
    response: {
      data: [
        { id: 'usr_1', name: 'Maya Okafor', role: 'owner' },
        { id: 'usr_2', name: 'Tomás Rivera', role: 'member' },
      ],
    },
  },
  {
    id: 'invite-member',
    resource: 'Members',
    method: 'POST',
    path: '/v1/members',
    title: 'Invite a member',
    description: 'Sends an invitation by email. It expires after seven days.',
    params: [
      {
        name: 'email',
        in: 'body',
        type: 'string',
        required: true,
        description: 'Where the invitation goes.',
        example: 'sam@example.com',
      },
      {
        name: 'role',
        in: 'body',
        type: 'string',
        description: 'member or admin. Default member.',
        example: 'member',
      },
    ],
    response: { id: 'inv_42', email: 'sam@example.com', role: 'member', status: 'pending' },
    status: 201,
  },
]

/** Text colour and tint per method, readable on both themes. */
const methodTone: Record<HttpMethod, string> = {
  GET: 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-400',
  POST: 'bg-sky-500/10 text-sky-700 dark:text-sky-400',
  PUT: 'bg-amber-500/10 text-amber-700 dark:text-amber-400',
  PATCH: 'bg-amber-500/10 text-amber-700 dark:text-amber-400',
  DELETE: 'bg-red-500/10 text-red-700 dark:text-red-400',
}

function MethodBadge({ method, className }: { method: HttpMethod; className?: string }) {
  return (
    <span
      className={cn(
        'inline-flex w-14 shrink-0 justify-center rounded-md px-1.5 py-0.5 font-mono font-semibold text-[11px]',
        methodTone[method],
        className,
      )}
    >
      {method}
    </span>
  )
}

const wait = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms))

const fill = (template: string, values: Record<string, string | number>) =>
  template.replace(/\{(\w+)\}/g, (_, key: string) => String(values[key] ?? ''))

/**
 * The URL and JSON body for an endpoint and the values typed in "Try it". Empty values are left
 * out; a path parameter left empty keeps its `{name}` placeholder.
 */
export function buildRequest(
  baseUrl: string,
  endpoint: ApiEndpoint,
  values: Record<string, string>,
): ApiRequest {
  let path = endpoint.path
  const query = new URLSearchParams()
  const body: Record<string, unknown> = {}
  for (const p of endpoint.params ?? []) {
    const value = values[p.name] ?? ''
    if (p.in === 'path') {
      if (value) path = path.replace(`{${p.name}}`, encodeURIComponent(value))
      continue
    }
    if (value === '') continue
    if (p.in === 'query') query.set(p.name, value)
    else if (p.type === 'boolean') body[p.name] = value === 'true'
    else if ((p.type === 'integer' || p.type === 'number') && !Number.isNaN(Number(value)))
      body[p.name] = Number(value)
    else body[p.name] = value
  }
  const search = query.toString()
  return {
    endpoint,
    method: endpoint.method,
    url: `${baseUrl.replace(/\/$/, '')}${path}${search ? `?${search}` : ''}`,
    body: Object.keys(body).length ? body : undefined,
  }
}

/** A flat value as Python source: `True`, `None` and friends, where JSON has `true` and `null`. */
const py = (value: unknown): string =>
  value === null || value === undefined
    ? 'None'
    : typeof value === 'boolean'
      ? value
        ? 'True'
        : 'False'
      : typeof value === 'object'
        ? `{${Object.entries(value)
            .map(([k, v]) => `${JSON.stringify(k)}: ${py(v)}`)
            .join(', ')}}`
        : JSON.stringify(value)

export type SnippetLanguage = 'curl' | 'js' | 'python'

/** The request as code to paste, in cURL, JavaScript or Python. */
export function toSnippet(language: SnippetLanguage, { method, url, body }: ApiRequest) {
  const json = body && JSON.stringify(body, null, 2)
  if (language === 'curl')
    return [
      `curl ${method === 'GET' ? '' : `-X ${method} `}"${url}"`,
      '  -H "Authorization: Bearer $API_KEY"',
      ...(json ? ['  -H "Content-Type: application/json"', `  -d '${JSON.stringify(body)}'`] : []),
    ].join(' \\\n')
  if (language === 'js')
    return [
      `const res = await fetch("${url}", {`,
      `  method: "${method}",`,
      '  headers: {',
      // biome-ignore lint/suspicious/noTemplateCurlyInString: the snippet is JavaScript source
      '    Authorization: `Bearer ${process.env.API_KEY}`,',
      ...(json ? ['    "Content-Type": "application/json",'] : []),
      '  },',
      ...(json ? [`  body: JSON.stringify(${json.replace(/\n/g, '\n  ')}),`] : []),
      '})',
      'const data = await res.json()',
    ].join('\n')
  return [
    'import os, requests',
    '',
    `res = requests.${method.toLowerCase()}(`,
    `    "${url}",`,
    '    headers={"Authorization": f"Bearer {os.environ[\'API_KEY\']}"},',
    ...(body ? [`    json=${py(body)},`] : []),
    ')',
    'print(res.json())',
  ].join('\n')
}

const languages: { id: SnippetLanguage; label: string }[] = [
  { id: 'curl', label: 'cURL' },
  { id: 'js', label: 'JavaScript' },
  { id: 'python', label: 'Python' },
]

/**
 * An API reference: endpoints grouped by resource with method badges, the open endpoint's
 * parameters in a table, the request in cURL, JavaScript and Python, and a "Try it" form whose
 * values flow into those snippets and whose response opens in a JSON viewer. The list turns
 * into a select when narrow, and the examples sit beside the reference when wide.
 */
function Docs02({
  baseUrl = 'https://api.example.com',
  endpoints = defaultEndpoints,
  defaultEndpoint,
  onSend,
  labels: labelsProp,
  className,
  ...props
}: Docs02Props) {
  const labels = { ...defaultLabels, ...labelsProp }
  const id = React.useId()
  const [selected, setSelected] = React.useState(defaultEndpoint ?? endpoints[0]?.id)
  const [language, setLanguage] = React.useState<SnippetLanguage>('curl')
  const [edits, setEdits] = React.useState<Record<string, Record<string, string>>>({})
  const [result, setResult] = React.useState<{
    endpoint: string
    response?: ApiResponse
    ms?: number
    error?: boolean
  } | null>(null)
  const [sending, setSending] = React.useState(false)

  const endpoint = endpoints.find((e) => e.id === selected) ?? endpoints[0]
  const resources = React.useMemo(() => [...new Set(endpoints.map((e) => e.resource))], [endpoints])
  if (!endpoint) return null

  const params = endpoint.params ?? []
  const values = Object.fromEntries(
    params.map((p) => [p.name, edits[endpoint.id]?.[p.name] ?? p.example ?? '']),
  )
  const request = buildRequest(baseUrl, endpoint, values)
  const shown = result?.endpoint === endpoint.id ? result : null

  const send = async (event: React.FormEvent) => {
    event.preventDefault()
    setSending(true)
    const started = performance.now()
    try {
      const response = onSend
        ? await onSend(request)
        : await wait(400).then(() => ({
            status: endpoint.status ?? 200,
            body: endpoint.response,
          }))
      setResult({ endpoint: endpoint.id, response, ms: Math.round(performance.now() - started) })
    } catch {
      setResult({ endpoint: endpoint.id, error: true })
    } finally {
      setSending(false)
    }
  }

  return (
    <div data-slot="block-docs-02" className={cn('@container w-full', className)} {...props}>
      <div className="mx-auto grid max-w-7xl gap-8 px-6 py-10 @3xl:grid-cols-[14rem_minmax(0,1fr)]">
        <div className="@3xl:hidden">
          <label htmlFor={`${id}-select`} className="mb-1.5 block font-medium text-sm">
            {labels.endpoint}
          </label>
          <NativeSelect
            id={`${id}-select`}
            value={endpoint.id}
            onChange={(event) => setSelected(event.target.value)}
            className="w-full"
          >
            {resources.map((resource) => (
              <optgroup key={resource} label={resource}>
                {endpoints
                  .filter((e) => e.resource === resource)
                  .map((e) => (
                    <option key={e.id} value={e.id}>
                      {e.method} {e.path}
                    </option>
                  ))}
              </optgroup>
            ))}
          </NativeSelect>
        </div>

        <nav
          aria-label={labels.endpoints}
          className="sticky top-20 hidden max-h-[calc(100svh-6rem)] self-start overflow-y-auto @3xl:block"
        >
          {resources.map((resource) => (
            <div key={resource} className="mb-5">
              <h3 className="mb-1.5 px-2 font-semibold text-muted-foreground text-xs uppercase tracking-wide">
                {resource}
              </h3>
              <ul>
                {endpoints
                  .filter((e) => e.resource === resource)
                  .map((e) => (
                    <li key={e.id}>
                      <button
                        type="button"
                        aria-current={e.id === endpoint.id ? 'page' : undefined}
                        onClick={() => setSelected(e.id)}
                        className="relative flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-left text-sm outline-none hover:bg-accent focus-visible:ring-[3px] focus-visible:ring-ring/50 aria-[current=page]:bg-accent aria-[current=page]:font-medium pointer-coarse:after:absolute pointer-coarse:after:inset-x-[min(0px,calc((100%_-_44px)/2))] pointer-coarse:after:inset-y-[min(0px,calc((100%_-_44px)/2))]"
                      >
                        <MethodBadge method={e.method} />
                        <span className="min-w-0 truncate">{e.title}</span>
                      </button>
                    </li>
                  ))}
              </ul>
            </div>
          ))}
        </nav>

        <article
          key={endpoint.id}
          aria-labelledby={`${id}-title`}
          className="grid min-w-0 gap-8 @6xl:grid-cols-[minmax(0,1fr)_minmax(0,26rem)]"
        >
          <div className="min-w-0">
            <p className="font-medium text-primary text-sm">{endpoint.resource}</p>
            <h2 id={`${id}-title`} className="mt-1 text-balance text-title">
              {endpoint.title}
            </h2>
            <p className="mt-4 flex min-w-0 items-center gap-2 rounded-lg border bg-muted/40 px-3 py-2">
              <MethodBadge method={endpoint.method} />
              <code className="min-w-0 truncate font-mono text-sm">{endpoint.path}</code>
            </p>
            <p className="mt-4 text-pretty text-muted-foreground">{endpoint.description}</p>

            <h3 className="mt-8 mb-3 font-semibold text-lg">{labels.parameters}</h3>
            {params.length === 0 ? (
              <p className="text-muted-foreground text-sm">{labels.noParameters}</p>
            ) : (
              <div className="overflow-x-auto rounded-lg border">
                <table className="w-full text-left text-sm">
                  <thead className="bg-muted/40 text-muted-foreground">
                    <tr>
                      <th scope="col" className="px-3 py-2 font-medium">
                        {labels.name}
                      </th>
                      <th scope="col" className="px-3 py-2 font-medium">
                        {labels.type}
                      </th>
                      <th scope="col" className="px-3 py-2 font-medium">
                        {labels.description}
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {params.map((p) => (
                      <tr key={p.name} className="border-t align-top">
                        <th scope="row" className="px-3 py-2.5 font-normal">
                          <code className="font-mono font-semibold">{p.name}</code>
                          <span
                            className={cn(
                              'mt-0.5 block text-xs',
                              p.required ? 'text-destructive' : 'text-muted-foreground',
                            )}
                          >
                            {p.required ? labels.required : labels.optional}
                          </span>
                        </th>
                        <td className="px-3 py-2.5">
                          <code className="font-mono text-muted-foreground text-xs">
                            {p.in}·{p.type}
                          </code>
                        </td>
                        <td className="px-3 py-2.5 text-pretty">{p.description}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            <form
              onSubmit={send}
              aria-labelledby={`${id}-try`}
              className="mt-8 rounded-xl border bg-card p-4"
            >
              <h3 id={`${id}-try`} className="mb-3 font-semibold text-lg">
                {labels.tryIt}
              </h3>
              {params.length > 0 && (
                <div className="mb-4 grid gap-3 @xl:grid-cols-2">
                  {params.map((p) => (
                    <div key={p.name}>
                      <label htmlFor={`${id}-${p.name}`} className="mb-1 block font-mono text-xs">
                        {p.name}
                        {p.required && (
                          <span aria-hidden className="text-destructive">
                            {' '}
                            *
                          </span>
                        )}
                      </label>
                      <Input
                        id={`${id}-${p.name}`}
                        value={values[p.name]}
                        required={p.required}
                        placeholder={p.type}
                        onChange={(event) =>
                          setEdits((prev) => ({
                            ...prev,
                            [endpoint.id]: { ...prev[endpoint.id], [p.name]: event.target.value },
                          }))
                        }
                        className="font-mono"
                      />
                    </div>
                  ))}
                </div>
              )}
              <Button type="submit" loading={sending}>
                <PlayIcon aria-hidden />
                {labels.send}
              </Button>
            </form>
          </div>

          <div className="flex min-w-0 flex-col gap-6 @6xl:sticky @6xl:top-20 @6xl:self-start">
            <section aria-label={labels.request}>
              <Tabs value={language} onValueChange={(v) => setLanguage(v as SnippetLanguage)}>
                <TabsList>
                  {languages.map((l) => (
                    <TabsTrigger key={l.id} value={l.id} className="px-3">
                      {l.label}
                    </TabsTrigger>
                  ))}
                </TabsList>
                {languages.map((l) => (
                  <TabsContent key={l.id} value={l.id}>
                    <CodeBlock code={toSnippet(l.id, request)} lineNumbers={false} />
                  </TabsContent>
                ))}
              </Tabs>
            </section>

            <section aria-labelledby={`${id}-response`}>
              <div className="mb-2 flex items-center justify-between gap-2">
                <h3 id={`${id}-response`} className="font-semibold text-sm">
                  {shown?.response ? labels.response : labels.example}
                </h3>
                <span role="status" className="flex items-center gap-2 text-xs">
                  {shown?.response && (
                    <>
                      <span
                        className={cn(
                          'rounded-md px-1.5 py-0.5 font-mono font-semibold',
                          shown.response.status < 300 ? methodTone.GET : methodTone.DELETE,
                        )}
                      >
                        {shown.response.status}
                      </span>
                      <span className="text-muted-foreground tabular-nums">
                        {fill(labels.took, { ms: shown.ms ?? 0 })}
                      </span>
                    </>
                  )}
                  {shown?.error && <span className="text-destructive">{labels.failed}</span>}
                </span>
              </div>
              <JsonViewer
                data={shown?.response ? shown.response.body : endpoint.response}
                rootName="response"
                defaultExpandDepth={2}
                searchable={false}
                maxHeight={320}
              />
            </section>
          </div>
        </article>
      </div>
    </div>
  )
}

export { Docs02 }
