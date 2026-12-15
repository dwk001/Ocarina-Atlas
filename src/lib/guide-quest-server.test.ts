import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { afterEach, describe, expect, it } from 'vitest'
import {
  buildQuestFeed,
  clearGuideQuestFeed,
  flushGuideQuestPersistence,
  getGuideQuestFeed,
  parseModstoreCounts,
  parseModstoreFound,
  parseQuestPost,
  projectFound,
  readModstore,
  resetGuideQuestForTests,
  resolveModstoreFilePath,
  sceneOfMap,
  setGuideQuestFeed,
  type QuestContext,
} from './guide-quest-server'

const noCollected = {
  collectedSkulltulaIds: [],
  collectedHeartContainerIds: [],
  collectedHeartPieceIds: [],
  collectedBeanIds: [],
  collectedFairyIds: [],
  collectedBottleIds: [],
  collectedThoughtIds: [],
}

const inFireTemple = {
  scene: 'FireTemple',
  placeSlug: null,
  mapId: null,
  age: 'adult',
  ...noCollected,
} as unknown as QuestContext

afterEach(() => {
  resetGuideQuestForTests()
  delete process.env.OCARINA_ATLAS_ROUTE_MOD_DIR
})

describe('parseQuestPost', () => {
  it('takes a known objective, a step and the ticks of known targets', () => {
    expect(parseQuestPost({ objectiveId: 'fire', stepIndex: 3, ticks: ['fire-gorons:00aa', 'other:1', 'fire-gorons:00aa'] })).toEqual({
      objectiveId: 'fire',
      stepIndex: 3,
      ticks: ['fire-gorons:00aa'],
    })
    expect(parseQuestPost({ objectiveId: null, stepIndex: 0 })).toEqual({ objectiveId: null, stepIndex: 0, ticks: [] })
  })
  it('refuses anything else', () => {
    expect(parseQuestPost({ objectiveId: 'not-a-quest', stepIndex: 0 })).toBeNull()
    expect(parseQuestPost({ objectiveId: 'fire', stepIndex: -1 })).toBeNull()
    expect(parseQuestPost({ objectiveId: 'fire', stepIndex: 0, ticks: ['<script>'] })).toBeNull()
    expect(parseQuestPost('fire')).toBeNull()
  })
})

describe('buildQuestFeed', () => {
  it('lists every quest, marks the ones before the current one done, and gives the step and its targets', () => {
    const feed = buildQuestFeed({ objectiveId: 'fire', stepIndex: 2, ticks: [] }, inFireTemple)
    const fire = feed.quests.findIndex((q) => q.id === 'fire')
    expect(fire).toBeGreaterThan(0)
    expect(feed.quests[fire]?.current).toBe(true)
    expect(feed.quests.slice(0, fire).every((q) => q.done)).toBe(true)
    expect(feed.quests.slice(fire + 1).some((q) => q.done)).toBe(false)
    expect(feed.current?.objectiveId).toBe('fire')
    expect(feed.current?.stepIndex).toBe(2)
    expect(feed.quests[fire]?.steps.length).toBeGreaterThan(2)
    expect(feed.targets.map((t) => t.id)).toEqual(['fire-gorons'])
  })

  it("gives each quest its goal and where each of its steps happens, by Atlas's place names", () => {
    const feed = buildQuestFeed({ objectiveId: 'fire', stepIndex: 2, ticks: [] }, inFireTemple)
    const fire = feed.quests.find((q) => q.id === 'fire')
    expect(fire?.hint.length).toBeGreaterThan(0)
    expect(fire?.places).toHaveLength(fire?.steps.length ?? -1)
    expect(fire?.places.some((p) => typeof p === 'string' && p.length > 0)).toBe(true)
    for (const quest of feed.quests) expect(quest.places).toHaveLength(quest.steps.length)
  })
  it('gives the Atlas items of the place Link is in, in the game\'s metres', () => {
    const feed = buildQuestFeed({ objectiveId: 'fire', stepIndex: 0, ticks: [] }, inFireTemple)
    expect(feed.items.length).toBeGreaterThan(0)
    for (const item of feed.items) {
      expect(Number.isFinite(item.x) && Number.isFinite(item.z)).toBe(true)
      expect(item.done).toBe(false)
    }
  })
  it('has no current quest once the walkthrough is past the end', () => {
    const feed = buildQuestFeed({ objectiveId: null, stepIndex: 0, ticks: [] }, inFireTemple)
    expect(feed.current).toBeNull()
    expect(feed.quests.every((q) => q.done)).toBe(true)
  })
})

describe('the guide file', () => {
  it('is written to the mod folder only when one is set, and switched off when Atlas stops', async () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'atlas-mod-'))
    fs.writeFileSync(path.join(dir, 'mod.toml'), 'id = "local/atlas-route-guide"\n')
    process.env.OCARINA_ATLAS_ROUTE_MOD_DIR = dir
    setGuideQuestFeed(buildQuestFeed({ objectiveId: 'fire', stepIndex: 1, ticks: [] }, inFireTemple), 1000)
    await flushGuideQuestPersistence()
    const file = path.join(dir, 'src', 'atlas-guide.json')
    const written = JSON.parse(fs.readFileSync(file, 'utf8'))
    expect(written.active).toBe(true)
    expect(written.seq).toBe(1)
    expect(written.current.objectiveId).toBe('fire')
    await clearGuideQuestFeed()
    expect(JSON.parse(fs.readFileSync(file, 'utf8')).active).toBe(false)
    expect(getGuideQuestFeed().active).toBe(false)
    fs.rmSync(dir, { recursive: true, force: true })
  })
})

const storeFile = (data: unknown) => ({ format: 1, mod: 'local/atlas-route-guide', scope: 'global', dataVersion: 0, data })

describe('reading back what the mod found', () => {
  const found = {
    maps: {
      FireTemple: {
        targets: {
          'fire-gorons': [
            { key: '00000000000000A1', x: 0, y: 0, z: 0, done: true },
            { key: 'bad key', x: 0, y: 0, z: 0, done: false },
            { key: '00000000000000a2', x: 'far', y: 0, z: 0, done: false },
          ],
          'not-a-target': [{ key: '01', x: 0, y: 0, z: 0, done: false }],
        },
      },
      '../escape': { targets: { 'fire-gorons': [{ key: '01', x: 0, y: 0, z: 0, done: false }] } },
    },
  }

  it('keeps only well-formed entries of known targets', () => {
    const parsed = parseModstoreFound(storeFile({ found }))
    expect([...parsed.keys()]).toEqual(['FireTemple'])
    expect(parsed.get('FireTemple')?.get('fire-gorons')).toEqual([{ key: '00000000000000a1', x: 0, y: 0, z: 0, done: true }])
    expect(parseModstoreFound(null).size).toBe(0)
  })

  it('reads the counts of known targets', () => {
    expect(parseModstoreCounts(storeFile({ counts: { 'fortress-carpenters': 3, 'fire-gorons': 99, nope: 1 } }))).toEqual({
      'fortress-carpenters': 3,
    })
  })

  it('knows a scene by its map name', () => {
    expect(sceneOfMap('FireTemple')).toBe('FireTemple')
    expect(sceneOfMap('GerudoFortress_Adult')).toBe('GerudoFortress')
    expect(sceneOfMap('Nowhere')).toBeNull()
  })

  it('puts a found target on the Fire Temple map', () => {
    const atlas = projectFound(parseModstoreFound(storeFile({ found })))
    expect(atlas).toHaveLength(1)
    expect(atlas[0]).toMatchObject({ targetId: 'fire-gorons', key: '00000000000000a1', done: true })
    expect(atlas[0]!.x).toBeGreaterThanOrEqual(-1)
    expect(atlas[0]!.x).toBeLessThanOrEqual(2)
  })

  it('finds the storage file where Longshot keeps it', () => {
    expect(resolveModstoreFilePath({ APPDATA: 'C:\\Users\\d\\AppData\\Roaming' }, 'win32')).toContain(
      path.join('Longshot', 'modstore', 'global', 'local~atlas-route-guide.json'),
    )
    expect(resolveModstoreFilePath({ HOME: '/home/d' }, 'linux')).toBe(
      '/home/d/.local/share/longshot/modstore/global/local~atlas-route-guide.json',
    )
  })

  it('reads the file and is empty when the mod has not run', async () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'atlas-store-'))
    const env = { OCARINA_ATLAS_MODSTORE_DIR: dir }
    expect(await readModstore(env)).toEqual({ found: [], counts: {} })
    fs.mkdirSync(path.join(dir, 'global'))
    fs.writeFileSync(path.join(dir, 'global', 'local~atlas-route-guide.json'), JSON.stringify(storeFile({ found, counts: { 'fortress-carpenters': 2 } })))
    const read = await readModstore(env)
    expect(read.found).toHaveLength(1)
    expect(read.counts).toEqual({ 'fortress-carpenters': 2 })
    fs.rmSync(dir, { recursive: true, force: true })
  })
})
