import { describe, expect, it } from 'vitest'
import atlas from '../data/oot.json'
import { walkGrids } from './walk-grids.generated'
import { objectives } from './walkthrough'
import { detailedSteps } from './walkthrough-detailed'
import { planTrail } from './walkthrough-nav'
import {
  dungeonEntrances, objectiveSpots, objectiveTarget, planRoute, spotOnMap, walkGridOf, warpSongs, zoneLinks, type Spot,
} from './walkthrough-route'

const places = new Map(atlas.places.map((place) => [place.slug, place]))

function mapsOf(zone: string, spot: Spot): string[] {
  const place = places.get(zone)
  return (place?.maps ?? []).map((map) => map.id).filter((id) => spotOnMap(spot, id))
}

describe('route data', () => {
  it('only names real zones and maps, with points on the map', () => {
    const spots: [string, Spot][] = [
      ...zoneLinks.flatMap((link) => [[link.a, link.at[0]], [link.b, link.at[1]]] as [string, Spot][]),
      ...Object.values(dungeonEntrances).map((entry) => [entry.zone, entry.at] as [string, Spot]),
      ...warpSongs.map((warp) => [warp.land.zone, warp.land.at] as [string, Spot]),
      ...Object.values(detailedSteps).flatMap((steps) => steps.flatMap((step) => step.at ? [[step.at.zone, step.at.at] as [string, Spot]] : [])),
    ]
    for (const [zone, spot] of spots) {
      expect(places.get(zone)?.kind, zone).toBe('zone')
      const maps = mapsOf(zone, spot)
      expect(maps.length, `${zone} has no map for ${JSON.stringify(spot)}`).toBeGreaterThan(0)
      for (const id of maps) {
        const at = spotOnMap(spot, id)!
        expect(at.x).toBeGreaterThanOrEqual(0)
        expect(at.x).toBeLessThanOrEqual(1)
        expect(at.y).toBeGreaterThanOrEqual(0)
        expect(at.y).toBeLessThanOrEqual(1)
      }
    }
  })

  it('gives every objective a target and detailed steps', () => {
    for (const objective of objectives) {
      const target = objectiveTarget(objective.id)
      expect(target, objective.id).not.toBeNull()
      expect(places.has(target!.zone), objective.id).toBe(true)
      expect(detailedSteps[objective.id]?.length, objective.id).toBeGreaterThan(0)
    }
    for (const id of Object.keys(objectiveSpots)) expect(objectives.some((objective) => objective.id === id), id).toBe(true)
    for (const id of Object.keys(detailedSteps)) expect(objectives.some((objective) => objective.id === id), id).toBe(true)
  })

  it('points dungeon objectives at the dungeon entrance', () => {
    expect(objectiveTarget('deku-tree')).toEqual({ zone: 'kokiri-forest', at: { x: 0.81, y: 0.42 }, enter: 'great-deku-tree' })
    expect(objectiveTarget('zelda')?.zone).toBe('hyrule-castle')
  })
})

describe('planRoute', () => {
  it('walks from Kokiri Forest to the castle through the field and town', () => {
    const route = planRoute('kokiri-forest', 'hyrule-castle', { age: 'child' })
    expect(route?.assumed).toBe(false)
    expect(route?.hops.map((hop) => hop.to)).toEqual(['hyrule-field', 'hyrule-castle-town', 'hyrule-castle'])
  })

  it('starts from a dungeon’s parent zone', () => {
    const route = planRoute('great-deku-tree', 'lost-woods')
    expect(route?.hops.map((hop) => [hop.from, hop.to])).toEqual([['kokiri-forest', 'lost-woods']])
  })

  it('returns no hops when already in the zone', () => {
    expect(planRoute('goron-city', 'goron-city')).toEqual({ hops: [], assumed: false })
  })

  it('uses the underwater tunnel only with the Silver Scale', () => {
    const without = planRoute('zoras-domain', 'lake-hylia', { age: 'child', gear: new Set() })
    expect(without?.hops.some((hop) => hop.kind === 'walk' && hop.needs === 'silver-scale')).toBe(false)
    const withScale = planRoute('zoras-domain', 'lake-hylia', { age: 'child', gear: new Set(['silver-scale']) })
    expect(withScale?.hops).toHaveLength(1)
  })

  it('keeps children out of the fortress and ignores the gate only when nothing else works', () => {
    const child = planRoute('hyrule-field', 'gerudos-fortress', { age: 'child' })
    expect(child?.assumed).toBe(true)
    const adult = planRoute('hyrule-field', 'gerudos-fortress', { age: 'adult' })
    expect(adult?.assumed).toBe(false)
  })

  it('warps with songs the story has already taught', () => {
    const route = planRoute('kokiri-forest', 'desert-colossus', { age: 'child', objectiveId: 'gauntlets' })
    expect(route?.hops).toEqual([expect.objectContaining({ kind: 'warp', song: 'requiem', to: 'desert-colossus' })])
    const early = planRoute('kokiri-forest', 'sacred-forest-meadow', { age: 'child', objectiveId: 'saria' })
    expect(early?.hops.every((hop) => hop.kind === 'walk')).toBe(true)
  })

  it('reaches every objective from the one before it', () => {
    for (let i = 1; i < objectives.length; i++) {
      const from = objectiveTarget(objectives[i - 1]!.id)!.zone
      const to = objectiveTarget(objectives[i]!.id)!.zone
      const route = planRoute(from, to, {
        age: objectives[i]!.age ?? null,
        gear: new Set(['silver-scale', 'gerudo-card']),
        objectiveId: objectives[i]!.id,
      })
      expect(route, `${from} to ${to}`).not.toBeNull()
    }
  })
})

describe('walk grids', () => {
  it('cover every zone map', () => {
    for (const place of atlas.places) {
      if (place.kind !== 'zone') continue
      for (const map of place.maps) expect(walkGrids[`${place.slug}:${map.id}`], `${place.slug}:${map.id}`).toBeDefined()
    }
  })

  it('join each exit of a zone to the others on foot', () => {
    const exits = new Map<string, Spot[]>()
    for (const link of zoneLinks) {
      if (link.needs === 'silver-scale') continue
      exits.set(link.a, [...exits.get(link.a) ?? [], link.at[0]])
      exits.set(link.b, [...exits.get(link.b) ?? [], link.at[1]])
    }
    const failures: string[] = []
    for (const [zone, spots] of exits) {
      for (const map of places.get(zone)?.maps ?? []) {
        const entry = walkGrids[`${zone}:${map.id}`]
        if (!entry) continue
        const grid = walkGridOf(`${zone}:${map.id}`, entry)
        const points = spots.map((spot) => spotOnMap(spot, map.id)).filter((point) => point !== null)
        for (let i = 1; i < points.length; i++) {
          if (!planTrail(grid, points[0]!, points[i]!)) failures.push(`${zone}:${map.id} exit ${i}`)
        }
      }
    }
    expect(failures).toEqual([])
  })
})
