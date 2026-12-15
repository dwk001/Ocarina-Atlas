import { useEffect, useState } from 'react'
import type { Slot } from './storage'
import { targetsForObjective, tickKey, type QuestTarget } from './quest-targets'

/** One target the in-game mod found, placed on an Atlas map (as `GET /api/guide/quest` gives it). */
export type FoundTarget = {
  targetId: string
  key: string
  zone: string
  mapId: string
  x: number
  y: number
  /** The game's own flag says it is done. */
  done: boolean
}

export type ChecklistEntry = FoundTarget & {
  /** "Goron 3" */
  name: string
  /** Done by the game's flag or ticked by hand. */
  checked: boolean
  ticked: boolean
}

export type TargetChecklist = {
  target: QuestTarget
  entries: ChecklistEntry[]
  done: number
  total: number
}

export const questMarkersSlot: Slot<boolean> = {
  key: 'walkthrough-quest-markers',
  empty: true,
  parse: (raw) => raw !== false,
}

export function questTicksSlot(saveScope: string): Slot<string[]> {
  return {
    key: `walkthrough-quest-ticks:${saveScope}`,
    empty: [],
    parse: (raw) => (Array.isArray(raw) ? raw.filter((tick): tick is string => typeof tick === 'string').slice(0, 256) : []),
  }
}

function isFoundTarget(value: unknown): value is FoundTarget {
  if (!value || typeof value !== 'object') return false
  const v = value as Record<string, unknown>
  return typeof v.targetId === 'string' && typeof v.key === 'string' && typeof v.zone === 'string' &&
    typeof v.mapId === 'string' && typeof v.x === 'number' && typeof v.y === 'number' && Number.isFinite(v.x) &&
    Number.isFinite(v.y) && typeof v.done === 'boolean'
}

export type FoundResponse = { found: FoundTarget[]; counts: Record<string, number> }

export function parseFoundResponse(raw: unknown): FoundResponse {
  if (!raw || typeof raw !== 'object') return { found: [], counts: {} }
  const { found, counts } = raw as { found?: unknown; counts?: unknown }
  const cleanCounts: Record<string, number> = {}
  if (counts && typeof counts === 'object' && !Array.isArray(counts)) {
    for (const [id, value] of Object.entries(counts)) {
      if (typeof value === 'number' && Number.isInteger(value) && value >= 0) cleanCounts[id] = value
    }
  }
  return { found: Array.isArray(found) ? found.filter(isFoundTarget) : [], counts: cleanCounts }
}

/**
 * How many the game's own counter says are done. A counter of how many are left (the Gorons still held captive) reads
 * as the total less that, and at 0 only once it was seen above 0 (`<id>#peak`), so a counter that has not started yet
 * never reads as all done.
 */
function countedDone(target: QuestTarget, total: number, countFlags: Readonly<Record<string, number>>): number {
  const counted = countFlags[target.id]
  if (counted === undefined) return 0
  if (target.countKind !== 'left') return counted
  if (counted === 0 && (countFlags[`${target.id}#peak`] ?? 0) === 0) return 0
  return Math.max(0, total - counted)
}

/**
 * The checklist for an objective: each target the objective asks for, with what the mod found of it, numbered in a
 * steady order (by floor, then top to bottom, then left to right), and how many are done.
 */
export function buildChecklists(
  objectiveId: string | null | undefined,
  found: readonly FoundTarget[],
  ticks: readonly string[],
  countFlags: Readonly<Record<string, number>> = {},
): TargetChecklist[] {
  const ticked = new Set(ticks)
  return targetsForObjective(objectiveId).map((target) => {
    const mine = found
      .filter((entry) => entry.targetId === target.id)
      .slice()
      .sort((a, b) => a.mapId.localeCompare(b.mapId) || a.y - b.y || a.x - b.x || a.key.localeCompare(b.key))
    const entries = mine.map((entry, index) => {
      const isTicked = ticked.has(tickKey(target.id, entry.key))
      return { ...entry, name: `${target.itemName} ${index + 1}`, ticked: isTicked, checked: entry.done || isTicked }
    })
    const total = target.expected ?? entries.length
    const done = Math.max(entries.filter((entry) => entry.checked).length, countedDone(target, total, countFlags))
    return { target, entries, done: Math.min(done, Math.max(total, done)), total }
  })
}

const POLL_MS = 3_000

const NOTHING: FoundResponse = { found: [], counts: {} }

// One poll for every list and map overlay on the page.
let shared: FoundResponse = NOTHING
let sharedText = ''
const listeners = new Set<(value: FoundResponse) => void>()
let timer: ReturnType<typeof setInterval> | null = null

function poll() {
  fetch('/api/guide/quest', { headers: { Accept: 'application/json' } })
    .then((res) => (res.ok ? res.json() : null))
    .then((json) => {
      const next = parseFoundResponse(json)
      const text = JSON.stringify(next)
      if (text === sharedText) return
      sharedText = text
      shared = next
      for (const listener of listeners) listener(next)
    })
    .catch(() => {})
}

/** Polls what the in-game mod has found, while `enabled`. */
export function useFoundTargets(enabled: boolean): FoundResponse {
  const [found, setFound] = useState<FoundResponse>(shared)
  useEffect(() => {
    if (!enabled) return
    listeners.add(setFound)
    setFound(shared)
    if (!timer) {
      poll()
      timer = setInterval(poll, POLL_MS)
    }
    return () => {
      listeners.delete(setFound)
      if (listeners.size === 0 && timer) {
        clearInterval(timer)
        timer = null
      }
    }
  }, [enabled])
  return enabled ? found : NOTHING
}
