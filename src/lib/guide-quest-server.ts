import { createHash } from 'node:crypto'
import fs from 'node:fs'
import type http from 'node:http'
import os from 'node:os'
import path from 'node:path'
import { dataset } from './data'
import {
  determineDungeonFloor, determineMapId, placesById, projectToPlaceMap, SCENE_TO_PLACE, unprojectFromPlaceMap,
} from './lichii/coordinate-projection'
import type { LichiiTelemetryState } from './lichii-types'
import { questTargets, targetsForObjective, tickKey, type QuestTarget } from './quest-targets'
import { isCrossSiteRequest, isJsonContentType, PayloadTooLargeError, readJsonBody, sendJson } from './sync-server'
import type { Item, Place } from './types'
import { chapters } from './walkthrough'
import { detailedSteps } from './walkthrough-detailed'

/**
 * The quest feed for the in-game guide mod: the walkthrough's quests and steps, where the player is in them, the
 * objective's targets (the captive Gorons...), and Atlas's collectibles for the live scene in world metres.
 *
 * The browser posts where the guide is (`POST /api/guide/quest`); this module adds the rest from Atlas's own data and
 * telemetry and, when `OCARINA_ATLAS_ROUTE_MOD_DIR` names the mod's folder, writes `<dir>/src/atlas-guide.json` for
 * the mod. The other way, the mod keeps what it finds in the game's placement files in its Longshot storage
 * (`modstore/global/local~atlas-route-guide.json`), which this module reads, never writes, to put the targets on
 * Atlas's map. Nothing here touches game memory or saves.
 */

export const GUIDE_QUEST_PATH = '/api/guide/quest'
export const MAX_QUEST_BODY_BYTES = 32 * 1024
const MAX_TICKS = 256
const MAX_ID_LENGTH = 96
/** A quest feed nobody has refreshed for this long is switched off. */
export const QUEST_STALE_MS = 30_000
/** Rewrite an unchanged feed this often, so the mod can tell a live feed from a stale file. */
export const QUEST_REFRESH_MS = 5_000
export const MOD_ID = 'local/atlas-route-guide'

export type QuestPost = {
  objectiveId: string | null
  stepIndex: number
  /** Ticked targets, `targetId:placementKey`, for those the game keeps no flag for. */
  ticks: string[]
}

export type QuestFeedQuest = {
  id: string
  title: string
  chapter: string
  done: boolean
  current: boolean
  steps: string[]
  /** The quest's goal in a line, as Atlas's walkthrough gives it. */
  hint: string
  /** Where each step happens, by the name of Atlas's place, or null where the step names no place. */
  places: (string | null)[]
}

export type QuestFeedTarget = Pick<QuestTarget, 'id' | 'label' | 'itemName' | 'scene' | 'actor' | 'exclude' | 'countFlag' | 'countKind' | 'expected' | 'step'>

export type QuestFeedItem = {
  id: string
  cat: string
  name: string
  x: number
  /** A height on the item's floor, so the mod can tell which floor of a dungeon it is on. Null outside dungeons. */
  y: number | null
  z: number
  done: boolean
}

export type GuideQuestFeed = {
  version: 1
  seq: number
  updatedAt: number
  active: boolean
  /** Which details file goes with this feed: the mod reads `atlas-guide-details.json` again when it changes. */
  detailsRev: string
  current: {
    objectiveId: string
    title: string
    chapter: string
    hint: string
    stepIndex: number
    stepCount: number
    step: string | null
  } | null
  quests: QuestFeedQuest[]
  targets: QuestFeedTarget[]
  ticks: string[]
  scene: string | null
  zone: string | null
  items: QuestFeedItem[]
}

const isPlainObject = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value)

const ID = /^[a-z0-9][a-z0-9:_-]*$/i
const objectiveIds = new Set(chapters.flatMap((chapter) => chapter.objectives.map((objective) => objective.id)))
const targetIds = new Set(questTargets.map((target) => target.id))

/** Checks a posted guide position strictly. Returns null for anything malformed. */
export function parseQuestPost(body: unknown): QuestPost | null {
  if (!isPlainObject(body)) return null
  const { objectiveId, stepIndex, ticks } = body
  if (objectiveId !== null && (typeof objectiveId !== 'string' || !objectiveIds.has(objectiveId))) return null
  if (typeof stepIndex !== 'number' || !Number.isInteger(stepIndex) || stepIndex < 0 || stepIndex > 99) return null
  if (ticks !== undefined && !Array.isArray(ticks)) return null
  const list = (ticks ?? []) as unknown[]
  if (list.length > MAX_TICKS) return null
  const clean: string[] = []
  for (const tick of list) {
    if (typeof tick !== 'string' || tick.length > MAX_ID_LENGTH || !ID.test(tick)) return null
    const target = tick.slice(0, tick.indexOf(':'))
    if (!targetIds.has(target)) continue
    if (!clean.includes(tick)) clean.push(tick)
  }
  return { objectiveId, stepIndex, ticks: clean }
}

const round2 = (n: number) => Math.round(n * 100) / 100

const COLLECTED: Record<string, Exclude<keyof QuestContext, 'scene' | 'placeSlug' | 'mapId' | 'age'>> = {
  gs: 'collectedSkulltulaIds',
  container: 'collectedHeartContainerIds',
  heart: 'collectedHeartPieceIds',
  bean: 'collectedBeanIds',
  fairy: 'collectedFairyIds',
  bottle: 'collectedBottleIds',
  thought: 'collectedThoughtIds',
}

export type QuestContext = Pick<
  LichiiTelemetryState,
  'scene' | 'placeSlug' | 'mapId' | 'age' | 'collectedSkulltulaIds' | 'collectedHeartContainerIds' | 'collectedHeartPieceIds'
  | 'collectedBeanIds' | 'collectedFairyIds' | 'collectedBottleIds' | 'collectedThoughtIds'
>

/** A height inside one floor's band of a dungeon, for the mod's floor lookup. Null where the place has no floors. */
export function floorHeight(place: Place, mapId: string): number | null {
  if (place.kind !== 'dungeon' || place.maps.length < 2) return null
  // The bands are only known as cut-off heights (determineDungeonFloor), so find the band by walking up through it.
  let first: number | null = null
  let last: number | null = null
  for (let y = -120; y <= 320; y += 0.5) {
    if (determineDungeonFloor(place.id, y) === mapId) {
      if (first === null) first = y
      last = y
    } else if (first !== null) break
  }
  if (first === null || last === null) return null
  // The lowest and highest bands run on for ever: stand a little above the band's start there.
  const top = last >= 320 ? first + 6 : last
  const bottom = first <= -120 ? top - 6 : first
  return round2(bottom + (top - bottom) * 0.25)
}

function itemsForScene(state: QuestContext): { place: Place | null; items: QuestFeedItem[] } {
  if (!state.scene) return { place: null, items: [] }
  const mapping = SCENE_TO_PLACE[state.scene]
  const place = mapping ? placesById.get(mapping.placeId) ?? null : null
  if (!place) return { place: null, items: [] }
  const items: QuestFeedItem[] = []
  for (const item of dataset.items as readonly Item[]) {
    if (item.place !== place.id || !item.at) continue
    if (state.age && item.age && item.age !== 'both' && item.age !== state.age) continue
    const at = unprojectFromPlaceMap(state.scene, place, item.at.map, { x: item.at.x, y: item.at.y })
    if (!at) continue
    const field = COLLECTED[item.cat]
    const collected = field ? state[field] : undefined
    items.push({
      id: item.id,
      cat: item.cat,
      name: item.name,
      x: round2(at.x),
      y: floorHeight(place, item.at.map),
      z: round2(at.z),
      done: Array.isArray(collected) && collected.includes(item.id),
    })
  }
  return { place, items }
}

const placeNameBySlug = new Map(dataset.places.map((place) => [place.slug, place.name]))

/**
 * Each step's full directions, by quest id and then by step (an empty list for a step with none). They are long and
 * never change while Atlas runs, so they go in a file of their own, written once, and the feed the mod reads every
 * half second only names which one it is (`detailsRev`).
 */
export type GuideQuestDetails = { version: 1; rev: string; quests: Record<string, string[][]> }

function buildQuestDetails(): GuideQuestDetails {
  const quests: Record<string, string[][]> = {}
  for (const chapter of chapters) {
    for (const objective of chapter.objectives) {
      const steps = detailedSteps[objective.id] ?? []
      if (steps.some((step) => step.details?.length)) quests[objective.id] = steps.map((step) => [...(step.details ?? [])])
    }
  }
  const rev = createHash('sha1').update(JSON.stringify(quests)).digest('hex').slice(0, 12)
  return { version: 1, rev, quests }
}

export const questDetails: GuideQuestDetails = buildQuestDetails()

/** Builds the whole feed from where the guide is and the live telemetry. */
export function buildQuestFeed(post: QuestPost, state: QuestContext): Omit<GuideQuestFeed, 'seq' | 'updatedAt'> {
  const all = chapters.flatMap((chapter) => chapter.objectives.map((objective) => ({ chapter: chapter.title, objective })))
  const currentIndex = post.objectiveId ? all.findIndex((entry) => entry.objective.id === post.objectiveId) : all.length
  const quests: QuestFeedQuest[] = all.map(({ chapter, objective }, index) => {
    const detailed = detailedSteps[objective.id] ?? []
    return {
      id: objective.id,
      title: objective.title,
      chapter,
      done: index < currentIndex,
      current: index === currentIndex,
      steps: detailed.length ? detailed.map((step) => step.text) : [...objective.steps],
      hint: objective.hint,
      places: detailed.length
        ? detailed.map((step) => (step.at ? placeNameBySlug.get(step.at.zone) ?? null : null))
        : objective.steps.map(() => null),
    }
  })
  const entry = currentIndex < all.length ? all[currentIndex] : undefined
  const steps = entry ? quests[currentIndex]!.steps : []
  const stepIndex = Math.min(post.stepIndex, Math.max(0, steps.length - 1))
  const { place, items } = itemsForScene(state)
  const targets = targetsForObjective(post.objectiveId).map(({ id, label, itemName, scene, actor, exclude, countFlag, countKind, expected, step }) => ({
    id, label, itemName, scene, actor, exclude, countFlag, countKind, expected, step,
  }))
  return {
    version: 1,
    active: true,
    detailsRev: questDetails.rev,
    current: entry
      ? {
          objectiveId: entry.objective.id,
          title: entry.objective.title,
          chapter: entry.chapter,
          hint: entry.objective.hint,
          stepIndex,
          stepCount: steps.length,
          step: steps[stepIndex] ?? null,
        }
      : null,
    quests,
    targets,
    ticks: post.ticks.filter((tick) => targets.some((target) => tick.startsWith(`${target.id}:`))),
    scene: place ? state.scene : null,
    zone: place ? place.slug : null,
    items,
  }
}

function inactiveFeed(): Omit<GuideQuestFeed, 'seq' | 'updatedAt'> {
  return { version: 1, active: false, detailsRev: questDetails.rev, current: null, quests: [], targets: [], ticks: [], scene: null, zone: null, items: [] }
}

/**
 * The mod's folder in Longshot's default profile on Windows (`%LOCALAPPDATA%\Longshot\data\profiles\default\mods\
 * local~atlas-route-guide`), for when `OCARINA_ATLAS_ROUTE_MOD_DIR` is not set: Atlas started some other way than the
 * one that set it (a shortcut made before it, or another program) would otherwise feed the mod nothing.
 */
export function defaultModDir(env: NodeJS.ProcessEnv = process.env, platform = process.platform): string | null {
  if (platform !== 'win32') return null
  const local = env.LOCALAPPDATA?.trim()
  return local ? path.join(local, 'Longshot', 'data', 'profiles', 'default', 'mods', MOD_ID.replace('/', '~')) : null
}

/** Where the mod reads the feed: `<mod folder>/src/atlas-guide.json`, beside the route file. */
export function resolveQuestFilePath(env: NodeJS.ProcessEnv = process.env, platform = process.platform): string | null {
  const dir = env.OCARINA_ATLAS_ROUTE_MOD_DIR?.trim() || defaultModDir(env, platform)
  if (!dir) return null
  const modDir = path.resolve(dir)
  if (!fs.existsSync(path.join(modDir, 'mod.toml'))) return null
  return path.join(modDir, 'src', 'atlas-guide.json')
}

/** The details file sits beside the feed. */
export function detailsFilePath(questFile: string): string {
  return path.join(path.dirname(questFile), 'atlas-guide-details.json')
}

let current: GuideQuestFeed = { ...inactiveFeed(), seq: 0, updatedAt: 0 }
let comparable = ''
let staleTimer: ReturnType<typeof setTimeout> | null = null
let writeQueue: Promise<void> = Promise.resolve()
let lastWrittenAt = 0
let lastQueuedAt = 0
let detailsWrittenTo = ''

export function getGuideQuestFeed(): GuideQuestFeed {
  return current
}

/** Stores a new feed. Bumps `seq` only when something in it changed. */
export function setGuideQuestFeed(feed: Omit<GuideQuestFeed, 'seq' | 'updatedAt'>, now = Date.now()): GuideQuestFeed {
  const nextComparable = JSON.stringify(feed)
  const changed = nextComparable !== comparable
  comparable = nextComparable
  current = { ...feed, seq: changed ? current.seq + 1 : current.seq, updatedAt: now }
  if (staleTimer) clearTimeout(staleTimer)
  staleTimer = null
  if (current.active) {
    staleTimer = setTimeout(() => {
      staleTimer = null
      if (current.active) setGuideQuestFeed(inactiveFeed())
    }, QUEST_STALE_MS)
    staleTimer.unref?.()
  }
  if (changed || now - lastQueuedAt >= QUEST_REFRESH_MS) {
    lastQueuedAt = now
    persist(current)
  }
  return current
}

function persist(feed: GuideQuestFeed): void {
  const filePath = resolveQuestFilePath()
  if (!filePath) return
  const json = `${JSON.stringify(feed)}\n`
  writeQueue = writeQueue
    .then(async () => {
      if (feed.updatedAt < lastWrittenAt) return
      await fs.promises.mkdir(path.dirname(filePath), { recursive: true })
      // The details first, so a feed naming them never reaches the mod before they do.
      const detailsKey = `${filePath}#${questDetails.rev}`
      if (detailsWrittenTo !== detailsKey) {
        await swapIn(detailsFilePath(filePath), `${JSON.stringify(questDetails)}\n`)
        detailsWrittenTo = detailsKey
      }
      const tmp = path.join(path.dirname(filePath), '.atlas-guide.json.tmp')
      await fs.promises.writeFile(tmp, json, 'utf8')
      try {
        await fs.promises.rename(tmp, filePath)
      } catch {
        // Windows can refuse the swap while the mod has the file open; write it in place.
        await fs.promises.writeFile(filePath, json, 'utf8')
        await fs.promises.rm(tmp, { force: true })
      }
      lastWrittenAt = feed.updatedAt
    })
    .catch((err) => {
      console.warn('[guide-quest] Could not write the quest file:', err instanceof Error ? err.message : err)
    })
}

async function swapIn(filePath: string, json: string): Promise<void> {
  const tmp = `${filePath}.tmp`
  await fs.promises.writeFile(tmp, json, 'utf8')
  try {
    await fs.promises.rename(tmp, filePath)
  } catch {
    await fs.promises.writeFile(filePath, json, 'utf8')
    await fs.promises.rm(tmp, { force: true })
  }
}

export function flushGuideQuestPersistence(): Promise<void> {
  return writeQueue
}

/** Switches the feed off and writes that out, so the mod clears its markers when Atlas stops. */
export function clearGuideQuestFeed(): Promise<void> {
  if (current.active) setGuideQuestFeed(inactiveFeed())
  if (staleTimer) clearTimeout(staleTimer)
  staleTimer = null
  return writeQueue
}

export function resetGuideQuestForTests(): void {
  if (staleTimer) clearTimeout(staleTimer)
  staleTimer = null
  current = { ...inactiveFeed(), seq: 0, updatedAt: 0 }
  comparable = ''
  lastWrittenAt = 0
  lastQueuedAt = 0
  detailsWrittenTo = ''
  writeQueue = Promise.resolve()
  modstoreCache = null
}

// ---- What the mod found, read back from its Longshot storage ----

/** One target the mod found in the game's files, in world metres, as it keeps it in its storage. */
export type StoredTarget = { key: string; x: number; y: number; z: number; done: boolean }

/** One found target placed on an Atlas map. `x` and `y` are fractions of that map. */
export type FoundOnAtlas = {
  targetId: string
  key: string
  zone: string
  mapId: string
  x: number
  y: number
  /** The game's flag says it is done (the mod read it). Manual ticks are the browser's own. */
  done: boolean
}

/**
 * The mod's global storage file. `OCARINA_ATLAS_MODSTORE_DIR` names the `modstore` folder when it is not the default:
 * `%APPDATA%\Longshot\modstore` on Windows with the launcher, `~/.local/share/longshot/modstore` on Linux.
 */
export function resolveModstoreFilePath(env: NodeJS.ProcessEnv = process.env, platform = process.platform): string | null {
  const fileName = `${MOD_ID.replace('/', '~')}.json`
  const custom = env.OCARINA_ATLAS_MODSTORE_DIR?.trim()
  if (custom) return path.join(path.resolve(custom), 'global', fileName)
  if (platform === 'win32') {
    const appData = env.APPDATA?.trim()
    return appData ? path.join(appData, 'Longshot', 'modstore', 'global', fileName) : null
  }
  const home = env.HOME?.trim() || os.homedir()
  const dataHome = env.XDG_DATA_HOME?.trim() || path.join(home, '.local', 'share')
  return path.join(dataHome, 'longshot', 'modstore', 'global', fileName)
}

const finite = (value: unknown): value is number => typeof value === 'number' && Number.isFinite(value)

/**
 * Reads the mod's storage file (`{ format: 1, data: { found: { maps: { <map>: { targets: { <id>: [...] } } } } } }`).
 * Anything that does not look right is skipped, never trusted: the file is the mod's, but it is still read defensively.
 */
export function parseModstoreFound(raw: unknown): Map<string, Map<string, StoredTarget[]>> {
  const out = new Map<string, Map<string, StoredTarget[]>>()
  if (!isPlainObject(raw) || !isPlainObject(raw.data)) return out
  const found = raw.data.found
  if (!isPlainObject(found) || !isPlainObject(found.maps)) return out
  for (const [mapName, entry] of Object.entries(found.maps)) {
    if (!/^[A-Za-z0-9_]{1,64}$/.test(mapName) || !isPlainObject(entry) || !isPlainObject(entry.targets)) continue
    const byTarget = new Map<string, StoredTarget[]>()
    for (const [targetId, list] of Object.entries(entry.targets)) {
      if (!targetIds.has(targetId) || !Array.isArray(list)) continue
      const targets: StoredTarget[] = []
      for (const item of list.slice(0, 64)) {
        if (!isPlainObject(item) || typeof item.key !== 'string' || !/^[0-9a-fA-Fx]{1,24}$/.test(item.key)) continue
        if (!finite(item.x) || !finite(item.y) || !finite(item.z)) continue
        targets.push({ key: item.key.toLowerCase(), x: item.x, y: item.y, z: item.z, done: item.done === true })
      }
      if (targets.length) byTarget.set(targetId, targets)
    }
    if (byTarget.size) out.set(mapName, byTarget)
  }
  return out
}

/** The scene key Atlas uses for a Longshot map name (`KokiriForest_Child` is `KokiriForest`). */
export function sceneOfMap(mapName: string): string | null {
  if (SCENE_TO_PLACE[mapName]) return mapName
  const base = mapName.replace(/_(Child|Adult)$/, '')
  return SCENE_TO_PLACE[base] ? base : null
}

/** Puts what the mod found onto Atlas's maps. */
export function projectFound(found: Map<string, Map<string, StoredTarget[]>>): FoundOnAtlas[] {
  const out: FoundOnAtlas[] = []
  for (const [mapName, byTarget] of found) {
    const scene = sceneOfMap(mapName)
    const mapping = scene ? SCENE_TO_PLACE[scene] : undefined
    const place = mapping ? placesById.get(mapping.placeId) : undefined
    if (!scene || !place) continue
    const age = /_Child$/.test(mapName) ? 'child' : /_Adult$/.test(mapName) ? 'adult' : null
    for (const [targetId, targets] of byTarget) {
      for (const target of targets) {
        const mapId = determineMapId(place, age, target.y)
        const at = mapId ? projectToPlaceMap(scene, place, mapId, target.x, target.z) : null
        if (!mapId || !at) continue
        out.push({
          targetId,
          key: target.key,
          zone: place.slug,
          mapId,
          x: Math.round(at.x * 10000) / 10000,
          y: Math.round(at.y * 10000) / 10000,
          done: target.done,
        })
      }
    }
  }
  return out
}

/** Counts the mod read from the game's own counter flags (`counts: { <target id>: n }`), such as the carpenters freed. */
export function parseModstoreCounts(raw: unknown): Record<string, number> {
  const out: Record<string, number> = {}
  if (!isPlainObject(raw) || !isPlainObject(raw.data) || !isPlainObject(raw.data.counts)) return out
  for (const [targetId, value] of Object.entries(raw.data.counts)) {
    // `<id>#peak` is the highest a counter was seen at, which tells a count-down at 0 that is done from one not started.
    if (targetIds.has(targetId.replace(/#peak$/, '')) && Number.isInteger(value) && (value as number) >= 0 && (value as number) <= 64) {
      out[targetId] = value as number
    }
  }
  return out
}

export type ModstoreRead = { found: FoundOnAtlas[]; counts: Record<string, number> }

const EMPTY_READ: ModstoreRead = { found: [], counts: {} }
let modstoreCache: { file: string; mtimeMs: number; size: number; read: ModstoreRead } | null = null

/** What the mod has found so far, on Atlas's maps, and its counts. Empty when the file is not there (the mod has not run yet). */
export async function readModstore(env: NodeJS.ProcessEnv = process.env): Promise<ModstoreRead> {
  const file = resolveModstoreFilePath(env)
  if (!file) return EMPTY_READ
  try {
    const stat = await fs.promises.stat(file)
    if (stat.size > 4 * 1024 * 1024) return EMPTY_READ
    if (modstoreCache && modstoreCache.file === file && modstoreCache.mtimeMs === stat.mtimeMs && modstoreCache.size === stat.size) {
      return modstoreCache.read
    }
    const raw: unknown = JSON.parse(await fs.promises.readFile(file, 'utf8'))
    const read = { found: projectFound(parseModstoreFound(raw)), counts: parseModstoreCounts(raw) }
    modstoreCache = { file, mtimeMs: stat.mtimeMs, size: stat.size, read }
    return read
  } catch {
    return modstoreCache?.file === file ? modstoreCache.read : EMPTY_READ
  }
}

export async function readFoundTargets(env: NodeJS.ProcessEnv = process.env): Promise<FoundOnAtlas[]> {
  return (await readModstore(env)).found
}

/** Handles `GET`/`HEAD`/`POST /api/guide/quest`. Returns true if the route matched. */
export async function handleGuideQuestRequest(
  req: http.IncomingMessage,
  res: http.ServerResponse,
  pathname: string,
  getState: () => Promise<QuestContext>,
): Promise<boolean> {
  if (pathname !== GUIDE_QUEST_PATH) return false
  const method = (req.method || 'GET').toUpperCase()
  if (method === 'GET' || method === 'HEAD') {
    const stored = await readModstore()
    sendJson(res, 200, { feed: current, found: stored.found, counts: stored.counts }, method === 'HEAD')
    return true
  }
  if (method !== 'POST') {
    res.setHeader('Allow', 'GET, HEAD, POST')
    sendJson(res, 405, { error: 'Method not allowed' })
    return true
  }
  if (isCrossSiteRequest(req)) {
    sendJson(res, 403, { error: 'Cross-site requests are not allowed' })
    return true
  }
  if (!isJsonContentType(req)) {
    sendJson(res, 415, { error: 'Content-Type must be application/json' })
    return true
  }
  let body: unknown
  try {
    body = await readJsonBody(req, MAX_QUEST_BODY_BYTES)
  } catch (err) {
    sendJson(res, err instanceof PayloadTooLargeError ? 413 : 400, {
      error: err instanceof PayloadTooLargeError ? 'Payload too large' : 'Invalid JSON body',
    })
    return true
  }
  if (isPlainObject(body) && body.active === false) {
    const feed = setGuideQuestFeed(inactiveFeed())
    sendJson(res, 200, { seq: feed.seq, active: false })
    return true
  }
  const post = parseQuestPost(body)
  if (!post) {
    sendJson(res, 400, { error: 'Invalid quest position' })
    return true
  }
  const feed = setGuideQuestFeed(buildQuestFeed(post, await getState()))
  sendJson(res, 200, {
    seq: feed.seq,
    active: feed.active,
    items: feed.items.length,
    targets: feed.targets.length,
    found: (await readFoundTargets()).filter((found) => feed.targets.some((target) => target.id === found.targetId))
      .map((found) => tickKey(found.targetId, found.key)).length,
  })
  return true
}
