import { Check, MapPinned } from 'lucide-react'
import { useMemo } from 'react'
import { pinPosition } from '../lib/coords'
import { useI18n } from '../lib/i18n'
import type { LichiiTelemetryState } from '../lib/lichii-types'
import { buildChecklists, questMarkersSlot, questTicksSlot, useFoundTargets, type TargetChecklist } from '../lib/quest-markers'
import { targetsForObjective, tickKey } from '../lib/quest-targets'
import { read, useStored, write } from '../lib/storage'
import type { Place } from '../lib/types'
import { enabledSlot, useGuideState, type GuideState } from '../lib/useGuideState'
import { useFeedPoster } from './WalkthroughRoute'

/** The checklists for the guide's current objective, with what the mod found and what was ticked. */
function useChecklists(guide: GuideState, on: boolean): TargetChecklist[] {
  const ticksSlot = useMemo(() => questTicksSlot(guide.saveScope), [guide.saveScope])
  const ticks = useStored(ticksSlot)
  const objectiveId = guide.next?.id ?? null
  const wanted = on && targetsForObjective(objectiveId).length > 0
  const { found, counts } = useFoundTargets(wanted)
  return useMemo(() => (wanted ? buildChecklists(objectiveId, found, ticks, counts) : []), [wanted, objectiveId, found, ticks, counts])
}

/** The "Quest item markers" switch beside Detailed in the guide's header. */
export function QuestMarkersToggle() {
  const { t } = useI18n()
  const on = useStored(questMarkersSlot)
  return (
    <button
      type="button"
      aria-pressed={on}
      onClick={() => write(questMarkersSlot, !on)}
      className={`inline-flex cursor-pointer items-center gap-1 rounded-md border px-1.5 py-0.5 text-[11px] font-medium focus-visible:outline focus-visible:outline-[#e8c04a] ${
        on ? 'border-moss/60 bg-moss/15 text-parchment-50' : 'border-ink-600 text-parchment-300 hover:border-parchment-400 hover:text-parchment-50'
      }`}
    >
      <MapPinned size={12} aria-hidden className={on ? 'text-moss' : ''} />
      {t('walkthrough.questMarkers')}
    </button>
  )
}

/** The checklist under the guide's steps: "Free the captive Gorons 3/6", then Goron 1, Goron 2... each tickable. */
export function QuestTargetList({ guide }: { guide: GuideState }) {
  const { t, tWalkthrough } = useI18n()
  const on = useStored(questMarkersSlot)
  const lists = useChecklists(guide, on)
  if (!lists.length) return null
  const ticksSlot = questTicksSlot(guide.saveScope)
  const toggle = (key: string) => {
    const latest = read(ticksSlot)
    write(ticksSlot, latest.includes(key) ? latest.filter((tick) => tick !== key) : [...latest, key])
  }
  return (
    <div className="space-y-2">
      {lists.map(({ target, entries, done, total }) => (
        <div key={target.id} className="rounded-md border border-ink-700 bg-ink-900/60 p-2 text-sm text-parchment-200">
          <p className="flex items-center justify-between gap-2 text-xs font-semibold text-parchment-100">
            <span>{tWalkthrough(target.label)}</span>
            <span className={done >= total && total > 0 ? 'text-moss' : 'text-[#e8c04a]'}>{done}/{total}</span>
          </p>
          {entries.length === 0 ? (
            <p className="mt-1 text-xs text-parchment-400">{t('walkthrough.questWaiting')}</p>
          ) : (
            <ul className="mt-1.5 grid grid-cols-2 gap-1">
              {entries.map((entry) => {
                const key = tickKey(target.id, entry.key)
                return (
                  <li key={key}>
                    <button
                      type="button"
                      aria-pressed={entry.checked}
                      disabled={entry.done}
                      title={t('walkthrough.questTick', { name: entry.name })}
                      onClick={() => toggle(key)}
                      className={`flex w-full cursor-pointer items-center gap-1.5 rounded px-1 py-0.5 text-left text-xs disabled:cursor-default ${
                        entry.checked ? 'text-parchment-400 line-through' : 'hover:bg-ink-800'
                      }`}
                    >
                      <span className={`grid size-3.5 shrink-0 place-items-center rounded-sm border ${
                        entry.checked ? 'border-moss bg-moss/30 text-moss' : 'border-parchment-400'
                      }`} aria-hidden>
                        {entry.checked && <Check size={10} strokeWidth={3} />}
                      </span>
                      {entry.name}
                    </button>
                  </li>
                )
              })}
            </ul>
          )}
        </div>
      ))}
    </div>
  )
}

/** A dot on the zone map for each target the mod found here: numbered while open, grey with a tick once done. */
export function QuestTargetOverlay({ state, place, mapId }: { state: LichiiTelemetryState; place: Place; mapId: string }) {
  const enabled = useStored(enabledSlot)
  const on = useStored(questMarkersSlot)
  const guide = useGuideState(state)
  const lists = useChecklists(guide, enabled && on)
  if (!lists.length) return null
  return (
    <>
      {lists.flatMap(({ target, entries }) =>
        entries
          .filter((entry) => entry.zone === place.slug && entry.mapId === mapId)
          .map((entry) => (
            <div key={`${target.id}:${entry.key}`} className="pointer-events-none absolute z-20 size-0" style={pinPosition({ x: entry.x, y: entry.y })}>
              <span
                title={entry.name}
                className={`absolute -top-2 -left-2 grid size-4 place-items-center rounded-full border-2 border-ink-950 text-[9px] font-bold shadow-md ${
                  entry.checked ? 'bg-parchment-400/60 text-ink-950' : 'bg-[#f08c3c] text-ink-950'
                }`}
              >
                {entry.checked ? <Check size={9} strokeWidth={3.5} aria-hidden /> : entries.indexOf(entry) + 1}
              </span>
            </div>
          )),
      )}
    </>
  )
}

/**
 * Sends where the guide is to Atlas's server, which builds the in-game mod's quest feed (tracker, markers, items on the
 * minimap) from it and the live telemetry. Renders nothing; sends only while the guide is on and the game is live.
 */
export function InGameQuestFeed({ state }: { state: LichiiTelemetryState }) {
  const enabled = useStored(enabledSlot)
  const guide = useGuideState(state)
  const ticksSlot = useMemo(() => questTicksSlot(guide.saveScope), [guide.saveScope])
  const ticks = useStored(ticksSlot)
  const active = enabled && guide.live
  const body = JSON.stringify(
    active ? { objectiveId: guide.next?.id ?? null, stepIndex: guide.stepIndex, ticks } : { active: false },
  )
  useFeedPoster('/api/guide/quest', body, active)
  return null
}
