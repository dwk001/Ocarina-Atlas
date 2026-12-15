import { describe, expect, it } from 'vitest'
import {
  aheadPath,
  chevronPlacements,
  closestOnPath,
  heightKey,
  isFresh,
  laneTiles,
  parseRouteFile,
  pulse,
  upcomingTurns,
  withAlpha,
  yawOf,
} from '../longshot-mod/mod/route-geometry.ts'

// An L-shaped route: 10 m east, then 10 m south (a right turn seen from above, with Z running south).
const L = [
  { x: 0, z: 0 },
  { x: 10, z: 0 },
  { x: 10, z: 10 },
]
const turn = { index: 1, at: { x: 10, z: 0 }, direction: 'right' as const, angle: 90 }

describe('parseRouteFile', () => {
  const good = {
    version: 1,
    seq: 3,
    updatedAt: 1000,
    active: true,
    scene: 'KokiriForest',
    zone: 'kokiri-forest',
    mapId: 'principal',
    points: L,
    turns: [turn],
    target: { x: 10, z: 10, kind: 'exit' },
    label: 'Lost Woods',
    step: 'Head to the Lost Woods',
    player: { x: 1, y: 0, z: 0.5 },
  }

  it('reads what Atlas writes', () => {
    const r = parseRouteFile(good)
    expect(r?.active).toBe(true)
    expect(r?.points).toHaveLength(3)
    expect(r?.turns).toEqual([turn])
    expect(r?.target).toEqual({ x: 10, z: 10, kind: 'exit' })
    expect(r?.player).toEqual({ x: 1, y: 0, z: 0.5 })
  })

  it('treats anything unexpected as no route', () => {
    expect(parseRouteFile(null)).toBeNull()
    expect(parseRouteFile([])).toBeNull()
    expect(parseRouteFile({ ...good, version: 2 })).toBeNull()
    expect(parseRouteFile({ ...good, seq: 'x' })).toBeNull()
  })

  it('drops bad points and turns, and is inactive with fewer than two points', () => {
    const r = parseRouteFile({ ...good, points: [{ x: 0, z: 0 }, { x: 'a', z: 1 }], turns: [{ index: 0 }] })
    expect(r?.points).toHaveLength(1)
    expect(r?.turns).toEqual([])
    expect(r?.active).toBe(false)
  })

  it('reads an inactive file', () => {
    const r = parseRouteFile({ version: 1, seq: 9, updatedAt: 5, active: false })
    expect(r).toMatchObject({ active: false, points: [], turns: [], target: null, player: null })
  })
})

describe('closestOnPath', () => {
  it('finds the nearest point and how far along it is', () => {
    const c = closestOnPath(L, { x: 4, z: -2 })
    expect(c).toMatchObject({ segment: 0, at: { x: 4, z: 0 }, distance: 2, along: 4 })
  })

  it('counts a point on the corner as past it', () => {
    expect(closestOnPath(L, { x: 10, z: 0 })?.segment).toBe(1)
  })

  it('finds the second leg', () => {
    const c = closestOnPath(L, { x: 12, z: 5 })
    expect(c).toMatchObject({ segment: 1, at: { x: 10, z: 5 }, distance: 2, along: 15 })
  })
})

describe('aheadPath', () => {
  it('starts at the player and keeps the corner', () => {
    expect(aheadPath(L, { x: 5, z: 1 }, 100)).toEqual([
      { x: 5, z: 0 },
      { x: 10, z: 0 },
      { x: 10, z: 10 },
    ])
  })

  it('cuts the path after the given distance', () => {
    expect(aheadPath(L, { x: 5, z: 0 }, 8)).toEqual([
      { x: 5, z: 0 },
      { x: 10, z: 0 },
      { x: 10, z: 3 },
    ])
  })

  it('is empty at the end of the route', () => {
    expect(aheadPath(L, { x: 10, z: 12 }, 10)).toEqual([])
  })
})

describe('yawOf', () => {
  it('faces +z at 0 and +x at 90', () => {
    expect(yawOf({ x: 0, z: 0 }, { x: 0, z: 1 })).toBe(0)
    expect(yawOf({ x: 0, z: 0 }, { x: 1, z: 0 })).toBe(90)
    expect(yawOf({ x: 0, z: 0 }, { x: -1, z: 0 })).toBe(270)
    expect(yawOf({ x: 0, z: 0 }, { x: 0, z: -1 })).toBe(180)
  })

  it('mirrors when the game turns the other way', () => {
    expect(yawOf({ x: 0, z: 0 }, { x: 1, z: 0 }, true)).toBe(270)
  })
})

describe('laneTiles', () => {
  it('spaces tiles evenly and faces each along its leg', () => {
    const tiles = laneTiles(L, 2)
    expect(tiles).toHaveLength(10)
    expect(tiles[0]).toEqual({ at: { x: 1, z: 0 }, yaw: 90 })
    expect(tiles[4]).toEqual({ at: { x: 9, z: 0 }, yaw: 90 })
    expect(tiles[5]).toEqual({ at: { x: 10, z: 1 }, yaw: 0 })
  })

  it('is empty without a path', () => {
    expect(laneTiles([{ x: 0, z: 0 }], 1)).toEqual([])
  })
})

describe('upcomingTurns', () => {
  it('lists a turn ahead with its distance', () => {
    expect(upcomingTurns(L, [turn], { x: 3, z: 0 }, 30)).toEqual([{ turn, ahead: 7 }])
  })

  it('leaves out a turn too far ahead or already passed', () => {
    expect(upcomingTurns(L, [turn], { x: 3, z: 0 }, 5)).toEqual([])
    expect(upcomingTurns(L, [turn], { x: 10, z: 4 }, 30)).toEqual([])
  })
})

describe('chevronPlacements', () => {
  it('puts a row just past the corner, along the way out', () => {
    const p = chevronPlacements(L, turn, 3, 1)
    expect(p.map((c) => c.at)).toEqual([
      { x: 10, z: 0.75 },
      { x: 10, z: 1.75 },
      { x: 10, z: 2.75 },
    ])
    expect(p.every((c) => c.yaw === 0)).toBe(true)
  })

  it('squeezes the row onto a short leg', () => {
    const short = [L[0]!, L[1]!, { x: 10, z: 1.75 }]
    const p = chevronPlacements(short, turn, 3, 1)
    expect(p.at(-1)!.at.z).toBeLessThan(1.75)
  })
})

describe('small helpers', () => {
  it('trusts a recent file only', () => {
    expect(isFresh(1000, 20_000, 30_000)).toBe(true)
    expect(isFresh(1000, 40_000, 30_000)).toBe(false)
    expect(isFresh(1000, null, 30_000)).toBe(true)
  })

  it('keys heights on a grid', () => {
    expect(heightKey({ x: 1.1, z: -0.2 })).toBe(heightKey({ x: 0.9, z: 0.1 }))
  })

  it('pulses between the low point and full', () => {
    expect(pulse(0.3, 1.2)).toBeCloseTo(1)
    expect(pulse(0.9, 1.2)).toBeCloseTo(0.45)
  })

  it('adds alpha to a colour', () => {
    expect(withAlpha('#2f8cff', 1)).toBe('#2f8cffff')
    expect(withAlpha('#2f8cff', 0)).toBe('#2f8cff00')
  })
})
