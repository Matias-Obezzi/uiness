import type { LabelsPack } from '@/lib/labels'

/*
 * Every component in French, for `<LabelsProvider labels={fr} locale="fr">`. Standard French,
 * so it reads well from Paris to Montréal; copy it and change any word you like. Components
 * you have not installed are simply never read. A no-break space goes before « : ? ! % » and
 * inside « », as French typography asks, so a line never starts with one of them.
 */

/** French counts 0 and 1 as singular: « 0 fichier », « 1 fichier », « 2 fichiers ». */
const plural = (n: number, one: string, many: string) => `${n} ${n < 2 ? one : many}`

/** « de » before a word, « d’ » before a vowel, as French elides it. */
const of = (word: string) => (/^[aeiouàâäéèêëîïôöùûü]/i.test(word) ? `d’${word}` : `de ${word}`)

/** What the drag and drop components tell screen readers, the shape of `AnnouncementContext`. */
interface DragContext {
  id: string
  from: { containerId: string; index: number }
  to: { containerId: string; index: number }
  count: number
  delta: { x: number; y: number }
}

const place = ({ to, from, count, delta }: DragContext) => {
  if (count <= 0) return `${Math.round(delta.x)}, ${Math.round(delta.y)} pixels du point de départ`
  const at = `la position ${to.index + 1} sur ${count}`
  return to.containerId && to.containerId !== from.containerId ? `${at} dans ${to.containerId}` : at
}

const drag = {
  start: (context: DragContext) =>
    context.count > 0
      ? `${context.id} saisi, à ${place(context)}. Utilisez les flèches pour le déplacer, Espace ou Entrée pour le déposer et Échap pour annuler.`
      : `${context.id} saisi. Utilisez les flèches pour le déplacer, Espace ou Entrée pour le déposer et Échap pour annuler.`,
  move: (context: DragContext) => `${context.id} déplacé à ${place(context)}.`,
  drop: (context: DragContext) => `${context.id} déposé à ${place(context)}.`,
  cancel: (context: DragContext) =>
    `Déplacement de ${context.id} annulé, retour à ${place(context)}.`,
}

export const fr = {
  'activity-heatmap': {
    grid: (from: string, to: string) => `Activité du ${from} au ${to}`,
    day: (value: string, date: string) => `${date} : ${value}`,
    none: 'aucune activité',
    less: 'Moins',
    more: 'Plus',
  },
  'agent-metro-map': {
    map: 'Carte des agents',
    status: { pending: 'À faire', running: 'En cours', done: 'Terminé', error: 'Échec' },
    handoff: (agent: string) => `transmet à ${agent}`,
  },
  'alert-dialog': {
    confirm: 'Continuer',
    cancel: 'Annuler',
  },
  'announcement-bar': {
    region: 'Annonces',
    previous: 'Message précédent',
    next: 'Message suivant',
    play: 'Reprendre les messages',
    pause: 'Mettre en pause les messages',
    dismiss: 'Fermer',
    position: (current: number, count: number) => `${current} sur ${count} :`,
    endsIn: (days: number, hours: number, minutes: number) =>
      `Se termine dans ${[days > 0 && plural(days, 'jour', 'jours'), hours > 0 && plural(hours, 'heure', 'heures'), plural(minutes, 'minute', 'minutes')].filter(Boolean).join(' ')}`,
    days: (days: number) => `${days} j`,
  },
  'area-chart': {
    areaChart: (summary: string) => `Graphique en aires de ${summary}`,
  },
  attachments: {
    attachments: 'Pièces jointes',
    remove: (name: string) => `Retirer ${name}`,
    retry: (name: string) => `Réessayer ${name}`,
    uploading: (name: string) => `Envoi de ${name}`,
  },
  'audio-player': {
    player: 'Lecteur audio',
    play: 'Lire',
    pause: 'Pause',
    seek: 'Position',
    speed: (rate: number) => `Vitesse ${rate}×`,
    progress: (current: string, total: string) => `${current} sur ${total}`,
  },
  'avatar-group': {
    group: (names: string[], more: number) =>
      more > 0
        ? `${names.join(', ')} et ${plural(more, 'autre', 'autres')}`
        : names.length > 1
          ? `${names.slice(0, -1).join(', ')} et ${names[names.length - 1]}`
          : (names[0] ?? 'Personne'),
    showMore: (count: number) => `Afficher ${count} de plus`,
    overflow: 'Autres personnes',
    andMore: (count: number) => `et ${plural(count, 'autre', 'autres')}`,
  },
  'billing-toggle': {
    group: 'Période de facturation',
    monthly: 'Mensuel',
    yearly: 'Annuel',
    save: (percent: string) => `Économisez ${percent}`,
  },
  'bottom-sheet': {
    handle: 'Hauteur du panneau',
    height: (percent: number) => `${percent} %`,
  },
  breadcrumb: {
    nav: 'Fil d’Ariane',
    more: 'Plus',
    showMore: (count: number) => `Afficher ${count} de plus`,
  },
  'bullet-chart': {
    poor: 'Faible',
    ok: 'Correct',
    good: 'Bon',
    target: 'Cible',
    summary: (rows: number) => `Graphique à puces de ${rows} ${rows === 1 ? 'mesure' : 'mesures'}`,
    row: (label: string, value: string, band: string, target?: string) =>
      `${label} : ${value}, ${band}${target === undefined ? '' : `, cible ${target}`}`,
  },
  calendar: {
    previousMonth: 'Mois précédent',
    nextMonth: 'Mois suivant',
  },
  'candlestick-chart': {
    open: 'Ouverture',
    high: 'Plus haut',
    low: 'Plus bas',
    close: 'Clôture',
    volume: 'Volume',
    summary: (candles: number, from: string, to: string, first: string, last: string) =>
      `Graphique en chandeliers de ${candles} ${candles === 1 ? 'bougie' : 'bougies'} du ${from} au ${to}, ouverture à ${first} et clôture à ${last}`,
    candle: (
      date: string,
      open: string,
      high: string,
      low: string,
      close: string,
      up: boolean,
      volume?: string,
    ) =>
      `${date} : ${up ? 'hausse' : 'baisse'}, ouverture ${open}, plus haut ${high}, plus bas ${low}, clôture ${close}${volume ? `, volume ${volume}` : ''}`,
  },
  'card-stack': {
    region: 'Cartes',
    carousel: 'carrousel',
    slide: 'diapositive',
    position: (index: number, count: number) => `${index} sur ${count}`,
  },
  carousel: {
    carousel: 'carrousel',
    items: (label?: string) => (label ? `Éléments ${of(label)}` : 'Éléments du carrousel'),
    previous: 'Précédent',
    next: 'Suivant',
    goTo: (index: number, count: number) => `Aller à l’élément ${index} sur ${count}`,
    position: (index: number, count: number) => `Élément ${index} sur ${count}`,
    play: 'Lancer le défilement automatique',
    pause: 'Mettre en pause le défilement automatique',
  },
  cascader: {
    placeholder: 'Sélectionner…',
    search: 'Rechercher…',
    empty: 'Aucun résultat.',
  },
  chart: {
    empty: 'Aucune donnée',
    summary: (series: string[], points: number, from?: string, to?: string) =>
      `${series.join(', ')}, ${plural(points, 'point', 'points')}${points ? `, de ${from} à ${to}` : ''}`,
    barChart: (summary: string) => `Graphique en barres ${of(summary)}`,
    lineChart: (summary: string) => `Graphique en courbes ${of(summary)}`,
  },
  'chat-thread': {
    messages: 'Messages',
    jumpToLatest: 'Aller au plus récent',
    newMessages: 'Nouveaux messages',
    you: 'Vous',
    reactions: 'Réactions',
    addReaction: 'Ajouter une réaction',
    reactWith: (emoji: string) => `Réagir avec ${emoji}`,
    seenBy: (names: string) => `Vu par ${names}`,
    typing: (names: string, count: number) =>
      count > 2
        ? `${count} personnes sont en train d’écrire`
        : `${names} ${count < 2 ? 'est' : 'sont'} en train d’écrire`,
    message: 'Message',
    attach: 'Joindre des fichiers',
    attachments: 'Pièces jointes',
    remove: (name: string) => `Retirer ${name}`,
    send: 'Envoyer',
    sending: 'Envoi…',
    notSent: 'Non envoyé',
  },
  'chord-chart': {
    largest: 'Flux le plus important',
    summary: (groups: string[]) => `Diagramme d'accords des flux entre ${groups.join(', ')}`,
    flow: (source: string, target: string, value: string) => `${source} vers ${target} : ${value}`,
    totals: (sent: string, received: string) => `Envoie ${sent}, reçoit ${received}`,
  },
  'code-block': {
    wrap: 'Retour à la ligne automatique',
    copy: 'Copier le code',
    copied: 'Copié',
    code: (language?: string) => (language ? `Code ${language}` : 'Code'),
    showLess: 'Afficher moins',
    showAll: (lines: number) => `Afficher les ${lines} lignes`,
  },
  'code-comparison': {
    before: 'Avant',
    after: 'Après',
    copy: 'Copier le code',
    copied: 'Copié',
    diff: 'Modifications',
  },
  'code-editor': {
    editor: 'Éditeur de code',
    hint: 'Tab indente. Appuyez sur Échap, puis Tab, pour sortir.',
  },
  'color-picker': {
    area: 'Saturation et luminosité',
    areaRole: 'curseur 2D',
    areaValue: (saturation: number, brightness: number) =>
      `Saturation ${saturation} %, luminosité ${brightness} %`,
    hue: 'Teinte',
    alpha: 'Opacité',
    format: 'Format de couleur',
    input: 'Valeur de la couleur',
    eyeDropper: 'Prélever une couleur à l’écran',
    swatches: 'Couleurs enregistrées',
    addSwatch: 'Enregistrer cette couleur',
    contrast: 'Contraste',
    passes: 'Conforme',
    fails: 'Non conforme',
  },
  combobox: {
    placeholder: 'Sélectionner…',
    search: 'Rechercher…',
    empty: 'Aucun résultat.',
  },
  command: {
    title: 'Menu des commandes',
    description: 'Rechercher une commande ou une page',
  },
  'comment-thread': {
    title: 'Commentaires',
    placeholder: 'Ajouter un commentaire',
    comment: 'Commenter',
    cancel: 'Annuler',
    addReaction: 'Ajouter une réaction',
    reactWith: (emoji: string) => `Réagir avec ${emoji}`,
    you: 'Vous',
    commentBy: (name?: string) => (name ? `Commentaire ${of(name)}` : 'Commentaire anonyme'),
    unknown: 'Inconnu',
    edited: '(modifié)',
    moreActions: 'Plus d’actions',
    edit: 'Modifier',
    delete: 'Supprimer',
    editPlaceholder: 'Modifier le commentaire',
    save: 'Enregistrer',
    reply: 'Répondre',
    replyPlaceholder: 'Écrire une réponse',
    showReplies: (count: number) => `Afficher ${plural(count, 'réponse', 'réponses')}`,
    hideReplies: (count: number) => `Masquer ${count < 2 ? 'la réponse' : 'les réponses'}`,
    repliesTo: (name?: string) => `Réponses à ${name ?? 'un commentaire'}`,
    resolved: 'Résolu',
    resolve: 'Résoudre',
    reopen: 'Rouvrir',
    empty: 'Aucun commentaire pour l’instant.',
    resolvedNotice: 'Ce fil est résolu.',
    reopenToReply: 'Rouvrez-le pour répondre.',
    deleteTitle: 'Supprimer ce commentaire ?',
    deleteDescription: 'Cette action est irréversible.',
    deleteWithReplies: 'Ses réponses seront aussi supprimées. Cette action est irréversible.',
  },
  compare: {
    slider: 'Comparer',
  },
  'confirm-morph': {
    question: 'Êtes-vous sûr ?',
    confirm: 'Confirmer',
    cancel: 'Annuler',
    pending: 'En cours…',
    success: 'Terminé',
    error: 'Une erreur est survenue',
    undo: 'Annuler',
  },
  'cookie-consent': {
    region: 'Consentement aux cookies',
    message:
      'Nous utilisons des cookies pour faire fonctionner ce site. Avec votre accord, nous les utilisons aussi pour mesurer l’audience et personnaliser les publicités.',
    acceptAll: 'Tout accepter',
    rejectAll: 'Tout refuser',
    customize: 'Personnaliser',
    preferencesTitle: 'Préférences de cookies',
    preferencesDescription:
      'Choisissez les cookies que nous pouvons utiliser. Vous pouvez changer d’avis à tout moment.',
    save: 'Enregistrer les préférences',
    necessary: 'Nécessaires',
    necessaryDescription:
      'Indispensables au fonctionnement du site, comme la connexion et la mémorisation de vos réglages.',
    alwaysOn: 'Toujours actifs',
    analytics: 'Mesure d’audience',
    analyticsDescription: 'Nous aident à comprendre l’utilisation du site pour l’améliorer.',
    marketing: 'Marketing',
    marketingDescription: 'Servent à vous montrer des publicités pertinentes sur d’autres sites.',
  },
  'copy-button': {
    copy: 'Copier',
    copied: 'Copié',
    failed: 'Échec de la copie',
  },
  'cover-flow': {
    region: 'Carrousel de pochettes',
    carousel: 'carrousel',
    slide: 'diapositive',
    position: (index: number, count: number) => `${index} sur ${count}`,
  },
  'credit-card': {
    summary: (brand: string, last4: string) =>
      last4 ? `Carte ${brand} se terminant par ${last4}` : `Carte ${brand}`,
    holder: 'Titulaire',
    expires: 'Expire',
    namePlaceholder: 'Nom complet',
    number: 'Numéro de carte',
    name: 'Nom sur la carte',
    expiry: "Date d'expiration",
    cvc: 'Code de sécurité',
    cvcHint: (digits: number, onFront: boolean) =>
      onFront ? `${digits} chiffres au recto, au-dessus du numéro` : `${digits} chiffres au verso`,
    invalidNumber: 'Vérifiez le numéro de carte',
    missingName: 'Saisissez le nom inscrit sur la carte',
    invalidExpiry: 'Utilisez le MM/AA de la carte',
    expired: 'Cette carte a expiré',
    invalidCvc: (digits: number) => `Saisissez le code à ${digits} chiffres`,
  },
  'cron-input': {
    frequency: 'Fréquence',
    minutely: 'Chaque minute',
    hourly: 'Chaque heure',
    daily: 'Chaque jour',
    weekly: 'Chaque semaine',
    monthly: 'Chaque mois',
    custom: 'Personnalisé',
    minute: 'Minute',
    time: 'Heure',
    weekdays: 'Jours de la semaine',
    dayOfMonth: 'Jour du mois',
    expression: 'Expression cron',
    invalid: 'Cinq champs : minute, heure, jour du mois, mois et jour de la semaine.',
    nextRuns: 'Prochaines exécutions',
    never: 'Ne s’exécute jamais.',
    everyMinute: 'chaque minute',
    everyHourAt: (minute: number) => `Chaque heure à la minute ${minute}`,
    everyDayAt: (time: string) => `Chaque jour à ${time}`,
    everyWeekAt: (days: string, time: string) => `Chaque ${days} à ${time}`,
    everyMonthAt: (day: number, time: string) => `Chaque mois le ${day} à ${time}`,
    everyNMinutes: (n: number) => `toutes les ${n} minutes`,
    atMinutes: (minutes: string) => `à la minute ${minutes}`,
    everyNHours: (n: number) => `toutes les ${n} heures`,
    duringHours: (hours: string) => `pendant les heures ${hours}`,
    atTimes: (times: string) => `à ${times}`,
    everyNDays: (n: number) => `tous les ${n} jours`,
    onDays: (days: string) => `le ${days} du mois`,
    onWeekdays: (days: string) => `le ${days}`,
    inMonths: (months: string) => `en ${months}`,
  },
  'data-table': {
    search: 'Rechercher…',
    reset: 'Réinitialiser',
    resetFilters: 'Réinitialiser les filtres',
    empty: 'Aucun résultat.',
    selectAll: 'Sélectionner toutes les lignes',
    selectRow: (name?: string) => `Sélectionner ${name || 'la ligne'}`,
    sortHint: 'Cliquez pour trier, Maj + clic pour trier sur plusieurs colonnes',
    results: (count: number, total?: number) =>
      `${plural(count, 'résultat', 'résultats')}${total === undefined ? '' : ` sur ${total}`}`,
    selected: (count: number, total: number) =>
      `${count} sur ${total} ${count < 2 ? 'sélectionnée' : 'sélectionnées'}`,
    pages: 'Pages',
    pageOf: (page: number, count: number) => `Page ${page} sur ${count}`,
    previousPage: 'Page précédente',
    nextPage: 'Page suivante',
    filterSelected: (count: number) => `${count} ${count < 2 ? 'sélectionné' : 'sélectionnés'}`,
    clearFilter: 'Effacer le filtre',
  },
  'date-picker': {
    placeholder: 'Choisir une date',
    rangePlaceholder: 'Choisir une période',
  },
  'date-range-picker': {
    placeholder: 'Choisir une période',
    apply: 'Appliquer',
    cancel: 'Annuler',
    presets: 'Périodes prédéfinies',
    today: 'Aujourd’hui',
    yesterday: 'Hier',
    last7Days: '7 derniers jours',
    last30Days: '30 derniers jours',
    thisMonth: 'Ce mois-ci',
    lastMonth: 'Le mois dernier',
    thisYear: 'Cette année',
  },
  dialog: {
    close: 'Fermer',
  },
  'dot-matrix-loader': {
    loading: 'Chargement',
  },
  draggable: {
    draggable: 'déplaçable',
    panel: 'panneau',
    handle: 'Déplacer le panneau',
    ...drag,
  },
  drawer: {
    close: 'Fermer',
    resize: 'Redimensionner le panneau',
    dragToClose: 'Faire glisser pour fermer',
  },
  dropzone: {
    prompt: (multiple: boolean) =>
      multiple
        ? 'Déposez des fichiers ici ou appuyez pour les choisir'
        : 'Déposez un fichier ici ou appuyez pour le choisir',
    maxSize: (size: string) => `jusqu’à ${size} chacun`,
    maxFiles: (count: number) => `${plural(count, 'fichier', 'fichiers')} maximum`,
    anyFile: 'Tous types de fichiers',
    notAccepted: (name: string) => `Le type de ${name} n’est pas accepté.`,
    tooLarge: (name: string, size: string) => `${name} dépasse ${size}.`,
    tooMany: (name: string, limit: number) =>
      limit === 1
        ? `${name} n’a pas été ajouté : un seul fichier à la fois.`
        : `${name} n’a pas été ajouté : ${limit} fichiers maximum à la fois.`,
    added: (count: number) => `${plural(count, 'fichier ajouté', 'fichiers ajoutés')}.`,
    rejected: (count: number) => `${plural(count, 'fichier refusé', 'fichiers refusés')} :`,
    noFiles: 'Aucun fichier.',
  },
  'donut-chart': {
    total: 'Total',
    summary: (slices: string[], caption: string, total: string) =>
      `Graphique en anneau, ${slices.join(', ')}. ${caption} ${total}.`,
  },
  'dotted-map': {
    map: 'Carte du monde',
  },
  'emoji-picker': {
    search: 'Rechercher un emoji',
    categories: 'Catégories d’emoji',
    results: 'Résultats de la recherche',
    noResults: 'Aucun emoji trouvé',
    recent: 'Utilisés récemment',
    smileys: 'Smileys',
    people: 'Personnes',
    nature: 'Animaux et nature',
    food: 'Nourriture et boissons',
    travel: 'Voyages et lieux',
    activities: 'Activités',
    objects: 'Objets',
    symbols: 'Symboles',
    flags: 'Drapeaux',
    skinTone: 'Teint',
    toneDefault: 'Par défaut',
    toneLight: 'Clair',
    toneMediumLight: 'Moyennement clair',
    toneMedium: 'Moyen',
    toneMediumDark: 'Moyennement foncé',
    toneDark: 'Foncé',
  },
  'event-calendar': {
    today: 'Aujourd’hui',
    month: 'Mois',
    week: 'Semaine',
    view: 'Vue',
    previousMonth: 'Mois précédent',
    nextMonth: 'Mois suivant',
    previousWeek: 'Semaine précédente',
    nextWeek: 'Semaine suivante',
    more: (count: number) => `+${count} de plus`,
  },
  'expandable-card': {
    close: 'Fermer',
  },
  flashcards: {
    deck: 'Cartes mémoire',
    question: 'Question',
    answer: 'Réponse',
    showAnswer: 'Afficher la réponse',
    again: 'À revoir',
    hard: 'Difficile',
    good: 'Bien',
    easy: 'Facile',
    progress: (done: number, total: number) => `${done} sur ${total} terminées`,
    complete: 'Session terminée',
    summary: (cards: number, reviews: number) =>
      `${cards} ${cards === 1 ? 'carte' : 'cartes'} en ${reviews} ${reviews === 1 ? 'révision' : 'révisions'}`,
    restart: 'Réviser à nouveau',
  },
  'funnel-chart': {
    summary: (stages: number) =>
      `Graphique en entonnoir, ${stages} ${stages === 1 ? 'étape' : 'étapes'}`,
    conversion: (percent: string) => `${percent} de l’étape précédente`,
  },
  gallery: {
    open: (index: number, alt?: string) => (alt ? `Ouvrir ${alt}` : `Ouvrir l’image ${index}`),
    image: (index: number, count: number) => `Image ${index} sur ${count}`,
    help: 'Utilisez les flèches pour passer d’une image à l’autre et Échap pour fermer.',
    close: 'Fermer',
    previous: 'Image précédente',
    next: 'Image suivante',
    show: (index: number) => `Afficher l’image ${index}`,
  },
  'gantt-chart': {
    chart: 'Planning',
    task: 'Tâche',
    start: 'Début',
    end: 'Fin',
    progress: 'Avancement',
    dependsOn: 'Dépend de',
  },
  'generation-placeholder': {
    generating: 'Génération…',
  },
  globe: {
    globe: 'Globe 3D interactif',
  },
  'gooey-menu': {
    trigger: 'Actions',
  },
  'heatmap-chart': {
    highest: 'Maximum',
    none: 'Aucune donnée',
    summary: (rows: number, columns: number, min: string, max: string) =>
      `Carte de chaleur de ${rows} ${rows === 1 ? 'ligne' : 'lignes'} sur ${columns} ${columns === 1 ? 'colonne' : 'colonnes'}, de ${min} à ${max}`,
    cell: (value: string, row: string, column: string) => `${row}, ${column} : ${value}`,
  },
  'histogram-slider': {
    minimum: 'Minimum',
    maximum: 'Maximum',
    count: (count: number) => `${count} ${count <= 1 ? 'résultat' : 'résultats'}`,
  },
  'hold-to-confirm': {
    hint: 'Maintenez appuyé pour confirmer.',
    confirmed: 'Confirmé',
  },
  'horizontal-scroll': {
    region: 'Panneaux',
  },
  'image-cropper': {
    area: 'Zone de recadrage',
    hint: 'Les flèches la déplacent ; Maj avec les flèches la redimensionne.',
    zoom: 'Zoom',
    size: (width: number, height: number) => `${width} sur ${height} pixels`,
  },
  'infinite-grid': {
    region: 'Grille d’images',
  },
  'inline-edit': {
    placeholder: 'Vide',
    saveError: 'Échec de l’enregistrement. Réessayez.',
    saving: 'Enregistrement…',
    saved: 'Enregistré',
  },
  'json-viewer': {
    search: 'Rechercher des clés et des valeurs',
    match: (current: number, total: number) => `${current} sur ${total}`,
    noMatches: 'Aucune correspondance',
    expandAll: 'Tout développer',
    collapseAll: 'Tout réduire',
    tree: 'JSON',
    size: (count: number, type: 'array' | 'object') =>
      type === 'array' ? plural(count, 'élément', 'éléments') : plural(count, 'clé', 'clés'),
    array: 'tableau',
    object: 'objet',
    showMore: (count: number) => `Afficher ${count} de plus`,
    left: (count: number) => plural(count, 'restant', 'restants'),
    copyValue: (path: string) => `Copier la valeur de ${path}`,
    copyPath: (path: string) => `Copier le chemin ${path}`,
    copyValueHint: 'Copier la valeur (c)',
    copyPathHint: 'Copier le chemin (p)',
    valueCopied: 'Valeur copiée',
    pathCopied: 'Chemin copié',
  },
  kanban: {
    card: 'élément triable',
    ...drag,
  },
  kbd: {
    command: 'Commande',
    control: 'Contrôle',
    windows: 'Windows',
    option: 'Option',
    alt: 'Alt',
    shift: 'Maj',
    return: 'Retour',
    enter: 'Entrée',
    delete: 'Supprimer',
    forwardDelete: 'Supprimer vers l’avant',
    backspace: 'Retour arrière',
    escape: 'Échap',
    tab: 'Tabulation',
    space: 'Espace',
    capsLock: 'Verr. Maj',
    upArrow: 'Flèche haut',
    downArrow: 'Flèche bas',
    leftArrow: 'Flèche gauche',
    rightArrow: 'Flèche droite',
    pageUp: 'Page précédente',
    pageDown: 'Page suivante',
    home: 'Début',
    end: 'Fin',
    plus: 'Plus',
  },
  'live-cursors': {
    chat: 'Chat du curseur',
    chatPlaceholder: 'Dites quelque chose',
  },
  'log-viewer': {
    log: 'Journal',
    levels: 'Niveaux',
    debug: 'Débogage',
    info: 'Info',
    warn: 'Avertissements',
    error: 'Erreurs',
    search: 'Rechercher dans les journaux',
    previous: 'Résultat précédent',
    next: 'Résultat suivant',
    matches: (current: number, total: number) => `${current} sur ${total}`,
    noMatches: 'Aucun résultat',
    wrap: 'Retour à la ligne',
    jumpToLatest: 'Aller au plus récent',
    copyLine: 'Copier la ligne',
    empty: 'Aucune ligne',
  },
  map: {
    map: 'Carte',
    zoomIn: 'Zoom avant',
    zoomOut: 'Zoom arrière',
    close: 'Fermer',
  },
  'mask-input': {
    incomplete: 'Remplissez tout le format.',
  },
  'mention-input': {
    empty: 'Aucune correspondance',
    suggestions: 'Suggestions',
    count: (count: number, label?: string) =>
      `${count} ${label ?? (count < 2 ? 'suggestion' : 'suggestions')}`,
  },
  'metric-card': {
    loading: 'Chargement',
    up: 'En hausse',
    down: 'En baisse',
    noChange: 'Inchangé',
  },
  'mind-map': {
    map: 'Carte mentale',
    newNode: 'Nouvelle idée',
    rename: 'Renommer',
    expand: (node: string) => `Déplier ${node}`,
    collapse: (node: string) => `Replier ${node}`,
  },
  'morph-select': {
    placeholder: 'Choisissez une option',
  },
  'multi-select': {
    placeholder: 'Sélectionner…',
    search: 'Rechercher…',
    empty: 'Aucun résultat.',
    selectAll: 'Tout sélectionner',
    clear: 'Effacer la sélection',
    remove: (label: string) => `Retirer ${label}`,
    noneSelected: 'Aucune sélection',
    selected: (count: number, labels: string) =>
      `${count} ${count < 2 ? 'sélectionné' : 'sélectionnés'} : ${labels}`,
  },
  navbar: {
    menu: 'Menu',
    openMenu: 'Ouvrir le menu',
    siteNavigation: 'Navigation du site',
    primary: 'Principale',
    more: 'Plus',
    morePages: 'Plus de pages',
  },
  'network-graph': {
    summary: (nodes: number, links: number) =>
      `Réseau de ${nodes} ${nodes === 1 ? 'nœud' : 'nœuds'} et ${links} ${links === 1 ? 'lien' : 'liens'}`,
    node: (name: string, value: string | undefined, neighbors: string[]) =>
      `${name}${value === undefined ? '' : ` : ${value}`}, ${neighbors.length ? `relié à ${neighbors.join(', ')}` : 'aucun lien'}`,
  },
  'node-graph': {
    graph: 'Diagramme de flux',
    node: 'nœud',
    input: (port: string, node: string) => `Entrée ${port} de ${node}`,
    output: (port: string, node: string) => `Sortie ${port} de ${node}`,
    edge: (source: string, target: string) => `Connexion de ${source} à ${target}`,
  },
  'notification-center': {
    title: 'Notifications',
    unread: (label: string, count: number) =>
      `${label}, ${count} non ${count < 2 ? 'lue' : 'lues'}`,
    markAsRead: 'Marquer comme lue',
    unreadDot: 'Non lue',
    allTab: 'Toutes',
    unreadTab: 'Non lues',
    markAllAsRead: 'Tout marquer comme lu',
    caughtUp: 'Vous êtes à jour',
    caughtUpHint: 'Rien de nouveau depuis votre dernière visite.',
    empty: 'Aucune notification',
    emptyHint: 'Les nouvelles activités apparaîtront ici.',
  },
  'nps-survey': {
    question: 'Quelle est la probabilité que vous nous recommandiez à un ami ou un collègue ?',
    low: 'Pas du tout probable',
    high: 'Très probable',
    followUp: (score: number) =>
      score <= 6
        ? 'Que devrions-nous améliorer en priorité ?'
        : score <= 8
          ? 'Que faudrait-il pour que ce soit un 10 ?'
          : 'Qu’appréciez-vous le plus ?',
    submit: 'Envoyer',
    thanks: 'Merci pour votre avis !',
  },
  'number-field': {
    decrement: 'Diminuer',
    increment: 'Augmenter',
  },
  'og-preview': {
    preview: (title: string) => `Aperçu de ${title}`,
  },
  'onboarding-checklist': {
    title: 'Premiers pas',
    progress: (done: number, total: number) => `${done} sur ${total} terminées`,
    complete: 'Tout est prêt. Vous pouvez commencer.',
    expand: 'Afficher les tâches',
    collapse: 'Masquer les tâches',
    dismiss: 'Fermer',
    taskDone: 'Terminé :',
    taskTodo: 'À faire :',
  },
  pagination: {
    nav: 'Pagination',
    previous: 'Précédent',
    next: 'Suivant',
    previousPage: 'Aller à la page précédente',
    nextPage: 'Aller à la page suivante',
    page: (page: number) => `Page ${page}`,
    morePages: 'Plus de pages',
    pageOf: (page: number, count: number) => `Page ${page} sur ${count}`,
  },
  poll: {
    vote: 'Voter',
    votes: (count: number) => `${count} ${count === 1 ? 'vote' : 'votes'}`,
    endsIn: (time: string) => `Se termine ${time}`,
    closed: 'Résultats finaux',
    yourVote: 'Votre vote',
  },
  presence: {
    group: (count: number) =>
      new Intl.PluralRules('fr').select(count) === 'one'
        ? `${count} personne ici`
        : `${count} personnes ici`,
    follow: (name: string) => `Suivre ${name}`,
    online: 'En ligne',
    away: 'Absent',
    showMore: (count: number) => `Afficher ${count} de plus`,
    everyone: 'Tout le monde ici',
    typing: (names: string[]) =>
      names.length === 1
        ? `${names[0]} écrit…`
        : names.length === 2
          ? `${names[0]} et ${names[1]} écrivent…`
          : `${names[0]} et ${names.length - 1} autres écrivent…`,
  },
  'pull-to-refresh': {
    refresh: 'Actualiser',
    refreshing: 'Actualisation',
    refreshed: 'À jour',
  },
  'qr-scanner': {
    intro: 'Scannez un QR code ou un code-barres avec la caméra, ou importez-en une photo.',
    start: 'Allumer la caméra',
    stop: 'Éteindre la caméra',
    upload: 'Importer une image',
    camera: 'Caméra',
    cameraName: (n: number) => `Caméra ${n}`,
    torch: 'Lampe torche',
    preview: 'Aperçu de la caméra',
    aim: 'Pointez la caméra vers un code',
    found: (value: string) => `Lu : ${value}`,
    notFound: 'Aucun code trouvé dans cette image.',
    unsupported:
      'Ce navigateur ne sait pas lire les QR codes ni les codes-barres. Essayez Chrome sur Android ou sur Mac.',
    denied:
      'L’accès à la caméra est bloqué. Autorisez-le dans les paramètres du site, ou importez une image.',
    noCamera: 'Aucune caméra trouvée. Importez plutôt une image.',
    failed: 'La caméra n’a pas pu démarrer. Importez plutôt une image.',
  },
  questionnaire: {
    previous: 'Précédent',
    next: 'Suivant',
    skip: 'Passer',
    submit: 'Envoyer',
    required: 'Veuillez répondre à cette question.',
    progress: (current: number, total: number) => `Question ${current} sur ${total}`,
  },
  'password-field': {
    reveal: 'Afficher le mot de passe',
    strength: 'Robustesse du mot de passe',
    empty: 'Vide',
    weak: 'Faible',
    fair: 'Moyen',
    good: 'Bon',
    strong: 'Fort',
    avoidCommon: 'Évitez les mots de passe et les mots courants.',
    useLength: 'Utilisez au moins 12 caractères.',
    avoidSequences: 'Évitez les suites comme abcd ou 1234.',
    avoidRepeats: 'Évitez de répéter le même caractère.',
    mixCharacters: 'Mélangez majuscules, chiffres ou symboles.',
    addLength: 'Quelques caractères de plus le rendraient fort.',
    ruleLength: 'Au moins 12 caractères',
    ruleCase: 'Une minuscule et une majuscule',
    ruleNumber: 'Un chiffre',
    ruleSymbol: 'Un symbole',
  },
  'phone-input': {
    country: 'Pays',
    search: 'Rechercher un pays…',
    empty: 'Aucun pays trouvé.',
  },
  'radar-chart': {
    average: 'Moyenne',
    summary: (series: string[], axes: string[]) =>
      `Graphique radar de ${series.join(', ')} sur ${axes.join(', ')}`,
  },
  'radial-bar-chart': {
    summary: (rings: string[]) => `Graphique à barres radiales, ${rings.join(', ')}`,
  },
  rating: {
    value: (value: number, max: number) => `${value} sur ${max} étoiles`,
  },
  'reaction-bar': {
    reactions: 'Réactions',
    addReaction: 'Ajouter une réaction',
    you: 'vous',
    reactedBy: (names: string, emoji: string) => `${emoji} de ${names}`,
  },
  reasoning: {
    thinking: 'Réflexion…',
    thoughtFor: (seconds: number) => `A réfléchi ${seconds} s`,
    thought: 'Réflexion',
  },
  'reorderable-grid': {
    tile: 'élément de la grille',
    ...drag,
  },
  'resizable-panels': {
    handle: 'Redimensionner les panneaux',
  },
  'rich-text-editor': {
    placeholder: 'Écrivez quelque chose ou tapez « / » pour insérer un bloc…',
    editor: 'Éditeur',
    formatting: 'Mise en forme',
    blocks: 'Blocs',
    linkPlaceholder: 'Collez ou saisissez un lien',
    linkAddress: 'Adresse du lien',
    applyLink: 'Appliquer le lien',
    removeLink: 'Supprimer le lien',
    bold: 'Gras',
    italic: 'Italique',
    underline: 'Souligné',
    strikethrough: 'Barré',
    code: 'Code',
    link: 'Lien',
    heading: 'Titre',
    bulletedList: 'Liste à puces',
    numberedList: 'Liste numérotée',
    quote: 'Citation',
    text: 'Texte',
    heading1: 'Titre 1',
    heading2: 'Titre 2',
    heading3: 'Titre 3',
    divider: 'Séparateur',
  },
  safari: {
    search: 'Rechercher ou entrer le nom du site',
  },
  'sankey-chart': {
    summary: (nodes: string[]) => `Diagramme de Sankey des flux entre ${nodes.join(', ')}`,
    link: (source: string, target: string, value: string) => `${source} vers ${target} : ${value}`,
  },
  'scatter-chart': {
    points: 'Points',
    summary: (series: string[], points: number) =>
      `Nuage de points de ${series.join(', ')}, ${points} ${points === 1 ? 'point' : 'points'}`,
    trend: (series: string, slope: string) => `Pente de la tendance de ${series} : ${slope}`,
  },
  'scratch-reveal': {
    hint: 'Grattez pour découvrir',
    reveal: 'Afficher le contenu masqué',
  },
  'scroll-progress': {
    backToTop: 'Retour en haut',
  },
  'search-field': {
    placeholder: 'Rechercher…',
    clear: 'Effacer la recherche',
  },
  'share-dialog': {
    title: 'Partager',
    emails: 'Ajouter des personnes par e-mail',
    invalidEmail: 'Saisissez des adresses e-mail valides, séparées par des virgules.',
    inviteRole: 'Rôle des personnes invitées',
    invite: 'Inviter',
    people: 'Personnes ayant accès',
    roleOf: (name: string) => `Rôle de ${name}`,
    viewer: 'Lecteur',
    commenter: 'Commentateur',
    editor: 'Éditeur',
    owner: 'Propriétaire',
    remove: 'Retirer l’accès',
    generalAccess: 'Accès général',
    restricted: 'Limité',
    anyone: 'Toute personne disposant du lien',
    restrictedHint: 'Seules les personnes ayant accès peuvent l’ouvrir.',
    anyoneHint: 'Toute personne sur internet disposant du lien peut l’ouvrir.',
    access: 'Qui peut ouvrir le lien',
    linkRole: 'Rôle des personnes disposant du lien',
    copyLink: 'Copier le lien',
    share: 'Partager',
    embed: 'Intégrer',
    embedCode: 'Code d’intégration',
    copyCode: 'Copier le code',
    done: 'OK',
  },
  'shortcut-recorder': {
    placeholder: 'Enregistrer un raccourci',
    recording: 'Appuyez sur une combinaison de touches',
    taken: 'Ce raccourci est déjà utilisé',
  },
  'shortcuts-dialog': {
    title: 'Raccourcis clavier',
    description: 'Tous les raccourcis de cette page, par section.',
    search: 'Rechercher un raccourci',
    empty: 'Aucun raccourci ne correspond.',
  },
  sidebar: {
    menu: 'Menu',
    navigation: 'Navigation',
    toggle: 'Afficher ou masquer la barre latérale',
  },
  'signature-pad': {
    pad: 'Signature',
    strokes: (count: number) => plural(count, 'trait', 'traits'),
    empty: 'vide',
    undo: 'Annuler',
    clear: 'Effacer',
    replay: 'Rejouer',
    placeholder: 'Signez ici',
  },
  'social-proof': {
    region: 'Activité récente',
    close: 'Masquer l’activité récente',
    who: (name: string, location?: string) =>
      location ? `${name} ${/^[aeiouyàâéèêîôh]/i.test(location) ? 'd’' : 'de '}${location}` : name,
  },
  sortable: {
    item: 'élément triable',
    ...drag,
  },
  'sound-toggle': {
    sounds: "Sons de l'interface",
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
      `Tendance sur ${plural(count, 'valeur', 'valeurs')}${first !== undefined && last !== undefined ? `, de ${first} à ${last}` : ''}, minimum ${low}, maximum ${high}`,
    empty: 'Aucune donnée',
  },
  'speed-dial': {
    trigger: 'Actions',
  },
  spinner: {
    loading: 'Chargement',
  },
  'split-button': {
    more: 'Plus d’options',
  },
  spreadsheet: {
    sheet: 'Feuille de calcul',
    formula: 'Formule',
    selection: 'Cellules sélectionnées',
    resizeColumn: (column: string) => `Redimensionner la colonne ${column}`,
  },
  stepper: {
    complete: 'terminée',
    current: 'étape en cours',
    upcoming: 'non commencée',
    error: 'contient une erreur',
    stepOf: (step: number, count: number) => `Étape ${step} sur ${count}`,
  },
  stopwatch: {
    stopwatch: 'Chronomètre',
    start: 'Démarrer',
    stop: 'Arrêter',
    lap: 'Tour',
    reset: 'Réinitialiser',
    laps: 'Tours',
    split: 'Intermédiaire',
    total: 'Total',
    fastest: 'Plus rapide',
    slowest: 'Plus lent',
    lapTaken: (lap: number, split: string) => `Tour ${lap} : ${split}`,
    stoppedAt: (time: string) => `Arrêté à ${time}`,
  },
  'sunburst-chart': {
    total: 'Total',
    path: 'Chemin',
    back: (parent: string) => `Retour à ${parent}`,
    share: (share: string, parent: string) => `${share} de ${parent}`,
    summary: (items: string[]) => `Graphique en rayons de soleil de ${items.join(', ')}`,
    arc: (name: string, value: string, share: string, parent: string) =>
      `${name} : ${value}, ${share} de ${parent}`,
  },
  'swipe-actions': {
    moreActions: (label: string) => `Plus d’actions pour ${label}`,
  },
  stories: {
    tray: 'Stories',
    group: (name: string, unseen: boolean) => (unseen ? `${name}, nouvelles stories` : name),
    story: (name: string, index: number, total: number) => `${name}, story ${index} sur ${total}`,
    previous: 'Story précédente',
    next: 'Story suivante',
    pause: 'Pause',
    play: 'Lecture',
    mute: 'Couper le son',
    unmute: 'Activer le son',
    close: 'Fermer les stories',
  },
  'swipe-deck': {
    deck: 'Cartes',
    like: 'J’aime',
    nope: 'Non',
    superLike: 'Super like',
    undo: 'Annuler',
    result: (direction: 'left' | 'right' | 'up') =>
      direction === 'right' ? 'Aimée' : direction === 'left' ? 'Passée' : 'Super like',
  },
  timer: {
    timer: 'Minuteur',
    duration: 'Durée',
    start: 'Démarrer',
    pause: 'Pause',
    reset: 'Réinitialiser',
    add: (minutes: number) => `+${minutes} min`,
    minutesLeft: (minutes: number) =>
      minutes === 1 ? 'Plus que 1 minute' : `Plus que ${minutes} minutes`,
    secondsLeft: (seconds: number) => `Plus que ${seconds} secondes`,
    done: 'Temps écoulé',
  },
  'trace-waterfall': {
    trace: 'Trace',
    kind: {
      llm: 'LLM',
      tool: 'Outil',
      retrieval: 'Recherche',
      http: 'HTTP',
      custom: 'Personnalisé',
    },
    error: 'Échec',
    timing: (duration: string, offset: string) => `${duration}, commence à +${offset}`,
    total: (duration: string) => `Total ${duration}`,
  },
  'transfer-list': {
    available: 'Disponibles',
    chosen: 'Choisis',
    search: 'Rechercher…',
    searchIn: (list: string) => `Rechercher dans ${list}`,
    checkAll: (list: string) => `Tout cocher dans ${list}`,
    empty: 'Rien ici.',
    moveSelectedRight: 'Déplacer les cochés vers choisis',
    moveAllRight: 'Tout déplacer vers choisis',
    moveSelectedLeft: 'Déplacer les cochés vers disponibles',
    moveAllLeft: 'Tout déplacer vers disponibles',
    count: (checked: number, total: number) => `${checked}/${total}`,
    moved: (count: number, list: string) => `${count} déplacé(s) vers ${list}.`,
  },
  'treemap-chart': {
    summary: (items: string[]) => `Carte proportionnelle de ${items.join(', ')}`,
  },
  'vertical-feed': {
    feed: 'Fil',
    captions: 'Sous-titres. Déplacez-les avec les flèches ; Début les remet en place.',
  },
  'model-selector': {
    models: 'Modèle',
    effort: 'Effort',
    trigger: (model: string, effort?: string) =>
      effort ? `Modèle : ${model}, effort ${effort}` : `Modèle : ${model}`,
  },
  'prompt-input': {
    placeholder: 'Demandez ce que vous voulez…',
    attach: 'Joindre des fichiers',
    remove: (name: string) => `Retirer ${name}`,
    send: 'Envoyer',
    stop: 'Arrêter',
    tools: 'Outils',
    commands: 'Commandes',
  },
  'virtual-list': {
    loading: 'Chargement…',
  },
  'voice-input': {
    record: 'Enregistrer un message vocal',
    stop: 'Arrêter l’enregistrement',
    play: 'Lire',
    pause: 'Pause',
    discard: 'Supprimer',
    send: 'Envoyer',
    recording: (time: string) => `Enregistrement, ${time}`,
    denied: 'Le micro n’est pas disponible.',
  },
  'agent-steps': {
    steps: 'Étapes',
    working: (elapsed: string) => `En cours… ${elapsed}`,
    finished: (elapsed: string) => `Terminé en ${elapsed}`,
    status: { pending: 'À faire', running: 'En cours', done: 'Fait', error: 'Échec' },
    log: 'Journal',
  },
  'tool-approval': {
    calls: 'Appels d’outils',
    ask: (name: string) => `Autoriser ${name} ?`,
    approve: 'Approuver',
    deny: 'Refuser',
    destructive: 'Action irréversible. Maintenez pour approuver.',
    status: {
      pending: 'En attente',
      running: 'En cours',
      done: 'Fait',
      denied: 'Refusé',
      error: 'Échec',
    },
  },
  'context-meter': {
    trigger: (percent: number) => `Fenêtre de contexte remplie à ${percent} %`,
    title: 'Fenêtre de contexte',
    usage: (used: string, limit: string) => `${used} sur ${limit} jetons`,
    compact: 'Compacter',
    nearlyFull: 'Presque pleine. Compacter résume les anciens échanges pour faire de la place.',
  },
  citations: {
    chip: (index: number, title: string) => `Source ${index} : ${title}`,
    reading: (count: number) => `Lecture de ${count} ${count === 1 ? 'source' : 'sources'}`,
  },
  'diff-review': {
    files: 'Fichiers modifiés',
    accept: 'Accepter',
    reject: 'Rejeter',
    undo: 'Annuler',
    acceptAll: 'Tout accepter',
    changes: (added: number, removed: number) => `${added} ajoutées, ${removed} supprimées`,
    writing: 'Écriture…',
    decision: { accepted: 'Accepté', rejected: 'Rejeté' },
  },
  'autocomplete-input': {
    hint: (suggestion: string) =>
      `Suggestion : ${suggestion}. Tab l’accepte, la flèche droite un mot.`,
  },
  'token-alternatives': {
    token: (text: string, percent: number) =>
      `${text.trim()}, probable à ${percent} %. Voir les alternatives`,
    options: 'Autres mots envisagés',
  },
  'chat-branches': {
    conversation: 'Conversation',
    tree: 'Versions',
    node: (depth: number, version: number, of: number) =>
      `Message ${depth}, version ${version} sur ${of}`,
    version: (index: number, total: number) => `Version ${index} sur ${total}`,
    previous: 'Version précédente',
    next: 'Version suivante',
    edit: 'Modifier',
    save: 'Enregistrer et envoyer',
    cancel: 'Annuler',
  },
  'agent-lanes': {
    scrub: 'Durée de l’exécution',
    runningAt: (time: string) => `En cours à ${time}`,
    idle: 'Rien en cours',
    live: 'En direct',
  },
  'rewrite-selection': {
    text: 'Texte. Sélectionnez des mots pour les réécrire.',
    instruction: 'Comment réécrire la sélection',
    placeholder: 'Réécrire la sélection…',
    rewrite: 'Réécrire',
    accept: 'Accepter',
    discard: 'Abandonner',
    retry: 'Réessayer',
    writing: 'Réécriture…',
    review: 'Relisez la réécriture',
    added: 'ajouté',
    removed: 'supprimé',
  },
  'message-queue': {
    queue: (count: number) =>
      count === 1 ? '1 message en attente' : `${count} messages en attente`,
    placeholder: 'Envoyer un message…',
    send: 'Envoyer',
    queueIt: 'Mettre en attente',
    sendNow: 'Envoyer maintenant',
    edit: 'Modifier',
    save: 'Enregistrer',
    remove: 'Retirer',
    moveUp: 'Monter',
    moveDown: 'Descendre',
  },
  'redact-prompt': {
    placeholder: 'Écrivez un prompt…',
    preview: 'Ce que voit le modèle',
    show: 'Voir ce que voit le modèle',
    hide: 'Masquer ce que voit le modèle',
    masked: (count: number) => (count === 1 ? '1 valeur masquée' : `${count} valeurs masquées`),
    kinds: {
      email: 'E-mail',
      phone: 'Téléphone',
      card: 'Numéro de carte',
      key: 'Clé d’API',
      term: 'Nom',
    },
  },
  'memory-list': {
    title: 'Mémoire',
    count: (count: number) => (count === 1 ? '1 chose retenue' : `${count} choses retenues`),
    empty: 'Rien d’enregistré pour l’instant. Ce qu’il apprend sur vous apparaît ici.',
    edit: 'Modifier',
    save: 'Enregistrer',
    cancel: 'Annuler',
    forget: 'Oublier',
    updated: 'Mis à jour',
  },
  'amount-pad': {
    amount: 'Montant',
    keypad: 'Pavé numérique',
    delete: 'Effacer',
    decimal: 'Virgule',
  },
  'slide-to-confirm': {
    hint: 'Faites glisser jusqu’au bout, ou utilisez la flèche droite jusqu’au bout, pour confirmer.',
    confirmed: 'Confirmé',
  },
  'save-button': {
    save: 'Enregistrer',
    saved: (collection: string) => `Enregistré dans ${collection}`,
    choose: 'Choisir une collection',
    savedTo: 'Enregistré dans',
    newCollection: 'Nouvelle collection',
    create: 'Créer',
    remove: 'Retirer des enregistrements',
  },
  'cart-button': {
    add: 'Ajouter',
    quantity: (item: string) => `Quantité de ${item}`,
    increase: 'En ajouter un',
    decrease: 'En retirer un',
    remove: 'Retirer du panier',
    inCart: (count: number) => `${count} dans le panier`,
  },
  'undo-button': {
    undo: (seconds: number) => `Annuler, encore ${seconds} s`,
    done: 'Terminé',
  },
  'tip-selector': {
    tip: 'Pourboire',
    percent: (percent: number) => `${percent} %`,
    tipAmount: 'Pourboire',
    total: 'Total',
    roundUp: 'Arrondir le total',
  },
  'seat-map': {
    map: 'Places',
    screen: 'Écran',
    seat: (row: string, number: number, state: 'available' | 'taken' | 'selected') =>
      `Rang ${row}, place ${number}, ${state === 'available' ? 'libre' : state === 'taken' ? 'occupée' : 'choisie'}`,
    stranded: (seats: string[]) =>
      seats.length === 1
        ? `La place ${seats[0]} resterait isolée.`
        : `Les places ${seats.join(', ')} resteraient isolées.`,
    legend: { available: 'Libre', selected: 'Les vôtres', taken: 'Occupée' },
  },
  'slot-picker': {
    day: 'Jour',
    meeting: (from: string, to: string) => `Réunion de ${from} à ${to}`,
    resize: 'Durée de la réunion',
    hostTime: (from: string, to: string, zone: string) => `${from} – ${to} pour l’hôte (${zone})`,
    busy: 'Occupé',
  },
  'timezone-planner': {
    dial: 'Heure de la réunion',
    meeting: (time: string) => `Réunion à ${time}`,
    parts: { work: 'Au travail', awake: 'Hors travail', asleep: 'Endormi' },
    allWorking: 'Tout le monde est en heures de travail.',
    outside: (count: number) =>
      count === 1
        ? '1 personne est hors des heures de travail.'
        : `${count} personnes sont hors des heures de travail.`,
  },
  'boarding-pass': {
    passenger: 'Passager',
    flight: 'Vol',
    gate: 'Porte',
    boards: 'Embarquement',
    departs: 'Départ',
    seat: 'Siège',
    changed: (field: string, from: string, to: string) => `${field} : ${from} devient ${to}`,
  },
  'currency-transfer': {
    rate: (from: string, rate: string, to: string) => `1 ${from} = ${rate} ${to}`,
    reference: 'Référence',
    stepState: (state: 'done' | 'current' | 'next') =>
      state === 'done' ? 'fait' : state === 'current' ? 'en cours' : 'à venir',
  },
  'team-selector': {
    seats: 'Sièges',
    more: 'Ajouter un siège',
    fewer: 'Retirer un siège',
    per: 'par mois',
    hint: 'Faites glisser sur le côté ou utilisez les flèches pour le changer.',
  },
  'location-picker': {
    map: 'Point de prise en charge',
    finding: 'Recherche de l’adresse…',
    pickup: (address: string) => `Prise en charge au ${address}`,
    hint: 'Déplacez la carte pour placer le repère. Les flèches la déplacent aussi.',
  },
  'receipt-printer': {
    receipt: 'Reçu',
    total: 'Total',
    tear: 'Détacher',
    printing: 'Impression…',
    hint: 'Tirez le reçu vers le bas pour le détacher, ou utilisez le bouton Détacher.',
  },
  'bell-button': {
    subscribe: 'S’abonner',
    subscribed: 'Abonné',
  },
  'particle-button': {
    working: 'En cours…',
    done: 'Terminé',
    failed: 'Un problème est survenu',
  },
  'tear-button': {
    hint: 'Tirez le talon pour le détacher, ou maintenez Espace ou Entrée.',
    confirmed: 'Confirmé',
  },
  'pull-cord': {
    light: 'Lumière',
  },
  'marking-menu': {
    hint: 'Maintenez appuyé, allez vers une option et relâchez. Ou appuyez sur Entrée et utilisez les flèches.',
  },
  toolbar: {
    toolbar: 'Outils',
    move: 'Déplacer la barre : faites-la glisser, ou appuyez sur Maj et une flèche, vers un autre bord.',
    more: (tool: string) => `Autres outils ${tool}`,
  },
  'profile-dropdown': {
    account: (name: string) => `Compte : ${name}`,
    switchAccount: 'Changer de compte',
    status: 'Statut',
    statuses: { online: 'En ligne', away: 'Absent', busy: 'Ne pas déranger' },
    theme: 'Thème',
    themes: { light: 'Clair', dark: 'Sombre', system: 'Système' },
    signOut: 'Maintenez pour vous déconnecter',
  },
  'morph-popover': {
    close: 'Fermer',
    submit: 'Envoyer',
    sending: 'Envoi…',
    done: 'Envoyé',
  },
  'stack-panel': {
    back: (to: string) => `Retour à ${to}`,
  },
  'morphic-navbar': {
    nav: 'Principale',
  },
  'scroll-index': {
    index: 'Sur cette page',
  },
  'spoiler-text': {
    reveal: 'Spoiler, appuyez pour le voir',
  },
  'liquid-gauge': {
    valueText: (value: string, max: string) => `${value} sur ${max}`,
  },
  'uptime-card': {
    up: 'Opérationnel',
    degraded: 'Dégradé',
    down: 'Panne',
    uptime: (share: string) => `${share} de disponibilité`,
    day: (date: string, status: string, incidents: number) =>
      `${date}, ${status}${incidents ? `, ${incidents} incident${incidents === 1 ? '' : 's'}` : ''}`,
    noIncidents: 'Aucun incident ce jour-là.',
    ago: (days: number) => `Il y a ${days} jours`,
    today: 'Aujourd’hui',
  },
  'focal-point-picker': {
    focalPoint: 'Point focal',
    position: (x: number, y: number) => `${x} % en largeur, ${y} % en hauteur`,
    crops: 'Recadrages',
  },
  'photo-straighten': {
    straighten: 'Redresser',
    degrees: (angle: string) => `${angle} degrés`,
    reset: 'Réinitialiser',
  },
  'clip-trimmer': {
    start: 'Début de la coupe',
    end: 'Fin de la coupe',
    play: 'Lire',
    pause: 'Pause',
    kept: (length: string) => `${length} conservés`,
  },
  'synced-transcript': {
    transcript: 'Transcription',
    jump: (time: string) => `Lire à partir de ${time}`,
    follow: 'Revenir au mot en cours',
  },
  'avatar-picker': {
    name: 'Nom',
    flip: 'Retourner vers l’autre avatar',
    shuffle: 'Mélanger',
  },
  'page-flip': {
    book: 'Livre',
    previous: 'Page précédente',
    next: 'Page suivante',
    pages: (from: number, to: number, total: number) =>
      from === to ? `Page ${from} sur ${total}` : `Pages ${from}–${to} sur ${total}`,
  },
  'contact-sheet': {
    frame: (n: number, alt: string, mark: 'pick' | 'strike' | null) =>
      `Vue ${n}, ${alt}${mark === 'pick' ? ', entourée' : mark === 'strike' ? ', barrée' : ''}`,
    picked: (n: number) => `${n} ${n === 1 ? 'entourée' : 'entourées'}`,
  },
  'vinyl-card': {
    play: 'Lire',
    pause: 'Pause',
    seek: 'Position',
  },
  'tag-input': {
    remove: (tag: string) => `Retirer ${tag}`,
    max: (max: number) => `Jusqu’à ${plural(max, 'étiquette', 'étiquettes')}.`,
    duplicate: (tag: string) => `${tag} est déjà dans la liste.`,
    added: (tags: string) => `Ajouté : ${tags}.`,
    removed: (tag: string) => `Retiré : ${tag}.`,
  },
  terminal: {
    replay: 'Rejouer',
  },
  'theme-switch': {
    darkMode: 'Mode sombre',
  },
  'three-viewer': {
    reset: 'Réinitialiser la vue',
    zoomIn: 'Zoom avant',
    zoomOut: 'Zoom arrière',
    autoRotate: 'Rotation automatique',
    views: 'Vues de la caméra',
    viewFront: 'Vue de face',
    viewBack: 'Vue arrière',
    viewLeft: 'Vue gauche',
    viewRight: 'Vue droite',
    viewTop: 'Vue de dessus',
    viewIso: 'Vue isométrique',
    wireframe: 'Basculer le fil de fer',
    background: 'Changer le fond',
    screenshot: 'Capture d’écran',
    fullscreen: 'Plein écran',
  },
  'time-picker': {
    hour: 'Heures',
    minute: 'Minutes',
    second: 'Secondes',
    period: 'AM/PM',
    list: 'Choisir une heure',
    empty: 'Vide',
  },
  toast: {
    region: 'Notifications',
    close: 'Fermer',
  },
  tour: {
    next: 'Suivant',
    back: 'Retour',
    done: 'Terminé',
    skip: 'Passer la visite',
    exit: 'Quitter',
    progress: (current: number, total: number) => `${current} sur ${total}`,
  },
  'tree-view': {
    loadFailed: 'échec du chargement, ouvrez pour réessayer',
  },
  'tweet-card': {
    reply: 'Répondre',
    repost: 'Reposter',
    like: "J'aime",
    views: 'Vues',
    verified: 'Compte vérifié',
    quoted: 'Publication citée',
  },
  'usage-meter': {
    warning: 'Presque plein',
    over: (overage: string) => `Dépassement de ${overage}`,
    amount: (used: string, limit: string) => `${used} sur ${limit}`,
    valueText: (used: string, limit: string) => `${used} utilisés sur ${limit}`,
    almostFull: 'presque plein',
    overLimit: (overage: string) => `limite dépassée de ${overage}`,
    free: 'Disponible',
  },
  'video-player': {
    player: 'Lecteur vidéo',
    play: 'Lire',
    pause: 'Pause',
    replay: 'Relire',
    mute: 'Couper le son',
    unmute: 'Activer le son',
    volume: 'Volume',
    seek: 'Position',
    fullscreen: 'Plein écran',
    exitFullscreen: 'Quitter le plein écran',
    pictureInPicture: 'Image dans l’image',
    captions: 'Sous-titres',
    speed: (rate: number) => `Vitesse ${rate}×`,
    progress: (current: string, total: string) => `${current} sur ${total}`,
  },
  'voice-orb': {
    idle: 'Assistant vocal, en veille',
    listening: 'Assistant vocal, à l’écoute',
    thinking: 'Assistant vocal, en réflexion',
    speaking: 'Assistant vocal, en train de parler',
  },
  'waffle-chart': {
    summary: (parts: string[]) => `Graphique en gaufre de 100 carrés, ${parts.join(', ')}`,
  },
  'waterfall-chart': {
    increase: 'Hausse',
    decrease: 'Baisse',
    total: 'Total',
    change: 'Variation',
    runningTotal: 'Cumul',
    summary: (steps: number, start: string, end: string) =>
      `Graphique en cascade de ${steps} ${steps === 1 ? 'étape' : 'étapes'}, de ${start} à ${end}`,
    step: (label: string, total: string, change?: string) =>
      change ? `${label} : ${change}, cumul ${total}` : `${label} : ${total}`,
  },
  whiteboard: {
    board: 'Tableau blanc',
    empty: 'vide',
    select: 'Sélectionner',
    pen: 'Stylo',
    highlighter: 'Surligneur',
    eraser: 'Gomme',
    rectangle: 'Rectangle',
    ellipse: 'Ellipse',
    arrow: 'Flèche',
    text: 'Texte',
    style: 'Style',
    color: 'Couleur',
    size: 'Taille',
    ink: 'Encre',
    red: 'Rouge',
    orange: 'Orange',
    green: 'Vert',
    blue: 'Bleu',
    violet: 'Violet',
    small: 'Petit',
    medium: 'Moyen',
    large: 'Grand',
    undo: 'Annuler',
    redo: 'Rétablir',
    clear: 'Tout effacer',
    exportPng: 'Exporter en PNG',
    exportSvg: 'Exporter en SVG',
    shapes: (count: number) => `${count} ${count === 1 ? 'forme' : 'formes'}`,
  },
  'world-clock': {
    scrubber: 'Planifier une heure',
    now: 'Maintenant',
    at: (time: string) => `${time} chez vous`,
    backToNow: 'Revenir à maintenant',
    same: 'Même heure',
    offset: (minutes: number) => {
      const h = Math.floor(Math.abs(minutes) / 60)
      const m = Math.abs(minutes) % 60
      return `${minutes < 0 ? '−' : '+'}${h}h${m ? ` ${m}min` : ''}`
    },
    day: 'Jour',
    night: 'Nuit',
  },
  'zoom-pan': {
    canvas: 'Canevas',
    controls: 'Commandes de zoom',
    zoomIn: 'Zoom avant',
    zoomOut: 'Zoom arrière',
    fit: 'Ajuster à la vue',
    reset: 'Réinitialiser le zoom',
  },
} satisfies LabelsPack
