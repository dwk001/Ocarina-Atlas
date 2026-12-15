import { describe, expect, it } from 'vitest'
import {
  actorSummary,
  formatCount,
  isChecked,
  itemMarkers,
  markerId,
  matchTargets,
  parseGuideFile,
  sceneOf,
  trackerLine,
  wrapText,
  type GuideTarget,
} from '../longshot-mod/mod/quest-model.ts'

const gorons: GuideTarget = {
  id: 'fire-gorons',
  label: 'Free the captive Gorons',
  itemName: 'Goron',
  scene: 'FireTemple',
  actor: 'Goron',
  exclude: 'Darunia|Boss|Volvagia|Big|Roll|Shop|Statue',
  step: 3,
}

const guide = {
  version: 1,
  seq: 4,
  updatedAt: 1000,
  active: true,
  current: { objectiveId: 'fire', title: 'Clear the Fire Temple', chapter: 'Adult', hint: '', stepIndex: 3, stepCount: 6, step: 'Free each Goron' },
  quests: [
    { id: 'forest', title: 'Clear the Forest Temple', chapter: 'Adult', done: true, current: false, steps: ['a', 'b'] },
    { id: 'fire', title: 'Clear the Fire Temple', chapter: 'Adult', done: false, current: true, steps: ['s0', 's1', 's2', 's3', 's4'] },
    { id: 'water', title: 'Clear the Water Temple', chapter: 'Adult', done: false, current: false, steps: ['w0'] },
  ],
  targets: [gorons, { id: 'bad' }],
  ticks: ['fire-gorons:00000000000000aa', 7],
  scene: 'FireTemple',
  zone: 'fire-temple',
  items: [
    { id: 'gs-1', cat: 'gs', name: 'Gold Skulltula', x: 1, y: 2, z: 3, done: false },
    { id: 'hc-1', cat: 'heart', name: 'Piece of Heart', x: 4, y: null, z: 6, done: true },
    { id: 'rupee', cat: 'rupee', name: 'Rupee', x: 0, y: 0, z: 0, done: false },
  ],
}

describe('parseGuideFile', () => {
  it('reads a good file and drops bad entries', () => {
    const g = parseGuideFile(guide)
    expect(g?.quests.map((q) => q.id)).toEqual(['forest', 'fire', 'water'])
    expect(g?.targets).toHaveLength(1)
    expect(g?.ticks).toEqual(['fire-gorons:00000000000000aa'])
    expect(g?.current?.stepIndex).toBe(3)
    expect(g?.items[1]?.y).toBeNull()
  })
  it('refuses a file that is not the guide', () => {
    expect(parseGuideFile(null)).toBeNull()
    expect(parseGuideFile({ ...guide, version: 2 })).toBeNull()
    expect(parseGuideFile({ ...guide, active: 'yes' })).toBeNull()
  })
})

describe('sceneOf', () => {
  it('drops the age from a map name', () => {
    expect(sceneOf('KokiriForest_Child')).toBe('KokiriForest')
    expect(sceneOf('FireTemple')).toBe('FireTemple')
  })
})

describe('matchTargets', () => {
  const placements = [
    { id: '00000000000000BB', actor: 'En_Goron', position: [5, 10, 0] },
    { id: '00000000000000aa', actor: 'En_Goron', position: { x: 1, y: 0, z: 2 } },
    { id: '00000000000000cc', actor: 'Darunia_Goron', position: [0, 0, 0] },
    { id: '00000000000000dd', actor: 'En_Bombf', position: [0, 0, 0] },
    { id: '00000000000000aa', actor: 'En_Goron', position: [1, 0, 2] },
    { id: 'zz', actor: 'En_Goron', position: [1, 0, 2] },
    { id: '00000000000000ee', actor: 'En_Goron', position: 'here' },
  ]
  it('keeps the actor it wants, leaves out the excluded ones, and sorts by height', () => {
    expect(matchTargets(gorons, placements).map((f) => f.key)).toEqual(['00000000000000aa', '00000000000000bb'])
  })
  it('finds nothing with a broken pattern', () => {
    expect(matchTargets({ ...gorons, actor: '(' }, placements)).toEqual([])
  })
  it('lists the actor names for the log', () => {
    expect(actorSummary(placements, /goron/i)).toEqual(['Darunia_Goron', 'En_Goron'])
  })
})

describe('trackerLine', () => {
  const found = [
    { key: '00000000000000aa', x: 0, y: 0, z: 0, done: false },
    { key: '00000000000000bb', x: 0, y: 0, z: 0, done: true },
    { key: '00000000000000cc', x: 0, y: 0, z: 0, done: false },
  ]
  it('counts the game-done and ticked targets out of those found', () => {
    const line = trackerLine(gorons, found, ['fire-gorons:00000000000000aa'])
    expect(formatCount(line)).toBe('2/3')
    expect(line.complete).toBe(false)
    expect(isChecked(gorons, found[2]!, [])).toBe(false)
  })
  it('uses the known total and the game count when there is one', () => {
    const line = trackerLine({ ...gorons, expected: 4 }, found, [], 4)
    expect(formatCount(line)).toBe('4/4')
    expect(line.complete).toBe(true)
  })
  it('shows an unknown total before anything is found', () => {
    expect(formatCount(trackerLine(gorons, [], []))).toBe('0/?')
  })
  it('shows a counter that counts down as how many are left, as the game does', () => {
    const left: GuideTarget = { ...gorons, countFlag: 'NumberOfCoughtGoron', countKind: 'left' }
    expect(formatCount(trackerLine(left, found, [], 5, 6))).toBe('5 left')
    expect(trackerLine(left, found, [], 5, 6).complete).toBe(false)
    expect(formatCount(trackerLine(left, found, [], 0, 6))).toBe('Done')
    // A counter never seen above 0 has not started: it is not done.
    expect(trackerLine(left, found, [], 0, 0).complete).toBe(false)
    expect(formatCount(trackerLine(left, found, [], 0))).toBe('0 left')
    // No count read yet: the checks, as before.
    expect(formatCount(trackerLine(left, found, []))).toBe('1/3')
  })
  it('reads the count-down kind from the guide file', () => {
    const g = parseGuideFile({ ...guide, targets: [{ ...guide.targets[0], countFlag: 'NumberOfCoughtGoron', countKind: 'left' }] })
    expect(g?.targets[0]?.countKind).toBe('left')
  })
})

describe('itemMarkers', () => {
  const g = parseGuideFile(guide)!
  it('draws the kinds with an icon and can hide collected ones', () => {
    expect(itemMarkers(g.items, { hideCollected: false }).map((i) => i.id)).toEqual(['gs-1', 'hc-1'])
    expect(itemMarkers(g.items, { hideCollected: true }).map((i) => i.id)).toEqual(['gs-1'])
  })
  it('keeps marker ids short', () => {
    expect(markerId('t', 'x'.repeat(100))).toHaveLength(64)
  })
})

describe('wrapText', () => {
  it('breaks at spaces and keeps every line within the width', () => {
    const lines = wrapText('Free each imprisoned Goron to get their key. Climb through the boulder maze and the fire walls to the Megaton Hammer.', 44)
    expect(lines.length).toBeGreaterThan(2)
    expect(lines.every((l) => l.length <= 44)).toBe(true)
    expect(lines.join(' ')).toBe('Free each imprisoned Goron to get their key. Climb through the boulder maze and the fire walls to the Megaton Hammer.')
  })
  it('ends a cut-short text with dots', () => {
    const lines = wrapText('one two three four five six seven eight nine ten', 10, 2)
    expect(lines).toHaveLength(2)
    expect(lines[1]?.endsWith('...')).toBe(true)
    expect(lines.every((l) => l.length <= 10)).toBe(true)
  })
  it('splits a word longer than a line', () => {
    expect(wrapText('abcdefghijkl', 5)).toEqual(['abcde', 'fghij', 'kl'])
  })
})
