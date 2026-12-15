// Runs the Longshot mod's main.ts against a small stand-in for the game, to check it draws what the route says.
// The real check is a run in the game (see longshot-mod/README.md).
import { beforeEach, describe, expect, it, vi } from 'vitest'

type V = { x: number; y: number; z: number }
type Shape = { kind: string; at: V; b?: V; rotation?: { yaw: number }; visible: boolean; opts: Record<string, unknown>; text?: string }

const world = vi.hoisted(() => ({
  shapes: [] as Shape[],
  clock: 0,
  file: null as unknown,
  player: null as null | { position: V },
  update: [] as (() => void)[],
  every: [] as (() => void)[],
  logs: [] as string[],
  loading: [] as (() => void)[],
  loaded: [] as (() => void)[],
  reads: 0,
  navCalls: 0,
}))

function shape(kind: string, at: V, opts: Record<string, unknown> = {}): unknown {
  const s: Shape = { kind, at, visible: true, opts }
  world.shapes.push(s)
  return {
    moveTo: (p: V) => (s.at = p),
    setPoints: (a: V, b: V) => ((s.at = a), (s.b = b)),
    setStyle: (o: Record<string, unknown>) => Object.assign(s.opts, o),
    setText: (t: string) => (s.text = t),
    setVisible: (v: boolean) => (s.visible = v),
    setRotation: (r: { yaw: number }) => (s.rotation = r),
    release: () => {},
  }
}

vi.mock('../longshot-mod/mod/quest-guide.tsx', () => ({ startQuestGuide: async () => {} }))
vi.mock('longshot', () => ({ NotFoundError: class NotFoundError extends Error {} }))
vi.mock('longshot/game', () => ({
  default: {
    update: { on: (f: () => void) => world.update.push(f) },
    mapLoading: { on: (f: () => void) => world.loading.push(f) },
    mapLoaded: { on: (f: () => void) => world.loaded.push(f) },
  },
}))
vi.mock('longshot/player', () => ({ default: { state: () => world.player } }))
vi.mock('longshot/nav', () => ({
  default: {
    closest: async (p: V) => {
      world.navCalls++
      return { position: { x: p.x, y: 2, z: p.z }, distance: 0 }
    },
  },
}))
vi.mock('longshot/files', () => ({
  default: {
    json: async () => {
      world.reads++
      if (world.file === null) {
        const { NotFoundError } = await import('longshot')
        throw new NotFoundError('missing')
      }
      return world.file
    },
  },
}))
vi.mock('longshot/time', () => ({ default: { now: () => world.clock, every: (_s: number, f: () => void) => world.every.push(f) } }))
vi.mock('longshot/log', () => ({ default: { info: (m: string) => world.logs.push(m), warn: (m: string) => world.logs.push(m), error: (m: string) => world.logs.push(m) } }))
vi.mock('longshot/gfx', () => ({
  default: {
    model: async () => ({ release: () => {} }),
    world: {
      line: (a: V, _b: V, o: Record<string, unknown>) => shape('line', a, o),
      circle: (c: V, _r: number, o: Record<string, unknown>) => shape('circle', c, o),
      billboard: (at: V, o: Record<string, unknown>) => shape('billboard', at, o),
      model: (_m: unknown, at: V, o: Record<string, unknown>) => shape('model', at, o),
    },
  },
}))

const flush = () => new Promise((r) => setTimeout(r, 0))

async function frame(ms = 120) {
  world.clock += ms
  for (const f of world.every) f()
  await flush()
  for (const f of world.update) f()
  await flush()
}

const route = {
  version: 1,
  seq: 1,
  updatedAt: 1,
  active: true,
  scene: 'KokiriForest',
  zone: 'kokiri-forest',
  mapId: 'principal',
  points: [
    { x: 0, z: 0 },
    { x: 10, z: 0 },
    { x: 10, z: 10 },
  ],
  turns: [{ index: 1, at: { x: 10, z: 0 }, direction: 'right', angle: 90 }],
  target: { x: 10, z: 10, kind: 'exit' },
  label: 'Lost Woods',
  step: 'Head to the Lost Woods',
  player: { x: 0, y: 0, z: 0 },
}

describe('Atlas Route Guide mod', () => {
  beforeEach(() => {
    world.shapes.length = 0
    world.update.length = 0
    world.every.length = 0
    world.logs.length = 0
    world.loading.length = 0
    world.loaded.length = 0
    world.reads = 0
    world.navCalls = 0
    world.clock = 1000
    vi.resetModules()
  })

  it('draws the lane, the turn and the destination, and hides when the route goes away', async () => {
    world.file = route
    world.player = { position: { x: 0, y: 1, z: 0 } }
    await import('../longshot-mod/mod/main.ts')
    await flush()
    await flush()
    await frame()
    await frame() // the ground heights arrive a frame later

    const lane = world.shapes.filter((s) => s.kind === 'model' && s.visible)
    // 20 m of route from Link, a tile every 0.5 m, less the first 0.6 m.
    expect(lane.length).toBe(39)
    expect(lane[0]!.rotation!.yaw).toBe(90) // east along the first leg
    expect(lane.at(-1)!.rotation!.yaw).toBe(0) // south along the second
    expect(lane[0]!.at.y).toBeCloseTo(2.06) // snapped to the ground the nav mesh gave, and lifted

    const chevrons = world.shapes.filter((s) => s.kind === 'billboard' && s.opts.image === 'images/chevrons-right.png')
    expect(chevrons).toHaveLength(1)
    expect(chevrons[0]!.visible).toBe(true)
    expect(chevrons[0]!.at.x).toBeCloseTo(10)
    expect(chevrons[0]!.at.z).toBeGreaterThan(0)

    expect(world.shapes.some((s) => s.kind === 'billboard' && s.opts.text === 'Lost Woods' && s.visible)).toBe(true)
    expect(world.logs.some((l) => l.includes('route 1 in kokiri-forest') && l.includes('0.0 m from the route'))).toBe(true)

    // Past the corner, the chevrons go.
    world.player = { position: { x: 10, y: 1, z: 3 } }
    await frame()
    expect(chevrons[0]!.visible).toBe(false)

    // Atlas turns the route off.
    world.file = { ...route, seq: 2, updatedAt: 2, active: false, points: [], turns: [], target: null }
    await frame()
    expect(world.shapes.every((s) => !s.visible)).toBe(true)
  })

  it('hides when Link is far from the route, and when Atlas stops writing it', async () => {
    world.file = route
    world.player = { position: { x: 100, y: 1, z: 100 } }
    await import('../longshot-mod/mod/main.ts')
    await flush()
    await frame()
    expect(world.shapes.filter((s) => s.visible)).toHaveLength(0)

    world.player = { position: { x: 1, y: 1, z: 0 } }
    await frame()
    expect(world.shapes.some((s) => s.visible)).toBe(true)

    // 25 s with no new write from Atlas.
    for (let i = 0; i < 26; i++) await frame(1000)
    expect(world.shapes.every((s) => !s.visible)).toBe(true)
  })

  it('asks the game nothing while a map loads, then shows the route again', async () => {
    world.file = route
    world.player = { position: { x: 0, y: 1, z: 0 } }
    await import('../longshot-mod/mod/main.ts')
    await flush()
    await frame()
    await frame()
    expect(world.shapes.some((s) => s.visible)).toBe(true)

    for (const f of world.loading) f()
    world.player = null
    const reads = world.reads
    const navCalls = world.navCalls
    for (let i = 0; i < 20; i++) await frame(200)
    expect(world.reads).toBe(reads)
    expect(world.navCalls).toBe(navCalls)
    expect(world.shapes.every((s) => !s.visible)).toBe(true)

    for (const f of world.loaded) f()
    world.player = { position: { x: 0, y: 1, z: 0 } }
    await frame(200)
    expect(world.shapes.every((s) => !s.visible)).toBe(true) // still waiting for Atlas to catch up
    world.file = { ...route, updatedAt: 9 }
    for (let i = 0; i < 15; i++) await frame(200)
    expect(world.reads).toBeGreaterThan(reads)
    expect(world.shapes.some((s) => s.visible)).toBe(true)
  })

  it('logs how many ground heights it found', async () => {
    world.file = route
    world.player = { position: { x: 0, y: 1, z: 0 } }
    await import('../longshot-mod/mod/main.ts')
    await flush()
    for (let i = 0; i < 50; i++) await frame(120)
    const line = world.logs.find((l) => l.includes('ground for route 1'))
    expect(line).toMatch(/\d+ heights found, 0 not found, floor from 2\.00 to 2\.00 m \(Link at 1\.00\)/)
  })

  it('waits quietly while there is no route file', async () => {
    world.file = null
    world.player = { position: { x: 0, y: 1, z: 0 } }
    await import('../longshot-mod/mod/main.ts')
    await flush()
    await frame()
    expect(world.shapes).toHaveLength(0)
    expect(world.logs.some((l) => l.includes('could not read'))).toBe(false)
  })
})
