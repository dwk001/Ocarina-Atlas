import { useMemo } from 'react'
import type { LichiiTelemetryState } from './lichii-types'
import { expandOwnedRequirements } from './prerequisites'
import { ownedPrereqsSlot, useStored, type Slot } from './storage'
import { canSyncTelemetryProgress, isLiveMemoryState } from './useLichiiTracker'
import { emptyGuideProgress, getNextObjective, objectives, parseGuideProgress, type GuideProgress } from './walkthrough'
import { detailedSteps, type DetailedStep } from './walkthrough-detailed'
import {
  objectiveTarget, overworldZone, planRoute, type GuideTarget, type Route, type RouteHop, type Spot,
} from './walkthrough-route'

export const enabledSlot: Slot<boolean> = {
  key: 'walkthrough-enabled',
  empty: false,
  parse: (raw) => raw === true,
}

export const detailedSlot: Slot<boolean> = {
  key: 'walkthrough-detailed',
  empty: false,
  parse: (raw) => raw === true,
}

export type DetailStep = { id: string; index: number }

function parseDetailStep(raw: unknown): DetailStep | null {
  if (!raw || typeof raw !== 'object') return null
  const { id, index } = raw as Partial<DetailStep>
  return typeof id === 'string' && typeof index === 'number' && Number.isInteger(index) && index >= 0 ? { id, index } : null
}

function hashSaveDir(dir: string): string {
  let hash = 2166136261
  for (let i = 0; i < dir.length; i++) {
    hash ^= dir.charCodeAt(i)
    hash = Math.imul(hash, 16777619)
  }
  return (hash >>> 0).toString(36)
}

/** Guide progress, gear and the next objective, shared by the guide panel and the map overlays. */
export function useGuideState(state: LichiiTelemetryState) {
  const tracked = canSyncTelemetryProgress(state)
  const live = isLiveMemoryState(state)
  const saveScope = state.activeSaveSlot
    ? `${state.activeSaveDir ? `${hashSaveDir(state.activeSaveDir)}-` : ''}${encodeURIComponent(state.activeSaveSlot)}`
    : 'manual'
  const progressSlot = useMemo<Slot<GuideProgress>>(
    () => ({ key: `walkthrough-progress:${saveScope}`, empty: emptyGuideProgress, parse: parseGuideProgress }),
    [saveScope],
  )
  const stepSlot = useMemo<Slot<DetailStep | null>>(
    () => ({ key: `walkthrough-detail-step:${saveScope}`, empty: null, parse: parseDetailStep }),
    [saveScope],
  )
  const progress = useStored(progressSlot)
  const manualGear = useStored(ownedPrereqsSlot)
  const savedStep = useStored(stepSlot)
  const detailed = useStored(detailedSlot)
  const gear = tracked && state.ownedRequirements ? state.ownedRequirements : manualGear
  const currentZone = live ? state.placeSlug : null
  const age = tracked ? state.age : null
  const next = getNextObjective(progress, {
    age,
    placeSlug: currentZone,
    ownedRequirements: gear,
    authoritativeHeartContainers: tracked && state.authoritativeHeartContainers,
    collectedHeartContainerIds: state.collectedHeartContainerIds,
  })
  const steps: readonly DetailedStep[] = next ? detailedSteps[next.id] ?? [] : []
  const stepIndex = next && savedStep?.id === next.id ? Math.min(savedStep.index, Math.max(0, steps.length - 1)) : 0
  return {
    tracked, live, saveScope, progressSlot, stepSlot, progress, gear, currentZone, age, next,
    detailed, steps, stepIndex,
  }
}

export type GuideState = ReturnType<typeof useGuideState>

export type GuidePlan = {
  /** The zone the route starts from. */
  origin: string
  target: GuideTarget
  route: Route | null
  /** The detailed step the pin follows, when the Detailed option is on and the step has a place. */
  step: DetailedStep | null
}

/** Where the pin goes and how to get there from where the player is, or is assumed to be. */
export function planGuide(guide: GuideState): GuidePlan | null {
  const { next } = guide
  if (!next) return null
  const objective = objectiveTarget(next.id)
  if (!objective) return null
  const step = guide.detailed ? guide.steps[guide.stepIndex] ?? null : null
  const target: GuideTarget = step?.at ? { zone: step.at.zone, at: step.at.at, enter: null } : objective
  // Without live telemetry, assume the player stands where the last step or objective left them.
  let assumed: string | undefined
  if (guide.detailed) {
    for (let i = guide.stepIndex - 1; i >= 0 && !assumed; i--) assumed = guide.steps[i]?.at?.zone
  }
  if (!assumed) {
    const index = objectives.indexOf(next)
    const previous = index > 0 ? objectiveTarget(objectives[index - 1]!.id) : null
    assumed = previous?.zone ?? 'kokiri-forest'
  }
  const origin = overworldZone(guide.currentZone ?? assumed)
  const route = planRoute(origin, target.zone, routeOptions(guide))
  return { origin, target, route, step }
}

function routeOptions(guide: GuideState) {
  return {
    age: guide.age ?? guide.next?.age ?? null,
    gear: expandOwnedRequirements(guide.gear),
    objectiveId: guide.next?.id ?? null,
  }
}

/** What the guide asks of one zone map: where the walk starts on it and where it ends. */
export type ZoneLeg = {
  /** Where the player enters this zone on the route, if the route passes through it. */
  start: Spot | null
  end: Spot | null
  /** Set when the leg ends at an exit or warp rather than at the pin. */
  leave: RouteHop | null
}

export function zoneLeg(guide: GuideState, plan: GuidePlan, zone: string): ZoneLeg | null {
  const hops = plan.route?.hops ?? []
  const arrival = hops.find((hop) => hop.to === zone)
  const onRoute = zone === plan.origin || !!arrival || zone === plan.target.zone
  if (zone === plan.target.zone) {
    return { start: arrival?.arrive ?? null, end: plan.target.at, leave: null }
  }
  if (onRoute) {
    const leave = hops.find((hop) => hop.from === zone) ?? null
    return { start: arrival?.arrive ?? null, end: leave?.kind === 'walk' ? leave.exit : null, leave }
  }
  // The player is looking at a zone off the route: point to the way out toward the target.
  const local = planRoute(zone, plan.target.zone, routeOptions(guide))
  const leave = local?.hops[0] ?? null
  return leave ? { start: null, end: leave.kind === 'walk' ? leave.exit : null, leave } : null
}
