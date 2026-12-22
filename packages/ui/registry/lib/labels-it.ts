import type { LabelsPack } from '@/lib/labels'

/*
 * Every component in Italian, for `<LabelsProvider labels={it} locale="it">`. Standard Italian,
 * so it reads well from Milan to Palermo; copy it and change any word you like. Components you
 * have not installed are simply never read.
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
  if (count <= 0) return `a ${Math.round(delta.x)}, ${Math.round(delta.y)} pixel dall'inizio`
  const at = `in posizione ${to.index + 1} di ${count}`
  return to.containerId && to.containerId !== from.containerId ? `${at} in ${to.containerId}` : at
}

const drag = {
  start: (context: DragContext) =>
    context.count > 0
      ? `Hai preso ${context.id}, ${place(context)}. Usa le frecce per spostarlo, Spazio o Invio per rilasciarlo ed Esc per annullare.`
      : `Hai preso ${context.id}. Usa le frecce per spostarlo, Spazio o Invio per rilasciarlo ed Esc per annullare.`,
  move: (context: DragContext) => `${context.id} ora è ${place(context)}.`,
  drop: (context: DragContext) => `Hai rilasciato ${context.id} ${place(context)}.`,
  cancel: (context: DragContext) =>
    `Trascinamento di ${context.id} annullato, di nuovo ${place(context)}.`,
}

export const it = {
  'activity-heatmap': {
    grid: (from: string, to: string) => `Attività dal ${from} al ${to}`,
    day: (value: string, date: string) => `${date}: ${value}`,
    none: 'nessuna',
    less: 'Meno',
    more: 'Più',
  },
  'agent-metro-map': {
    map: 'Mappa degli agenti',
    status: { pending: 'Da fare', running: 'In corso', done: 'Fatto', error: 'Non riuscito' },
    handoff: (agent: string) => `passa il lavoro a ${agent}`,
  },
  'alert-dialog': {
    confirm: 'Continua',
    cancel: 'Annulla',
  },
  'announcement-bar': {
    region: 'Annunci',
    previous: 'Messaggio precedente',
    next: 'Messaggio successivo',
    play: 'Riprendi i messaggi',
    pause: 'Metti in pausa i messaggi',
    dismiss: 'Chiudi',
    position: (current: number, count: number) => `${current} di ${count}:`,
    endsIn: (days: number, hours: number, minutes: number) =>
      `Termina tra ${[days > 0 && plural(days, 'giorno', 'giorni'), hours > 0 && plural(hours, 'ora', 'ore'), plural(minutes, 'minuto', 'minuti')].filter(Boolean).join(' ')}`,
    days: (days: number) => `${days} g`,
  },
  'avatar-group': {
    group: (names: string[], more: number) =>
      more > 0
        ? `${names.join(', ')} e altri ${more}`
        : names.length > 1
          ? `${names.slice(0, -1).join(', ')} e ${names[names.length - 1]}`
          : (names[0] ?? 'Nessuno'),
    showMore: (count: number) => `Mostra altri ${count}`,
    overflow: 'Altre persone',
    andMore: (count: number) => `e altri ${count}`,
  },
  'billing-toggle': {
    group: 'Periodo di fatturazione',
    monthly: 'Mensile',
    yearly: 'Annuale',
    save: (percent: string) => `Risparmi il ${percent}`,
  },
  breadcrumb: {
    nav: 'Percorso di navigazione',
    more: 'Altro',
    showMore: (count: number) => `Mostra altri ${count}`,
  },
  calendar: {
    previousMonth: 'Mese precedente',
    nextMonth: 'Mese successivo',
  },
  'card-stack': {
    region: 'Schede',
    carousel: 'carosello',
    slide: 'diapositiva',
    position: (index: number, count: number) => `${index} di ${count}`,
  },
  carousel: {
    carousel: 'carosello',
    items: (label?: string) => (label ? `Elementi di ${label}` : 'Elementi del carosello'),
    previous: 'Precedente',
    next: 'Successivo',
    goTo: (index: number, count: number) => `Vai all'elemento ${index} di ${count}`,
    position: (index: number, count: number) => `Elemento ${index} di ${count}`,
    play: 'Avvia lo scorrimento automatico',
    pause: 'Metti in pausa lo scorrimento automatico',
  },
  chart: {
    empty: 'Nessun dato',
    summary: (series: string[], points: number, from?: string, to?: string) =>
      `${series.join(', ')}, ${plural(points, 'punto', 'punti')}${points ? `, da ${from} a ${to}` : ''}`,
    barChart: (summary: string) => `Grafico a barre di ${summary}`,
    lineChart: (summary: string) => `Grafico a linee di ${summary}`,
  },
  'chat-thread': {
    messages: 'Messaggi',
    jumpToLatest: "Vai all'ultimo",
    newMessages: 'Nuovi messaggi',
    you: 'Tu',
    reactions: 'Reazioni',
    addReaction: 'Aggiungi una reazione',
    reactWith: (emoji: string) => `Reagisci con ${emoji}`,
    seenBy: (names: string) => `Visto da ${names}`,
    typing: (names: string, count: number) =>
      count > 2
        ? `${count} persone stanno scrivendo`
        : `${names} ${count === 1 ? 'sta' : 'stanno'} scrivendo`,
    message: 'Messaggio',
    attach: 'Allega file',
    attachments: 'Allegati',
    remove: (name: string) => `Rimuovi ${name}`,
    send: 'Invia',
    sending: 'Invio in corso…',
    notSent: 'Non inviato',
  },
  'code-block': {
    wrap: 'A capo automatico',
    copy: 'Copia il codice',
    copied: 'Copiato',
    code: (language?: string) => (language ? `Codice ${language}` : 'Codice'),
    showLess: 'Mostra meno',
    showAll: (lines: number) => `Mostra tutte le ${lines} righe`,
  },
  'code-comparison': {
    before: 'Prima',
    after: 'Dopo',
    copy: 'Copia codice',
    copied: 'Copiato',
    diff: 'Modifiche',
  },
  'color-picker': {
    area: 'Saturazione e luminosità',
    areaRole: 'cursore 2D',
    areaValue: (saturation: number, brightness: number) =>
      `Saturazione ${saturation}%, luminosità ${brightness}%`,
    hue: 'Tonalità',
    alpha: 'Opacità',
    format: 'Formato colore',
    input: 'Valore del colore',
    eyeDropper: 'Preleva un colore dallo schermo',
    swatches: 'Colori salvati',
    addSwatch: 'Salva questo colore',
    contrast: 'Contrasto',
    passes: 'Superato',
    fails: 'Non superato',
  },
  combobox: {
    placeholder: 'Seleziona…',
    search: 'Cerca…',
    empty: 'Nessun risultato.',
  },
  command: {
    title: 'Menu dei comandi',
    description: 'Cerca un comando o una pagina',
  },
  'comment-thread': {
    title: 'Commenti',
    placeholder: 'Aggiungi un commento',
    comment: 'Commenta',
    cancel: 'Annulla',
    addReaction: 'Aggiungi una reazione',
    reactWith: (emoji: string) => `Reagisci con ${emoji}`,
    you: 'Tu',
    commentBy: (name?: string) => `Commento di ${name ?? 'utente sconosciuto'}`,
    unknown: 'Sconosciuto',
    edited: '(modificato)',
    moreActions: 'Altre azioni',
    edit: 'Modifica',
    delete: 'Elimina',
    editPlaceholder: 'Modifica il commento',
    save: 'Salva',
    reply: 'Rispondi',
    replyPlaceholder: 'Scrivi una risposta',
    showReplies: (count: number) => `Mostra ${plural(count, 'risposta', 'risposte')}`,
    hideReplies: (count: number) => `Nascondi ${count === 1 ? 'la risposta' : 'le risposte'}`,
    repliesTo: (name?: string) => `Risposte a ${name ?? 'un commento'}`,
    resolved: 'Risolto',
    resolve: 'Risolvi',
    reopen: 'Riapri',
    empty: 'Ancora nessun commento.',
    resolvedNotice: 'Questa discussione è risolta.',
    reopenToReply: 'Riaprila per rispondere.',
    deleteTitle: 'Eliminare questo commento?',
    deleteDescription: "L'operazione non può essere annullata.",
    deleteWithReplies:
      "Verranno eliminate anche le risposte. L'operazione non può essere annullata.",
  },
  compare: {
    slider: 'Confronta',
  },
  'confirm-morph': {
    question: 'Confermi?',
    confirm: 'Conferma',
    cancel: 'Annulla',
    pending: 'Elaborazione…',
    success: 'Fatto',
    error: 'Qualcosa è andato storto',
    undo: 'Annulla',
  },
  'cookie-consent': {
    region: 'Consenso ai cookie',
    message:
      'Usiamo i cookie per far funzionare questo sito. Con il tuo permesso li usiamo anche per misurare il traffico e personalizzare gli annunci.',
    acceptAll: 'Accetta tutti',
    rejectAll: 'Rifiuta tutti',
    customize: 'Personalizza',
    preferencesTitle: 'Preferenze dei cookie',
    preferencesDescription:
      'Scegli quali cookie possiamo usare. Puoi cambiare idea in qualsiasi momento.',
    save: 'Salva preferenze',
    necessary: 'Necessari',
    necessaryDescription:
      'Servono al funzionamento del sito, come l’accesso e il salvataggio delle impostazioni.',
    alwaysOn: 'Sempre attivi',
    analytics: 'Statistiche',
    analyticsDescription: 'Ci aiutano a capire come viene usato il sito per migliorarlo.',
    marketing: 'Marketing',
    marketingDescription: 'Usati per mostrarti annunci pertinenti su altri siti.',
  },
  'copy-button': {
    copy: 'Copia',
    copied: 'Copiato',
    failed: 'Impossibile copiare',
  },
  'credit-card': {
    summary: (brand: string, last4: string) =>
      last4 ? `Carta ${brand} che termina con ${last4}` : `Carta ${brand}`,
    holder: 'Titolare',
    expires: 'Scade',
    namePlaceholder: 'Nome completo',
    number: 'Numero di carta',
    name: 'Nome sulla carta',
    expiry: 'Scadenza',
    cvc: 'Codice di sicurezza',
    cvcHint: (digits: number, onFront: boolean) =>
      onFront ? `${digits} cifre sul fronte, sopra il numero` : `${digits} cifre sul retro`,
    invalidNumber: 'Controlla il numero della carta',
    missingName: 'Inserisci il nome riportato sulla carta',
    invalidExpiry: 'Usa il MM/AA della carta',
    expired: 'Questa carta è scaduta',
    invalidCvc: (digits: number) => `Inserisci il codice di ${digits} cifre`,
  },
  'data-table': {
    search: 'Cerca…',
    reset: 'Reimposta',
    resetFilters: 'Reimposta i filtri',
    empty: 'Nessun risultato.',
    selectAll: 'Seleziona tutte le righe',
    selectRow: (name?: string) => `Seleziona ${name || 'la riga'}`,
    sortHint: 'Fai clic per ordinare, Maiusc+clic per ordinare per più colonne',
    results: (count: number, total?: number) =>
      `${plural(count, 'risultato', 'risultati')}${total === undefined ? '' : ` di ${total}`}`,
    selected: (count: number, total: number) =>
      `${count} di ${total} ${count === 1 ? 'selezionata' : 'selezionate'}`,
    pages: 'Pagine',
    pageOf: (page: number, count: number) => `Pagina ${page} di ${count}`,
    previousPage: 'Pagina precedente',
    nextPage: 'Pagina successiva',
    filterSelected: (count: number) => `${count} selezionati`,
    clearFilter: 'Rimuovi il filtro',
  },
  'date-picker': {
    placeholder: 'Scegli una data',
    rangePlaceholder: 'Scegli un intervallo',
  },
  'date-range-picker': {
    placeholder: 'Scegli un intervallo',
    apply: 'Applica',
    cancel: 'Annulla',
    presets: 'Intervalli rapidi',
    today: 'Oggi',
    yesterday: 'Ieri',
    last7Days: 'Ultimi 7 giorni',
    last30Days: 'Ultimi 30 giorni',
    thisMonth: 'Questo mese',
    lastMonth: 'Mese scorso',
    thisYear: "Quest'anno",
  },
  dialog: {
    close: 'Chiudi',
  },
  'dot-matrix-loader': {
    loading: 'Caricamento',
  },
  draggable: {
    draggable: 'trascinabile',
    panel: 'pannello',
    handle: 'Sposta il pannello',
    ...drag,
  },
  drawer: {
    close: 'Chiudi',
    resize: 'Ridimensiona il pannello',
    dragToClose: 'Trascina per chiudere',
  },
  dropzone: {
    prompt: (multiple: boolean) =>
      multiple
        ? 'Trascina qui i file o premi per sceglierli'
        : 'Trascina qui un file o premi per sceglierlo',
    maxSize: (size: string) => `fino a ${size} ciascuno`,
    maxFiles: (count: number) => `al massimo ${count} file`,
    anyFile: 'Qualsiasi file',
    notAccepted: (name: string) => `${name} non è di un tipo accettato.`,
    tooLarge: (name: string, size: string) => `${name} supera ${size}.`,
    tooMany: (name: string, limit: number) =>
      limit === 1
        ? `${name} non è stato aggiunto: un solo file alla volta.`
        : `${name} non è stato aggiunto: al massimo ${limit} file alla volta.`,
    added: (count: number) => `${plural(count, 'file aggiunto', 'file aggiunti')}.`,
    rejected: (count: number) => `${plural(count, 'file rifiutato', 'file rifiutati')}:`,
    noFiles: 'Nessun file.',
  },
  'donut-chart': {
    total: 'Totale',
    summary: (slices: string[], caption: string, total: string) =>
      `Grafico ad anello, ${slices.join(', ')}. ${caption} ${total}.`,
  },
  'dotted-map': {
    map: 'Mappa del mondo',
  },
  'expandable-card': {
    close: 'Chiudi',
  },
  'funnel-chart': {
    summary: (stages: number) => `Grafico a imbuto, ${stages} ${stages === 1 ? 'fase' : 'fasi'}`,
    conversion: (percent: string) => `${percent} della fase precedente`,
  },
  gallery: {
    open: (index: number, alt?: string) => (alt ? `Apri ${alt}` : `Apri l'immagine ${index}`),
    image: (index: number, count: number) => `Immagine ${index} di ${count}`,
    help: "Usa le frecce per passare da un'immagine all'altra ed Esc per chiudere.",
    close: 'Chiudi',
    previous: 'Immagine precedente',
    next: 'Immagine successiva',
    show: (index: number) => `Mostra l'immagine ${index}`,
  },
  'generation-placeholder': {
    generating: 'Generazione…',
  },
  globe: {
    globe: 'Mappamondo 3D interattivo',
  },
  'histogram-slider': {
    minimum: 'Minimo',
    maximum: 'Massimo',
    count: (count: number) => `${count} ${count === 1 ? 'risultato' : 'risultati'}`,
  },
  'hold-to-confirm': {
    hint: 'Tieni premuto per confermare.',
    confirmed: 'Confermato',
  },
  'inline-edit': {
    placeholder: 'Vuoto',
    saveError: 'Impossibile salvare. Riprova.',
    saving: 'Salvataggio…',
    saved: 'Salvato',
  },
  'json-viewer': {
    search: 'Cerca chiavi e valori',
    match: (current: number, total: number) => `${current} di ${total}`,
    noMatches: 'Nessuna corrispondenza',
    expandAll: 'Espandi tutto',
    collapseAll: 'Comprimi tutto',
    tree: 'JSON',
    size: (count: number, type: 'array' | 'object') =>
      type === 'array' ? plural(count, 'elemento', 'elementi') : plural(count, 'chiave', 'chiavi'),
    array: 'array',
    object: 'oggetto',
    showMore: (count: number) => `Mostra altri ${count}`,
    left: (count: number) => (count === 1 ? 'ne resta 1' : `ne restano ${count}`),
    copyValue: (path: string) => `Copia il valore di ${path}`,
    copyPath: (path: string) => `Copia il percorso ${path}`,
    copyValueHint: 'Copia il valore (c)',
    copyPathHint: 'Copia il percorso (p)',
    valueCopied: 'Valore copiato',
    pathCopied: 'Percorso copiato',
  },
  kanban: {
    card: 'elemento ordinabile',
    ...drag,
  },
  kbd: {
    command: 'Comando',
    control: 'Ctrl',
    windows: 'Windows',
    option: 'Opzione',
    alt: 'Alt',
    shift: 'Maiuscole',
    return: 'A capo',
    enter: 'Invio',
    delete: 'Elimina',
    forwardDelete: 'Canc',
    backspace: 'Backspace',
    escape: 'Esc',
    tab: 'Tab',
    space: 'Spazio',
    capsLock: 'Bloc Maiusc',
    upArrow: 'Freccia su',
    downArrow: 'Freccia giù',
    leftArrow: 'Freccia sinistra',
    rightArrow: 'Freccia destra',
    pageUp: 'Pagina su',
    pageDown: 'Pagina giù',
    home: 'Inizio',
    end: 'Fine',
    plus: 'Più',
  },
  map: {
    map: 'Mappa',
    zoomIn: 'Ingrandisci',
    zoomOut: 'Riduci',
    close: 'Chiudi',
  },
  'mention-input': {
    empty: 'Nessuna corrispondenza',
    suggestions: 'Suggerimenti',
    count: (count: number, label?: string) => `${count} ${label ?? 'suggerimenti'}`,
  },
  'metric-card': {
    loading: 'Caricamento',
    up: 'In aumento',
    down: 'In calo',
    noChange: 'Invariato',
  },
  'morph-select': {
    placeholder: 'Scegli un’opzione',
  },
  'multi-select': {
    placeholder: 'Seleziona…',
    search: 'Cerca…',
    empty: 'Nessun risultato.',
    selectAll: 'Seleziona tutto',
    clear: 'Cancella la selezione',
    remove: (label: string) => `Rimuovi ${label}`,
    noneSelected: 'Nessuna selezione',
    selected: (count: number, labels: string) =>
      `${count} ${count === 1 ? 'selezionato' : 'selezionati'}: ${labels}`,
  },
  navbar: {
    menu: 'Menu',
    openMenu: 'Apri il menu',
    siteNavigation: 'Navigazione del sito',
    primary: 'Principale',
    more: 'Altro',
    morePages: 'Altre pagine',
  },
  'notification-center': {
    title: 'Notifiche',
    unread: (label: string, count: number) =>
      `${label}, ${count} ${count === 1 ? 'non letta' : 'non lette'}`,
    markAsRead: 'Segna come letta',
    unreadDot: 'Non letta',
    allTab: 'Tutte',
    unreadTab: 'Non lette',
    markAllAsRead: 'Segna tutte come lette',
    caughtUp: 'Sei in pari',
    caughtUpHint: "Nessuna novità dall'ultima volta.",
    empty: 'Nessuna notifica',
    emptyHint: 'Le nuove attività appariranno qui.',
  },
  'number-field': {
    decrement: 'Diminuisci',
    increment: 'Aumenta',
  },
  'og-preview': {
    preview: (title: string) => `Anteprima di ${title}`,
  },
  'onboarding-checklist': {
    title: 'Per iniziare',
    progress: (done: number, total: number) => `${done} di ${total} completate`,
    complete: 'Tutto fatto. Sei pronto per iniziare.',
    expand: 'Mostra attività',
    collapse: 'Nascondi attività',
    dismiss: 'Chiudi',
    taskDone: 'Fatto:',
    taskTodo: 'Da fare:',
  },
  pagination: {
    nav: 'Paginazione',
    previous: 'Precedente',
    next: 'Successiva',
    previousPage: 'Vai alla pagina precedente',
    nextPage: 'Vai alla pagina successiva',
    page: (page: number) => `Pagina ${page}`,
    morePages: 'Altre pagine',
    pageOf: (page: number, count: number) => `Pagina ${page} di ${count}`,
  },
  questionnaire: {
    previous: 'Indietro',
    next: 'Avanti',
    skip: 'Salta',
    submit: 'Invia',
    required: 'Rispondi a questa domanda.',
    progress: (current: number, total: number) => `Domanda ${current} di ${total}`,
  },
  'password-field': {
    reveal: 'Mostra la password',
    strength: 'Sicurezza della password',
    empty: 'Vuota',
    weak: 'Debole',
    fair: 'Discreta',
    good: 'Buona',
    strong: 'Forte',
    avoidCommon: 'Evita password e parole comuni.',
    useLength: 'Usa almeno 12 caratteri.',
    avoidSequences: 'Evita sequenze come abcd o 1234.',
    avoidRepeats: 'Evita di ripetere lo stesso carattere.',
    mixCharacters: 'Combina maiuscole, numeri o simboli.',
    addLength: 'Con qualche carattere in più sarebbe forte.',
    ruleLength: 'Almeno 12 caratteri',
    ruleCase: 'Una minuscola e una maiuscola',
    ruleNumber: 'Un numero',
    ruleSymbol: 'Un simbolo',
  },
  'phone-input': {
    country: 'Paese',
    search: 'Cerca un paese…',
    empty: 'Nessun paese trovato.',
  },
  'radar-chart': {
    average: 'Media',
    summary: (series: string[], axes: string[]) =>
      `Grafico radar di ${series.join(', ')} su ${axes.join(', ')}`,
  },
  'radial-bar-chart': {
    summary: (rings: string[]) => `Grafico a barre radiali, ${rings.join(', ')}`,
  },
  rating: {
    value: (value: number, max: number) => `${value} su ${max} stelle`,
  },
  'reorderable-grid': {
    tile: 'elemento della griglia',
    ...drag,
  },
  'resizable-panels': {
    handle: 'Ridimensiona i pannelli',
  },
  'rich-text-editor': {
    placeholder: "Scrivi qualcosa o premi '/' per i blocchi…",
    editor: 'Editor',
    formatting: 'Formattazione',
    blocks: 'Blocchi',
    linkPlaceholder: 'Incolla o digita un link',
    linkAddress: 'Indirizzo del link',
    applyLink: 'Applica il link',
    removeLink: 'Rimuovi il link',
    bold: 'Grassetto',
    italic: 'Corsivo',
    underline: 'Sottolineato',
    strikethrough: 'Barrato',
    code: 'Codice',
    link: 'Link',
    heading: 'Titolo',
    bulletedList: 'Elenco puntato',
    numberedList: 'Elenco numerato',
    quote: 'Citazione',
    text: 'Testo',
    heading1: 'Titolo 1',
    heading2: 'Titolo 2',
    heading3: 'Titolo 3',
    divider: 'Separatore',
  },
  safari: {
    search: 'Cerca o inserisci nome del sito web',
  },
  'sankey-chart': {
    summary: (nodes: string[]) => `Diagramma di Sankey dei flussi tra ${nodes.join(', ')}`,
    link: (source: string, target: string, value: string) => `${source} verso ${target}: ${value}`,
  },
  'scratch-reveal': {
    hint: 'Gratta per scoprire',
    reveal: 'Mostra il contenuto nascosto',
  },
  'scroll-progress': {
    backToTop: "Torna all'inizio",
  },
  'search-field': {
    placeholder: 'Cerca…',
    clear: 'Cancella la ricerca',
  },
  'shortcut-recorder': {
    placeholder: 'Registra una scorciatoia',
    recording: 'Premi una combinazione di tasti',
    taken: 'Questa scorciatoia è già in uso',
  },
  sidebar: {
    menu: 'Menu',
    navigation: 'Navigazione',
    toggle: 'Mostra o nascondi la barra laterale',
  },
  'signature-pad': {
    pad: 'Firma',
    strokes: (count: number) => plural(count, 'tratto', 'tratti'),
    empty: 'vuota',
    undo: 'Annulla',
    clear: 'Cancella',
    replay: 'Riproduci',
    placeholder: 'Firma qui',
  },
  sortable: {
    item: 'elemento ordinabile',
    ...drag,
  },
  'sound-toggle': {
    sounds: "Suoni dell'interfaccia",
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
      `Andamento di ${plural(count, 'valore', 'valori')}${first !== undefined && last !== undefined ? `, da ${first} a ${last}` : ''}, minimo ${low}, massimo ${high}`,
    empty: 'Nessun dato',
  },
  spinner: {
    loading: 'Caricamento',
  },
  'split-button': {
    more: 'Altre opzioni',
  },
  stepper: {
    complete: 'completato',
    current: 'passaggio corrente',
    upcoming: 'non iniziato',
    error: 'contiene un errore',
    stepOf: (step: number, count: number) => `Passaggio ${step} di ${count}`,
  },
  'swipe-actions': {
    moreActions: (label: string) => `Altre azioni per ${label}`,
  },
  stories: {
    tray: 'Storie',
    group: (name: string, unseen: boolean) => (unseen ? `${name}, nuove storie` : name),
    story: (name: string, index: number, total: number) => `${name}, storia ${index} di ${total}`,
    previous: 'Storia precedente',
    next: 'Storia successiva',
    pause: 'Pausa',
    play: 'Riproduci',
    mute: 'Disattiva audio',
    unmute: 'Attiva audio',
    close: 'Chiudi storie',
  },
  'swipe-deck': {
    deck: 'Schede',
    like: 'Mi piace',
    nope: 'No',
    superLike: 'Super like',
    undo: 'Annulla',
    result: (direction: 'left' | 'right' | 'up') =>
      direction === 'right' ? 'Piaciuta' : direction === 'left' ? 'Scartata' : 'Super like',
  },
  'trace-waterfall': {
    trace: 'Traccia',
    kind: {
      llm: 'LLM',
      tool: 'Strumento',
      retrieval: 'Recupero',
      http: 'HTTP',
      custom: 'Personalizzato',
    },
    error: 'Non riuscito',
    timing: (duration: string, offset: string) => `${duration}, inizia a +${offset}`,
    total: (duration: string) => `Totale ${duration}`,
  },
  'treemap-chart': {
    summary: (items: string[]) => `Mappa ad albero di ${items.join(', ')}`,
  },
  'vertical-feed': {
    feed: 'Feed',
    captions: 'Sottotitoli. Spostali con le frecce; Inizio li rimette a posto.',
  },
  'model-selector': {
    models: 'Modello',
    effort: 'Impegno',
    trigger: (model: string, effort?: string) =>
      effort ? `Modello: ${model}, impegno ${effort}` : `Modello: ${model}`,
  },
  'prompt-input': {
    placeholder: 'Chiedi qualsiasi cosa…',
    attach: 'Allega file',
    remove: (name: string) => `Rimuovi ${name}`,
    send: 'Invia',
    stop: 'Interrompi',
    tools: 'Strumenti',
    commands: 'Comandi',
  },
  'voice-input': {
    record: 'Registra un messaggio vocale',
    stop: 'Ferma la registrazione',
    play: 'Riproduci',
    pause: 'Pausa',
    discard: 'Scarta',
    send: 'Invia',
    recording: (time: string) => `Registrazione, ${time}`,
    denied: 'Il microfono non è disponibile.',
  },
  'agent-steps': {
    steps: 'Passaggi',
    working: (elapsed: string) => `Al lavoro… ${elapsed}`,
    finished: (elapsed: string) => `Fatto in ${elapsed}`,
    status: { pending: 'Da fare', running: 'In corso', done: 'Fatto', error: 'Non riuscito' },
    log: 'Log',
  },
  'tool-approval': {
    calls: 'Chiamate agli strumenti',
    ask: (name: string) => `Consentire ${name}?`,
    approve: 'Approva',
    deny: 'Rifiuta',
    destructive: 'Non si può annullare. Tieni premuto per approvare.',
    status: {
      pending: 'In attesa',
      running: 'In corso',
      done: 'Fatto',
      denied: 'Rifiutata',
      error: 'Non riuscita',
    },
  },
  'context-meter': {
    trigger: (percent: number) => `Finestra di contesto piena al ${percent}%`,
    title: 'Finestra di contesto',
    usage: (used: string, limit: string) => `${used} di ${limit} token`,
    compact: 'Compatta',
    nearlyFull: 'Quasi piena. Compattare riassume i turni più vecchi per fare spazio.',
  },
  citations: {
    chip: (index: number, title: string) => `Fonte ${index}: ${title}`,
    reading: (count: number) => `Lettura di ${count} ${count === 1 ? 'fonte' : 'fonti'}`,
  },
  'diff-review': {
    files: 'File modificati',
    accept: 'Accetta',
    reject: 'Rifiuta',
    undo: 'Annulla',
    acceptAll: 'Accetta tutto',
    changes: (added: number, removed: number) => `${added} aggiunte, ${removed} rimosse`,
    writing: 'Scrittura…',
    decision: { accepted: 'Accettato', rejected: 'Rifiutato' },
  },
  'autocomplete-input': {
    hint: (suggestion: string) =>
      `Suggerimento: ${suggestion}. Tab lo accetta, la freccia destra una parola.`,
  },
  'token-alternatives': {
    token: (text: string, percent: number) =>
      `${text.trim()}, probabile al ${percent}%. Mostra alternative`,
    options: 'Altre parole considerate',
  },
  'chat-branches': {
    conversation: 'Conversazione',
    tree: 'Versioni',
    node: (depth: number, version: number, of: number) =>
      `Messaggio ${depth}, versione ${version} di ${of}`,
    version: (index: number, total: number) => `Versione ${index} di ${total}`,
    previous: 'Versione precedente',
    next: 'Versione successiva',
    edit: 'Modifica',
    save: 'Salva e invia',
    cancel: 'Annulla',
  },
  'agent-lanes': {
    scrub: 'Tempo dell’esecuzione',
    runningAt: (time: string) => `In corso a ${time}`,
    idle: 'Niente in corso',
    live: 'Dal vivo',
  },
  'rewrite-selection': {
    text: 'Testo. Seleziona delle parole per riscriverle.',
    instruction: 'Come riscrivere la selezione',
    placeholder: 'Riscrivi la selezione…',
    rewrite: 'Riscrivi',
    accept: 'Accetta',
    discard: 'Scarta',
    retry: 'Riprova',
    writing: 'Riscrittura…',
    review: 'Rivedi la riscrittura',
    added: 'aggiunto',
    removed: 'rimosso',
  },
  'message-queue': {
    queue: (count: number) => (count === 1 ? '1 messaggio in coda' : `${count} messaggi in coda`),
    placeholder: 'Invia un messaggio…',
    send: 'Invia',
    queueIt: 'Metti in coda',
    sendNow: 'Invia ora',
    edit: 'Modifica',
    save: 'Salva',
    remove: 'Rimuovi',
    moveUp: 'Sposta su',
    moveDown: 'Sposta giù',
  },
  'redact-prompt': {
    placeholder: 'Scrivi un prompt…',
    preview: 'Cosa vede il modello',
    show: 'Mostra cosa vede il modello',
    hide: 'Nascondi cosa vede il modello',
    masked: (count: number) => (count === 1 ? '1 valore nascosto' : `${count} valori nascosti`),
    kinds: {
      email: 'Email',
      phone: 'Telefono',
      card: 'Numero di carta',
      key: 'Chiave API',
      term: 'Nome',
    },
  },
  'memory-list': {
    title: 'Memoria',
    count: (count: number) => (count === 1 ? '1 cosa ricordata' : `${count} cose ricordate`),
    empty: 'Ancora niente di salvato. Quello che impara su di te compare qui.',
    edit: 'Modifica',
    save: 'Salva',
    cancel: 'Annulla',
    forget: 'Dimentica',
    updated: 'Aggiornato',
  },
  'amount-pad': {
    amount: 'Importo',
    keypad: 'Tastierino',
    delete: 'Cancella',
    decimal: 'Virgola',
  },
  'slide-to-confirm': {
    hint: 'Scorri fino in fondo, o usa la freccia destra fino in fondo, per confermare.',
    confirmed: 'Confermato',
  },
  'save-button': {
    save: 'Salva',
    saved: (collection: string) => `Salvato in ${collection}`,
    choose: 'Scegli una raccolta',
    savedTo: 'Salvato in',
    newCollection: 'Nuova raccolta',
    create: 'Crea',
    remove: 'Rimuovi dai salvati',
  },
  'cart-button': {
    add: 'Aggiungi',
    quantity: (item: string) => `Quantità di ${item}`,
    increase: 'Aggiungine uno',
    decrease: 'Togline uno',
    remove: 'Rimuovi dal carrello',
    inCart: (count: number) => `${count} nel carrello`,
  },
  'undo-button': {
    undo: (seconds: number) => `Annulla, ${seconds} s rimasti`,
    done: 'Fatto',
  },
  'tip-selector': {
    tip: 'Mancia',
    percent: (percent: number) => `${percent}%`,
    tipAmount: 'Mancia',
    total: 'Totale',
    roundUp: 'Arrotonda il totale',
  },
  'seat-map': {
    map: 'Posti',
    screen: 'Schermo',
    seat: (row: string, number: number, state: 'available' | 'taken' | 'selected') =>
      `Fila ${row}, posto ${number}, ${state === 'available' ? 'libero' : state === 'taken' ? 'occupato' : 'scelto'}`,
    stranded: (seats: string[]) =>
      seats.length === 1
        ? `Il posto ${seats[0]} resterebbe isolato.`
        : `I posti ${seats.join(', ')} resterebbero isolati.`,
    legend: { available: 'Libero', selected: 'I tuoi', taken: 'Occupato' },
  },
  'slot-picker': {
    day: 'Giorno',
    meeting: (from: string, to: string) => `Riunione dalle ${from} alle ${to}`,
    resize: 'Durata della riunione',
    hostTime: (from: string, to: string, zone: string) =>
      `${from} – ${to} per chi ospita (${zone})`,
    busy: 'Occupato',
  },
  'timezone-planner': {
    dial: 'Orario della riunione',
    meeting: (time: string) => `Riunione alle ${time}`,
    parts: { work: 'Al lavoro', awake: 'Fuori orario', asleep: 'Dorme' },
    allWorking: 'Sono tutti in orario di lavoro.',
    outside: (count: number) =>
      count === 1 ? '1 persona è fuori orario.' : `${count} persone sono fuori orario.`,
  },
  'boarding-pass': {
    passenger: 'Passeggero',
    flight: 'Volo',
    gate: 'Gate',
    boards: 'Imbarco',
    departs: 'Partenza',
    seat: 'Posto',
    changed: (field: string, from: string, to: string) => `${field} cambiato da ${from} a ${to}`,
  },
  'currency-transfer': {
    rate: (from: string, rate: string, to: string) => `1 ${from} = ${rate} ${to}`,
    reference: 'Riferimento',
    stepState: (state: 'done' | 'current' | 'next') =>
      state === 'done' ? 'fatto' : state === 'current' ? 'in corso' : 'da fare',
  },
  'team-selector': {
    seats: 'Postazioni',
    more: 'Aggiungi una postazione',
    fewer: 'Togli una postazione',
    per: 'al mese',
    hint: 'Trascina di lato o usa le frecce per cambiarlo.',
  },
  'location-picker': {
    map: 'Punto di ritiro',
    finding: 'Ricerca dell’indirizzo…',
    pickup: (address: string) => `Ritiro in ${address}`,
    hint: 'Sposta la mappa per posizionare il segnaposto. Anche le frecce la spostano.',
  },
  'receipt-printer': {
    receipt: 'Scontrino',
    total: 'Totale',
    tear: 'Strappa',
    printing: 'Stampa in corso…',
    hint: 'Tira lo scontrino verso il basso per strapparlo, o usa il pulsante Strappa.',
  },
  'bell-button': {
    subscribe: 'Iscriviti',
    subscribed: 'Iscritto',
  },
  'particle-button': {
    working: 'In corso…',
    done: 'Fatto',
    failed: 'Qualcosa è andato storto',
  },
  'tear-button': {
    hint: 'Trascina la matrice per staccarla, o tieni premuto Spazio o Invio.',
    confirmed: 'Confermato',
  },
  'pull-cord': {
    light: 'Luce',
  },
  'marking-menu': {
    hint: 'Tieni premuto, muoviti verso una voce e rilascia. Oppure premi Invio e usa le frecce.',
  },
  toolbar: {
    toolbar: 'Strumenti',
    move: 'Sposta la barra: trascinala, o premi Maiusc e una freccia, verso un altro bordo.',
    more: (tool: string) => `Altri strumenti ${tool}`,
  },
  'profile-dropdown': {
    account: (name: string) => `Account: ${name}`,
    switchAccount: 'Cambia account',
    status: 'Stato',
    statuses: { online: 'Online', away: 'Assente', busy: 'Non disturbare' },
    theme: 'Tema',
    themes: { light: 'Chiaro', dark: 'Scuro', system: 'Sistema' },
    signOut: 'Tieni premuto per uscire',
  },
  'morph-popover': {
    close: 'Chiudi',
    submit: 'Invia',
    sending: 'Invio…',
    done: 'Inviato',
  },
  'stack-panel': {
    back: (to: string) => `Torna a ${to}`,
  },
  'morphic-navbar': {
    nav: 'Principale',
  },
  'scroll-index': {
    index: 'In questa pagina',
  },
  'spoiler-text': {
    reveal: 'Spoiler, premi per vederlo',
  },
  'liquid-gauge': {
    valueText: (value: string, max: string) => `${value} su ${max}`,
  },
  'uptime-card': {
    up: 'Operativo',
    degraded: 'Degradato',
    down: 'Interruzione',
    uptime: (share: string) => `${share} di disponibilità`,
    day: (date: string, status: string, incidents: number) =>
      `${date}, ${status}${incidents ? `, ${incidents} ${incidents === 1 ? 'incidente' : 'incidenti'}` : ''}`,
    noIncidents: 'Nessun incidente in questo giorno.',
    ago: (days: number) => `${days} giorni fa`,
    today: 'Oggi',
  },
  'focal-point-picker': {
    focalPoint: 'Punto focale',
    position: (x: number, y: number) => `${x}% in orizzontale, ${y}% in verticale`,
    crops: 'Ritagli',
  },
  'photo-straighten': {
    straighten: 'Raddrizza',
    degrees: (angle: string) => `${angle} gradi`,
    reset: 'Ripristina',
  },
  'clip-trimmer': {
    start: 'Inizio del taglio',
    end: 'Fine del taglio',
    play: 'Riproduci',
    pause: 'Pausa',
    kept: (length: string) => `${length} mantenuti`,
  },
  'synced-transcript': {
    transcript: 'Trascrizione',
    jump: (time: string) => `Riproduci da ${time}`,
    follow: 'Torna alla parola corrente',
  },
  'avatar-picker': {
    name: 'Nome',
    flip: 'Gira sull’altro avatar',
    shuffle: 'Mescola',
  },
  'page-flip': {
    book: 'Libro',
    previous: 'Pagina precedente',
    next: 'Pagina successiva',
    pages: (from: number, to: number, total: number) =>
      from === to ? `Pagina ${from} di ${total}` : `Pagine ${from}–${to} di ${total}`,
  },
  'contact-sheet': {
    frame: (n: number, alt: string, mark: 'pick' | 'strike' | null) =>
      `Fotogramma ${n}, ${alt}${mark === 'pick' ? ', cerchiato' : mark === 'strike' ? ', barrato' : ''}`,
    picked: (n: number) => `${n} ${n === 1 ? 'cerchiato' : 'cerchiati'}`,
  },
  'vinyl-card': {
    play: 'Riproduci',
    pause: 'Pausa',
    seek: 'Posizione',
  },
  'tag-input': {
    remove: (tag: string) => `Rimuovi ${tag}`,
    max: (max: number) => `Fino a ${plural(max, 'etichetta', 'etichette')}.`,
    duplicate: (tag: string) => `${tag} è già presente.`,
    added: (tags: string) => `Aggiunte: ${tags}.`,
    removed: (tag: string) => `Rimossa: ${tag}.`,
  },
  terminal: {
    replay: 'Riproduci di nuovo',
  },
  'theme-switch': {
    darkMode: 'Modalità scura',
  },
  'three-viewer': {
    reset: 'Reimposta vista',
    zoomIn: 'Ingrandisci',
    zoomOut: 'Riduci',
    autoRotate: 'Rotazione automatica',
    views: 'Viste fotocamera',
    viewFront: 'Vista frontale',
    viewBack: 'Vista posteriore',
    viewLeft: 'Vista sinistra',
    viewRight: 'Vista destra',
    viewTop: 'Vista dall’alto',
    viewIso: 'Vista isometrica',
    wireframe: 'Attiva/disattiva wireframe',
    background: 'Cambia sfondo',
    screenshot: 'Cattura schermata',
    fullscreen: 'Schermo intero',
  },
  'time-picker': {
    hour: 'Ore',
    minute: 'Minuti',
    second: 'Secondi',
    period: 'AM/PM',
    list: 'Scegli un orario',
    empty: 'Vuoto',
  },
  toast: {
    region: 'Notifiche',
    close: 'Chiudi',
  },
  tour: {
    next: 'Avanti',
    back: 'Indietro',
    done: 'Fine',
    skip: 'Salta il tour',
    exit: 'Esci',
    progress: (current: number, total: number) => `${current} di ${total}`,
  },
  'tree-view': {
    loadFailed: 'impossibile caricare, aprilo per riprovare',
  },
  'tweet-card': {
    reply: 'Rispondi',
    repost: 'Ripubblica',
    like: 'Mi piace',
    views: 'Visualizzazioni',
    verified: 'Account verificato',
    quoted: 'Post citato',
  },
  'usage-meter': {
    warning: 'Quasi pieno',
    over: (overage: string) => `Superato di ${overage}`,
    amount: (used: string, limit: string) => `${used} di ${limit}`,
    valueText: (used: string, limit: string) => `${used} di ${limit} utilizzati`,
    almostFull: 'quasi pieno',
    overLimit: (overage: string) => `oltre il limite di ${overage}`,
    free: 'Libero',
  },
  'video-player': {
    player: 'Lettore video',
    play: 'Riproduci',
    pause: 'Pausa',
    replay: 'Riproduci di nuovo',
    mute: 'Disattiva audio',
    unmute: 'Attiva audio',
    volume: 'Volume',
    seek: 'Posizione',
    fullscreen: 'Schermo intero',
    exitFullscreen: 'Esci da schermo intero',
    pictureInPicture: 'Picture in picture',
    captions: 'Sottotitoli',
    speed: (rate: number) => `Velocità ${rate}×`,
    progress: (current: string, total: string) => `${current} di ${total}`,
  },
  'voice-orb': {
    idle: 'Assistente vocale, inattivo',
    listening: 'Assistente vocale, in ascolto',
    thinking: 'Assistente vocale, sta pensando',
    speaking: 'Assistente vocale, sta parlando',
  },
} satisfies LabelsPack
