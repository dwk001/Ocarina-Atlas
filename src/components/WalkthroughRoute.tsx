import { Flag } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { pinPosition } from '../lib/coords'
import { dataset, findPlace } from '../lib/data'
import { useI18n, type TranslationKey } from '../lib/i18n'
import type { LichiiTelemetryState } from '../lib/lichii-types'
import type { Fraction, Place } from '../lib/types'
import { enabledSlot, planGuide, useGuideState, zoneLeg, type GuidePlan, type GuideState } from '../lib/useGuideState'
import { useLichiiPosition } from '../lib/useLichiiTracker'
import { useStored } from '../lib/storage'
import {
  bearing, planTrail, relativeOf, trailLegs,
  type Compass, type Relative, type TrailLeg, type WalkGrid,
} from '../lib/walkthrough-nav'
import { spotOnMap, walkGridOf, type RouteHop } from '../lib/walkthrough-route'

const COMPASS_KEYS: Record<Compass, TranslationKey> = {
  north: 'walkthrough.compassNorth',
  northeast: 'walkthrough.compassNortheast',
  east: 'walkthrough.compassEast',
  southeast: 'walkthrough.compassSoutheast',
  south: 'walkthrough.compassSouth',
  southwest: 'walkthrough.compassSouthwest',
  west: 'walkthrough.compassWest',
  northwest: 'walkthrough.compassNorthwest',
}

const RELATIVE_KEYS: Record<Relative, TranslationKey> = {
  ahead: 'walkthrough.relAhead',
  right: 'walkthrough.relRight',
  behind: 'walkthrough.relBehind',
  left: 'walkthrough.relLeft',
}

const TRAIL_COLOR = '#e8c04a'
const WARP_COLOR = '#b48cf0'

type GridEntry = { cols: number; rows: number; bits: string }
let gridModule: Promise<Readonly<Record<string, GridEntry>>> | null = null
const decoded = new Map<string, WalkGrid>()

/** Loads the walk grid for one zone map. The grids ship in their own chunk. */
function useWalkGrid(zone: string, mapId: string | null): WalkGrid | null {
  const key = mapId ? `${zone}:${mapId}` : ''
  const [, setVersion] = useState(0)
  useEffect(() => {
    if (!key || decoded.has(key)) return
    let cancelled = false
    gridModule ??= import('../lib/walk-grids.generated').then((module) => module.walkGrids)
    gridModule.then((grids) => {
      const entry = grids[key]
      if (entry && !decoded.has(key)) decoded.set(key, walkGridOf(key, entry))
      if (!cancelled) setVersion((version) => version + 1)
    }).catch(() => {})
    return () => {
      cancelled = true
    }
  }, [key])
  return key ? decoded.get(key) ?? null : null
}

/** The map the guide reads for a zone: the live one, else the one for the player's age. */
export function guideMapId(place: Place, guide: GuideState, state: LichiiTelemetryState): string | null {
  if (guide.live && state.placeSlug === place.slug && state.mapId && place.maps.some((map) => map.id === state.mapId)) {
    return state.mapId
  }
  if (place.maps.length === 1) return place.maps[0]?.id ?? null
  const age = guide.age ?? guide.next?.age ?? null
  if (age === 'adult' && place.maps.some((map) => map.id === 'adulto')) return 'adulto'
  if (age === 'child' && place.maps.some((map) => map.id === 'nino')) return 'nino'
  return place.startMap ?? place.maps[0]?.id ?? null
}

type ZoneTrail = {
  start: Fraction | null
  end: Fraction | null
  points: Fraction[] | null
  legs: TrailLeg[]
  leave: RouteHop | null
  isTarget: boolean
  /** True when a grid exists but no walkable path joins the two ends. */
  blocked: boolean
  live: boolean
  yaw: number | null
}

/** The trail on one zone map: from the player or the entrance, to the exit or the pin. */
function useZoneTrail(
  guide: GuideState, plan: GuidePlan | null, state: LichiiTelemetryState,
  zone: string, mapId: string | null, aspect: number,
): ZoneTrail | null {
  const position = useLichiiPosition()
  const grid = useWalkGrid(zone, mapId)
  if (!plan || !mapId) return null
  const leg = zoneLeg(guide, plan, zone)
  if (!leg) return null
  const liveHere = guide.live && state.placeSlug === zone && state.mapId === mapId && !!position.mapFraction
  const start = liveHere ? position.mapFraction : leg.start ? spotOnMap(leg.start, mapId) : null
  const end = leg.end ? spotOnMap(leg.end, mapId) : null
  let points: Fraction[] | null = null
  let blocked = false
  if (start && end) {
    if (grid) {
      points = planTrail(grid, start, end)
      blocked = !points
    }
    points ??= [start, end]
  }
  return {
    start, end, points,
    legs: points ? trailLegs(points, aspect) : [],
    leave: leg.leave,
    isTarget: zone === plan.target.zone,
    blocked,
    live: liveHere,
    yaw: liveHere ? position.position?.yaw ?? null : null,
  }
}

function placeName(slug: string, tPlace: (id: string, name: string) => string): string {
  const place = findPlace(slug)
  return place ? tPlace(place.id, place.name) : slug
}

function useHopText() {
  const { t, tPlace, tWalkthrough } = useI18n()
  return (hop: RouteHop) => hop.kind === 'warp'
    ? t('walkthrough.routeWarp', { song: tWalkthrough(hop.songName), place: placeName(hop.to, tPlace) })
    : t('walkthrough.routeWalk', { from: placeName(hop.from, tPlace), to: placeName(hop.to, tPlace) })
}

/** The numbered route and, on a zone page, the turn-by-turn trail for that map. */
export function GuideRoute({ guide, state, viewedZone }: { guide: GuideState; state: LichiiTelemetryState; viewedZone?: string }) {
  const { t, tPlace } = useI18n()
  const hopText = useHopText()
  const plan = guide.next ? planGuide(guide) : null
  const place = viewedZone ? findPlace(viewedZone) : undefined
  const mapId = place ? guideMapId(place, guide, state) : null
  const aspect = place?.maps.find((map) => map.id === mapId)?.aspect ?? 1
  const trail = useZoneTrail(guide, plan, state, viewedZone ?? '', mapId, aspect)
  if (!plan) return null
  const hops = plan.route?.hops ?? []
  const targetName = placeName(plan.target.enter ?? plan.target.zone, tPlace)
  const finalText = plan.target.enter
    ? t('walkthrough.routeEnter', { place: targetName })
    : t('walkthrough.routeArrive', { place: placeName(plan.target.zone, tPlace) })
  const targetLabel = trail?.leave?.kind === 'walk'
    ? t('walkthrough.targetExit', { place: placeName(trail.leave.to, tPlace) })
    : t('walkthrough.targetPin')
  const nowLeg = trail?.live && trail.yaw !== null ? trail.legs[0] : undefined
  return (
    <div className="space-y-2 text-sm text-parchment-200">
      <p className="text-xs font-semibold text-parchment-100">{t('walkthrough.route', { place: targetName })}</p>
      <ol className="space-y-1 leading-snug">
        {hops.map((hop, index) => (
          <li key={`${hop.from}-${hop.to}`} className="flex gap-2">
            <StepNumber n={index + 1} warp={hop.kind === 'warp'} />
            <span>{hopText(hop)}</span>
          </li>
        ))}
        <li className="flex gap-2">
          <span className="mt-0.5 grid size-4 shrink-0 place-items-center text-[#e8c04a]" aria-hidden><Flag size={13} /></span>
          <span>{finalText}</span>
        </li>
      </ol>
      {plan.route?.assumed && <p className="text-xs text-parchment-400">{t('walkthrough.routeAssumed')}</p>}
      {trail && trail.legs.length > 0 && (
        <div className="border-t border-ink-700 pt-2">
          <p className="text-xs font-semibold text-parchment-100">{t('walkthrough.onThisMap')}</p>
          {nowLeg && trail.start && (
            <p className="mt-1 font-medium text-[#e8c04a]">
              {t('walkthrough.navNow', {
                direction: t(COMPASS_KEYS[nowLeg.direction]),
                relative: t(RELATIVE_KEYS[relativeOf(bearing(nowLeg.from, nowLeg.to, aspect), trail.yaw ?? 0)]),
              })}
            </p>
          )}
          <ol className="mt-1 space-y-1 leading-snug">
            {trail.legs.map((leg, index) => (
              <li key={`${leg.to.x},${leg.to.y}`} className="flex gap-2">
                <StepNumber n={index + 1} />
                <span>
                  {index === trail.legs.length - 1
                    ? t('walkthrough.navHeadTo', { direction: t(COMPASS_KEYS[leg.direction]), target: targetLabel })
                    : t('walkthrough.navHead', { direction: t(COMPASS_KEYS[leg.direction]) })}
                </span>
              </li>
            ))}
          </ol>
          {trail.blocked && <p className="mt-1 text-xs text-parchment-400">{t('walkthrough.navNoTrail')}</p>}
        </div>
      )}
    </div>
  )
}

function StepNumber({ n, warp = false }: { n: number; warp?: boolean }) {
  return (
    <span
      className="mt-0.5 grid size-4 shrink-0 place-items-center rounded-full text-[10px] font-bold text-ink-950"
      style={{ background: warp ? WARP_COLOR : TRAIL_COLOR }}
      aria-hidden
    >
      {n}
    </span>
  )
}

/** A dashed trail through the given points, drawn on the map stage. */
function TrailLines({ points, color, dashed = true }: { points: readonly Fraction[]; color: string; dashed?: boolean }) {
  return (
    <>
      {points.slice(1).map((to, index) => {
        const from = points[index]!
        const a = pinPosition(from)
        const b = pinPosition(to)
        return (
          <g key={`${from.x},${from.y}-${to.x},${to.y}`}>
            <line x1={a.left} y1={a.top} x2={b.left} y2={b.top} stroke="var(--color-ink-950)" strokeWidth={6} strokeLinecap="round" opacity={0.7} />
            <line x1={a.left} y1={a.top} x2={b.left} y2={b.top} stroke={color} strokeWidth={3} strokeLinecap="round" strokeDasharray={dashed ? '8 6' : undefined} />
          </g>
        )
      })}
    </>
  )
}

function NumberMarker({ at, n, color = TRAIL_COLOR, label }: { at: Fraction; n: number; color?: string; label?: string }) {
  return (
    <div className="pointer-events-none absolute z-20 size-0" style={pinPosition(at)}>
      <span
        className="absolute -top-2.5 -left-2.5 grid size-5 place-items-center rounded-full border-2 border-ink-950 text-[11px] font-bold text-ink-950 shadow-md"
        style={{ background: color }}
        title={label}
      >
        {n}
      </span>
    </div>
  )
}

function GoalMarker({ at, label }: { at: Fraction; label: string }) {
  return (
    <div className="pointer-events-none absolute z-30 size-0" style={pinPosition(at)}>
      <span className="absolute bottom-0 left-0 flex w-max -translate-x-2 items-end gap-1">
        <span className="grid size-8 place-items-center rounded-full border-2 border-ink-950 bg-[#e8c04a] text-ink-950 shadow-lg shadow-black/50">
          <Flag size={16} strokeWidth={2.5} aria-hidden />
        </span>
        <span className="mb-1 max-w-48 truncate rounded bg-ink-950/90 px-1.5 py-0.5 text-[11px] font-medium text-parchment-50">{label}</span>
      </span>
    </div>
  )
}

/** Pin, trail and numbered turns on a zone map. Render inside the zone's MapViewport. */
export function ZoneRouteOverlay({ state, place, mapId }: { state: LichiiTelemetryState; place: Place; mapId: string }) {
  const enabled = useStored(enabledSlot)
  const guide = useGuideState(state)
  const { t, tPlace, tWalkthrough } = useI18n()
  const plan = enabled && guide.next ? planGuide(guide) : null
  const aspect = place.maps.find((map) => map.id === mapId)?.aspect ?? 1
  const trail = useZoneTrail(guide, plan, state, place.slug, mapId, aspect)
  if (!plan || !trail || !guide.next) return null
  const label = trail.isTarget
    ? t('walkthrough.pinObjective', { title: tWalkthrough(guide.next.title) })
    : trail.leave?.kind === 'walk'
      ? t('walkthrough.pinExit', { place: placeName(trail.leave.to, tPlace) })
      : null
  return (
    <>
      {trail.points && (
        <svg className="pointer-events-none absolute inset-0 z-10 size-full" aria-hidden>
          <TrailLines points={trail.points} color={TRAIL_COLOR} />
        </svg>
      )}
      {trail.legs.slice(1).map((leg, index) => (
        <NumberMarker key={`${leg.from.x},${leg.from.y}`} at={leg.from} n={index + 2} />
      ))}
      {trail.legs[0] && !trail.live && <NumberMarker at={trail.legs[0].from} n={1} />}
      {trail.end && label && <GoalMarker at={trail.end} label={label} />}
    </>
  )
}

/** Trail between zones on the world map, with numbered stops and the goal flag. */
export function WorldRouteOverlay({ state }: { state: LichiiTelemetryState }) {
  const enabled = useStored(enabledSlot)
  const guide = useGuideState(state)
  const position = useLichiiPosition()
  const { t, tWalkthrough } = useI18n()
  const plan = enabled && guide.next ? planGuide(guide) : null
  if (!plan || !guide.next) return null
  const pinOf = (slug: string) => dataset.places.find((place) => place.slug === slug)?.pin ?? null
  const origin = (guide.live ? position.worldMapFraction : null) ?? pinOf(plan.origin)
  const hops = plan.route?.hops ?? []
  const goal = pinOf(plan.target.enter ?? plan.target.zone)
  if (!origin || !goal) return null
  const segments: { points: Fraction[]; warp: boolean }[] = []
  let from = origin
  for (const hop of hops) {
    const to = pinOf(hop.to)
    if (!to) continue
    segments.push({ points: [from, to], warp: hop.kind === 'warp' })
    from = to
  }
  if (plan.target.enter && goal !== from) segments.push({ points: [from, goal], warp: false })
  return (
    <>
      <svg className="pointer-events-none absolute inset-0 z-10 size-full" aria-hidden>
        {segments.map((segment) => (
          <TrailLines
            key={`${segment.points[0]!.x},${segment.points[0]!.y}`}
            points={segment.points}
            color={segment.warp ? WARP_COLOR : TRAIL_COLOR}
            dashed
          />
        ))}
      </svg>
      {hops.map((hop, index) => {
        const at = pinOf(hop.to)
        return at && (index < hops.length - 1 || plan.target.enter)
          ? <NumberMarker key={`${hop.from}-${hop.to}`} at={at} n={index + 1} color={hop.kind === 'warp' ? WARP_COLOR : TRAIL_COLOR} />
          : null
      })}
      <GoalMarker at={goal} label={t('walkthrough.pinObjective', { title: tWalkthrough(guide.next.title) })} />
    </>
  )
}

/** How often the in-game route is sent at most, and how often an unchanged one is re-sent. */
const ROUTE_POST_MIN_MS = 1000
const ROUTE_POST_KEEPALIVE_MS = 5000

type RoutePayload =
  | { active: false }
  | {
      active: true
      zone: string
      mapId: string
      points: Fraction[]
      target: 'exit' | 'pin'
      label: string | null
      step: string | null
    }

const roundFraction = (point: Fraction): Fraction => ({
  x: Math.round(point.x * 10000) / 10000,
  y: Math.round(point.y * 10000) / 10000,
})

/**
 * Sends the live zone trail to Atlas's server, which turns it into world coordinates for
 * the in-game route guide mod. Renders nothing. It only sends while the walkthrough is on
 * and the game is live, and the server only passes it to the mod when the user set that up.
 */
export function InGameRouteFeed({ state }: { state: LichiiTelemetryState }) {
  const enabled = useStored(enabledSlot)
  const guide = useGuideState(state)
  const { t, tPlace, tWalkthrough } = useI18n()
  const plan = enabled && guide.live && guide.next ? planGuide(guide) : null
  const zone = guide.live ? state.placeSlug : null
  const place = zone ? findPlace(zone) : undefined
  const mapId = place && state.mapId && place.maps.some((map) => map.id === state.mapId) ? state.mapId : null
  const aspect = place?.maps.find((map) => map.id === mapId)?.aspect ?? 1
  const trail = useZoneTrail(guide, plan, state, zone ?? '', mapId, aspect)

  let payload: RoutePayload = { active: false }
  if (plan && zone && mapId && trail?.live && trail.points && trail.points.length >= 2 && !trail.blocked) {
    const exit = trail.leave?.kind === 'walk' ? trail.leave : null
    payload = {
      active: true,
      zone,
      mapId,
      points: trail.points.map(roundFraction),
      target: exit ? 'exit' : 'pin',
      label: exit
        ? t('walkthrough.targetExit', { place: placeName(exit.to, tPlace) })
        : guide.next ? tWalkthrough(guide.next.title) : null,
      step: plan.step ? tWalkthrough(plan.step.text) : null,
    }
  }
  const body = JSON.stringify(payload)
  useFeedPoster('/api/guide/route', body, payload.active)
  return null
}

/** Posts the newest body to `url`, at most once a second, and again every few seconds while active. */
export function useFeedPoster(url: string, body: string, active: boolean) {
  const sent = useRef({ latest: body, active, body: '', at: 0 })
  sent.current.latest = body
  sent.current.active = active
  useEffect(() => {
    const tick = () => {
      const s = sent.current
      const now = Date.now()
      if (now - s.at < ROUTE_POST_MIN_MS) return
      // Nothing to switch off before anything was sent.
      if (!s.active && s.body === '') return
      const due = s.latest !== s.body || (s.active && now - s.at >= ROUTE_POST_KEEPALIVE_MS)
      if (!due) return
      s.body = s.latest
      s.at = now
      void fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: s.latest,
      }).catch(() => {})
    }
    tick()
    const timer = setInterval(tick, 250)
    return () => clearInterval(timer)
  }, [url])
}
