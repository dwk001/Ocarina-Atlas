import { describe, expect, it } from 'vitest'
import { buildChecklists, parseFoundResponse, questMarkersSlot, questTicksSlot, type FoundTarget } from './quest-markers'

const goron = (key: string, x: number, y: number, done = false): FoundTarget => ({
  targetId: 'fire-gorons',
  key,
  zone: 'fire-temple',
  mapId: '1f',
  x,
  y,
  done,
})

describe('buildChecklists', () => {
  it('numbers what the mod found top to bottom and counts the done and ticked ones', () => {
    const [list] = buildChecklists('fire', [goron('b', 0.5, 0.9), goron('a', 0.2, 0.1, true), goron('c', 0.1, 0.5)], ['fire-gorons:c'])
    expect(list?.entries.map((e) => [e.key, e.name, e.checked])).toEqual([
      ['a', 'Goron 1', true],
      ['c', 'Goron 2', true],
      ['b', 'Goron 3', false],
    ])
    expect(list?.done).toBe(2)
    expect(list?.total).toBe(3)
  })

  it('uses the known total and the game\'s count where there is one', () => {
    const [list] = buildChecklists('fortress', [], [], { 'fortress-carpenters': 3 })
    expect(list?.total).toBe(4)
    expect(list?.done).toBe(3)
  })

  it('reads a count of how many are left as the total less that', () => {
    const nine = Array.from({ length: 9 }, (_, i) => goron(`g${i}`, 0.1 * i, 0.5))
    const [list] = buildChecklists('fire', nine, [], { 'fire-gorons': 3, 'fire-gorons#peak': 8 })
    expect(list?.done).toBe(6)
    expect(list?.total).toBe(9)
    expect(buildChecklists('fire', nine, [], { 'fire-gorons': 0, 'fire-gorons#peak': 8 })[0]?.done).toBe(9)
    // A count-down at 0 that was never seen above 0 has not started.
    expect(buildChecklists('fire', nine, [], { 'fire-gorons': 0 })[0]?.done).toBe(0)
    // Ticks still count when they are more than the counter says.
    expect(buildChecklists('fire', nine, ['fire-gorons:g0', 'fire-gorons:g1'], { 'fire-gorons': 9, 'fire-gorons#peak': 9 })[0]?.done).toBe(2)
  })

  it('has nothing for a quest with no targets', () => {
    expect(buildChecklists('deku', [], [])).toEqual([])
    expect(buildChecklists(null, [], [])).toEqual([])
  })
})

describe('parseFoundResponse', () => {
  it('keeps well-formed entries and counts', () => {
    const parsed = parseFoundResponse({ found: [goron('a', 0, 0), { key: 'x' }], counts: { a: 2, b: -1, c: 1.5 } })
    expect(parsed.found).toHaveLength(1)
    expect(parsed.counts).toEqual({ a: 2 })
    expect(parseFoundResponse('nope')).toEqual({ found: [], counts: {} })
  })
})

describe('the stored settings', () => {
  it('has the markers on unless switched off, and keeps ticks per save', () => {
    expect(questMarkersSlot.parse(undefined as unknown)).toBe(true)
    expect(questMarkersSlot.parse(false)).toBe(false)
    const slot = questTicksSlot('slot-1')
    expect(slot.key).toContain('slot-1')
    expect(slot.parse(['a', 2, 'b'])).toEqual(['a', 'b'])
  })
})
