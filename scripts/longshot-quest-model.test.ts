import { describe, expect, it } from 'vitest'
import {
  actorSummary,
  chordHeld,
  formatCount,
  isChecked,
  itemMarkers,
  markStep,
  markerId,
  matchTargets,
  parseGuideDetails,
  parseGuideFile,
  parseStepMarks,
  sceneOf,
  startQuestIndex,
  stepQuest,
  stepsHint,
  stepsPadChord,
  stepsView,
  trackerLine,
  type GuideQuest,
  stepsKeyHint,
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

describe('stepsView', () => {
  const g = parseGuideFile(guide)!
  const [forest, fire, water] = g.quests as [GuideQuest, GuideQuest, GuideQuest]
  it('crosses off the steps before the current one', () => {
    expect(stepsView(fire, g.current).map((s) => s.state)).toEqual(['done', 'done', 'done', 'current', 'todo'])
  })
  it('crosses off every step of a finished quest and none of a later one', () => {
    expect(stepsView(forest, g.current).every((s) => s.state === 'done')).toBe(true)
    expect(stepsView(water, g.current).every((s) => s.state === 'todo')).toBe(true)
  })
  it('opens on the current quest and wraps when switching', () => {
    expect(startQuestIndex(g.quests)).toBe(1)
    expect(startQuestIndex([forest, water])).toBe(1)
    expect(stepQuest(0, -1, 3)).toBe(2)
    expect(stepQuest(2, 1, 3)).toBe(0)
    expect(stepQuest(0, 1, 0)).toBe(0)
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

describe('stepsKeyHint', () => {
  it('names the chord as the pause bar labels the pad, then the key', () => {
    expect(stepsKeyHint({ key: 'F6', pad: 'L+R' })).toBe('LB+RB or F6')
    expect(stepsKeyHint({ key: 'F6', pad: 'zl+zr' })).toBe('LT+RT or F6')
  })

  it("falls back to the mod's own chord, and leaves out a key the player cleared", () => {
    expect(stepsKeyHint({ key: 'F6', pad: null })).toBe('LB+RB or F6')
    expect(stepsKeyHint({ key: '', pad: 'Minus' })).toBe('View')
    expect(stepsKeyHint(null)).toBe('LB+RB')
    expect(stepsKeyHint('F6')).toBe('LB+RB or F6')
  })
})

describe('the steps window', () => {
  const quest: GuideQuest = {
    id: 'fire',
    title: 'Clear the Fire Temple',
    chapter: 'Adult',
    done: false,
    current: true,
    steps: ['Enter', 'Climb', 'Free each Goron'],
    hint: 'Free the Gorons.',
    places: ['Death Mountain Crater'],
  }
  const current = { objectiveId: 'fire', title: 'Clear the Fire Temple', chapter: 'Adult', hint: '', stepIndex: 1, stepCount: 3, step: 'Climb' }

  it("lets the player's ticks win over where Atlas is, and drops a tick that says what Atlas already does", () => {
    expect(stepsView(quest, current).map((s) => s.state)).toEqual(['done', 'current', 'todo'])
    let marks = markStep({}, 'fire', 2, true, false)
    marks = markStep(marks, 'fire', 0, false, true)
    expect(marks).toEqual({ fire: { '0': false, '2': true } })
    const view = stepsView(quest, current, marks)
    expect(view.map((s) => [s.state, s.marked])).toEqual([['todo', true], ['current', false], ['done', true]])
    expect(view.map((s) => s.place)).toEqual(['Death Mountain Crater', null, null])
    expect(markStep(markStep(marks, 'fire', 0, true, true), 'fire', 2, false, false)).toEqual({})
  })

  it('reads stored ticks back, and nothing else', () => {
    expect(parseStepMarks({ fire: { '1': true, x: true, '2': 'yes' }, bad: 3 })).toEqual({ fire: { '1': true } })
    expect(parseStepMarks(null)).toEqual({})
  })

  it('reads the parsed quest goal and places from the guide file', () => {
    const file = parseGuideFile({
      version: 1, seq: 1, updatedAt: 1, active: true,
      quests: [{ id: 'q', title: 'Q', chapter: 'C', steps: ['a', 'b'], hint: 'Go', places: ['Kokiri Forest', 4] }],
    })
    expect(file?.quests[0]).toMatchObject({ hint: 'Go', places: ['Kokiri Forest', null] })
  })

  it("matches the setting's controller buttons against the pad, whatever the order or the stick names", () => {
    expect(stepsPadChord(1)).toBe('l+r')
    expect(stepsPadChord(0)).toBeNull()
    expect(stepsPadChord(99)).toBeNull()
    expect(chordHeld({ zl: true, zr: true }, 'zr+zl')).toBe(true)
    expect(chordHeld({ zl: true }, 'zl+zr')).toBe(false)
    expect(chordHeld({ lstick: true, rs: true }, 'ls+rs')).toBe(true)
    expect(chordHeld(null, 'zl+zr')).toBe(false)
  })

  it('names in the hint the buttons the setting picks, or the keybind\'s when it picks none', () => {
    expect(stepsHint({ key: 'F6', pad: 'zl+zr' }, 1)).toBe('LB+RB or F6')
    expect(stepsHint({ key: 'F6', pad: 'l+r' }, 4)).toBe('View+LT or F6')
    expect(stepsHint({ key: 'F6', pad: 'l+r' }, 0)).toBe('LB+RB or F6')
    expect(stepsHint(null, 1)).toBe('LB+RB')
  })
})

describe('parseGuideDetails', () => {
  it('reads the directions by quest and step', () => {
    expect(parseGuideDetails({ version: 1, rev: 'abc', quests: { fire: [['One.', 'Two.'], []] } })).toEqual({
      rev: 'abc',
      quests: { fire: [['One.', 'Two.'], []] },
    })
  })

  it('drops what is not text and refuses a file that is not right', () => {
    expect(parseGuideDetails({ version: 1, rev: 'a', quests: { fire: [['One.', 2, null], 'x'], water: 'no' } })).toEqual({
      rev: 'a',
      quests: { fire: [['One.'], []] },
    })
    expect(parseGuideDetails({ version: 2, rev: 'a', quests: {} })).toBeNull()
    expect(parseGuideDetails({ version: 1, quests: {} })).toBeNull()
    expect(parseGuideDetails(null)).toBeNull()
  })
})
