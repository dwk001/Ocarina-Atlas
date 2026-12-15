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
  enter: [] as Fn[],
  systemButton: [] as Fn[],
  player: { position: { x: 0, y: 0, z: 0 } },
  placements: [] as unknown[],
  logs: [] as string[],
  update: [] as Fn[],
  buttons: {} as Record<string, boolean>,
  mode: null as string | null,
  details: null as unknown,
}))

vi.mock('longshot', () => ({ has: () => true, NotFoundError: class NotFoundError extends Error {} }))
vi.mock('longshot/game', () => ({
  default: {
    mapLoading: { on: (f: Fn) => world.loading.push(f) },
    mapLoaded: { on: (f: Fn) => world.loaded.push(f) },
    update: { on: (f: Fn) => world.update.push(f) },
    state: () => (world.mode ? { mode: world.mode } : null),
  },
  paused: { on: (f: Fn) => world.paused.push(f) },
  pauseMenu: { addButton: () => ({ pressed: { on: (f: Fn) => world.systemButton.push(f) } }) },
  flags: { get: () => 0 },
}))
vi.mock('longshot/player', () => ({ default: { state: () => world.player } }))
vi.mock('longshot/files', () => ({
  default: {
    json: async (file: string) => {
      if (file.includes('details')) {
        if (world.details === null) {
          const { NotFoundError } = await import('longshot')
          throw new NotFoundError('missing')
        }
        return world.details
      }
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
  pad: { state: () => ({ connected: true, buttons: world.buttons }) },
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
    Pressable: tag('Pressable'),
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
      onEnter: { on: (f: Fn) => world.enter.push(f) },
      onExit: { on: () => {} },
      isActive: () => world.pageActive,
      addFooterButton: () => ({ pressed: { on: (f: Fn) => world.footer.push(f) } }),
    }),
  }
})
vi.mock('longshot/ui/kit', () => {
  const tag = (name: string) => Object.assign(() => null, { displayName: name })
  return { Button: tag('Button'), Choice: tag('Choice'), Note: tag('Note'), Section: tag('Section') }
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

/** Every element of a stand-in primitive (by its name) in a tree, after rendering the function components. */
function findAll(node: unknown, name: string, out: El[] = []): El[] {
  if (node === null || node === undefined || typeof node !== 'object') return out
  if (Array.isArray(node)) {
    for (const n of node) findAll(n, name, out)
    return out
  }
  const el = node as El
  if (typeof el.type === 'function' && !('displayName' in el.type)) return findAll((el.type as (p: unknown) => unknown)(el.props), name, out)
  if (typeof el.type === 'function' && (el.type as { displayName?: string }).displayName === name) out.push(el)
  return findAll(el.props.children, name, out)
}

/** Presses a button or a step row in the window, as A would. */
function pressOn(el: El | undefined): void {
  if (!el) throw new Error('nothing to press')
  ;(el.props.onPress as Fn)()
}

/** Presses a key a moment after the last press, as a player would. */
function press(fs: Fn[] | undefined): void {
  world.clock += 1_000
  for (const f of fs ?? []) f()
}

const guideFile = (over: Record<string, unknown> = {}) => ({
  version: 1,
  seq: 1,
  updatedAt: 100,
  active: true,
  current: { objectiveId: 'fire', title: 'Clear the Fire Temple', chapter: 'Adult', hint: '', stepIndex: 2, stepCount: 4, step: 'Free each Goron' },
  quests: [
    { id: 'forest', title: 'Clear the Forest Temple', chapter: 'Adult', done: true, current: false, steps: ['Get the bow'] },
    {
      id: 'fire',
      title: 'Clear the Fire Temple',
      chapter: 'Adult',
      done: false,
      current: true,
      steps: ['Enter', 'Climb', 'Free each Goron', 'Beat Volvagia'],
      hint: 'Free the Gorons and take the Megaton Hammer.',
      places: ['Death Mountain Crater', null, 'Fire Temple'],
    },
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

  it('lets every quest be picked on the Quest Guide tab, starting on the one the guide is on', () => {
    const choice = findAll(world.pageBody, 'Choice')[0]
    expect(choice?.props.options).toEqual(['Clear the Forest Temple (done)', 'Clear the Fire Temple'])
    expect(choice?.props.value).toBe(1)
    expect(textOf(world.pageBody)).toContain('Free each Goron')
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
      expect(t.text.trim().length).toBeLessThanOrEqual(64)
    }
    world.file = guideFile({ seq: 7 })
    for (const f of world.every) f()
    await flush()
  })

  it('gives the steps window a controller chord as well as F6', () => {
    const toml = readFileSync(new URL('../longshot-mod/mod.toml', import.meta.url), 'utf8')
    const block = toml.split('[[settings]]').find((b) => b.includes('id = "quest_steps_key"')) ?? ''
    expect(block).toContain('default = "F6"')
    expect(block).toContain('pad = "l+r"')
    const pad = toml.split('[[settings]]').find((b) => b.includes('id = "steps_pad"')) ?? ''
    expect(pad).toContain('type = "choice"')
    expect(pad).toContain('options = ["Keybind only", "LB+RB", "LB+LT", "RB+RT", "View+LT", "View+RT"]')
    expect(pad).toContain('default = 1')
  })

  it('opens the steps window on the current quest from its key or the System button', () => {
    const win = world.mounts.find((m) => (m.options as { focus?: boolean })?.focus)
    expect(win?.open).toBe(false)
    press(world.actions.quest_steps_key)
    expect(win?.open).toBe(true)
    expect(textOf(win?.el)).toContain('Free each Goron')
    press(world.systemButton)
    expect(win?.open).toBe(false)
    press(world.systemButton)
    expect(win?.open).toBe(true)
    // The tab's X button opens and closes it too.
    expect(world.footer).toHaveLength(1)
    world.clock += 1_000
    world.footer[0]?.()
    expect(win?.open).toBe(false)
  })

  it("takes one press seen by both the keybind and the mod's own read of the pad as one press", () => {
    const win = world.mounts.find((m) => (m.options as { focus?: boolean })?.focus)
    const was = win?.open
    world.clock += 1_000
    for (const f of world.actions.quest_steps_key ?? []) f()
    for (const f of world.actions.quest_steps_key ?? []) f()
    expect(win?.open).toBe(!was)
    press([])
    if (win?.open !== was) press(world.actions.quest_steps_key)
    expect(win?.open).toBe(was)
  })

  it('opens and closes the steps window with the controller buttons the setting picks, on their way down', () => {
    const win = world.mounts.find((m) => (m.options as { focus?: boolean })?.focus)
    if (win?.open) press(world.actions.quest_steps_key)
    expect(win?.open).toBe(false)
    const frame = () => {
      world.clock += 1_000
      for (const f of world.update) f({ frame: 1, dt: 1 / 60 })
    }
    // The triggers aim in play, so by default they open nothing.
    world.buttons = { zl: true, zr: true }
    frame()
    expect(win?.open).toBe(false)
    world.buttons = { l: true }
    frame()
    expect(win?.open).toBe(false)
    world.buttons = { l: true, r: true }
    frame()
    expect(win?.open).toBe(true)
    frame() // still held: no second toggle
    expect(win?.open).toBe(true)
    world.buttons = {}
    frame()
    world.settings.steps_pad = 3 // RB+RT
    world.buttons = { l: true, r: true }
    frame()
    expect(win?.open).toBe(true)
    world.buttons = { r: true, zr: true }
    frame()
    expect(win?.open).toBe(false)
    world.buttons = {}
    world.settings.steps_pad = 0 // the keybind only
    frame()
    world.buttons = { r: true, zr: true }
    frame()
    expect(win?.open).toBe(false)
    world.buttons = {}
    delete world.settings.steps_pad
  })

  it('goes through the steps one row at a time, ticks one off with A, and keeps the tick for next time', () => {
    const win = world.mounts.find((m) => (m.options as { focus?: boolean })?.focus)
    if (!win?.open) press(world.actions.quest_steps_key)
    const rows = findAll(win?.el, 'Pressable')
    expect(rows.map((r) => r.props.focusKey)).toEqual(['step-0', 'step-1', 'step-2', 'step-3'])
    // "Beat Volvagia" is still to do: A marks it done, and again marks it back.
    pressOn(rows[3])
    expect(world.stored.stepMarks).toEqual({ fire: { '3': true } })
    expect(findAll(win?.el, 'Icon').map((i) => i.props.name)).toEqual(['check', 'check', 'chevron-right', 'check'])
    // "Enter" is done by Atlas: A marks it not done.
    pressOn(findAll(win?.el, 'Pressable')[0])
    expect(world.stored.stepMarks).toEqual({ fire: { '0': false, '3': true } })
    pressOn(findAll(win?.el, 'Pressable')[0])
    pressOn(findAll(win?.el, 'Pressable')[3])
    expect(world.stored.stepMarks).toEqual({})
  })

  it("shows a step whole in its Details, with where it happens and the quest's goal, and goes back to the list", () => {
    const win = world.mounts.find((m) => (m.options as { focus?: boolean })?.focus)
    if (!win?.open) press(world.actions.quest_steps_key)
    const details = findAll(win?.el, 'Button').filter((b) => textOf(b.props.children) === 'Details')
    expect(details).toHaveLength(4)
    pressOn(details[2])
    const text = textOf(win?.el)
    expect(text).toContain('Step 3 of 4, the one you are on')
    expect(text).toContain('Where: Fire Temple')
    expect(text).toContain('Goal: Free the Gorons and take the Megaton Hammer.')
    expect(text).toContain('Free the captive Gorons:')
    const buttons = findAll(win?.el, 'Button')
    expect(buttons.map((b) => textOf(b.props.children))).toEqual(['Mark done', 'Back to steps'])
    pressOn(buttons[0])
    expect(world.stored.stepMarks).toEqual({ fire: { '2': true } })
    expect(textOf(win?.el)).toContain('Mark not done')
    pressOn(findAll(win?.el, 'Button')[0])
    expect(world.stored.stepMarks).toEqual({})
    pressOn(findAll(win?.el, 'Button')[1])
    expect(findAll(win?.el, 'Pressable')).toHaveLength(4)
    expect(findAll(win?.el, 'Pressable')[2]?.props.autoFocus).toBe(true)
  })

  it("shows a step's full directions from Atlas's details file under its buttons, each part a stop to scroll to", async () => {
    world.details = { version: 1, rev: 'r1', quests: { fire: [[], [], ['Take the left door at the top of the stairs.', 'Step on the switch past the platforms.'], []] } }
    world.file = guideFile({ seq: 40, detailsRev: 'r1' })
    for (const f of world.every) f()
    await flush()
    await flush()
    const win = world.mounts.find((m) => (m.options as { focus?: boolean })?.focus)
    if (!win?.open) press(world.actions.quest_steps_key)
    pressOn(findAll(win?.el, 'Button').filter((b) => textOf(b.props.children) === 'Details')[2])
    const text = textOf(win?.el)
    expect(text).toContain('How to do it, 2 parts')
    expect(text).toContain('1. Take the left door at the top of the stairs.')
    expect(text).toContain('2. Step on the switch past the platforms.')
    // The quest's one-line goal read as its first step, so a step with directions leaves it out.
    expect(text).not.toContain('Goal:')
    expect(text).toContain('Up and Down: read on   A: press   B: close')
    const parts = findAll(win?.el, 'Pressable').filter((p) => String(p.props.focusKey).startsWith('detail-para-'))
    expect(parts).toHaveLength(2)
    expect(findAll(win?.el, 'Button')[0]?.props.autoFocus).toBe(true)
    // A step with none keeps the quest's goal.
    pressOn(findAll(win?.el, 'Button')[1])
    pressOn(findAll(win?.el, 'Button').filter((b) => textOf(b.props.children) === 'Details')[1])
    expect(textOf(win?.el)).toContain('Goal: Free the Gorons and take the Megaton Hammer.')
    pressOn(findAll(win?.el, 'Button')[1])
    press(world.actions.quest_steps_key)
    world.details = null
  })

  it('says at the foot of the window which buttons do what', () => {
    const win = world.mounts.find((m) => (m.options as { focus?: boolean })?.focus)
    if (!win?.open) press(world.actions.quest_steps_key)
    expect(textOf(win?.el)).toContain('Up and Down: steps   A: tick   Right: Details   B: close')
  })

  // The game draws a component again only when its props change (ui.md, "A big tree over a few frames"). The steps
  // window is mounted before Atlas's guide is read, so an update that gave it the same props kept its first drawing:
  // "Open the walkthrough in Ocarina Atlas" while the tracker showed the quest.
  it('hands the steps window, the tab and the tracker new props on each redraw, so the game draws them again', () => {
    const win = world.mounts.find((m) => (m.options as { focus?: boolean })?.focus)
    const first = win?.first as El
    if (!win?.open) press(world.actions.quest_steps_key)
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

  it('draws no steps hint over the pause menu, and hides the tracker there', () => {
    expect(world.mounts.find((m) => (m.options as { id?: string })?.id === 'steps-hint')).toBeUndefined()
    const tracker = world.mounts.find((m) => (m.options as { id?: string })?.id === 'tracker')
    if (!tracker) throw new Error('no tracker')
    expect(textOf(tracker.el)).not.toBe('')
    for (const f of world.paused) f({ game: true })
    expect(textOf(tracker.el)).toBe('')
    for (const f of world.paused) f({ game: false })
    expect(textOf(tracker.el)).not.toBe('')
  })

  it('goes through the steps on the Quest Guide tab, ticks one with A, and opens its Details there', () => {
    const win = world.mounts.find((m) => (m.options as { focus?: boolean })?.focus)
    if (win?.open) press(world.actions.quest_steps_key)
    press(world.enter)
    const rows = findAll(world.pageBody, 'Pressable')
    expect(rows.map((r) => r.props.focusKey)).toEqual(['step-0', 'step-1', 'step-2', 'step-3'])
    expect(textOf(world.pageBody)).toContain('Up and Down: steps   A: tick   Right: Details')
    pressOn(rows[3])
    expect(world.stored.stepMarks).toEqual({ fire: { '3': true } })
    expect(findAll(world.pageBody, 'Icon').map((i) => i.props.name)).toEqual(['check', 'check', 'chevron-right', 'check'])
    expect(findAll(world.pageBody, 'Pressable')[3]?.props.autoFocus).toBe(true)
    pressOn(findAll(world.pageBody, 'Pressable')[3])
    expect(world.stored.stepMarks).toEqual({})
    const details = findAll(world.pageBody, 'Button').filter((b) => textOf(b.props.children) === 'Details')
    pressOn(details[2])
    expect(textOf(world.pageBody)).toContain('Step 3 of 4, the one you are on')
    expect(textOf(world.pageBody)).toContain('A: press')
    expect(findAll(world.pageBody, 'Choice')).toHaveLength(0)
    const back = findAll(world.pageBody, 'Button').find((b) => textOf(b.props.children) === 'Back to steps')
    pressOn(back)
    expect(findAll(world.pageBody, 'Pressable')).toHaveLength(4)
    expect(findAll(world.pageBody, 'Pressable')[2]?.props.autoFocus).toBe(true)
  })

  it('switches quests on the tab, and goes back to the current quest on the next visit', () => {
    findAll(world.pageBody, 'Choice')[0]?.props.onChange(0)
    expect(findAll(world.pageBody, 'Choice')[0]?.props.value).toBe(0)
    expect(textOf(world.pageBody)).not.toContain('Free each Goron')
    press(world.enter)
    expect(findAll(world.pageBody, 'Choice')[0]?.props.value).toBe(1)
    expect(textOf(world.pageBody)).toContain('Free each Goron')
  })

  it('hides the markers when Atlas stops writing', async () => {
    world.clock = 60_000
    world.file = guideFile({ seq: 2 })
    for (const f of world.every) f()
    await flush()
    expect(world.layers['atlas-quest-targets']).toEqual([])
    expect(world.layers['atlas-items']).toEqual([])
  })

  it('keeps the last quest on the tracker for a while when Atlas stops, saying it waits for Atlas', () => {
    const tracker = world.mounts.find((m) => (m.options as { id?: string })?.id === 'tracker')
    if (!tracker) throw new Error('no tracker')
    for (const f of world.every) f()
    expect(textOf(tracker.el)).toContain('Waiting for Atlas')
    expect(textOf(tracker.el)).not.toContain('0/9')
    world.clock += 6 * 60_000
    for (const f of world.every) f()
    expect(textOf(tracker.el)).toBe('')
  })

  it('shows the tracker again in play when the end of a pause was missed', async () => {
    const tracker = world.mounts.find((m) => (m.options as { id?: string })?.id === 'tracker')
    if (!tracker) throw new Error('no tracker')
    world.file = guideFile({ seq: 3, updatedAt: world.clock })
    for (const f of world.every) f()
    await flush()
    for (const f of world.paused) f({ game: true })
    world.mode = 'paused'
    for (const f of world.every) f()
    expect(textOf(tracker.el)).toBe('')
    world.mode = 'play'
    for (const f of world.every) f()
    expect(textOf(tracker.el)).not.toBe('')
    expect(textOf(tracker.el)).not.toContain('Waiting for Atlas')
    world.mode = null
  })
})
