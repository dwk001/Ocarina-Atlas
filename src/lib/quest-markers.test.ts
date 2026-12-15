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
