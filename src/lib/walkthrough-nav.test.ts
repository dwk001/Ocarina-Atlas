import { describe, expect, it } from 'vitest'
import {
  bearing, carveCorridors, compassOf, findCellPath, gridFromText, planTrail, relativeOf, smoothPath, trailLegs,
} from './walkthrough-nav'

describe('walk grid paths', () => {
  it('goes around a wall', () => {
    const grid = gridFromText([
      '.....',
      '.###.',
      '.#...',
      '.#.#.',
      '.....',
    ])
    const path = findCellPath(grid, { c: 0, r: 4 }, { c: 2, r: 2 })
    expect(path).not.toBeNull()
    expect(path!.at(0)).toEqual({ c: 0, r: 4 })
    expect(path!.at(-1)).toEqual({ c: 2, r: 2 })
    for (const cell of path!) expect(grid.walk[cell.r * grid.cols + cell.c]).toBe(1)
  })

  it('never cuts a blocked corner', () => {
    const grid = gridFromText([
      '.#',
      '#.',
    ])
    expect(findCellPath(grid, { c: 0, r: 0 }, { c: 1, r: 1 })).toBeNull()
  })

  it('smooths a straight run down to its ends', () => {
    const grid = gridFromText(['.....'])
    const path = findCellPath(grid, { c: 0, r: 0 }, { c: 4, r: 0 })!
    expect(smoothPath(grid, path)).toEqual([{ c: 0, r: 0 }, { c: 4, r: 0 }])
  })

  it('starts and ends the trail on the exact points', () => {
    const grid = gridFromText(['....', '....'])
    const from = { x: 0.1, y: 0.2 }
    const to = { x: 0.9, y: 0.8 }
    const trail = planTrail(grid, from, to)!
    expect(trail[0]).toEqual(from)
    expect(trail.at(-1)).toEqual(to)
  })

  it('crosses a gap between separate areas', () => {
    const grid = gridFromText([
      '..#..',
      '..#..',
    ])
    const trail = planTrail(grid, { x: 0.1, y: 0.5 }, { x: 0.9, y: 0.5 })
    expect(trail).not.toBeNull()
  })

  it('draws a straight line on a map with no floor', () => {
    const grid = gridFromText(['###', '###'])
    expect(planTrail(grid, { x: 0.1, y: 0.1 }, { x: 0.9, y: 0.9 })).toEqual([{ x: 0.1, y: 0.1 }, { x: 0.9, y: 0.9 }])
  })

  it('opens a diagonal corridor that a path can follow', () => {
    const grid = carveCorridors(gridFromText(Array.from({ length: 10 }, () => '#'.repeat(10))), [
      [{ x: 0.05, y: 0.05 }, { x: 0.95, y: 0.75 }],
    ])
    expect(findCellPath(grid, { c: 0, r: 0 }, { c: 9, r: 7 })).not.toBeNull()
  })
})

describe('directions', () => {
  it('reads map bearings as compass points', () => {
    const centre = { x: 0.5, y: 0.5 }
    expect(compassOf(bearing(centre, { x: 0.5, y: 0.1 }, 1))).toBe('north')
    expect(compassOf(bearing(centre, { x: 0.9, y: 0.5 }, 1))).toBe('east')
    expect(compassOf(bearing(centre, { x: 0.5, y: 0.9 }, 1))).toBe('south')
    expect(compassOf(bearing(centre, { x: 0.1, y: 0.5 }, 1))).toBe('west')
    expect(compassOf(bearing(centre, { x: 0.9, y: 0.1 }, 1))).toBe('northeast')
  })

  it('places a bearing relative to where the player faces', () => {
    expect(relativeOf(10, 0)).toBe('ahead')
    expect(relativeOf(90, 0)).toBe('right')
    expect(relativeOf(270, 0)).toBe('left')
    expect(relativeOf(180, 0)).toBe('behind')
    expect(relativeOf(5, 350)).toBe('ahead')
  })

  it('merges legs with the same heading and folds tiny ones', () => {
    const legs = trailLegs([
      { x: 0.5, y: 0.9 },
      { x: 0.5, y: 0.7 },
      { x: 0.5, y: 0.5 },
      { x: 0.51, y: 0.5 },
      { x: 0.9, y: 0.5 },
    ], 1)
    expect(legs.map((leg) => leg.direction)).toEqual(['north', 'east'])
    expect(legs[0]!.length).toBeCloseTo(0.4)
  })
})
