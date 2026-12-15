import { Link, useLocation } from '@tanstack/react-router'
import { Users } from 'lucide-react'
import { useState } from 'react'
import { findPlace, itemsOfPlace } from '../lib/data'
import { useI18n } from '../lib/i18n'
import { useStored, write, type Slot } from '../lib/storage'
import type { LichiiTelemetryState } from '../lib/lichii-types'
import { useGuideState } from '../lib/useGuideState'
import { objectives } from '../lib/walkthrough'
import { spotOnMap, type Spot } from '../lib/walkthrough-route'
import type { Projection } from './MapViewport'

type Location = {
  zone: string
  where: string
  age?: 'child' | 'adult'
  pin?: string
  /** Where to draw the person when no item pin marks the spot. Approximate. */
  at?: Spot
  guide?: string
  /** The story objective this visit belongs to, when `guide` links somewhere else. */
  objective?: string
  /** Part of the main story even when no objective names it. */
  story?: boolean
}
type Person = { id: string; name: string; locations: readonly Location[] }

const people: readonly Person[] = [
  { id: 'hot-rodder', name: 'Rolling Goron (Hot Rodder)', locations: [
    { zone: 'goron-city', age: 'child', where: 'Moves around the middle-floor loop. The sign in the covered passage marks the challenge spot.', guide: 'hot-rodder', at: { x: 0.5, y: 0.48 } },
  ] },
  { id: 'rolling-child', name: 'Small rolling Goron', locations: [
    { zone: 'goron-city', age: 'adult', where: 'Rolls around the city until you stop him and talk to him.', guide: 'goron-tunic', objective: 'fire', at: { x: 0.5, y: 0.48 } },
  ] },
  { id: 'darunia', name: 'Darunia', locations: [
    { zone: 'goron-city', age: 'child', where: 'Behind the royal door on the lowest floor.', guide: 'bracelet', at: { x: 0.54, y: 0.2 } },
    { zone: 'fire-temple', age: 'adult', where: 'Appears inside the entrance on your first visit to the Fire Temple.', guide: 'fire' },
  ] },
  { id: 'medigoron', name: 'Medigoron', locations: [
    { zone: 'goron-city', age: 'adult', where: 'His shop is behind the blocked passage.', guide: 'giant-knife' },
  ] },
  { id: 'biggoron', name: 'Biggoron', locations: [
    { zone: 'death-mountain-trail', age: 'adult', where: 'On the summit during the adult trading quest.', at: { x: 0.72, y: 0.12 } },
  ] },
  { id: 'saria', name: 'Saria', locations: [
    { zone: 'kokiri-forest', age: 'child', where: 'In the village at the beginning of the story.' },
    { zone: 'sacred-forest-meadow', age: 'child', where: 'Up the stairs beyond the maze when she teaches her song.', guide: 'saria', at: { x: 0.47, y: 0.08 } },
  ] },
  { id: 'skull-kid', name: 'Skull Kid', locations: [
    { zone: 'lost-woods', age: 'child', where: 'On a tall stump one turn left from the Kokiri entrance.', pin: 'perdido-heart-01' },
  ] },
  { id: 'zelda', name: 'Princess Zelda', locations: [
    { zone: 'hyrule-castle', age: 'child', where: 'In the castle courtyard on your first visit.', guide: 'zelda', at: { nino: { x: 0.33, y: 0.12 } } },
    { zone: 'hyrule-castle-town', age: 'adult', where: 'In the Temple of Time once you have the temple medallions.', guide: 'light-arrows', at: { adulto: { x: 0.8, y: 0.24 } } },
  ] },
  { id: 'impa', name: 'Impa', locations: [
    { zone: 'hyrule-castle', age: 'child', where: 'Meets you as you leave Zelda’s courtyard.', guide: 'zelda', at: { nino: { x: 0.48, y: 0.27 } } },
  ] },
  { id: 'mido', name: 'Mido', locations: [
    { zone: 'kokiri-forest', age: 'child', where: 'Guards the trail to the Great Deku Tree early in the story.', guide: 'equip-link', at: { x: 0.62, y: 0.56 } },
    { zone: 'lost-woods', age: 'adult', where: 'Blocks the path toward the Sacred Forest Meadow before you play Saria’s Song.', guide: 'forest', at: { x: 0.6, y: 0.08 } },
  ] },
  { id: 'malon', name: 'Malon', locations: [
    { zone: 'hyrule-castle', age: 'child', where: 'Near the castle path when you need the Weird Egg.', guide: 'zelda', at: { nino: { x: 0.56, y: 0.66 } } },
    { zone: 'lon-lon-ranch', age: 'child', where: 'In the horse pen after Talon goes home.', guide: 'epona-song', at: { x: 0.55, y: 0.62 } },
    { zone: 'lon-lon-ranch', age: 'adult', where: 'At the ranch, where Ingo is in charge until you win Epona.', at: { x: 0.55, y: 0.62 } },
  ] },
  { id: 'talon', name: 'Talon', locations: [
    { zone: 'hyrule-castle', age: 'child', where: 'Asleep by the crates near the castle entrance until you wake him.', guide: 'zelda', at: { nino: { x: 0.17, y: 0.44 } } },
    { zone: 'lon-lon-ranch', age: 'child', where: 'Runs the Super Cucco game after returning to the ranch.', pin: 'lonlon-bottle-01' },
    { zone: 'kakariko-village', age: 'adult', where: 'Sleeps in a village house during the adult trading quest.', guide: 'biggoron-trade' },
  ] },
  { id: 'ingo', name: 'Ingo', locations: [
    { zone: 'lon-lon-ranch', age: 'adult', where: 'By the horse pen before you win Epona.', guide: 'epona-races', at: { x: 0.62, y: 0.45 } },
  ] },
  { id: 'cucco-lady', name: 'Cucco Lady (Anju)', locations: [
    { zone: 'kakariko-village', age: 'child', where: 'By the Cucco pen. Return her scattered Cuccos here.', pin: 'kakariko-bottle-01' },
    { zone: 'kakariko-village', age: 'adult', where: 'Speak to her to begin the adult trading chain.', guide: 'biggoron-trade', at: { adulto: { x: 0.4, y: 0.7 } } },
  ] },
  { id: 'dampe', name: 'Dampé', locations: [
    { zone: 'graveyard', age: 'child', where: 'Patrols the graves during his nighttime tour. The pin marks the tour area.', pin: 'cementerio-heart-01' },
    { zone: 'graveyard', age: 'adult', where: 'His ghost races you beneath his grave.', pin: 'cementerio-heart-02' },
  ] },
  { id: 'potion-keeper', name: 'Potion shopkeeper', locations: [
    { zone: 'hyrule-castle-town', age: 'child', where: 'Inside the shop on the east side of the square.', pin: 'ciudadela-bottle-02' },
  ] },
  { id: 'poe-collector', name: 'Poe Collector', locations: [
    { zone: 'hyrule-castle-town', age: 'adult', where: 'Inside the guardhouse near the entrance.', pin: 'ciudadela-bottle-01' },
  ] },
  { id: 'king-zora', name: 'King Zora', locations: [
    { zone: 'zoras-domain', age: 'child', where: 'On the throne above the waterfall. Show him Ruto’s letter.', guide: 'diving-game', objective: 'ruto-letter', at: { x: 0.74, y: 0.75 } },
    { zone: 'zoras-domain', age: 'adult', where: 'At the throne, trapped in red ice until you thaw him.', guide: 'zora-tunic', objective: 'water', at: { x: 0.74, y: 0.75 } },
  ] },
  { id: 'ruto', name: 'Princess Ruto', locations: [
    { zone: 'jabu-jabus-belly', age: 'child', where: 'Inside Jabu-Jabu on the rescue quest.', guide: 'jabu' },
    { zone: 'water-temple', age: 'adult', where: 'Near the bottom of the main room on your first visit.', guide: 'water' },
  ] },
  { id: 'bean-seller', name: 'Magic Bean Seller', locations: [
    { zone: 'zoras-river', age: 'child', where: 'Near the river entrance after the first rocks.', guide: 'bean-seller', at: { x: 0.22, y: 0.53 } },
  ] },
  { id: 'bonooru', name: 'Bonooru the scarecrow', locations: [
    { zone: 'lake-hylia', where: 'Along the lakeshore. Teach him a song as a child and replay it as an adult.', guide: 'scarecrow-song', at: { x: 0.6, y: 0.28 } },
  ] },
  { id: 'deku-tree', name: 'Great Deku Tree', locations: [
    { zone: 'kokiri-forest', age: 'child', where: 'At the end of the path that Mido guards. He asks you to break the curse inside him.', guide: 'deku-tree', at: { x: 0.81, y: 0.42 } },
  ] },
  { id: 'sheik', name: 'Sheik', locations: [
    { zone: 'sacred-forest-meadow', age: 'adult', where: 'By the Forest Temple. Teaches the Minuet of Forest.', guide: 'forest', at: { x: 0.47, y: 0.12 } },
    { zone: 'death-mountain-crater', age: 'adult', where: 'By the warp pad near the Fire Temple. Teaches the Bolero of Fire.', guide: 'fire', at: { x: 0.61, y: 0.14 } },
    { zone: 'hyrule-castle-town', age: 'adult', where: 'In the Temple of Time after the Forest Temple. Teaches the Prelude of Light.', story: true, at: { adulto: { x: 0.8, y: 0.26 } } },
    { zone: 'kakariko-village', age: 'adult', where: 'In the village after the Water Temple. Teaches the Nocturne of Shadow.', guide: 'shadow', at: { adulto: { x: 0.5, y: 0.5 } } },
    { zone: 'desert-colossus', age: 'adult', where: 'Outside the Spirit Temple. Teaches the Requiem of Spirit.', guide: 'gauntlets', at: { x: 0.17, y: 0.52 } },
  ] },
  { id: 'diving-zora', name: 'Diving game Zora', locations: [
    { zone: 'zoras-domain', age: 'child', where: 'Runs the diving game at the top of the waterfall. Win it for the Silver Scale.', guide: 'diving-game', objective: 'ruto-letter', at: { x: 0.36, y: 0.38 } },
  ] },
  { id: 'great-fairy-summit', name: 'Great Fairy of the summit', locations: [
    { zone: 'death-mountain-trail', where: 'In the fountain behind the cracked wall at the summit.', guide: 'dins-fire', at: { x: 0.62, y: 0.16 } },
  ] },
  { id: 'windmill-man', name: 'Windmill music box man', locations: [
    { zone: 'kakariko-village', where: 'Inside the windmill. Teaches the Song of Storms to adult Link.', guide: 'lens', at: { x: 0.78, y: 0.5 } },
  ] },
  { id: 'carpenter-boss', name: 'Carpenters’ boss', locations: [
    { zone: 'gerudo-valley', age: 'adult', where: 'In the tent across the bridge. He asks you to rescue his four workers.', objective: 'fortress', at: { x: 0.28, y: 0.44 } },
  ] },
  { id: 'gerudo-gatekeeper', name: 'Gerudo gatekeeper', locations: [
    { zone: 'gerudos-fortress', age: 'adult', where: 'Guards the desert gate. Show her the Gerudo pass to open it.', guide: 'fortress', at: { x: 0.12, y: 0.12 } },
  ] },
  { id: 'nabooru', name: 'Nabooru', locations: [
    { zone: 'desert-colossus', age: 'child', where: 'Just inside the Spirit Temple. She asks you to bring her the Silver Gauntlets.', guide: 'gauntlets', at: { x: 0.17, y: 0.48 } },
  ] },
  { id: 'lake-scientist', name: 'Lakeside Professor', locations: [
    { zone: 'lake-hylia', where: 'In the laboratory by the lake.', at: { x: 0.53, y: 0.22 } },
  ] },
]

const storyObjectives = new Set(objectives.map((objective) => objective.id))
const objectiveOf = (point: Location) => point.objective ?? (point.guide && storyObjectives.has(point.guide) ? point.guide : null)
const isStoryLocation = (point: Location) => !!point.story || !!objectiveOf(point)
const isStoryPerson = (person: Person) => person.locations.some(isStoryLocation)

const storyOnlySlot: Slot<boolean> = { key: 'atlas-people-story-only', empty: false, parse: (value) => value === true }

const peopleSlot: Slot<boolean> = { key: 'atlas-people-visible', empty: false, parse: (value) => value === true }

export function PeopleControl({ zone }: { zone?: string }) {
  const { t, tPlace, tWalkthrough } = useI18n()
  const shown = useStored(peopleSlot)
  const storyOnly = useStored(storyOnlySlot)
  const hash = useLocation({ select: (location) => location.hash })
  const linkedPerson = /^#?person-([a-z0-9-]+)$/.exec(hash)?.[1]
  const [query, setQuery] = useState('')
  const term = query.trim().toLowerCase()
  const results = people.filter((person) => (!storyOnly || isStoryPerson(person) || person.id === linkedPerson) && (term
    ? person.name.toLowerCase().includes(term) || tWalkthrough(person.name).toLowerCase().includes(term)
    : linkedPerson ? person.id === linkedPerson : !zone || person.locations.some((point) => point.zone === zone)),
  )
  return (
    <div data-pin className={`pointer-events-auto text-xs text-parchment-50 ${shown ? 'w-64 rounded-lg border border-ink-600/80 bg-ink-950/90 p-2.5 shadow-lg' : ''}`}>
      <button
        type="button"
        aria-expanded={shown}
        onClick={() => write(peopleSlot, !shown)}
        className={`inline-flex cursor-pointer items-center gap-1.5 rounded-md border px-2.5 py-1 text-xs font-medium transition-colors focus-visible:outline focus-visible:outline-[#e8c04a] ${
          shown
            ? 'border-moss/60 bg-moss/15 text-parchment-50'
            : 'border-ink-600 bg-ink-800/85 text-parchment-200 hover:border-[#e8c04a]/60 hover:text-parchment-50'
        }`}
      >
        <Users size={13} className={shown ? 'text-moss' : 'text-[#e8c04a]'} aria-hidden />
        <span>{t('walkthrough.people')}</span>
      </button>
      {shown && (
        <>
          <label className="mt-2.5 block text-parchment-300">
            {t('walkthrough.searchPeople')}
            <input type="search" value={query} onChange={(event) => setQuery(event.target.value)} className="mt-1 w-full rounded border border-ink-600 bg-ink-900 px-2 py-1 text-parchment-50 focus:border-[#e8c04a] focus:outline-none" />
          </label>
          <label className="mt-2 flex cursor-pointer items-center gap-1.5 text-parchment-200">
            <input type="checkbox" checked={storyOnly} onChange={(event) => write(storyOnlySlot, event.target.checked)} className="accent-[#e8c04a]" />
            {t('walkthrough.storyOnly')}
          </label>
          <ul className="mt-2 max-h-52 space-y-2 overflow-y-auto pr-1 [color-scheme:dark]">
            {results.map((person) => (
              <li key={person.id}>
                <details open={linkedPerson === person.id || undefined}>
                  <summary className="cursor-pointer font-medium">
                    {tWalkthrough(person.name)}
                    {isStoryPerson(person) && <StoryBadge />}
                  </summary>
                  <ul className="mt-1 space-y-1.5 pl-2 text-parchment-200">
                    {person.locations.map((point) => {
                      const place = findPlace(point.zone)
                      const placeLabel = place ? tPlace(place.id, place.name) : point.zone
                      return (
                        <li key={point.zone + (point.age ?? "")}>
                          <Link to="/$zone" params={{ zone: point.zone }} search={point.pin ? { pin: point.pin } : {}} hash={point.guide ? `guide-${point.guide}` : `person-${person.id}`} className="text-[#e8c04a] underline">
                            {placeLabel}
                          </Link>
                          {point.age && ` (${point.age === 'child' ? t('panel.ageChild') : t('panel.ageAdult')})`}
                          <p>{tWalkthrough(point.where)}</p>
                        </li>
                      )
                    })}
                  </ul>
                </details>
              </li>
            ))}
            {!results.length && <li>{t('walkthrough.noPeople')}</li>}
          </ul>
        </>
      )}
    </div>
  )
}

function StoryBadge() {
  const { t } = useI18n()
  return <span className="ml-1.5 rounded bg-[#e8c04a]/20 px-1 py-px text-[10px] font-semibold text-[#e8c04a]">{t('walkthrough.storyBadge')}</span>
}

export function PeopleMarkers({
  zone, mapId, age, projection, state,
}: {
  zone: string
  mapId: string
  age: 'adult' | 'child' | null
  projection: Projection
  /** Telemetry state, used to highlight the people the next story objective needs. */
  state: LichiiTelemetryState
}) {
  const { t, tWalkthrough } = useI18n()
  const shown = useStored(peopleSlot)
  const storyOnly = useStored(storyOnlySlot)
  const nextId = useGuideState(state).next?.id ?? null
  const place = findPlace(zone)
  if (!shown || !place) return null
  const pins = itemsOfPlace(place.id)
  return people.flatMap((person) => person.locations.flatMap((point) => {
    if (point.zone !== zone || (age && point.age && point.age !== age)) return []
    const story = isStoryLocation(point)
    if (storyOnly && !story) return []
    const pinAt = point.pin ? pins.find((pin) => pin.id === point.pin)?.at : undefined
    const at = pinAt ? (pinAt.map === mapId ? pinAt : null) : point.at ? spotOnMap(point.at, mapId) : null
    if (!at) return []
    const current = !!nextId && objectiveOf(point) === nextId
    const { x, y } = projection.project(at)
    // Over an item pin the label sits above the pin's glyph; on its own it sits above a dot.
    const lift = pinAt ? 29 : 8
    return [
      <Link key={`${person.id}:${point.age ?? 'all'}`} to="/$zone" params={{ zone }} search={point.pin ? { pin: point.pin } : {}} hash={`person-${person.id}`} data-pin
        style={{ left: x, top: y - lift }}
        className={`pointer-events-auto absolute -translate-x-1/2 -translate-y-full whitespace-nowrap rounded border px-1.5 py-1 text-xs ${
          current
            ? 'z-30 border-ink-950 bg-[#e8c04a] font-semibold text-ink-950 shadow-lg shadow-black/50'
            : story
              ? 'z-20 border-[#e8c04a]/80 bg-ink-950/95 text-[#f3dc8a]'
              : 'z-20 border-ink-600 bg-ink-950/90 text-parchment-200'
        }`}>
        <Users size={12} className={`mr-1 inline ${current ? 'text-ink-950' : story ? 'text-[#e8c04a]' : 'text-parchment-400'}`} aria-hidden />
        {tWalkthrough(person.name)}
        {current && <span className="ml-1 rounded bg-ink-950 px-1 text-[10px] text-[#e8c04a]">{t('walkthrough.nowBadge')}</span>}
      </Link>,
      ...(pinAt ? [] : [
        <span key={`${person.id}:${point.age ?? 'all'}:dot`} aria-hidden style={{ left: x, top: y }}
          className={`pointer-events-none absolute z-20 size-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full border border-ink-950 ${
            story ? 'bg-[#e8c04a]' : 'bg-parchment-300'
          }`} />,
      ]),
    ]
  }))
}
