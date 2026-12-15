import type { Fraction } from './types'
import { objectives } from './walkthrough'
import { lostWoodsCorridors } from './walkthrough-lost-woods'
import { carveCorridors, decodeWalkGrid, type WalkGrid } from './walkthrough-nav'

type Age = 'child' | 'adult'

/**
 * A point on a zone map. A plain fraction applies to every map of the zone;
 * a record gives one fraction per map id, for zones whose child and adult maps differ.
 */
export type Spot = Fraction | Readonly<Record<string, Fraction>>
export type ZoneSpot = { zone: string; at: Spot }

export function spotOnMap(spot: Spot, mapId: string): Fraction | null {
  if ('x' in spot && typeof spot.x === 'number') return spot as Fraction
  return (spot as Readonly<Record<string, Fraction>>)[mapId] ?? null
}

const both = (at: Fraction) => ({ nino: at, adulto: at })

type ZoneLink = {
  a: string
  b: string
  at: readonly [Spot, Spot]
  cost?: number
  age?: Age
  needs?: string
}

/** Walkable connections between zones, with the exit marker on each side. */
export const zoneLinks: readonly ZoneLink[] = [
  { a: 'kokiri-forest', b: 'hyrule-field', at: [{ x: 0.056, y: 0.329 }, { x: 0.93, y: 0.685 }] },
  { a: 'kokiri-forest', b: 'lost-woods', at: [{ x: 0.397, y: 0.1 }, { x: 0.447, y: 0.604 }] },
  { a: 'lost-woods', b: 'sacred-forest-meadow', at: [{ x: 0.6, y: 0.047 }, { x: 0.472, y: 0.946 }] },
  // The shortcut has to be opened from the Goron City side first, so field routes win ties.
  { a: 'lost-woods', b: 'goron-city', at: [{ x: 0.603, y: 0.31 }, { x: 0.558, y: 0.945 }], cost: 4 },
  { a: 'lost-woods', b: 'zoras-river', at: [{ x: 0.902, y: 0.381 }, { x: 0.86, y: 0.4 }], cost: 2, needs: 'silver-scale' },
  {
    a: 'hyrule-field', b: 'hyrule-castle-town',
    at: [{ x: 0.58, y: 0.071 }, { nino: { x: 0.495, y: 0.938 }, adulto: { x: 0.232, y: 0.945 } }],
  },
  {
    a: 'hyrule-castle-town', b: 'hyrule-castle',
    at: [{ nino: { x: 0.495, y: 0.138 }, adulto: { x: 0.224, y: 0.135 } }, { nino: { x: 0.438, y: 0.945 }, adulto: { x: 0.594, y: 0.945 } }],
  },
  { a: 'hyrule-field', b: 'kakariko-village', at: [{ x: 0.931, y: 0.073 }, both({ x: 0.055, y: 0.569 })] },
  { a: 'kakariko-village', b: 'graveyard', at: [both({ x: 0.945, y: 0.65 }), both({ x: 0.055, y: 0.566 })] },
  { a: 'kakariko-village', b: 'death-mountain-trail', at: [both({ x: 0.566, y: 0.059 }), { x: 0.504, y: 0.946 }] },
  { a: 'death-mountain-trail', b: 'goron-city', at: [{ x: 0.471, y: 0.309 }, { x: 0.845, y: 0.511 }] },
  { a: 'death-mountain-trail', b: 'death-mountain-crater', at: [{ x: 0.748, y: 0.054 }, { x: 0.773, y: 0.944 }] },
  { a: 'goron-city', b: 'death-mountain-crater', at: [{ x: 0.541, y: 0.055 }, { x: 0.058, y: 0.238 }] },
  { a: 'hyrule-field', b: 'zoras-river', at: [{ x: 0.944, y: 0.408 }, { x: 0.055, y: 0.809 }] },
  { a: 'zoras-river', b: 'zoras-domain', at: [{ x: 0.945, y: 0.283 }, { x: 0.299, y: 0.085 }] },
  { a: 'zoras-domain', b: 'zoras-fountain', at: [{ x: 0.945, y: 0.752 }, { nino: { x: 0.055, y: 0.353 }, adulto: { x: 0.055, y: 0.376 } }] },
  { a: 'zoras-domain', b: 'lake-hylia', at: [{ x: 0.12, y: 0.78 }, { x: 0.65, y: 0.34 }], cost: 2, needs: 'silver-scale' },
  { a: 'hyrule-field', b: 'lake-hylia', at: [{ x: 0.415, y: 0.928 }, { x: 0.842, y: 0.084 }] },
  { a: 'hyrule-field', b: 'lon-lon-ranch', at: [{ x: 0.48, y: 0.44 }, { x: 0.679, y: 0.06 }] },
  { a: 'hyrule-field', b: 'gerudo-valley', at: [{ x: 0.056, y: 0.38 }, { x: 0.913, y: 0.769 }] },
  { a: 'gerudo-valley', b: 'gerudos-fortress', at: [{ x: 0.055, y: 0.516 }, { x: 0.107, y: 0.551 }], age: 'adult' },
  { a: 'gerudos-fortress', b: 'haunted-wasteland', at: [{ x: 0.058, y: 0.068 }, { x: 0.84, y: 0.82 }], age: 'adult', needs: 'gerudo-card' },
  { a: 'haunted-wasteland', b: 'desert-colossus', at: [{ x: 0.078, y: 0.365 }, { x: 0.945, y: 0.427 }] },
]

/** Where each dungeon is entered from, on its parent zone's map. */
export const dungeonEntrances: Readonly<Record<string, ZoneSpot>> = {
  'great-deku-tree': { zone: 'kokiri-forest', at: { x: 0.81, y: 0.42 } },
  'dodongos-cavern': { zone: 'death-mountain-trail', at: { x: 0.33, y: 0.6 } },
  'jabu-jabus-belly': { zone: 'zoras-fountain', at: { nino: { x: 0.41, y: 0.35 } } },
  'forest-temple': { zone: 'sacred-forest-meadow', at: { x: 0.47, y: 0.06 } },
  'fire-temple': { zone: 'death-mountain-crater', at: { x: 0.61, y: 0.08 } },
  'water-temple': { zone: 'lake-hylia', at: { x: 0.48, y: 0.64 } },
  'shadow-temple': { zone: 'graveyard', at: { adulto: { x: 0.93, y: 0.5 } } },
  'spirit-temple': { zone: 'desert-colossus', at: { x: 0.17, y: 0.48 } },
  'bottom-of-the-well': { zone: 'kakariko-village', at: { nino: { x: 0.635, y: 0.51 } } },
  'ice-cavern': { zone: 'zoras-fountain', at: { adulto: { x: 0.62, y: 0.09 } } },
  'ganons-castle': { zone: 'hyrule-castle', at: { adulto: { x: 0.5, y: 0.1 } } },
  'gerudo-training-ground': { zone: 'gerudos-fortress', at: { x: 0.3, y: 0.55 } },
}

export type WarpSong = 'minuet' | 'bolero' | 'serenade' | 'nocturne' | 'requiem' | 'prelude'

/** Warp songs, the pad they land on, and the objective that teaches them. */
export const warpSongs: readonly { song: WarpSong; name: string; land: ZoneSpot; learnedBy: string; gear?: string }[] = [
  { song: 'minuet', name: 'Minuet of Forest', land: { zone: 'sacred-forest-meadow', at: { x: 0.47, y: 0.12 } }, learnedBy: 'forest' },
  { song: 'bolero', name: 'Bolero of Fire', land: { zone: 'death-mountain-crater', at: { x: 0.61, y: 0.14 } }, learnedBy: 'fire', gear: 'bolero-of-fire' },
  { song: 'serenade', name: 'Serenade of Water', land: { zone: 'lake-hylia', at: { x: 0.48, y: 0.6 } }, learnedBy: 'iron-boots' },
  { song: 'nocturne', name: 'Nocturne of Shadow', land: { zone: 'graveyard', at: { adulto: { x: 0.9, y: 0.5 } } }, learnedBy: 'water' },
  { song: 'requiem', name: 'Requiem of Spirit', land: { zone: 'desert-colossus', at: { x: 0.17, y: 0.52 } }, learnedBy: 'gauntlets' },
  { song: 'prelude', name: 'Prelude of Light', land: { zone: 'hyrule-castle-town', at: both({ x: 0.8, y: 0.24 }) }, learnedBy: 'forest' },
]

/** The pin for each objective whose destination is an overworld zone. */
export const objectiveSpots: Readonly<Record<string, Spot>> = {
  'equip-link': { x: 0.62, y: 0.56 },
  zelda: { nino: { x: 0.33, y: 0.12 } },
  saria: { x: 0.47, y: 0.08 },
  bracelet: { x: 0.54, y: 0.2 },
  'ruto-letter': { x: 0.74, y: 0.75 },
  'master-sword': both({ x: 0.8, y: 0.24 }),
  hookshot: both({ x: 0.395, y: 0.6 }),
  'dins-fire': { x: 0.62, y: 0.16 },
  fortress: { x: 0.4, y: 0.35 },
  'light-arrows': { adulto: { x: 0.8, y: 0.24 } },
}

export type GuideTarget = { zone: string; at: Spot | null; enter: string | null }

/** Where the guide points for an objective: an overworld spot, or a dungeon's entrance. */
export function objectiveTarget(id: string): GuideTarget | null {
  const objective = objectives.find((entry) => entry.id === id)
  if (!objective) return null
  const zone = objective.destination.zone
  const entrance = dungeonEntrances[zone]
  if (entrance) return { zone: entrance.zone, at: entrance.at, enter: zone }
  return { zone, at: objectiveSpots[id] ?? null, enter: null }
}

/** The overworld zone a player stands in, counting a dungeon as its parent zone. */
export function overworldZone(zone: string): string {
  return dungeonEntrances[zone]?.zone ?? zone
}

export type RouteHop =
  | { kind: 'walk'; from: string; to: string; exit: Spot; arrive: Spot; needs?: string }
  | { kind: 'warp'; from: string; to: string; song: WarpSong; songName: string; arrive: Spot }

export type Route = {
  hops: readonly RouteHop[]
  /** True when no route fits the current age and gear, so the gates were ignored. */
  assumed: boolean
}

export type RouteOptions = {
  age?: Age | null
  gear?: ReadonlySet<string>
  /** The objective the player is working on, which decides the warp songs they know. */
  objectiveId?: string | null
}

const objectiveOrder = new Map(objectives.map((objective, index) => [objective.id, index]))

function knowsWarp(warp: (typeof warpSongs)[number], options: RouteOptions): boolean {
  if (warp.gear && options.gear?.has(warp.gear)) return true
  const current = options.objectiveId ? objectiveOrder.get(options.objectiveId) : undefined
  const learned = objectiveOrder.get(warp.learnedBy)
  if (current === undefined || learned === undefined) return false
  // The Requiem is learned on the way to the child Spirit Temple run, which then warps back.
  return warp.song === 'requiem' ? current >= learned : current > learned
}

type Edge = { to: string; cost: number; hop: RouteHop }

function edgesFrom(zone: string, options: RouteOptions, strict: boolean): Edge[] {
  const edges: Edge[] = []
  for (const link of zoneLinks) {
    if (strict && link.age && options.age && link.age !== options.age) continue
    if (strict && link.needs && !options.gear?.has(link.needs)) continue
    const forward = link.a === zone
    if (!forward && link.b !== zone) continue
    const to = forward ? link.b : link.a
    edges.push({
      to,
      cost: link.cost ?? 1,
      hop: {
        kind: 'walk', from: zone, to,
        exit: forward ? link.at[0] : link.at[1],
        arrive: forward ? link.at[1] : link.at[0],
        ...(link.needs ? { needs: link.needs } : {}),
      },
    })
  }
  for (const warp of warpSongs) {
    if (warp.land.zone === zone || !knowsWarp(warp, options)) continue
    edges.push({
      to: warp.land.zone,
      cost: 3,
      hop: { kind: 'warp', from: zone, to: warp.land.zone, song: warp.song, songName: warp.name, arrive: warp.land.at },
    })
  }
  return edges
}

function search(from: string, to: string, options: RouteOptions, strict: boolean): RouteHop[] | null {
  const dist = new Map<string, number>([[from, 0]])
  const via = new Map<string, RouteHop>()
  const open = new Set([from])
  while (open.size) {
    let current = ''
    let best = Number.POSITIVE_INFINITY
    for (const zone of open) {
      const value = dist.get(zone) ?? Number.POSITIVE_INFINITY
      if (value < best) {
        best = value
        current = zone
      }
    }
    open.delete(current)
    if (current === to) break
    for (const edge of edgesFrom(current, options, strict)) {
      const next = best + edge.cost
      if (next < (dist.get(edge.to) ?? Number.POSITIVE_INFINITY)) {
        dist.set(edge.to, next)
        via.set(edge.to, edge.hop)
        open.add(edge.to)
      }
    }
  }
  if (!dist.has(to)) return null
  const hops: RouteHop[] = []
  for (let zone = to; zone !== from;) {
    const hop = via.get(zone)
    if (!hop) return null
    hops.unshift(hop)
    zone = hop.from
  }
  return hops
}

/** Cheapest series of zone exits and warps from one overworld zone to another. */
export function planRoute(from: string, to: string, options: RouteOptions = {}): Route | null {
  const start = overworldZone(from)
  const end = overworldZone(to)
  if (start === end) return { hops: [], assumed: false }
  const strict = search(start, end, options, true)
  if (strict) return { hops: strict, assumed: false }
  const loose = search(start, end, options, false)
  return loose ? { hops: loose, assumed: true } : null
}

/** Passages a map draws as lines, added to its walk grid. The Lost Woods tunnels join its clearings. */
const mapCorridors: Readonly<Record<string, readonly (readonly [Fraction, Fraction])[]>> = {
  'lost-woods:principal': [
    ...lostWoodsCorridors,
    [{ x: 0.447, y: 0.604 }, { x: 0.46, y: 0.564 }],
    [{ x: 0.6, y: 0.047 }, { x: 0.618, y: 0.069 }],
    [{ x: 0.603, y: 0.31 }, { x: 0.621, y: 0.324 }],
    [{ x: 0.902, y: 0.381 }, { x: 0.862, y: 0.378 }],
  ],
}

/** Decodes a generated walk grid and adds the passages the map only draws as lines. */
export function walkGridOf(key: string, entry: { cols: number; rows: number; bits: string }): WalkGrid {
  const grid = decodeWalkGrid(entry)
  const corridors = mapCorridors[key]
  return corridors ? carveCorridors(grid, corridors) : grid
}
