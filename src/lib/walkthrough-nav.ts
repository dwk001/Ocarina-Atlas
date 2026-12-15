import type { Fraction } from './types'

/** A coarse bitmap of where Link can walk on one zone map. */
export type WalkGrid = { cols: number; rows: number; walk: Uint8Array }
type Cell = { c: number; r: number }

export function decodeWalkGrid({ cols, rows, bits }: { cols: number; rows: number; bits: string }): WalkGrid {
  const binary = atob(bits)
  const walk = new Uint8Array(cols * rows)
  for (let i = 0; i < walk.length; i++) {
    walk[i] = (binary.charCodeAt(i >> 3) >> (i & 7)) & 1
  }
  return { cols, rows, walk }
}

/** Builds a grid from rows of text, where `.` is walkable. For tests. */
export function gridFromText(lines: readonly string[]): WalkGrid {
  const rows = lines.length
  const cols = lines[0]?.length ?? 0
  const walk = new Uint8Array(cols * rows)
  lines.forEach((line, r) => {
    for (let c = 0; c < cols; c++) walk[r * cols + c] = line[c] === '.' ? 1 : 0
  })
  return { cols, rows, walk }
}

/** Marks the cells along each segment as walkable, for passages the map only draws as lines. */
export function carveCorridors(grid: WalkGrid, segments: readonly (readonly [Fraction, Fraction])[]): WalkGrid {
  const walk = grid.walk.slice()
  for (const [from, to] of segments) {
    const a = toCell(grid, from)
    const b = toCell(grid, to)
    // Step one axis at a time, so the corridor stays passable without cutting corners.
    let { c, r } = a
    walk[r * grid.cols + c] = 1
    while (c !== b.c || r !== b.r) {
      const dc = b.c - c
      const dr = b.r - r
      const t = Math.abs(dc) / (Math.abs(b.c - a.c) || 1) >= Math.abs(dr) / (Math.abs(b.r - a.r) || 1)
      if (dc !== 0 && (t || dr === 0)) c += Math.sign(dc)
      else r += Math.sign(dr)
      walk[r * grid.cols + c] = 1
    }
  }
  return { ...grid, walk }
}

const walkable = (grid: WalkGrid, c: number, r: number) =>
  c >= 0 && r >= 0 && c < grid.cols && r < grid.rows && grid.walk[r * grid.cols + c] === 1

export function toCell(grid: WalkGrid, at: Fraction): Cell {
  return {
    c: Math.min(grid.cols - 1, Math.max(0, Math.floor(at.x * grid.cols))),
    r: Math.min(grid.rows - 1, Math.max(0, Math.floor(at.y * grid.rows))),
  }
}

function toFraction(grid: WalkGrid, cell: Cell): Fraction {
  return { x: (cell.c + 0.5) / grid.cols, y: (cell.r + 0.5) / grid.rows }
}

/** The nearest walkable cell, since exits and NPCs often sit just off the floor shape. */
export function snap(grid: WalkGrid, cell: Cell, radius = 16): Cell | null {
  if (walkable(grid, cell.c, cell.r)) return cell
  for (let d = 1; d <= radius; d++) {
    let best: Cell | null = null
    let bestDistance = Number.POSITIVE_INFINITY
    for (let dr = -d; dr <= d; dr++) {
      for (let dc = -d; dc <= d; dc++) {
        if (Math.max(Math.abs(dr), Math.abs(dc)) !== d) continue
        const c = cell.c + dc
        const r = cell.r + dr
        const distance = dc * dc + dr * dr
        if (walkable(grid, c, r) && distance < bestDistance) {
          best = { c, r }
          bestDistance = distance
        }
      }
    }
    if (best) return best
  }
  return null
}

const SQRT2 = Math.SQRT2
const MOVES = [
  [1, 0, 1], [-1, 0, 1], [0, 1, 1], [0, -1, 1],
  [1, 1, SQRT2], [1, -1, SQRT2], [-1, 1, SQRT2], [-1, -1, SQRT2],
] as const

/** A* over the grid with 8 directions, never cutting a blocked corner. */
export function findCellPath(grid: WalkGrid, start: Cell, goal: Cell): Cell[] | null {
  const size = grid.cols * grid.rows
  const g = new Float64Array(size).fill(Number.POSITIVE_INFINITY)
  const parent = new Int32Array(size).fill(-1)
  const closed = new Uint8Array(size)
  const index = (c: number, r: number) => r * grid.cols + c
  const h = (c: number, r: number) => {
    const dx = Math.abs(c - goal.c)
    const dy = Math.abs(r - goal.r)
    return Math.max(dx, dy) + (SQRT2 - 1) * Math.min(dx, dy)
  }
  // Binary heap of [f, index].
  const heap: [number, number][] = []
  const push = (item: [number, number]) => {
    heap.push(item)
    let i = heap.length - 1
    while (i > 0) {
      const up = (i - 1) >> 1
      if (heap[up]![0] <= heap[i]![0]) break
      ;[heap[up], heap[i]] = [heap[i]!, heap[up]!]
      i = up
    }
  }
  const pop = () => {
    const top = heap[0]!
    const last = heap.pop()!
    if (heap.length) {
      heap[0] = last
      let i = 0
      for (;;) {
        const l = 2 * i + 1
        const r = l + 1
        let m = i
        if (l < heap.length && heap[l]![0] < heap[m]![0]) m = l
        if (r < heap.length && heap[r]![0] < heap[m]![0]) m = r
        if (m === i) break
        ;[heap[m], heap[i]] = [heap[i]!, heap[m]!]
        i = m
      }
    }
    return top
  }
  const startIndex = index(start.c, start.r)
  const goalIndex = index(goal.c, goal.r)
  g[startIndex] = 0
  push([h(start.c, start.r), startIndex])
  while (heap.length) {
    const [, current] = pop()
    if (closed[current]) continue
    closed[current] = 1
    if (current === goalIndex) break
    const c = current % grid.cols
    const r = (current - c) / grid.cols
    for (const [dc, dr, cost] of MOVES) {
      const nc = c + dc
      const nr = r + dr
      if (!walkable(grid, nc, nr)) continue
      if (dc && dr && (!walkable(grid, c + dc, r) || !walkable(grid, c, r + dr))) continue
      const next = index(nc, nr)
      const tentative = g[current]! + cost
      if (tentative < g[next]!) {
        g[next] = tentative
        parent[next] = current
        push([tentative + h(nc, nr), next])
      }
    }
  }
  if (!closed[goalIndex]) return null
  const path: Cell[] = []
  for (let i = goalIndex; i !== -1; i = parent[i]!) {
    path.unshift({ c: i % grid.cols, r: Math.floor(i / grid.cols) })
    if (i === startIndex) break
  }
  return path
}

/** True when a straight line between two cells stays on walkable cells. */
function clearLine(grid: WalkGrid, a: Cell, b: Cell): boolean {
  const steps = Math.max(Math.abs(b.c - a.c), Math.abs(b.r - a.r)) * 2
  for (let i = 0; i <= steps; i++) {
    const t = steps ? i / steps : 0
    const c = Math.round(a.c + (b.c - a.c) * t)
    const r = Math.round(a.r + (b.r - a.r) * t)
    if (!walkable(grid, c, r)) return false
  }
  return true
}

/** Drops the cells that a straight walk can skip, leaving the turns. */
export function smoothPath(grid: WalkGrid, path: readonly Cell[]): Cell[] {
  if (path.length <= 2) return [...path]
  const out = [path[0]!]
  let anchor = 0
  while (anchor < path.length - 1) {
    let next = path.length - 1
    while (next > anchor + 1 && !clearLine(grid, path[anchor]!, path[next]!)) next--
    out.push(path[next]!)
    anchor = next
  }
  return out
}

/** Cells reachable on foot from a cell, as a mask. */
export function reachable(grid: WalkGrid, from: Cell): Uint8Array {
  const seen = new Uint8Array(grid.cols * grid.rows)
  const queue = [from.r * grid.cols + from.c]
  seen[queue[0]!] = 1
  for (let head = 0; head < queue.length; head++) {
    const i = queue[head]!
    const c = i % grid.cols
    const r = (i - c) / grid.cols
    for (const [dc, dr] of MOVES) {
      const nc = c + dc
      const nr = r + dr
      if (!walkable(grid, nc, nr)) continue
      if (dc && dr && (!walkable(grid, c + dc, r) || !walkable(grid, c, r + dr))) continue
      const next = nr * grid.cols + nc
      if (!seen[next]) {
        seen[next] = 1
        queue.push(next)
      }
    }
  }
  return seen
}

/**
 * The closest pair of cells between two separate walkable areas: a gap the
 * player crosses some other way, such as a hookshot target or a bridge.
 */
function closestCrossing(grid: WalkGrid, near: Uint8Array, far: Uint8Array): [Cell, Cell] | null {
  const origin = new Int32Array(grid.cols * grid.rows).fill(-1)
  const queue: number[] = []
  far.forEach((inside, i) => {
    if (inside) {
      origin[i] = i
      queue.push(i)
    }
  })
  for (let head = 0; head < queue.length; head++) {
    const i = queue[head]!
    if (near[i]) {
      const o = origin[i]!
      return [{ c: i % grid.cols, r: Math.floor(i / grid.cols) }, { c: o % grid.cols, r: Math.floor(o / grid.cols) }]
    }
    const c = i % grid.cols
    const r = (i - c) / grid.cols
    for (const [dc, dr] of MOVES) {
      const nc = c + dc
      const nr = r + dr
      if (nc < 0 || nr < 0 || nc >= grid.cols || nr >= grid.rows) continue
      const next = nr * grid.cols + nc
      if (origin[next] === -1) {
        origin[next] = origin[i]!
        queue.push(next)
      }
    }
  }
  return null
}

/**
 * A trail between two map fractions. When the map splits them into separate
 * areas, the trail walks to the nearest edge, crosses the gap in a straight
 * line, and walks on. Null only when a point is nowhere near a walkable cell.
 * A map with no walkable cells at all gets a straight line.
 */
export function planTrail(grid: WalkGrid, from: Fraction, to: Fraction): Fraction[] | null {
  // A map with no drawn floor, such as the open desert, gets a straight line.
  if (!grid.walk.includes(1)) return [from, to]
  const start = snap(grid, toCell(grid, from))
  const goal = snap(grid, toCell(grid, to))
  if (!start || !goal) return null
  let cells = findCellPath(grid, start, goal)
  if (!cells) {
    const crossing = closestCrossing(grid, reachable(grid, start), reachable(grid, goal))
    if (!crossing) return null
    const first = findCellPath(grid, start, crossing[0])
    const second = findCellPath(grid, crossing[1], goal)
    if (!first || !second) return null
    cells = [...smoothPath(grid, first), ...smoothPath(grid, second)]
  } else {
    cells = smoothPath(grid, cells)
  }
  const points = cells.map((cell) => toFraction(grid, cell))
  // Start and end on the real points, not the snapped cell centres.
  points[0] = from
  points[points.length - 1] = to
  return points.length === 1 ? [from, to] : points
}

export const COMPASS = ['north', 'northeast', 'east', 'southeast', 'south', 'southwest', 'west', 'northwest'] as const
export type Compass = (typeof COMPASS)[number]
export type Relative = 'ahead' | 'right' | 'behind' | 'left'

/** Map bearing in degrees, 0 is up (north) and 90 is right (east), corrected for the map's aspect. */
export function bearing(from: Fraction, to: Fraction, aspect: number): number {
  const dx = (to.x - from.x) * aspect
  const dy = to.y - from.y
  return ((Math.atan2(dx, -dy) * 180) / Math.PI + 360) % 360
}

export function compassOf(degrees: number): Compass {
  return COMPASS[Math.round((((degrees % 360) + 360) % 360) / 45) % 8]!
}

/** Where a bearing lies for someone facing `yaw` degrees on the same map. */
export function relativeOf(degrees: number, yaw: number): Relative {
  const delta = (((degrees - yaw) % 360) + 540) % 360 - 180
  if (Math.abs(delta) <= 35) return 'ahead'
  if (Math.abs(delta) >= 145) return 'behind'
  return delta > 0 ? 'right' : 'left'
}

export type TrailLeg = { from: Fraction; to: Fraction; direction: Compass; length: number }

/**
 * Turns a trail into numbered legs, merging neighbours that keep the same
 * compass heading and folding legs too short to notice into the next one.
 */
export function trailLegs(points: readonly Fraction[], aspect: number): TrailLeg[] {
  const legs: TrailLeg[] = []
  for (let i = 1; i < points.length; i++) {
    const from = points[i - 1]!
    const to = points[i]!
    const length = Math.hypot((to.x - from.x) * aspect, to.y - from.y)
    if (length === 0) continue
    const direction = compassOf(bearing(from, to, aspect))
    const last = legs.at(-1)
    if (last && last.direction === direction) {
      last.to = to
      last.length += length
    } else {
      legs.push({ from, to, direction, length })
    }
  }
  const minimum = 0.025
  const merged: TrailLeg[] = []
  for (const leg of legs) {
    const last = merged.at(-1)
    if (last && (last.length < minimum || leg.length < minimum)) {
      const from = last.from
      const length = last.length + leg.length
      const keep = last.length >= leg.length ? last.direction : leg.direction
      merged[merged.length - 1] = { from, to: leg.to, direction: keep, length }
    } else {
      merged.push({ ...leg })
    }
  }
  return merged
}
