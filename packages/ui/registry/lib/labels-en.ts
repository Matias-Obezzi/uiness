import type { LabelsPack } from '@/lib/labels'

/*
 * Every component's English defaults, written out, for `<LabelsProvider labels={en} locale="en">`.
 * The components already speak this English without it; it is here as the starting point to copy
 * for a new language, or to change a word of the English wording across the whole app. Components
 * you have not installed are simply never read.
 */

const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`

/** What the drag and drop components tell screen readers, the shape of `AnnouncementContext`. */
interface DragContext {
  id: string
  from: { containerId: string; index: number }
  to: { containerId: string; index: number }
  count: number
  delta: { x: number; y: number }
}

const place = ({ to, from, count, delta }: DragContext) => {
  if (count <= 0) return `${Math.round(delta.x)}, ${Math.round(delta.y)} pixels from the start`
  const at = `position ${to.index + 1} of ${count}`
  return to.containerId && to.containerId !== from.containerId ? `${at} in ${to.containerId}` : at
}

const drag = {
  start: (context: DragContext) =>
    context.count > 0
      ? `Picked up ${context.id}, ${place(context)}. Use the arrow keys to move it, space or enter to drop it, escape to cancel.`
      : `Picked up ${context.id}. Use the arrow keys to move it, space or enter to drop it, escape to cancel.`,
  move: (context: DragContext) => `${context.id} moved to ${place(context)}.`,
  drop: (context: DragContext) => `${context.id} dropped at ${place(context)}.`,
  cancel: (context: DragContext) => `Dragging ${context.id} cancelled, back at ${place(context)}.`,
}

export const en = {
  'activity-heatmap': {
    grid: (from: string, to: string) => `Activity from ${from} to ${to}`,
    day: (value: string, date: string) => `${value} on ${date}`,
    none: 'Nothing',
    less: 'Less',
    more: 'More',
  },
  'agent-metro-map': {
    map: 'Agent map',
    status: { pending: 'To do', running: 'In progress', done: 'Done', error: 'Failed' },
    handoff: (agent: string) => `hands off to ${agent}`,
  },
  'alert-dialog': {
    confirm: 'Continue',
    cancel: 'Cancel',
  },
  'announcement-bar': {
    region: 'Announcements',
    previous: 'Previous message',
    next: 'Next message',
    play: 'Play messages',
    pause: 'Pause messages',
    dismiss: 'Dismiss',
    position: (current: number, count: number) => `${current} of ${count}:`,
    endsIn: (days: number, hours: number, minutes: number) =>
      `Ends in ${[days > 0 && plural(days, 'day', 'days'), hours > 0 && plural(hours, 'hour', 'hours'), plural(minutes, 'minute', 'minutes')].filter(Boolean).join(' ')}`,
    days: (days: number) => `${days}d`,
  },
  'avatar-group': {
    group: (names: string[], more: number) =>
      more > 0
        ? `${names.join(', ')} and ${more} more`
        : names.length > 1
          ? `${names.slice(0, -1).join(', ')} and ${names[names.length - 1]}`
          : (names[0] ?? 'Nobody'),
    showMore: (count: number) => `Show ${count} more`,
    overflow: 'More people',
    andMore: (count: number) => `and ${count} more`,
  },
  'billing-toggle': {
    group: 'Billing period',
    monthly: 'Monthly',
    yearly: 'Yearly',
    save: (percent: string) => `Save ${percent}`,
  },
  breadcrumb: {
    nav: 'Breadcrumb',
    more: 'More',
    showMore: (count: number) => `Show ${count} more`,
  },
  calendar: {
    previousMonth: 'Previous month',
    nextMonth: 'Next month',
  },
  'card-stack': {
    region: 'Cards',
    carousel: 'carousel',
    slide: 'slide',
    position: (index: number, count: number) => `${index} of ${count}`,
  },
  carousel: {
    carousel: 'carousel',
    items: (label?: string) => (label ? `${label} items` : 'Carousel items'),
    previous: 'Previous',
    next: 'Next',
    goTo: (index: number, count: number) => `Go to item ${index} of ${count}`,
    position: (index: number, count: number) => `Item ${index} of ${count}`,
    play: 'Start automatic scrolling',
    pause: 'Pause automatic scrolling',
  },
  chart: {
    empty: 'No data',
    summary: (series: string[], points: number, from?: string, to?: string) =>
      `${series.join(', ')}, ${plural(points, 'point', 'points')}${points ? `, from ${from} to ${to}` : ''}`,
    barChart: (summary: string) => `Bar chart of ${summary}`,
    lineChart: (summary: string) => `Line chart of ${summary}`,
  },
  'chat-thread': {
    messages: 'Messages',
    jumpToLatest: 'Jump to latest',
    newMessages: 'New messages',
    you: 'You',
    reactions: 'Reactions',
    addReaction: 'Add reaction',
    reactWith: (emoji: string) => `React with ${emoji}`,
    seenBy: (names: string) => `Seen by ${names}`,
    typing: (names: string, count: number) =>
      count > 2 ? `${count} people are typing` : `${names} ${count === 1 ? 'is' : 'are'} typing`,
    message: 'Message',
    attach: 'Attach files',
    attachments: 'Attachments',
    remove: (name: string) => `Remove ${name}`,
    send: 'Send',
    sending: 'Sending…',
    notSent: 'Not sent',
  },
  'code-block': {
    wrap: 'Wrap lines',
    copy: 'Copy code',
    copied: 'Copied',
    code: (language?: string) => (language ? `${language} code` : 'Code'),
    showLess: 'Show less',
    showAll: (lines: number) => `Show all ${lines} lines`,
  },
  'code-comparison': {
    before: 'Before',
    after: 'After',
    copy: 'Copy code',
    copied: 'Copied',
    diff: 'Changes',
  },
  'color-picker': {
    area: 'Saturation and brightness',
    areaRole: '2D slider',
    areaValue: (saturation: number, brightness: number) =>
      `Saturation ${saturation}%, brightness ${brightness}%`,
    hue: 'Hue',
    alpha: 'Opacity',
    format: 'Color format',
    input: 'Color value',
    eyeDropper: 'Pick a color from the screen',
    swatches: 'Saved colors',
    addSwatch: 'Save this color',
    contrast: 'Contrast',
    passes: 'Passes',
    fails: 'Fails',
  },
  combobox: {
    placeholder: 'Select…',
    search: 'Search…',
    empty: 'No results.',
  },
  command: {
    title: 'Command menu',
    description: 'Search for a command or a page',
  },
  'comment-thread': {
    title: 'Comments',
    placeholder: 'Add a comment',
    comment: 'Comment',
    cancel: 'Cancel',
    addReaction: 'Add reaction',
    reactWith: (emoji: string) => `React with ${emoji}`,
    you: 'You',
    commentBy: (name?: string) => `Comment by ${name ?? 'unknown'}`,
    unknown: 'Unknown',
    edited: '(edited)',
    moreActions: 'More actions',
    edit: 'Edit',
    delete: 'Delete',
    editPlaceholder: 'Edit comment',
    save: 'Save',
    reply: 'Reply',
    replyPlaceholder: 'Write a reply',
    showReplies: (count: number) => `Show ${plural(count, 'reply', 'replies')}`,
    hideReplies: (count: number) => `Hide ${count === 1 ? 'reply' : 'replies'}`,
    repliesTo: (name?: string) => `Replies to ${name ?? 'comment'}`,
    resolved: 'Resolved',
    resolve: 'Resolve',
    reopen: 'Reopen',
    empty: 'No comments yet.',
    resolvedNotice: 'This thread is resolved.',
    reopenToReply: 'Reopen it to reply.',
    deleteTitle: 'Delete this comment?',
    deleteDescription: 'This cannot be undone.',
    deleteWithReplies: 'Its replies go with it. This cannot be undone.',
  },
  compare: {
    slider: 'Compare',
  },
  'confirm-morph': {
    question: 'Are you sure?',
    confirm: 'Confirm',
    cancel: 'Cancel',
    pending: 'Working…',
    success: 'Done',
    error: 'Something went wrong',
    undo: 'Undo',
  },
  'cookie-consent': {
    region: 'Cookie consent',
    message:
      'We use cookies to run this site. With your permission we also use them to measure traffic and personalize ads.',
    acceptAll: 'Accept all',
    rejectAll: 'Reject all',
    customize: 'Customize',
    preferencesTitle: 'Cookie preferences',
    preferencesDescription: 'Choose which cookies we may use. You can change this at any time.',
    save: 'Save preferences',
    necessary: 'Necessary',
    necessaryDescription: 'Needed for the site to work, like signing in and keeping your settings.',
    alwaysOn: 'Always on',
    analytics: 'Analytics',
    analyticsDescription: 'Help us understand how the site is used so we can improve it.',
    marketing: 'Marketing',
    marketingDescription: 'Used to show you relevant ads on other sites.',
  },
  'copy-button': {
    copy: 'Copy',
    copied: 'Copied',
    failed: 'Copy failed',
  },
  'credit-card': {
    summary: (brand: string, last4: string) =>
      last4 ? `${brand} card ending in ${last4}` : `${brand} card`,
    holder: 'Card holder',
    expires: 'Expires',
    namePlaceholder: 'Full name',
    number: 'Card number',
    name: 'Name on card',
    expiry: 'Expiry date',
    cvc: 'Security code',
    cvcHint: (digits: number, onFront: boolean) =>
      onFront ? `${digits} digits on the front, above the number` : `${digits} digits on the back`,
    invalidNumber: 'Check the card number',
    missingName: 'Enter the name on the card',
    invalidExpiry: 'Use the MM/YY on the card',
    expired: 'This card has expired',
    invalidCvc: (digits: number) => `Enter the ${digits}-digit code`,
  },
  'data-table': {
    search: 'Search…',
    reset: 'Reset',
    resetFilters: 'Reset filters',
    empty: 'No results.',
    selectAll: 'Select all rows',
    selectRow: (name?: string) => `Select ${name || 'row'}`,
    sortHint: 'Click to sort, shift click to sort by several columns',
    results: (count: number, total?: number) =>
      `${plural(count, 'result', 'results')}${total === undefined ? '' : ` of ${total}`}`,
    selected: (count: number, total: number) => `${count} of ${total} selected`,
    pages: 'Pages',
    pageOf: (page: number, count: number) => `Page ${page} of ${count}`,
    previousPage: 'Previous page',
    nextPage: 'Next page',
    filterSelected: (count: number) => `${count} selected`,
    clearFilter: 'Clear filter',
  },
  'date-picker': {
    placeholder: 'Pick a date',
    rangePlaceholder: 'Pick a range',
  },
  'date-range-picker': {
    placeholder: 'Pick a range',
    apply: 'Apply',
    cancel: 'Cancel',
    presets: 'Presets',
    today: 'Today',
    yesterday: 'Yesterday',
    last7Days: 'Last 7 days',
    last30Days: 'Last 30 days',
    thisMonth: 'This month',
    lastMonth: 'Last month',
    thisYear: 'This year',
  },
  dialog: {
    close: 'Close',
  },
  'dot-matrix-loader': {
    loading: 'Loading',
  },
  draggable: {
    draggable: 'draggable',
    panel: 'panel',
    handle: 'Move panel',
    ...drag,
  },
  drawer: {
    close: 'Close',
    resize: 'Resize drawer',
    dragToClose: 'Drag to close',
  },
  dropzone: {
    prompt: (multiple: boolean) => `Drop ${multiple ? 'files' : 'a file'} here, or press to choose`,
    maxSize: (size: string) => `up to ${size} each`,
    maxFiles: (count: number) => `at most ${count} files`,
    anyFile: 'Any file',
    notAccepted: (name: string) => `${name} is not an accepted type.`,
    tooLarge: (name: string, size: string) => `${name} is larger than ${size}.`,
    tooMany: (name: string, limit: number) =>
      limit === 1
        ? `${name} was not taken: only one file at a time.`
        : `${name} was not taken: at most ${limit} files at a time.`,
    added: (count: number) => `${plural(count, 'file', 'files')} added.`,
    rejected: (count: number) => `${plural(count, 'file', 'files')} rejected:`,
    noFiles: 'No files.',
  },
  'donut-chart': {
    total: 'Total',
    summary: (slices: string[], caption: string, total: string) =>
      `Donut chart, ${slices.join(', ')}. ${caption} ${total}.`,
  },
  'dotted-map': {
    map: 'World map',
  },
  'expandable-card': {
    close: 'Close',
  },
  'funnel-chart': {
    summary: (stages: number) => `Funnel chart, ${stages} ${stages === 1 ? 'stage' : 'stages'}`,
    conversion: (percent: string) => `${percent} of the previous stage`,
  },
  gallery: {
    open: (index: number, alt?: string) => (alt ? `Open ${alt}` : `Open image ${index}`),
    image: (index: number, count: number) => `Image ${index} of ${count}`,
    help: 'Use the arrow keys to move between images and Escape to close.',
    close: 'Close',
    previous: 'Previous image',
    next: 'Next image',
    show: (index: number) => `Show image ${index}`,
  },
  'generation-placeholder': {
    generating: 'Generating…',
  },
  globe: {
    globe: 'Interactive 3D globe',
  },
  'histogram-slider': {
    minimum: 'Minimum',
    maximum: 'Maximum',
    count: (count: number) => `${count} ${count === 1 ? 'result' : 'results'}`,
  },
  'hold-to-confirm': {
    hint: 'Press and hold to confirm.',
    confirmed: 'Confirmed',
  },
  'inline-edit': {
    placeholder: 'Empty',
    saveError: 'Could not save. Try again.',
    saving: 'Saving…',
    saved: 'Saved',
  },
  'json-viewer': {
    search: 'Search keys and values',
    match: (current: number, total: number) => `${current} of ${total}`,
    noMatches: 'No matches',
    expandAll: 'Expand all',
    collapseAll: 'Collapse all',
    tree: 'JSON',
    size: (count: number, type: 'array' | 'object') =>
      type === 'array' ? plural(count, 'item', 'items') : plural(count, 'key', 'keys'),
    array: 'array',
    object: 'object',
    showMore: (count: number) => `Show ${count} more`,
    left: (count: number) => `${count} left`,
    copyValue: (path: string) => `Copy value of ${path}`,
    copyPath: (path: string) => `Copy path ${path}`,
    copyValueHint: 'Copy value (c)',
    copyPathHint: 'Copy path (p)',
    valueCopied: 'Value copied',
    pathCopied: 'Path copied',
  },
  kanban: {
    card: 'sortable item',
    ...drag,
  },
  kbd: {
    command: 'Command',
    control: 'Control',
    windows: 'Windows',
    option: 'Option',
    alt: 'Alt',
    shift: 'Shift',
    return: 'Return',
    enter: 'Enter',
    delete: 'Delete',
    forwardDelete: 'Forward Delete',
    backspace: 'Backspace',
    escape: 'Escape',
    tab: 'Tab',
    space: 'Space',
    capsLock: 'Caps Lock',
    upArrow: 'Up Arrow',
    downArrow: 'Down Arrow',
    leftArrow: 'Left Arrow',
    rightArrow: 'Right Arrow',
    pageUp: 'Page Up',
    pageDown: 'Page Down',
    home: 'Home',
    end: 'End',
    plus: 'Plus',
  },
  map: {
    map: 'Map',
    zoomIn: 'Zoom in',
    zoomOut: 'Zoom out',
    close: 'Close',
  },
  'mention-input': {
    empty: 'No matches',
    suggestions: 'Suggestions',
    count: (count: number, label?: string) => `${count} ${label ?? 'suggestions'}`,
  },
  'metric-card': {
    loading: 'Loading',
    up: 'Up',
    down: 'Down',
    noChange: 'No change',
  },
  'morph-select': {
    placeholder: 'Select an option',
  },
  'multi-select': {
    placeholder: 'Select…',
    search: 'Search…',
    empty: 'No results.',
    selectAll: 'Select all',
    clear: 'Clear selection',
    remove: (label: string) => `Remove ${label}`,
    noneSelected: 'None selected',
    selected: (count: number, labels: string) => `${count} selected: ${labels}`,
  },
  navbar: {
    menu: 'Menu',
    openMenu: 'Open menu',
    siteNavigation: 'Site navigation',
    primary: 'Primary',
    more: 'More',
    morePages: 'More pages',
  },
  'notification-center': {
    title: 'Notifications',
    unread: (label: string, count: number) => `${label}, ${count} unread`,
    markAsRead: 'Mark as read',
    unreadDot: 'Unread',
    allTab: 'All',
    unreadTab: 'Unread',
    markAllAsRead: 'Mark all as read',
    caughtUp: 'You are all caught up',
    caughtUpHint: 'Nothing new since you last looked.',
    empty: 'No notifications',
    emptyHint: 'New activity will show up here.',
  },
  'number-field': {
    decrement: 'Decrease',
    increment: 'Increase',
  },
  'og-preview': {
    preview: (title: string) => `Preview of ${title}`,
  },
  'onboarding-checklist': {
    title: 'Get started',
    progress: (done: number, total: number) => `${done} of ${total} done`,
    complete: 'All done. You are ready to go.',
    expand: 'Show tasks',
    collapse: 'Hide tasks',
    dismiss: 'Dismiss',
    taskDone: 'Done:',
    taskTodo: 'To do:',
  },
  pagination: {
    nav: 'Pagination',
    previous: 'Previous',
    next: 'Next',
    previousPage: 'Go to previous page',
    nextPage: 'Go to next page',
    page: (page: number) => `Page ${page}`,
    morePages: 'More pages',
    pageOf: (page: number, count: number) => `Page ${page} of ${count}`,
  },
  questionnaire: {
    previous: 'Previous',
    next: 'Next',
    skip: 'Skip',
    submit: 'Submit',
    required: 'Please answer this question.',
    progress: (current: number, total: number) => `Question ${current} of ${total}`,
  },
  'password-field': {
    reveal: 'Show password',
    strength: 'Password strength',
    empty: 'Empty',
    weak: 'Weak',
    fair: 'Fair',
    good: 'Good',
    strong: 'Strong',
    avoidCommon: 'Avoid common passwords and words.',
    useLength: 'Use at least 12 characters.',
    avoidSequences: 'Avoid runs like abcd or 1234.',
    avoidRepeats: 'Avoid repeating the same character.',
    mixCharacters: 'Mix in capitals, numbers or symbols.',
    addLength: 'A few more characters would make it strong.',
    ruleLength: 'At least 12 characters',
    ruleCase: 'A lowercase and an uppercase letter',
    ruleNumber: 'A number',
    ruleSymbol: 'A symbol',
  },
  'phone-input': {
    country: 'Country',
    search: 'Search countries…',
    empty: 'No country found.',
  },
  'radar-chart': {
    average: 'Average',
    summary: (series: string[], axes: string[]) =>
      `Radar chart of ${series.join(', ')} across ${axes.join(', ')}`,
  },
  'radial-bar-chart': {
    summary: (rings: string[]) => `Radial bar chart, ${rings.join(', ')}`,
  },
  rating: {
    value: (value: number, max: number) => `${value} of ${max} stars`,
  },
  'reorderable-grid': {
    tile: 'grid item',
    ...drag,
  },
  'resizable-panels': {
    handle: 'Resize panels',
  },
  'rich-text-editor': {
    placeholder: "Write something, or press '/' for blocks…",
    editor: 'Editor',
    formatting: 'Formatting',
    blocks: 'Blocks',
    linkPlaceholder: 'Paste or type a link',
    linkAddress: 'Link address',
    applyLink: 'Apply link',
    removeLink: 'Remove link',
    bold: 'Bold',
    italic: 'Italic',
    underline: 'Underline',
    strikethrough: 'Strikethrough',
    code: 'Code',
    link: 'Link',
    heading: 'Heading',
    bulletedList: 'Bulleted list',
    numberedList: 'Numbered list',
    quote: 'Quote',
    text: 'Text',
    heading1: 'Heading 1',
    heading2: 'Heading 2',
    heading3: 'Heading 3',
    divider: 'Divider',
  },
  safari: {
    search: 'Search or enter website name',
  },
  'sankey-chart': {
    summary: (nodes: string[]) => `Sankey chart of the flows between ${nodes.join(', ')}`,
    link: (source: string, target: string, value: string) => `${source} to ${target}: ${value}`,
  },
  'scratch-reveal': {
    hint: 'Scratch to reveal',
    reveal: 'Reveal the hidden content',
  },
  'scroll-progress': {
    backToTop: 'Back to top',
  },
  'search-field': {
    placeholder: 'Search…',
    clear: 'Clear search',
  },
  'shortcut-recorder': {
    placeholder: 'Record a shortcut',
    recording: 'Press a key combination',
    taken: 'That shortcut is already taken',
  },
  sidebar: {
    menu: 'Menu',
    navigation: 'Navigation',
    toggle: 'Toggle sidebar',
  },
  'signature-pad': {
    pad: 'Signature',
    strokes: (count: number) => plural(count, 'stroke', 'strokes'),
    empty: 'empty',
    undo: 'Undo',
    clear: 'Clear',
    replay: 'Replay',
    placeholder: 'Sign here',
  },
  sortable: {
    item: 'sortable item',
    ...drag,
  },
  'sound-toggle': {
    sounds: 'Interface sounds',
  },
  sparkline: {
    summary: ({
      count,
      first,
      last,
      low,
      high,
    }: {
      count: number
      first?: string
      last?: string
      low: string
      high: string
    }) =>
      `Trend of ${count} values${first !== undefined && last !== undefined ? `, from ${first} to ${last}` : ''}, low ${low}, high ${high}`,
    empty: 'No data',
  },
  spinner: {
    loading: 'Loading',
  },
  'split-button': {
    more: 'More options',
  },
  stepper: {
    complete: 'completed',
    current: 'current step',
    upcoming: 'not started',
    error: 'has an error',
    stepOf: (step: number, count: number) => `Step ${step} of ${count}`,
  },
  'swipe-actions': {
    moreActions: (label: string) => `More actions for ${label}`,
  },
  stories: {
    tray: 'Stories',
    group: (name: string, unseen: boolean) => (unseen ? `${name}, new stories` : name),
    story: (name: string, index: number, total: number) => `${name}, story ${index} of ${total}`,
    previous: 'Previous story',
    next: 'Next story',
    pause: 'Pause',
    play: 'Play',
    mute: 'Mute',
    unmute: 'Unmute',
    close: 'Close stories',
  },
  'swipe-deck': {
    deck: 'Cards',
    like: 'Like',
    nope: 'Nope',
    superLike: 'Super like',
    undo: 'Undo',
    result: (direction: 'left' | 'right' | 'up') =>
      direction === 'right' ? 'Liked' : direction === 'left' ? 'Passed' : 'Super liked',
  },
  'trace-waterfall': {
    trace: 'Trace',
    kind: { llm: 'LLM', tool: 'Tool', retrieval: 'Retrieval', http: 'HTTP', custom: 'Custom' },
    error: 'Failed',
    timing: (duration: string, offset: string) => `${duration}, starts at +${offset}`,
    total: (duration: string) => `Total ${duration}`,
  },
  'treemap-chart': {
    summary: (items: string[]) => `Treemap of ${items.join(', ')}`,
  },
  'vertical-feed': {
    feed: 'Feed',
    captions: 'Captions. Move them with the arrow keys; Home puts them back.',
  },
  'model-selector': {
    models: 'Model',
    effort: 'Effort',
    trigger: (model: string, effort?: string) =>
      effort ? `Model: ${model}, ${effort} effort` : `Model: ${model}`,
  },
  'prompt-input': {
    placeholder: 'Ask anything…',
    attach: 'Attach files',
    remove: (name: string) => `Remove ${name}`,
    send: 'Send',
    stop: 'Stop',
    tools: 'Tools',
    commands: 'Commands',
  },
  'voice-input': {
    record: 'Record a voice message',
    stop: 'Stop recording',
    play: 'Play',
    pause: 'Pause',
    discard: 'Discard',
    send: 'Send',
    recording: (time: string) => `Recording, ${time}`,
    denied: 'The microphone is not available.',
  },
  'agent-steps': {
    steps: 'Steps',
    working: (elapsed: string) => `Working… ${elapsed}`,
    finished: (elapsed: string) => `Done in ${elapsed}`,
    status: { pending: 'To do', running: 'In progress', done: 'Done', error: 'Failed' },
    log: 'Log',
  },
  'tool-approval': {
    calls: 'Tool calls',
    ask: (name: string) => `Allow ${name}?`,
    approve: 'Approve',
    deny: 'Deny',
    destructive: 'This can’t be undone. Hold to approve.',
    status: {
      pending: 'Waiting',
      running: 'Running',
      done: 'Done',
      denied: 'Denied',
      error: 'Failed',
    },
  },
  'context-meter': {
    trigger: (percent: number) => `Context window ${percent}% full`,
    title: 'Context window',
    usage: (used: string, limit: string) => `${used} of ${limit} tokens`,
    compact: 'Compact',
    nearlyFull: 'Nearly full. Compacting summarizes older turns to make room.',
  },
  citations: {
    chip: (index: number, title: string) => `Source ${index}: ${title}`,
    reading: (count: number) => `Reading ${count} ${count === 1 ? 'source' : 'sources'}`,
  },
  'diff-review': {
    files: 'Changed files',
    accept: 'Accept',
    reject: 'Reject',
    undo: 'Undo',
    acceptAll: 'Accept all',
    changes: (added: number, removed: number) => `${added} added, ${removed} removed`,
    writing: 'Writing…',
    decision: { accepted: 'Accepted', rejected: 'Rejected' },
  },
  'autocomplete-input': {
    hint: (suggestion: string) =>
      `Suggestion: ${suggestion}. Tab takes it, the right arrow one word.`,
  },
  'token-alternatives': {
    token: (text: string, percent: number) =>
      `${text.trim()}, ${percent}% likely. Show alternatives`,
    options: 'Other words it weighed',
  },
  'chat-branches': {
    conversation: 'Conversation',
    tree: 'Versions',
    node: (depth: number, version: number, of: number) =>
      `Message ${depth}, version ${version} of ${of}`,
    version: (index: number, total: number) => `Version ${index} of ${total}`,
    previous: 'Previous version',
    next: 'Next version',
    edit: 'Edit',
    save: 'Save and send',
    cancel: 'Cancel',
  },
  'agent-lanes': {
    scrub: 'Run time',
    runningAt: (time: string) => `Running at ${time}`,
    idle: 'Nothing running',
    live: 'Live',
  },
  'rewrite-selection': {
    text: 'Text. Select words to rewrite them.',
    instruction: 'How to rewrite the selection',
    placeholder: 'Rewrite the selection…',
    rewrite: 'Rewrite',
    accept: 'Accept',
    discard: 'Discard',
    retry: 'Try again',
    writing: 'Rewriting…',
    review: 'Review the rewrite',
    added: 'added',
    removed: 'removed',
  },
  'message-queue': {
    queue: (count: number) => `${count} queued ${count === 1 ? 'message' : 'messages'}`,
    placeholder: 'Send a message…',
    send: 'Send',
    queueIt: 'Queue',
    sendNow: 'Send now',
    edit: 'Edit',
    save: 'Save',
    remove: 'Remove',
    moveUp: 'Move up',
    moveDown: 'Move down',
  },
  'redact-prompt': {
    placeholder: 'Write a prompt…',
    preview: 'What the model sees',
    show: 'Show what the model sees',
    hide: 'Hide what the model sees',
    masked: (count: number) => (count === 1 ? '1 value masked' : `${count} values masked`),
    kinds: { email: 'Email', phone: 'Phone', card: 'Card number', key: 'API key', term: 'Name' },
  },
  'memory-list': {
    title: 'Memory',
    count: (count: number) =>
      count === 1 ? '1 thing it remembers' : `${count} things it remembers`,
    empty: 'Nothing saved yet. What it learns about you shows up here.',
    edit: 'Edit',
    save: 'Save',
    cancel: 'Cancel',
    forget: 'Forget',
    updated: 'Updated',
  },
  'amount-pad': {
    amount: 'Amount',
    keypad: 'Keypad',
    delete: 'Delete',
    decimal: 'Decimal point',
  },
  'slide-to-confirm': {
    hint: 'Slide to the end, or press the right arrow key to the end, to confirm.',
    confirmed: 'Confirmed',
  },
  'save-button': {
    save: 'Save',
    saved: (collection: string) => `Saved to ${collection}`,
    choose: 'Choose a collection',
    savedTo: 'Saved to',
    newCollection: 'New collection',
    create: 'Create',
    remove: 'Remove from saved',
  },
  'cart-button': {
    add: 'Add',
    quantity: (item: string) => `Quantity of ${item}`,
    increase: 'Add one',
    decrease: 'Remove one',
    remove: 'Remove from cart',
    inCart: (count: number) => `${count} in cart`,
  },
  'undo-button': {
    undo: (seconds: number) => `Undo, ${seconds}s left`,
    done: 'Done',
  },
  'tip-selector': {
    tip: 'Tip',
    percent: (percent: number) => `${percent}%`,
    tipAmount: 'Tip',
    total: 'Total',
    roundUp: 'Round up the total',
  },
  'seat-map': {
    map: 'Seats',
    screen: 'Screen',
    seat: (row: string, number: number, state: 'available' | 'taken' | 'selected') =>
      `Row ${row}, seat ${number}, ${state === 'available' ? 'free' : state}`,
    stranded: (seats: string[]) =>
      seats.length === 1
        ? `Seat ${seats[0]} would be left on its own.`
        : `Seats ${seats.join(', ')} would be left on their own.`,
    legend: { available: 'Free', selected: 'Yours', taken: 'Taken' },
  },
  'slot-picker': {
    day: 'Day',
    meeting: (from: string, to: string) => `Meeting from ${from} to ${to}`,
    resize: 'Meeting length',
    hostTime: (from: string, to: string, zone: string) => `${from} – ${to} for the host (${zone})`,
    busy: 'Busy',
  },
  'timezone-planner': {
    dial: 'Meeting time',
    meeting: (time: string) => `Meeting at ${time}`,
    parts: { work: 'Working', awake: 'Off work', asleep: 'Asleep' },
    allWorking: 'Everyone is in working hours.',
    outside: (count: number) =>
      count === 1
        ? '1 person is outside working hours.'
        : `${count} people are outside working hours.`,
  },
  'boarding-pass': {
    passenger: 'Passenger',
    flight: 'Flight',
    gate: 'Gate',
    boards: 'Boards',
    departs: 'Departs',
    seat: 'Seat',
    changed: (field: string, from: string, to: string) => `${field} changed from ${from} to ${to}`,
  },
  'currency-transfer': {
    rate: (from: string, rate: string, to: string) => `1 ${from} = ${rate} ${to}`,
    reference: 'Reference',
    stepState: (state: 'done' | 'current' | 'next') =>
      state === 'done' ? 'done' : state === 'current' ? 'in progress' : 'to come',
  },
  'team-selector': {
    seats: 'Seats',
    more: 'Add a seat',
    fewer: 'Remove a seat',
    per: 'per month',
    hint: 'Drag sideways or use the arrow keys to change it.',
  },
  'location-picker': {
    map: 'Pickup point',
    finding: 'Finding the address…',
    pickup: (address: string) => `Pickup at ${address}`,
    hint: 'Move the map to place the pin. The arrow keys move it too.',
  },
  'receipt-printer': {
    receipt: 'Receipt',
    total: 'Total',
    tear: 'Tear off',
    printing: 'Printing…',
    hint: 'Pull the receipt down to tear it off, or use the Tear off button.',
  },
  'bell-button': {
    subscribe: 'Subscribe',
    subscribed: 'Subscribed',
  },
  'particle-button': {
    working: 'Working…',
    done: 'Done',
    failed: 'Something went wrong',
  },
  'tear-button': {
    hint: 'Drag the stub away to tear it off, or hold Space or Enter.',
    confirmed: 'Confirmed',
  },
  'pull-cord': {
    light: 'Light',
  },
  'marking-menu': {
    hint: 'Press and hold, then move toward an item and let go. Or press Enter and use the arrow keys.',
  },
  toolbar: {
    toolbar: 'Tools',
    move: 'Move the toolbar: drag it, or press Shift and an arrow key, to another edge.',
    more: (tool: string) => `More ${tool} tools`,
  },
  'profile-dropdown': {
    account: (name: string) => `Account: ${name}`,
    switchAccount: 'Switch account',
    status: 'Status',
    statuses: { online: 'Online', away: 'Away', busy: 'Do not disturb' },
    theme: 'Theme',
    themes: { light: 'Light', dark: 'Dark', system: 'System' },
    signOut: 'Hold to sign out',
  },
  'morph-popover': {
    close: 'Close',
    submit: 'Send',
    sending: 'Sending…',
    done: 'Sent',
  },
  'stack-panel': {
    back: (to: string) => `Back to ${to}`,
  },
  'morphic-navbar': {
    nav: 'Main',
  },
  'scroll-index': {
    index: 'On this page',
  },
  'spoiler-text': {
    reveal: 'Spoiler, press to reveal',
  },
  'liquid-gauge': {
    valueText: (value: string, max: string) => `${value} of ${max}`,
  },
  'uptime-card': {
    up: 'Operational',
    degraded: 'Degraded',
    down: 'Outage',
    uptime: (share: string) => `${share} uptime`,
    day: (date: string, status: string, incidents: number) =>
      `${date}, ${status}${incidents ? `, ${incidents} incident${incidents === 1 ? '' : 's'}` : ''}`,
    noIncidents: 'No incidents this day.',
    ago: (days: number) => `${days} days ago`,
    today: 'Today',
  },
  'focal-point-picker': {
    focalPoint: 'Focal point',
    position: (x: number, y: number) => `${x}% across, ${y}% down`,
    crops: 'Crops',
  },
  'photo-straighten': {
    straighten: 'Straighten',
    degrees: (angle: string) => `${angle} degrees`,
    reset: 'Reset',
  },
  'clip-trimmer': {
    start: 'Trim start',
    end: 'Trim end',
    play: 'Play',
    pause: 'Pause',
    kept: (length: string) => `${length} kept`,
  },
  'synced-transcript': {
    transcript: 'Transcript',
    jump: (time: string) => `Play from ${time}`,
    follow: 'Back to the current word',
  },
  'avatar-picker': {
    name: 'Name',
    flip: 'Flip to the other avatar',
    shuffle: 'Shuffle',
  },
  'page-flip': {
    book: 'Book',
    previous: 'Previous page',
    next: 'Next page',
    pages: (from: number, to: number, total: number) =>
      from === to ? `Page ${from} of ${total}` : `Pages ${from}–${to} of ${total}`,
  },
  'contact-sheet': {
    frame: (n: number, alt: string, mark: 'pick' | 'strike' | null) =>
      `Frame ${n}, ${alt}${mark === 'pick' ? ', circled' : mark === 'strike' ? ', struck' : ''}`,
    picked: (n: number) => `${n} circled`,
  },
  'vinyl-card': {
    play: 'Play',
    pause: 'Pause',
    seek: 'Seek',
  },
  'tag-input': {
    remove: (tag: string) => `Remove ${tag}`,
    max: (max: number) => `Up to ${plural(max, 'tag', 'tags')}.`,
    duplicate: (tag: string) => `${tag} is already added.`,
    added: (tags: string) => `Added ${tags}.`,
    removed: (tag: string) => `Removed ${tag}.`,
  },
  terminal: {
    replay: 'Replay',
  },
  'theme-switch': {
    darkMode: 'Dark mode',
  },
  'three-viewer': {
    reset: 'Reset view',
    zoomIn: 'Zoom in',
    zoomOut: 'Zoom out',
    autoRotate: 'Auto-rotate',
    views: 'Camera views',
    viewFront: 'Front view',
    viewBack: 'Back view',
    viewLeft: 'Left view',
    viewRight: 'Right view',
    viewTop: 'Top view',
    viewIso: 'Isometric view',
    wireframe: 'Toggle wireframe',
    background: 'Toggle background',
    screenshot: 'Capture screenshot',
    fullscreen: 'Toggle fullscreen',
  },
  'time-picker': {
    hour: 'Hours',
    minute: 'Minutes',
    second: 'Seconds',
    period: 'AM/PM',
    list: 'Choose a time',
    empty: 'Empty',
  },
  toast: {
    region: 'Notifications',
    close: 'Close',
  },
  tour: {
    next: 'Next',
    back: 'Back',
    done: 'Done',
    skip: 'Skip tour',
    exit: 'Exit',
    progress: (current: number, total: number) => `${current} of ${total}`,
  },
  'tree-view': {
    loadFailed: 'could not load, open to retry',
  },
  'tweet-card': {
    reply: 'Reply',
    repost: 'Repost',
    like: 'Like',
    views: 'Views',
    verified: 'Verified account',
    quoted: 'Quoted tweet',
  },
  'usage-meter': {
    warning: 'Almost full',
    over: (overage: string) => `Over by ${overage}`,
    amount: (used: string, limit: string) => `${used} of ${limit}`,
    valueText: (used: string, limit: string) => `${used} of ${limit} used`,
    almostFull: 'almost full',
    overLimit: (overage: string) => `over the limit by ${overage}`,
    free: 'Free',
  },
  'video-player': {
    player: 'Video player',
    play: 'Play',
    pause: 'Pause',
    replay: 'Play again',
    mute: 'Mute',
    unmute: 'Unmute',
    volume: 'Volume',
    seek: 'Seek',
    fullscreen: 'Full screen',
    exitFullscreen: 'Exit full screen',
    pictureInPicture: 'Picture in picture',
    captions: 'Captions',
    speed: (rate: number) => `Playback speed ${rate}×`,
    progress: (current: string, total: string) => `${current} of ${total}`,
  },
  'voice-orb': {
    idle: 'Voice assistant, idle',
    listening: 'Voice assistant, listening',
    thinking: 'Voice assistant, thinking',
    speaking: 'Voice assistant, speaking',
  },
} satisfies LabelsPack
