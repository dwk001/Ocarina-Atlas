// Runs the Longshot mod's quest guide (quest-guide.tsx) against a small stand-in for the game: Atlas's guide file in,
// map markers and the stored quest items out. The real check is a run in the game
// (see longshot-mod/README.md).
import { beforeAll, describe, expect, it, vi } from 'vitest'

type Fn = (...args: unknown[]) => void

const world = vi.hoisted(() => ({
  file: null as unknown,
  clock: 0,
  every: [] as Fn[],
  loaded: [] as Fn[],
  loading: [] as Fn[],
  layers: {} as Record<string, unknown[]>,
  stored: {} as Record<string, unknown>,
  actions: {} as Record<string, Fn[]>,
  player: { position: { x: 0, y: 0, z: 0 } },
  placements: [] as unknown[],
  logs: [] as string[],
}))

vi.mock('longshot', () => ({ has: () => true, NotFoundError: class NotFoundError extends Error {} }))
vi.mock('longshot/game', () => ({
  default: {
    mapLoading: { on: (f: Fn) => world.loading.push(f) },
    mapLoaded: { on: (f: Fn) => world.loaded.push(f) },
  },
  flags: { get: () => 0 },
}))
vi.mock('longshot/player', () => ({ default: { state: () => world.player } }))
vi.mock('longshot/files', () => ({
  default: {
    json: async () => {
      if (world.file === null) {
        const { NotFoundError } = await import('longshot')
        throw new NotFoundError('missing')
      }
      return world.file
    },
  },
}))
vi.mock('longshot/time', () => ({ default: { now: () => world.clock, every: (_s: number, f: Fn) => world.every.push(f) } }))
vi.mock('longshot/log', () => {
  const push = (m: string) => world.logs.push(m)
  return { default: { info: push, warn: push, error: push } }
})
vi.mock('longshot/settings', () => ({ default: { get: () => undefined }, changed: { on: () => {} } }))
vi.mock('longshot/input', () => ({
  action: (id: string) => ({ pressed: { on: (f: Fn) => (world.actions[id] ??= []).push(f) } }),
}))
vi.mock('longshot/content', () => ({ read: { placements: async () => world.placements } }))
vi.mock('longshot/storage', () => ({
  global: { get: (k: string) => world.stored[k] ?? null, set: (k: string, v: unknown) => (world.stored[k] = structuredClone(v)) },
}))
vi.mock('longshot/map', () => ({
  layer: (name: string) => ({ set: (markers: unknown[]) => (world.layers[name] = markers) }),
  pageAt: () => ({ page: 'FireTemple', floor: 1 }),
}))
const flush = () => new Promise((r) => setTimeout(r, 0))

const guideFile = (over: Record<string, unknown> = {}) => ({
  version: 1,
  seq: 1,
  updatedAt: 100,
  active: true,
  current: { objectiveId: 'fire', title: 'Clear the Fire Temple', chapter: 'Adult', hint: '', stepIndex: 2, stepCount: 4, step: 'Free each Goron' },
  quests: [
    { id: 'forest', title: 'Clear the Forest Temple', chapter: 'Adult', done: true, current: false, steps: ['Get the bow'] },
    { id: 'fire', title: 'Clear the Fire Temple', chapter: 'Adult', done: false, current: true, steps: ['Enter', 'Climb', 'Free each Goron', 'Beat Volvagia'] },
  ],
  targets: [
    { id: 'fire-gorons', label: 'Free the captive Gorons', itemName: 'Goron', scene: 'FireTemple', actor: 'Goron', exclude: 'Darunia', step: 2 },
  ],
  ticks: ['fire-gorons:00000000000000a2'],
  scene: 'FireTemple',
  zone: 'fire-temple',
  items: [{ id: 'gs-fire-1', cat: 'gs', name: 'Gold Skulltula', x: 5, y: null, z: 5, done: false }],
  ...over,
})

describe('the quest guide in the game', () => {
  beforeAll(async () => {
    world.file = guideFile()
    world.placements = [
      { id: '00000000000000A1', actor: 'En_Goron', position: [1, 0, 1] },
      { id: '00000000000000a2', actor: 'En_Goron', position: [2, 5, 2] },
      { id: '00000000000000a3', actor: 'Darunia', position: [3, 0, 3] },
    ]
    const { startQuestGuide } = await import('../longshot-mod/mod/quest-guide.tsx')
    await startQuestGuide()
    for (const f of world.loaded) f({ map: 'FireTemple' })
    await flush()
    await flush()
  })

  it('finds the quest items in the map and keeps them for Atlas', () => {
    const found = world.stored.found as { maps: Record<string, { targets: Record<string, { key: string }[]> }> }
    expect(found.maps.FireTemple?.targets['fire-gorons']?.map((f) => f.key)).toEqual(['00000000000000a1', '00000000000000a2'])
  })

  it('marks each one on the map, the ticked one done', () => {
    const markers = world.layers['atlas-quest-targets'] as { id: string; state: string; at: { page: string } }[]
    expect(markers.map((m) => [m.id, m.state])).toEqual([
      ['t:fire-gorons:00000000000000a1', 'todo'],
      ['t:fire-gorons:00000000000000a2', 'done'],
    ])
    expect(markers[0]?.at.page).toBe('FireTemple')
  })

  it('puts the Atlas items on the map', () => {
    const items = world.layers['atlas-items'] as { id: string; icon: { file?: string } }[]
    expect(items.map((m) => m.id)).toEqual(['i:gs-fire-1'])
    expect(items[0]?.icon.file).toBe('images/item-skulltula.png')
  })

  it('checks off the nearest quest item with its key, and Atlas sees it', () => {
    world.player.position = { x: 1, y: 0, z: 1.5 }
    for (const f of world.actions.quest_check_key ?? []) f()
    const found = world.stored.found as { maps: Record<string, { targets: Record<string, { key: string; done: boolean }[]> }> }
    expect(found.maps.FireTemple?.targets['fire-gorons']?.[0]?.done).toBe(true)
    const markers = world.layers['atlas-quest-targets'] as { state: string }[]
    expect(markers.map((m) => m.state)).toEqual(['done', 'done'])
  })

  it('hides the markers when Atlas stops writing', async () => {
    world.clock = 60_000
    world.file = guideFile({ seq: 2 })
    for (const f of world.every) f()
    await flush()
    expect(world.layers['atlas-quest-targets']).toEqual([])
    expect(world.layers['atlas-items']).toEqual([])
  })
})
