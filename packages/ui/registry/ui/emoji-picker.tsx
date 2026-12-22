'use client'

import {
  CarIcon,
  ClockIcon,
  FlagIcon,
  HandIcon,
  HeartIcon,
  LightbulbIcon,
  PawPrintIcon,
  PizzaIcon,
  SmileIcon,
  TrophyIcon,
} from 'lucide-react'
import * as React from 'react'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { Input } from '@/components/ui/input'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { useLabels } from '@/lib/labels'
import { cn } from '@/lib/utils'

export interface EmojiData {
  emoji: string
  /** Read out by screen readers and matched by the search. English, like the Unicode names. */
  name: string
  /** More words the search matches. */
  keywords: string[]
  /** Takes the skin tone the viewer picked. */
  skinTones?: boolean
}

export interface EmojiCategory {
  /** The built in ids get their name from the labels. */
  id: string
  /** Name of the tab, for categories of your own. */
  label?: string
  /** Shown on the tab. Default the first emoji of the category. */
  icon?: React.ReactNode
  emojis: EmojiData[]
}

export interface EmojiPickerLabels {
  /** Placeholder and name of the search field. */
  search: string
  /** Name of the row of category tabs. */
  categories: string
  /** Name of the grid while searching. */
  results: string
  noResults: string
  recent: string
  smileys: string
  people: string
  nature: string
  food: string
  travel: string
  activities: string
  objects: string
  symbols: string
  flags: string
  skinTone: string
  toneDefault: string
  toneLight: string
  toneMediumLight: string
  toneMedium: string
  toneMediumDark: string
  toneDark: string
}

export const defaultEmojiPickerLabels: EmojiPickerLabels = {
  search: 'Search emoji',
  categories: 'Emoji categories',
  results: 'Search results',
  noResults: 'No emoji found',
  recent: 'Recently used',
  smileys: 'Smileys',
  people: 'People',
  nature: 'Animals and nature',
  food: 'Food and drink',
  travel: 'Travel and places',
  activities: 'Activities',
  objects: 'Objects',
  symbols: 'Symbols',
  flags: 'Flags',
  skinTone: 'Skin tone',
  toneDefault: 'Default',
  toneLight: 'Light',
  toneMediumLight: 'Medium light',
  toneMedium: 'Medium',
  toneMediumDark: 'Medium dark',
  toneDark: 'Dark',
}

const TONES = ['', '\u{1F3FB}', '\u{1F3FC}', '\u{1F3FD}', '\u{1F3FE}', '\u{1F3FF}']
const TONE_LABELS = [
  'toneDefault',
  'toneLight',
  'toneMediumLight',
  'toneMedium',
  'toneMediumDark',
  'toneDark',
] as const

/** Puts a skin tone (1 to 5) after the first code point, dropping the variation selector it replaces. */
function withSkinTone(emoji: string, tone: number) {
  if (!tone) return emoji
  const first = String.fromCodePoint(emoji.codePointAt(0) ?? 0)
  return first + TONES[tone] + emoji.slice(first.length).replace(/^\uFE0F/, '')
}

// One emoji per line: the emoji (a * after it takes skin tones), its name, then | and keywords.
function parse(lines: string): EmojiData[] {
  return lines
    .trim()
    .split('\n')
    .map((line) => {
      const [head = '', words = ''] = line.split('|')
      const [token = '', ...name] = head.trim().split(' ')
      const skinTones = token.endsWith('*')
      return {
        emoji: skinTones ? token.slice(0, -1) : token,
        name: name.join(' '),
        keywords: words.trim().split(' ').filter(Boolean),
        ...(skinTones ? { skinTones } : null),
      }
    })
}

// shortcut: about 570 common emoji, not the full Unicode set. Pass a bigger set through
// `categories` (same shape, e.g. built from the emojibase or unicode-emoji-json data) when needed.
/** The emoji built in, by category. Spread it into `categories` to add some of your own. */
export const emojiCategories: EmojiCategory[] = [
  {
    id: 'smileys',
    icon: <SmileIcon />,
    emojis: parse(`
😀 grinning face | smile happy
😃 grinning face with big eyes | smile happy joy
😄 grinning face with smiling eyes | smile happy laugh
😁 beaming face | grin smile
😆 grinning squinting face | laugh satisfied
😅 grinning face with sweat | relief nervous
🤣 rolling on the floor laughing | rofl lol
😂 face with tears of joy | lol laugh cry
🙂 slightly smiling face | smile
🙃 upside down face | silly sarcasm
😉 winking face | wink flirt
😊 smiling face with smiling eyes | blush happy
😇 smiling face with halo | angel innocent
🥰 smiling face with hearts | love adore
😍 smiling face with heart eyes | love crush
🤩 star struck | wow amazing
😘 face blowing a kiss | kiss love
😗 kissing face | kiss
😋 face savoring food | yum tasty delicious
😛 face with tongue | tongue playful
😜 winking face with tongue | crazy joke
🤪 zany face | crazy goofy wild
😝 squinting face with tongue | tongue gross
🤑 money mouth face | rich money
🤗 hugging face | hug thanks
🤭 face with hand over mouth | oops giggle
🤫 shushing face | quiet secret
🤔 thinking face | think hmm
🤐 zipper mouth face | secret quiet
🤨 face with raised eyebrow | doubt skeptic
😐 neutral face | meh blank
😑 expressionless face | blank
😶 face without mouth | silent
😏 smirking face | smirk smug
😒 unamused face | meh annoyed
🙄 face with rolling eyes | eyeroll
😬 grimacing face | awkward cringe
😌 relieved face | calm relief
😔 pensive face | sad thoughtful
😪 sleepy face | tired
🤤 drooling face | drool
😴 sleeping face | sleep zzz
😷 face with medical mask | sick ill
🤒 face with thermometer | sick fever
🤕 face with head bandage | hurt injured
🤢 nauseated face | sick gross
🤮 face vomiting | sick
🤧 sneezing face | sick cold
🥵 hot face | heat sweat
🥶 cold face | freezing ice
🥴 woozy face | dizzy drunk
😵 face with crossed out eyes | dizzy dead
🤯 exploding head | mind blown shocked
🤠 cowboy hat face | cowboy
🥳 partying face | party celebrate birthday
😎 smiling face with sunglasses | cool
🤓 nerd face | geek smart
🧐 face with monocle | inspect fancy
😕 confused face | confused
😟 worried face | worried nervous
🙁 slightly frowning face | sad
😮 face with open mouth | wow surprised
😯 hushed face | surprised
😲 astonished face | shocked wow
😳 flushed face | embarrassed shy
🥺 pleading face | please puppy eyes
😦 frowning face with open mouth | shocked
😧 anguished face | pain
😨 fearful face | scared
😰 anxious face with sweat | nervous
😥 sad but relieved face | phew
😢 crying face | sad tear
😭 loudly crying face | sob sad
😱 face screaming in fear | scream scared
😖 confounded face | frustrated
😣 persevering face | struggle
😞 disappointed face | sad
😓 downcast face with sweat | sweat
😩 weary face | tired
😫 tired face | exhausted
🥱 yawning face | bored tired
😤 face with steam from nose | angry triumph
😡 enraged face | angry mad
😠 angry face | mad
🤬 face with symbols on mouth | swear cursing
😈 smiling face with horns | devil evil
👿 angry face with horns | devil imp
💀 skull | dead death
💩 pile of poo | poop
🤡 clown face | clown
👻 ghost | halloween spooky
👽 alien | ufo space
🤖 robot | bot ai machine
😺 grinning cat | cat smile
😹 cat with tears of joy | cat laugh
😻 smiling cat with heart eyes | cat love
🙈 see no evil monkey | monkey shy
🙉 hear no evil monkey | monkey
🙊 speak no evil monkey | monkey secret
`),
  },
  {
    id: 'people',
    icon: <HandIcon />,
    emojis: parse(`
👋* waving hand | hello hi bye wave
🤚* raised back of hand | stop
✋* raised hand | high five stop
🖖* vulcan salute | spock
👌* ok hand | okay perfect
🤌* pinched fingers | italian
🤏* pinching hand | small tiny
✌️* victory hand | peace
🤞* crossed fingers | luck hope
🤟* love you gesture | ily
🤘* sign of the horns | rock metal
🤙* call me hand | call shaka
👈* backhand index pointing left | left point
👉* backhand index pointing right | right point
👆* backhand index pointing up | up point
👇* backhand index pointing down | down point
☝️* index pointing up | up one
👍* thumbs up | like yes agree approve +1
👎* thumbs down | dislike no -1
✊* raised fist | power
👊* oncoming fist | punch bump
👏* clapping hands | clap applause bravo
🙌* raising hands | hooray celebrate praise
👐* open hands | hug
🤲* palms up together | pray
🤝 handshake | deal agreement
🙏* folded hands | please thanks pray
✍️* writing hand | write
💅* nail polish | manicure
💪* flexed biceps | strong muscle
🧠 brain | smart think
👀 eyes | look see watch
👁️ eye | see
👅 tongue | taste
👄 mouth | lips kiss
👶* baby | child newborn
🧒* child | kid
👦* boy | kid
👧* girl | kid
🧑* person | adult
👨* man | adult
👩* woman | adult
🧓* older person | old
👴* old man | grandpa
👵* old woman | grandma
🙋* person raising hand | question hello
🙇* person bowing | sorry thanks
🤦* person facepalming | facepalm ugh
🤷* person shrugging | shrug dunno whatever
💁* person tipping hand | sassy info
🙅* person gesturing no | no stop
🙆* person gesturing ok | ok yes
🧑‍💻* technologist | developer coder programmer
🧑‍🎨* artist | painter designer
🧑‍🚀* astronaut | space
🧑‍🍳* cook | chef
🦸* superhero | hero
🧙* mage | wizard magic
🏃* person running | run fast
💃* woman dancing | dance party
🕺* man dancing | dance disco
👯 people with bunny ears | party dance
🧘* person in lotus position | yoga meditate
👪 family | parents kids
💑 couple with heart | love
`),
  },
  {
    id: 'nature',
    icon: <PawPrintIcon />,
    emojis: parse(`
🐶 dog face | puppy pet
🐱 cat face | kitten pet
🐭 mouse face | mouse
🐹 hamster | pet
🐰 rabbit face | bunny
🦊 fox | animal
🐻 bear | animal
🐼 panda | animal
🐨 koala | animal
🐯 tiger face | cat
🦁 lion | king
🐮 cow face | cow
🐷 pig face | pig
🐸 frog | animal
🐵 monkey face | monkey
🐔 chicken | bird
🐧 penguin | bird
🐦 bird | tweet
🦆 duck | bird
🦅 eagle | bird
🦉 owl | bird wise
🐺 wolf | animal
🐴 horse face | horse
🦄 unicorn | magic
🐝 honeybee | bee
🐛 bug | insect caterpillar
🦋 butterfly | insect
🐌 snail | slow
🐞 lady beetle | ladybug
🐢 turtle | slow
🐍 snake | animal
🐙 octopus | sea
🦀 crab | sea
🐠 tropical fish | fish sea
🐬 dolphin | sea
🐳 spouting whale | whale sea
🦈 shark | sea
🐘 elephant | animal
🦒 giraffe | animal
🦔 hedgehog | animal
🐾 paw prints | paws pet
🌵 cactus | plant desert
🎄 christmas tree | xmas
🌲 evergreen tree | tree
🌳 deciduous tree | tree
🌴 palm tree | beach tropical
🌱 seedling | plant grow
🌿 herb | plant leaf
🍀 four leaf clover | luck
🍁 maple leaf | autumn fall
🍂 fallen leaf | autumn
🍄 mushroom | fungus
🌸 cherry blossom | flower spring
🌹 rose | flower love
🌻 sunflower | flower
🌷 tulip | flower
💐 bouquet | flowers
🌞 sun with face | sunny
🌝 full moon face | moon
🌙 crescent moon | night
⭐ star | favorite
🌟 glowing star | sparkle
✨ sparkles | shiny magic new
⚡ high voltage | lightning zap electric
🔥 fire | hot lit flame
🌈 rainbow | pride
☀️ sun | sunny weather
⛅ sun behind cloud | cloudy weather
☁️ cloud | weather
🌧️ cloud with rain | rain weather
⛈️ cloud with lightning and rain | storm
❄️ snowflake | snow cold winter
☃️ snowman | snow winter
🌊 water wave | sea ocean surf
💧 droplet | water
🌍 globe showing europe africa | earth world
🌎 globe showing americas | earth world
`),
  },
  {
    id: 'food',
    icon: <PizzaIcon />,
    emojis: parse(`
🍏 green apple | fruit
🍎 red apple | fruit
🍐 pear | fruit
🍊 tangerine | orange fruit
🍋 lemon | fruit sour
🍌 banana | fruit
🍉 watermelon | fruit summer
🍇 grapes | fruit
🍓 strawberry | fruit
🫐 blueberries | fruit
🍒 cherries | fruit
🍑 peach | fruit
🥭 mango | fruit
🍍 pineapple | fruit
🥥 coconut | fruit
🥝 kiwi fruit | fruit
🍅 tomato | vegetable
🥑 avocado | fruit
🍆 eggplant | vegetable
🥦 broccoli | vegetable
🥕 carrot | vegetable
🌽 ear of corn | corn
🌶️ hot pepper | spicy chili
🥔 potato | vegetable
🥐 croissant | bread breakfast
🍞 bread | toast
🥖 baguette bread | french
🧀 cheese wedge | cheese
🥚 egg | breakfast
🍳 cooking | egg fry breakfast
🥞 pancakes | breakfast
🥓 bacon | breakfast
🍗 poultry leg | chicken
🍖 meat on bone | meat
🍔 hamburger | burger
🍟 french fries | fries chips
🍕 pizza | slice
🌭 hot dog | sausage
🥪 sandwich | lunch
🌮 taco | mexican
🌯 burrito | mexican
🥗 green salad | healthy
🍝 spaghetti | pasta
🍜 steaming bowl | ramen noodles
🍣 sushi | japanese fish
🍱 bento box | japanese
🍛 curry rice | curry
🍚 cooked rice | rice
🥟 dumpling | food
🍤 fried shrimp | tempura
🍦 soft ice cream | dessert
🍩 doughnut | donut dessert
🍪 cookie | dessert
🎂 birthday cake | cake party
🍰 shortcake | cake dessert
🧁 cupcake | dessert
🍫 chocolate bar | chocolate sweet
🍬 candy | sweet
🍭 lollipop | sweet
🍿 popcorn | movie
☕ hot beverage | coffee tea
🍵 teacup without handle | tea
🧋 bubble tea | boba
🥤 cup with straw | soda drink
🧃 beverage box | juice
🍺 beer mug | beer drink
🍻 clinking beer mugs | cheers beer
🥂 clinking glasses | cheers toast champagne
🍷 wine glass | wine
🥃 tumbler glass | whisky
🍸 cocktail glass | cocktail
🧉 mate | yerba drink
🍾 bottle with popping cork | champagne celebrate
`),
  },
  {
    id: 'travel',
    icon: <CarIcon />,
    emojis: parse(`
🚗 automobile | car
🚕 taxi | car cab
🚙 sport utility vehicle | car suv
🚌 bus | transit
🚎 trolleybus | transit
🏎️ racing car | race fast
🚓 police car | police
🚑 ambulance | emergency
🚒 fire engine | fire truck
🚚 delivery truck | truck shipping
🚲 bicycle | bike
🛴 kick scooter | scooter
🏍️ motorcycle | motorbike
🚂 locomotive | train
🚆 train | rail
🚇 metro | subway
✈️ airplane | flight plane travel
🛫 airplane departure | flight takeoff
🛬 airplane arrival | flight landing
🚀 rocket | launch ship space
🛸 flying saucer | ufo
🚁 helicopter | flight
⛵ sailboat | boat
🚢 ship | boat cruise
⚓ anchor | ship
⛽ fuel pump | gas
🚦 vertical traffic light | traffic
🗺️ world map | map travel
🧭 compass | direction
🏔️ snow capped mountain | mountain
⛰️ mountain | hike
🌋 volcano | mountain
🏕️ camping | tent
🏖️ beach with umbrella | beach vacation
🏝️ desert island | island
🏠 house | home
🏡 house with garden | home
🏢 office building | work
🏥 hospital | health
🏦 bank | money
🏨 hotel | travel
🏫 school | education
🏰 castle | palace
🗼 tokyo tower | japan
🗽 statue of liberty | new york
🗿 moai | statue
⛲ fountain | park
🎡 ferris wheel | fair
🎢 roller coaster | park ride
🌆 cityscape at dusk | city
🌃 night with stars | city night
🌅 sunrise | morning
🌇 sunset | evening
`),
  },
  {
    id: 'activities',
    icon: <TrophyIcon />,
    emojis: parse(`
⚽ soccer ball | football sport
🏀 basketball | sport
🏈 american football | sport
⚾ baseball | sport
🎾 tennis | sport
🏐 volleyball | sport
🏉 rugby football | sport
🎱 pool 8 ball | billiards
🏓 ping pong | table tennis
🏸 badminton | sport
🥊 boxing glove | boxing
🥋 martial arts uniform | karate judo
⛳ flag in hole | golf
⛸️ ice skate | skating
🎿 skis | ski
🛹 skateboard | skate
🏆 trophy | win award champion
🥇 1st place medal | gold first
🥈 2nd place medal | silver second
🥉 3rd place medal | bronze third
🏅 sports medal | award
🎖️ military medal | award
🎯 bullseye | target goal dart
🎮 video game | gaming controller
🕹️ joystick | game arcade
🎲 game die | dice
🧩 puzzle piece | jigsaw
♟️ chess pawn | chess
🎨 artist palette | art paint design
🎭 performing arts | theater
🎬 clapper board | film movie
🎤 microphone | sing karaoke
🎧 headphone | music audio
🎸 guitar | music rock
🎹 musical keyboard | piano music
🥁 drum | music
🎺 trumpet | music
🎻 violin | music
🎉 party popper | party celebrate tada congrats
🎊 confetti ball | party celebrate
🎈 balloon | party birthday
🎁 wrapped gift | present birthday
🎀 ribbon | gift
🎃 jack o lantern | halloween pumpkin
🎆 fireworks | celebrate new year
🎟️ admission tickets | ticket event
`),
  },
  {
    id: 'objects',
    icon: <LightbulbIcon />,
    emojis: parse(`
⌚ watch | time
📱 mobile phone | phone cell
💻 laptop | computer
⌨️ keyboard | computer type
🖥️ desktop computer | computer monitor
🖨️ printer | print
🖱️ computer mouse | mouse click
💾 floppy disk | save
💿 optical disk | cd
📷 camera | photo
🎥 movie camera | film video
📺 television | tv
📻 radio | music
⏰ alarm clock | time wake
⏳ hourglass not done | time wait
🔋 battery | power
🔌 electric plug | power
💡 light bulb | idea
🔦 flashlight | light
🕯️ candle | light
💸 money with wings | spend
💵 dollar banknote | money cash
💰 money bag | money rich
💳 credit card | pay money
💎 gem stone | diamond jewel
🔧 wrench | tool fix
🔨 hammer | tool build
🛠️ hammer and wrench | tools build
⚙️ gear | settings cog
🔩 nut and bolt | tool
🧰 toolbox | tools
🧲 magnet | attract
🧪 test tube | science lab
🔬 microscope | science
🔭 telescope | space
💊 pill | medicine
🩹 adhesive bandage | bandage hurt
🔑 key | lock password
🔒 locked | lock secure private
🔓 unlocked | open
🚪 door | exit
🛏️ bed | sleep
🛋️ couch and lamp | sofa
🧹 broom | clean
🛒 shopping cart | shop buy
🎒 backpack | school bag
👓 glasses | eyeglasses
🕶️ sunglasses | cool
👕 t shirt | shirt clothes
👗 dress | clothes
👟 running shoe | sneaker
👑 crown | king queen
✉️ envelope | email letter
📧 e mail | email
📦 package | box shipping delivery
📝 memo | note write
📁 file folder | folder
📅 calendar | date
📌 pushpin | pin
📎 paperclip | attach
✂️ scissors | cut
📚 books | read study library
📖 open book | read
🔗 link | url chain
📣 megaphone | announce
🔔 bell | notification
🔍 magnifying glass tilted left | search find
`),
  },
  {
    id: 'symbols',
    icon: <HeartIcon />,
    emojis: parse(`
❤️ red heart | love like
🧡 orange heart | love
💛 yellow heart | love
💚 green heart | love
💙 blue heart | love
💜 purple heart | love
🖤 black heart | love
🤍 white heart | love
🤎 brown heart | love
💔 broken heart | sad breakup
💕 two hearts | love
💖 sparkling heart | love
💯 hundred points | 100 perfect score
💢 anger symbol | angry
💥 collision | boom bang
💫 dizzy | star
💬 speech balloon | comment chat
💭 thought balloon | think
💤 zzz | sleep
✅ check mark button | done yes ok
✔️ check mark | done yes
❌ cross mark | no wrong cancel
❎ cross mark button | no
➕ plus | add
➖ minus | subtract
❓ red question mark | question
❗ red exclamation mark | important
‼️ double exclamation mark | important
⚠️ warning | alert caution
🚫 prohibited | forbidden no
⛔ no entry | stop
🔴 red circle | red
🟠 orange circle | orange
🟡 yellow circle | yellow
🟢 green circle | green
🔵 blue circle | blue
🟣 purple circle | purple
⚫ black circle | black
⚪ white circle | white
🔶 large orange diamond | shape
🔷 large blue diamond | shape
♻️ recycling symbol | recycle green
🆕 new button | new
🆗 ok button | ok
🆒 cool button | cool
🆓 free button | free
🆘 sos button | help emergency
➡️ right arrow | next
⬅️ left arrow | back
⬆️ up arrow | up
⬇️ down arrow | down
🔄 counterclockwise arrows button | refresh sync
🔁 repeat button | loop
▶️ play button | play
⏸️ pause button | pause
⏹️ stop button | stop
🎵 musical note | music
➰ curly loop | loop
©️ copyright | legal
®️ registered | legal
™️ trade mark | legal
🏳️‍🌈 rainbow flag | pride lgbt
`),
  },
  {
    id: 'flags',
    icon: <FlagIcon />,
    emojis: parse(`
🏁 chequered flag | race finish
🚩 triangular flag | red flag
🏴 black flag | flag
🏳️ white flag | surrender
🇦🇷 flag argentina | ar
🇧🇷 flag brazil | br
🇨🇦 flag canada | ca
🇨🇱 flag chile | cl
🇨🇳 flag china | cn
🇨🇴 flag colombia | co
🇫🇷 flag france | fr
🇩🇪 flag germany | de
🇮🇳 flag india | in
🇮🇹 flag italy | it
🇯🇵 flag japan | jp
🇲🇽 flag mexico | mx
🇵🇹 flag portugal | pt
🇰🇷 flag south korea | kr
🇪🇸 flag spain | es
🇬🇧 flag united kingdom | uk gb
🇺🇸 flag united states | us usa
🇺🇾 flag uruguay | uy
🇪🇺 flag european union | eu
🇺🇳 flag united nations | un
`),
  },
]

const STORAGE_KEY = 'uiness-emoji'
const RECENT_MAX = 24
const COLUMNS = 8

interface Stored {
  recent: string[]
  tone: number
}

// One store for every picker, so a reaction bar's pickers and an inline one share recents, in
// this tab and in others.
const listeners = new Set<() => void>()

function subscribe(listener: () => void) {
  listeners.add(listener)
  window.addEventListener('storage', listener)
  return () => {
    listeners.delete(listener)
    window.removeEventListener('storage', listener)
  }
}

function readRaw() {
  try {
    return window.localStorage.getItem(STORAGE_KEY)
  } catch {
    return null
  }
}

function parseStored(raw: string | null): Stored {
  try {
    const value = raw ? JSON.parse(raw) : null
    return {
      recent: Array.isArray(value?.recent)
        ? value.recent.filter((e: unknown) => typeof e === 'string')
        : [],
      tone: Number.isInteger(value?.tone) && value.tone >= 0 && value.tone < 6 ? value.tone : 0,
    }
  } catch {
    return { recent: [], tone: 0 }
  }
}

function writeStored(value: Stored) {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(value))
  } catch {
    // Without storage the recents last until the page reloads.
  }
  for (const listener of listeners) listener()
}

/** Recents and skin tone from localStorage. Empty on the server and the first client render. */
function useStored() {
  // The raw string is the snapshot, so it compares by value and never loops.
  const raw = React.useSyncExternalStore(subscribe, readRaw, () => null)
  return React.useMemo(() => parseStored(raw), [raw])
}

export interface EmojiPickerProps extends React.ComponentProps<'div'> {
  /** Called with the emoji picked, skin tone applied, and its data. */
  onEmojiSelect?: (emoji: string, data: EmojiData) => void
  /** The emoji offered. Default the built in `emojiCategories`. */
  categories?: EmojiCategory[]
  /** Words to use instead of the English ones. A `LabelsProvider` sets them for the whole app. */
  labels?: Partial<EmojiPickerLabels>
}

/**
 * A searchable grid of emoji in category tabs, with a skin tone menu and the ones used last
 * (kept in localStorage). Arrow keys move through the grid, Enter picks, and typing anywhere
 * in it goes to the search. Drop it in a page or inside a `PopoverContent`.
 */
function EmojiPicker({
  onEmojiSelect,
  categories = emojiCategories,
  labels: labelsProp,
  className,
  ...props
}: EmojiPickerProps) {
  const labels = useLabels('emoji-picker', defaultEmojiPickerLabels, labelsProp)
  const stored = useStored()
  const [query, setQuery] = React.useState('')
  const [tab, setTab] = React.useState<string | null>(null)
  const searchRef = React.useRef<HTMLInputElement>(null)
  const rootRef = React.useRef<HTMLDivElement>(null)

  const byEmoji = React.useMemo(
    () => new Map(categories.flatMap((c) => c.emojis.map((e) => [e.emoji, e] as const))),
    [categories],
  )
  const recent = stored.recent.flatMap((e) => byEmoji.get(e) ?? [])
  const lists: EmojiCategory[] = recent.length
    ? [{ id: 'recent', icon: <ClockIcon />, emojis: recent }, ...categories]
    : categories
  // Until a tab is picked, open on the recents when there are any.
  const active = lists.some((l) => l.id === tab) ? (tab as string) : lists[0]?.id

  const q = query.trim().toLowerCase()
  const results = React.useMemo(
    () =>
      q
        ? categories.flatMap((c) =>
            c.emojis.filter((e) => e.name.includes(q) || e.keywords.some((k) => k.startsWith(q))),
          )
        : [],
    [categories, q],
  )

  const nameOf = (c: EmojiCategory) => {
    const label = (labels as unknown as Record<string, unknown>)[c.id]
    return c.label ?? (typeof label === 'string' ? label : c.id)
  }

  const pick = (data: EmojiData) => {
    // Keep the tab in view, or the first pick would switch to the recents that just appeared.
    setTab(active ?? null)
    onEmojiSelect?.(data.skinTones ? withSkinTone(data.emoji, stored.tone) : data.emoji, data)
    writeStored({
      ...stored,
      recent: [data.emoji, ...stored.recent.filter((e) => e !== data.emoji)].slice(0, RECENT_MAX),
    })
  }

  const grid = (items: EmojiData[], label: string, key: string) => (
    <EmojiGrid
      key={key}
      items={items}
      label={label}
      tone={stored.tone}
      onPick={pick}
      searchRef={searchRef}
    />
  )

  return (
    <div
      ref={rootRef}
      data-slot="emoji-picker"
      className={cn(
        'flex w-80 max-w-full flex-col gap-2 rounded-lg border bg-popover p-2 text-popover-foreground',
        // Inside a popover its box is already drawn.
        'in-data-[slot=popover-content]:border-0',
        className,
      )}
      {...props}
    >
      <div className="flex gap-1">
        <Input
          ref={searchRef}
          type="search"
          value={query}
          placeholder={labels.search}
          aria-label={labels.search}
          onChange={(event) => setQuery(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === 'ArrowDown') {
              event.preventDefault()
              rootRef.current?.querySelector<HTMLElement>('[role=grid] [tabindex="0"]')?.focus()
            } else if (event.key === 'Enter' && results[0]) {
              event.preventDefault()
              pick(results[0])
            }
          }}
          className="h-8 pointer-coarse:h-11"
        />
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button
              variant="ghost"
              size="icon"
              className="size-8 text-lg"
              aria-label={`${labels.skinTone}: ${labels[TONE_LABELS[stored.tone] ?? 'toneDefault']}`}
            >
              {withSkinTone('✋', stored.tone)}
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" aria-label={labels.skinTone}>
            <DropdownMenuRadioGroup
              value={String(stored.tone)}
              onValueChange={(value) => writeStored({ ...stored, tone: Number(value) })}
            >
              {TONE_LABELS.map((name, tone) => (
                <DropdownMenuRadioItem key={name} value={String(tone)}>
                  <span aria-hidden>{withSkinTone('✋', tone)}</span>
                  {labels[name]}
                </DropdownMenuRadioItem>
              ))}
            </DropdownMenuRadioGroup>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
      {q ? (
        results.length ? (
          // Remounted per query, so the focus starts over on the first result.
          grid(results, labels.results, q)
        ) : (
          <p role="status" className="grid h-60 place-items-center text-muted-foreground text-sm">
            {labels.noResults}
          </p>
        )
      ) : (
        <Tabs value={active} onValueChange={setTab} className="gap-2">
          <TabsList aria-label={labels.categories} className="w-full">
            {lists.map((list) => (
              <TabsTrigger
                key={list.id}
                value={list.id}
                aria-label={nameOf(list)}
                title={nameOf(list)}
                className="px-0"
              >
                {list.icon ?? <span aria-hidden>{list.emojis[0]?.emoji}</span>}
              </TabsTrigger>
            ))}
          </TabsList>
          {lists.map((list) => (
            <TabsContent key={list.id} value={list.id} tabIndex={-1}>
              {grid(list.emojis, nameOf(list), list.id)}
            </TabsContent>
          ))}
        </Tabs>
      )}
    </div>
  )
}

function EmojiGrid({
  items,
  label,
  tone,
  onPick,
  searchRef,
}: {
  items: EmojiData[]
  label: string
  tone: number
  onPick: (data: EmojiData) => void
  searchRef: React.RefObject<HTMLInputElement | null>
}) {
  // Roving tabindex: one cell is in the tab order, the arrows move it.
  const [index, setIndex] = React.useState(0)
  const current = Math.min(index, items.length - 1)
  const rows: EmojiData[][] = []
  for (let i = 0; i < items.length; i += COLUMNS) rows.push(items.slice(i, i + COLUMNS))

  const onKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    const last = items.length - 1
    const rowStart = current - (current % COLUMNS)
    let next: number
    switch (event.key) {
      case 'ArrowRight':
        next = Math.min(current + 1, last)
        break
      case 'ArrowLeft':
        next = Math.max(current - 1, 0)
        break
      case 'ArrowDown':
        // From the row above a short last row, land on its last cell.
        next = rowStart + COLUMNS <= last ? Math.min(current + COLUMNS, last) : current
        break
      case 'ArrowUp':
        if (current < COLUMNS) {
          event.preventDefault()
          searchRef.current?.focus()
          return
        }
        next = current - COLUMNS
        break
      case 'Home':
        next = event.ctrlKey ? 0 : rowStart
        break
      case 'End':
        next = event.ctrlKey ? last : Math.min(rowStart + COLUMNS - 1, last)
        break
      default:
        // Typing goes to the search; the key lands there because focus moves before it is handled.
        if (
          event.key === 'Backspace' ||
          (event.key.length === 1 &&
            event.key !== ' ' &&
            !event.ctrlKey &&
            !event.metaKey &&
            !event.altKey)
        ) {
          searchRef.current?.focus()
        }
        return
    }
    event.preventDefault()
    setIndex(next)
    event.currentTarget.querySelectorAll<HTMLElement>('[role=gridcell]')[next]?.focus()
  }

  return (
    // biome-ignore lint/a11y/useSemanticElements: a table would not lay out as fixed width rows in a scroll box this simply
    <div
      role="grid"
      aria-label={label}
      onKeyDown={onKeyDown}
      className="h-60 overflow-y-auto overscroll-contain"
    >
      {rows.map((row, r) => (
        // biome-ignore lint/a11y/useFocusableInteractive lint/a11y/useSemanticElements: the cells take focus, and a table would not wrap into a scroll box this simply
        <div key={row[0]?.emoji} role="row" className="flex">
          {row.map((data, c) => {
            const i = r * COLUMNS + c
            return (
              // biome-ignore lint/a11y/useSemanticElements: a button cell keeps Enter and Space picking for free
              <button
                key={data.emoji}
                type="button"
                role="gridcell"
                tabIndex={i === current ? 0 : -1}
                aria-label={data.name}
                title={data.name}
                onFocus={() => setIndex(i)}
                onClick={() => onPick(data)}
                className="relative pointer-coarse:after:absolute pointer-coarse:after:inset-x-[min(0px,calc((100%_-_44px)/2))] pointer-coarse:after:inset-y-[min(0px,calc((100%_-_44px)/2))] grid size-9 shrink-0 place-items-center rounded-md text-xl outline-none transition-colors duration-(--duration-fast,150ms) hover:bg-accent focus-visible:bg-accent focus-visible:ring-[3px] focus-visible:ring-ring/50"
              >
                {data.skinTones ? withSkinTone(data.emoji, tone) : data.emoji}
              </button>
            )
          })}
        </div>
      ))}
    </div>
  )
}

export { EmojiPicker, withSkinTone }
