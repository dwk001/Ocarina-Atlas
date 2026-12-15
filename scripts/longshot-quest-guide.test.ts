// Runs the Longshot mod's quest guide (quest-guide.tsx) against a small stand-in for the game: Atlas's guide file in,
// map markers, the stored quest items, the tracker and the steps window out. The real check is a run in the game
// (see longshot-mod/README.md).
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it, vi } from 'vitest'

type Fn = (...args: unknown[]) => void
type El = { type: unknown; props: Record<string, unknown> }

const world = vi.hoisted(() => ({
  settings: {} as Record<string, unknown>,
  file: null as unknown,
  clock: 0,
  every: [] as Fn[],
  loaded: [] as Fn[],
  loading: [] as Fn[],
  layers: {} as Record<string, unknown[]>,
  stored: {} as Record<string, unknown>,
  mounts: [] as { el: unknown; first: unknown; options: unknown; open: boolean }[],
  paused: [] as Fn[],
  pageActive: false,
  actions: {} as Record<string, Fn[]>,
  pageBody: null as unknown,
  footer: [] as Fn[],
  systemButton: [] as Fn[],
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
  paused: { on: (f: Fn) => world.paused.push(f) },
  pauseMenu: { addButton: () => ({ pressed: { on: (f: Fn) => world.systemButton.push(f) } }) },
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
vi.mock('longshot/settings', () => ({ default: { get: (id: string) => world.settings[id] }, changed: { on: () => {} } }))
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
vi.mock('longshot/ui', () => {
  const tag = (name: string) => Object.assign(() => null, { displayName: name })
  return {
    Box: tag('Box'),
    Icon: tag('Icon'),
    Scroll: tag('Scroll'),
    Text: tag('Text'),
    Window: tag('Window'),
    // Checks the values the way the game's styles() does at load: an alignment is a camelCase word from its list, and
    // a word value is never a CSS-style hyphenated name (the game refused "flex-start").
    styles: (o: Record<string, Record<string, unknown>>) => {
      const align = ['start', 'end', 'flexStart', 'flexEnd', 'center', 'baseline', 'stretch']
      const justify = ['start', 'end', 'flexStart', 'flexEnd', 'center', 'spaceBetween', 'spaceAround', 'spaceEvenly']
      const allowed: Record<string, string[]> = { alignItems: align, alignSelf: align, alignContent: align, justifyContent: justify }
      for (const [name, style] of Object.entries(o)) {
        for (const [prop, value] of Object.entries(style)) {
          if (typeof value !== 'string' || value.startsWith('$')) continue
          if (allowed[prop] && !allowed[prop].includes(value)) throw new TypeError(`styles()'s ${name}.${prop} is not one of ${allowed[prop].join(', ')} (it was "${value}")`)
          if (/^[a-z]+(-[a-z]+)+$/.test(value)) throw new TypeError(`styles()'s ${name}.${prop} uses a hyphenated name ("${value}")`)
        }
      }
      return Object.fromEntries(Object.keys(o).map((k) => [k, k]))
    },
    mount: (el: unknown, options: unknown) => {
      const m = { el, first: el, options, open: false }
      world.mounts.push(m)
      return {
        update: (next: unknown) => (m.el = next),
        open: () => (m.open = true),
        close: () => (m.open = false),
        get isOpen() {
          return m.open
        },
      }
    },
    createPausePage: () => ({
      mount: (el: unknown) => {
        world.pageBody = el
        return { update: (next: unknown) => (world.pageBody = next) }
      },
      onEnter: { on: () => {} },
      onExit: { on: () => {} },
      isActive: () => world.pageActive,
      addFooterButton: () => ({ pressed: { on: (f: Fn) => world.footer.push(f) } }),
    }),
  }
})
vi.mock('longshot/ui/kit', () => {
  const tag = (name: string) => Object.assign(() => null, { displayName: name })
  return { Choice: tag('Choice'), Note: tag('Note'), Section: tag('Section') }
})
// The test runner compiles TSX in its development mode (jsxDEV), the game in its own: both are stood in for here.
vi.mock('longshot/ui/jsx-runtime', () => {
  const jsx = (type: unknown, props: Record<string, unknown>) => ({ type, props })
  return { jsx, jsxs: jsx, Fragment: 'Fragment' }
})
vi.mock('longshot/ui/jsx-dev-runtime', () => {
  const jsxDEV = (type: unknown, props: Record<string, unknown>) => ({ type, props })
  return { jsxDEV, Fragment: 'Fragment' }
})

const flush = () => new Promise((r) => setTimeout(r, 0))

/** Renders an element tree's function components (not the stand-in primitives) and gives all the text in it. */
function textOf(node: unknown): string {
  if (node === null || node === undefined || typeof node === 'boolean') return ''
  if (typeof node === 'string' || typeof node === 'number') return String(node)
  if (Array.isArray(node)) return node.map(textOf).join(' ')
  const el = node as El
  if (typeof el.type === 'function' && !('displayName' in el.type)) return textOf((el.type as (p: unknown) => unknown)(el.props))
  const own = [el.props.title, el.props.label, el.props.options].filter((v) => v !== undefined)
  return [...own.map(textOf), textOf(el.props.children)].join(' ')
}

/** Every text the tree draws, with the most lines it may take, after rendering the function components. */
function textsOf(node: unknown, out: { text: string; maxLines: unknown }[] = []): { text: string; maxLines: unknown }[] {
  if (node === null || node === undefined || typeof node !== 'object') return out
  if (Array.isArray(node)) {
    for (const n of node) textsOf(n, out)
    return out
  }
  const el = node as El
  if (typeof el.type === 'function' && !('displayName' in el.type)) return textsOf((el.type as (p: unknown) => unknown)(el.props), out)
  if (typeof el.type === 'function' && (el.type as { displayName?: string }).displayName === 'Text') {
    out.push({ text: textOf(el.props.children), maxLines: el.props.maxLines })
    return out
  }
  return textsOf(el.props.children, out)
}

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

  // The game draws a component again only when its props change, so each redraw gives the tracker a new one.
  it('hands the tracker new props on each redraw, so the game draws it again', () => {
    const tracker = world.mounts.find((m) => (m.options as { id?: string })?.id === 'tracker')
    if (!tracker) throw new Error('no tracker mounted')
    const before = tracker.el as El
    for (const f of world.every) f()
    expect((tracker.el as El).props).not.toEqual(before.props)
  })

  it('keeps the tracker to the quest and its objective with the count', () => {
    const hud = world.mounts.find((m) => (m.options as { surface?: string })?.surface === 'hud')
    const text = textOf(hud?.el)
    expect(text).toContain('Clear the Fire Temple')
    expect(text).toContain('Free the captive Gorons')
    expect(text).toContain('1/2')
    expect(text).not.toContain('Free each Goron')
    expect(textsOf(hud?.el)).toHaveLength(3)
  })

  it('adds one short step line when asked, and never lets a long step run on', async () => {
    const long = 'Free each imprisoned Goron to get their key. Climb through the boulder maze and the fire walls to the Megaton Hammer.'
    world.settings.tracker_step = true
    world.file = guideFile({ seq: 5, current: { objectiveId: 'fire', title: 'Clear the Fire Temple', chapter: 'Adult', hint: '', stepIndex: 3, stepCount: 6, step: long } })
    for (const f of world.every) f()
    await flush()
    const hud = world.mounts.find((m) => (m.options as { surface?: string })?.surface === 'hud')
    const texts = textsOf(hud?.el)
    expect(texts).toHaveLength(4)
    for (const t of texts) {
      expect(t.maxLines).toBe(1)
      expect(t.text.trim().length).toBeLessThanOrEqual(40)
    }
    expect(texts.map((t) => t.text.trim())).toContain('Free the captive Gorons')
    expect(texts.some((t) => t.text.startsWith('Free each imprisoned Goron') && t.text.endsWith('...'))).toBe(true)
    world.settings.tracker_step = undefined
    for (const f of world.every) f()
    await flush()
    expect(textsOf(world.mounts.find((m) => (m.options as { surface?: string })?.surface === 'hud')?.el)).toHaveLength(3)
  })

  it('checks off the nearest quest item with its key, and Atlas sees it', () => {
    world.player.position = { x: 1, y: 0, z: 1.5 }
    for (const f of world.actions.quest_check_key ?? []) f()
    const found = world.stored.found as { maps: Record<string, { targets: Record<string, { key: string; done: boolean }[]> }> }
    expect(found.maps.FireTemple?.targets['fire-gorons']?.[0]?.done).toBe(true)
    const markers = world.layers['atlas-quest-targets'] as { state: string }[]
    expect(markers.map((m) => m.state)).toEqual(['done', 'done'])
  })

  it('lists every quest on the Quest Guide tab', () => {
    const text = textOf(world.pageBody)
    expect(text).toContain('Clear the Forest Temple')
    expect(text).toContain('Clear the Fire Temple')
  })

  it('stacks each step as one-line texts on the Quest Guide tab, so a long step cannot draw over the next', async () => {
    const long = 'Climb through the boulder maze and past the fire walls, then drop to the floor below to reach the Megaton Hammer chest.'
    const base = guideFile()
    world.file = guideFile({ seq: 6, quests: [base.quests[0], { ...base.quests[1], steps: ['Enter', long, 'Free each Goron'] }] })
    for (const f of world.every) f()
    await flush()
    const texts = textsOf(world.pageBody)
    const steps = texts.filter((t) => long.includes(t.text.replace(/\.\.\.$/, '').trim()) && t.text.trim().length > 0)
    expect(steps.length).toBeGreaterThan(1)
    for (const t of texts) {
      expect(t.maxLines).toBe(1)
      expect(t.text.trim().length).toBeLessThanOrEqual(52)
    }
    world.file = guideFile({ seq: 7 })
    for (const f of world.every) f()
    await flush()
  })

  it('gives the steps window a controller chord as well as F6', () => {
    const toml = readFileSync(new URL('../longshot-mod/mod.toml', import.meta.url), 'utf8')
    const block = toml.split('[[settings]]').find((b) => b.includes('id = "quest_steps_key"')) ?? ''
    expect(block).toContain('default = "F6"')
    expect(block).toContain('pad = "zl+zr"')
  })

  it('opens the steps window on the current quest from its key, the System button or the tab', () => {
    const win = world.mounts.find((m) => (m.options as { focus?: boolean })?.focus)
    expect(win?.open).toBe(false)
    for (const f of world.actions.quest_steps_key ?? []) f()
    expect(win?.open).toBe(true)
    expect(textOf(win?.el)).toContain('Free each Goron')
    for (const f of world.systemButton) f()
    expect(win?.open).toBe(false)
    for (const f of world.footer) f()
    expect(win?.open).toBe(true)
  })

  // The game draws a component again only when its props change (ui.md, "A big tree over a few frames"). The steps
  // window is mounted before Atlas's guide is read, so an update that gave it the same props kept its first drawing:
  // "Open the walkthrough in Ocarina Atlas" while the tracker showed the quest.
  it('hands the steps window, the tab and the tracker new props on each redraw, so the game draws them again', () => {
    const win = world.mounts.find((m) => (m.options as { focus?: boolean })?.focus)
    const first = win?.first as El
    if (!win?.open) for (const f of world.actions.quest_steps_key ?? []) f()
    const now = win?.el as El
    expect(now.type).toBe(first.type)
    expect(now.props).not.toEqual(first.props)
    expect(textOf(now)).toContain('Free each Goron')
    const tracker = world.mounts.find((m) => (m.options as { id?: string })?.id === 'tracker')
    if (!tracker) throw new Error('no tracker mounted')
    const before = tracker.el as El
    for (const f of world.every) f()
    expect((tracker.el as El).props).not.toEqual(before.props)
  })

  it('names the steps buttons in its own hint while the game is paused, but not on its own tab', () => {
    const hint = world.mounts.find((m) => (m.options as { id?: string })?.id === 'steps-hint')
    expect(hint?.options).toMatchObject({ surface: 'hud', region: 'top-right', hideWithGame: false })
    world.settings.quest_steps_key = { key: 'F6', pad: 'zl+zr' }
    for (const f of world.paused) f({ game: true, paused: true })
    expect(textOf(hint?.el)).toContain('Quest steps')
    expect(textOf(hint?.el)).toContain('LT+RT or F6')
    world.pageActive = true
    for (const f of world.paused) f({ game: true, paused: true })
    expect(textOf(hint?.el).trim()).toBe('')
    world.pageActive = false
    for (const f of world.paused) f({ game: false, paused: false })
    expect(textOf(hint?.el).trim()).toBe('')
    delete world.settings.quest_steps_key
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
