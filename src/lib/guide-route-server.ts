import fs from 'node:fs'
import type http from 'node:http'
import path from 'node:path'
import { placesById, SCENE_TO_PLACE, unprojectFromPlaceMap } from './lichii/coordinate-projection'
import type { LichiiTelemetryState } from './lichii-types'
import { isCrossSiteRequest, isJsonContentType, PayloadTooLargeError, readJsonBody, sendJson } from './sync-server'
import type { Fraction } from './types'

/**
 * The walkthrough trail in game world coordinates, for the in-game route guide mod.
 *
 * The browser plans the trail on the zone map (the guide's progress lives in the browser)
 * and posts it here as map fractions. This module turns it into world X/Z with the live
 * scene's map capture, finds the turns, serves it at `GET /api/guide/route`, and, only when
 * `OCARINA_ATLAS_ROUTE_MOD_DIR` names a Longshot mod folder, writes it to
 * `<dir>/src/atlas-route.json` for the mod to read. It never touches game memory or saves.
 */

export const GUIDE_ROUTE_PATH = '/api/guide/route'
export const MAX_ROUTE_BODY_BYTES = 64 * 1024
export const MAX_ROUTE_POINTS = 2000
const MAX_LABEL_LENGTH = 120
const MAX_STEP_LENGTH = 400
const MAX_SLUG_LENGTH = 64
/** A route nobody has refreshed for this long is switched off, so a closed browser leaves no stale path. */
export const ROUTE_STALE_MS = 20_000
/** Bends sharper than this get a turn arrow. */
export const TURN_MIN_DEGREES = 25
/** Points closer together than this (metres) are merged. */
const MIN_SPACING = 0.05

export type WorldXZ = { x: number; z: number }

export type RouteTurn = {
  /** Index of the corner in `points`. */
  index: number
  at: WorldXZ
  direction: 'left' | 'right'
  /** How sharp the bend is, in degrees, 0 to 180. */
  angle: number
}

export type GuideRouteFeed = {
  version: 1
  seq: number
  updatedAt: number
  active: boolean
  scene: string | null
  zone: string | null
  mapId: string | null
  /** The trail, from the player to the target, in world metres. Height is left to the mod. */
  points: WorldXZ[]
  turns: RouteTurn[]
  target: (WorldXZ & { kind: 'exit' | 'pin' }) | null
  label: string | null
  step: string | null
  /** Where telemetry put the player when the route was made, so the mod can check it agrees. */
  player: { x: number; y: number; z: number } | null
}

export type RoutePost =
  | { active: false }
  | {
      active: true
      zone: string
      mapId: string
      points: Fraction[]
      target: 'exit' | 'pin'
      label: string | null
      step: string | null
    }

const isPlainObject = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value)

const isFraction = (value: unknown): value is Fraction =>
  isPlainObject(value) &&
  typeof value.x === 'number' &&
  typeof value.y === 'number' &&
  Number.isFinite(value.x) &&
  Number.isFinite(value.y) &&
  value.x >= -0.5 &&
  value.x <= 1.5 &&
  value.y >= -0.5 &&
  value.y <= 1.5

const SLUG = /^[a-z0-9][a-z0-9-]*$/i

function optionalText(value: unknown, max: number): string | null | undefined {
  if (value === undefined || value === null) return null
  if (typeof value !== 'string') return undefined
  // Drop control characters; the mod prints this text.
  return value.replace(/[\u0000-\u001f\u007f]/g, ' ').trim().slice(0, max) || null
}

/** Checks a posted route strictly. Returns null for anything malformed. */
export function parseRoutePost(body: unknown): RoutePost | null {
  if (!isPlainObject(body)) return null
  if (body.active === false) return { active: false }
  if (body.active !== true) return null
  const { zone, mapId, points, target } = body
  if (typeof zone !== 'string' || zone.length > MAX_SLUG_LENGTH || !SLUG.test(zone)) return null
  if (typeof mapId !== 'string' || mapId.length > MAX_SLUG_LENGTH || !SLUG.test(mapId)) return null
  if (!Array.isArray(points) || points.length < 2 || points.length > MAX_ROUTE_POINTS) return null
  if (!points.every(isFraction)) return null
  if (target !== 'exit' && target !== 'pin') return null
  const label = optionalText(body.label, MAX_LABEL_LENGTH)
  const step = optionalText(body.step, MAX_STEP_LENGTH)
  if (label === undefined || step === undefined) return null
  return {
    active: true,
    zone,
    mapId,
    points: points.map((point) => ({ x: point.x, y: point.y })),
    target,
    label,
    step,
  }
}

const round2 = (n: number) => Math.round(n * 100) / 100

/** Drops points that sit on top of the one before. */
export function dedupePoints(points: readonly WorldXZ[], minSpacing = MIN_SPACING): WorldXZ[] {
  const out: WorldXZ[] = []
  for (const point of points) {
    const last = out[out.length - 1]
    if (last && Math.hypot(point.x - last.x, point.z - last.z) < minSpacing) continue
    out.push(point)
  }
  // Keep the real end point when the last one was merged into its neighbour.
  const end = points[points.length - 1]
  if (end && out.length > 1 && out[out.length - 1] !== end) out[out.length - 1] = end
  return out
}

/**
 * Finds the corners of a trail worth an arrow. World X runs east and Z runs south, the
 * same way as the zone map, so seen from above a clockwise bend is a right turn.
 */
export function findTurns(points: readonly WorldXZ[], minDegrees = TURN_MIN_DEGREES): RouteTurn[] {
  const turns: RouteTurn[] = []
  for (let i = 1; i < points.length - 1; i++) {
    const a = points[i - 1]!
    const b = points[i]!
    const c = points[i + 1]!
    const inX = b.x - a.x
    const inZ = b.z - a.z
    const outX = c.x - b.x
    const outZ = c.z - b.z
    const inLength = Math.hypot(inX, inZ)
    const outLength = Math.hypot(outX, outZ)
    if (inLength === 0 || outLength === 0) continue
    const cross = inX * outZ - inZ * outX
    const dot = inX * outX + inZ * outZ
    const angle = Math.abs((Math.atan2(cross, dot) * 180) / Math.PI)
    if (angle < minDegrees) continue
    turns.push({ index: i, at: b, direction: cross > 0 ? 'right' : 'left', angle: Math.round(angle) })
  }
  return turns
}

export type RouteContext = Pick<LichiiTelemetryState, 'scene' | 'placeSlug' | 'mapId' | 'position'>

export type BuildResult = { ok: true; feed: Omit<GuideRouteFeed, 'seq' | 'updatedAt'> } | { ok: false; reason: string }

/** Turns a posted trail into world coordinates, if it is for the map the player is on. */
export function buildRouteFeed(post: RoutePost, state: RouteContext): BuildResult {
  if (!post.active) return { ok: true, feed: inactiveFeed() }
  if (!state.scene || !state.placeSlug || !state.mapId) return { ok: false, reason: 'No live scene' }
  if (post.zone !== state.placeSlug || post.mapId !== state.mapId) {
    return { ok: false, reason: 'Route is for another map than the live one' }
  }
  const mapping = SCENE_TO_PLACE[state.scene]
  const place = mapping ? placesById.get(mapping.placeId) : undefined
  if (!place || place.slug !== post.zone) return { ok: false, reason: 'Unknown scene' }

  const world: WorldXZ[] = []
  for (const point of post.points) {
    const at = unprojectFromPlaceMap(state.scene, place, post.mapId, point)
    if (!at) return { ok: false, reason: 'This map has no world scale' }
    world.push({ x: round2(at.x), z: round2(at.z) })
  }
  const points = dedupePoints(world)
  if (points.length < 2) return { ok: false, reason: 'Route is too short' }
  const end = points[points.length - 1]!
  const position = state.position
  return {
    ok: true,
    feed: {
      version: 1,
      active: true,
      scene: state.scene,
      zone: post.zone,
      mapId: post.mapId,
      points,
      turns: findTurns(points),
      target: { x: end.x, z: end.z, kind: post.target },
      label: post.label,
      step: post.step,
      player: position ? { x: round2(position.x), y: round2(position.y), z: round2(position.z) } : null,
    },
  }
}

function inactiveFeed(): Omit<GuideRouteFeed, 'seq' | 'updatedAt'> {
  return {
    version: 1,
    active: false,
    scene: null,
    zone: null,
    mapId: null,
    points: [],
    turns: [],
    target: null,
    label: null,
    step: null,
    player: null,
  }
}

/**
 * Where the mod reads the route: `<mod folder>/src/atlas-route.json`. Only set when the user
 * points `OCARINA_ATLAS_ROUTE_MOD_DIR` at a folder that holds a `mod.toml`. Longshot does not
 * reload a mod for changes under `src/` when the entry is elsewhere, so updates stay cheap.
 */
export function resolveRouteFilePath(env: NodeJS.ProcessEnv = process.env): string | null {
  const dir = env.OCARINA_ATLAS_ROUTE_MOD_DIR?.trim()
  if (!dir) return null
  const modDir = path.resolve(dir)
  if (!fs.existsSync(path.join(modDir, 'mod.toml'))) return null
  return path.join(modDir, 'src', 'atlas-route.json')
}

let current: GuideRouteFeed = { ...inactiveFeed(), seq: 0, updatedAt: 0 }
let comparable = ''
let staleTimer: ReturnType<typeof setTimeout> | null = null
let writeQueue: Promise<void> = Promise.resolve()
let lastWrittenAt = 0
let lastQueuedAt = 0
/** Rewrite an unchanged route this often, so the mod can tell a live route from a stale file. */
export const ROUTE_REFRESH_MS = 5_000

export function getGuideRouteFeed(): GuideRouteFeed {
  return current
}

/** Stores a new route. Bumps `seq` only when the route itself changed. */
export function setGuideRouteFeed(feed: Omit<GuideRouteFeed, 'seq' | 'updatedAt'>, now = Date.now()): GuideRouteFeed {
  const nextComparable = JSON.stringify(feed)
  const changed = nextComparable !== comparable
  comparable = nextComparable
  current = { ...feed, seq: changed ? current.seq + 1 : current.seq, updatedAt: now }
  scheduleStale()
  if (changed || now - lastQueuedAt >= ROUTE_REFRESH_MS) {
    lastQueuedAt = now
    persist(current)
  }
  return current
}

function scheduleStale(): void {
  if (staleTimer) clearTimeout(staleTimer)
  staleTimer = null
  if (!current.active) return
  staleTimer = setTimeout(() => {
    staleTimer = null
    if (current.active) setGuideRouteFeed(inactiveFeed())
  }, ROUTE_STALE_MS)
  staleTimer.unref?.()
}

function persist(feed: GuideRouteFeed): void {
  const filePath = resolveRouteFilePath()
  if (!filePath) return
  const json = `${JSON.stringify(feed)}\n`
  writeQueue = writeQueue
    .then(async () => {
      if (feed.updatedAt < lastWrittenAt) return
      await fs.promises.mkdir(path.dirname(filePath), { recursive: true })
      const tmp = path.join(path.dirname(filePath), '.atlas-route.json.tmp')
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
      console.warn('[guide-route] Could not write the route file:', err instanceof Error ? err.message : err)
    })
}

export function flushGuideRoutePersistence(): Promise<void> {
  return writeQueue
}

/** Switches the route off and writes that out, so the mod clears the path when Atlas stops. */
export function clearGuideRouteFeed(): Promise<void> {
  if (current.active) setGuideRouteFeed(inactiveFeed())
  if (staleTimer) clearTimeout(staleTimer)
  staleTimer = null
  return writeQueue
}

export function resetGuideRouteForTests(): void {
  if (staleTimer) clearTimeout(staleTimer)
  staleTimer = null
  current = { ...inactiveFeed(), seq: 0, updatedAt: 0 }
  comparable = ''
  lastWrittenAt = 0
  lastQueuedAt = 0
  writeQueue = Promise.resolve()
}

/** Handles `GET`/`HEAD`/`POST /api/guide/route`. Returns true if the route matched. */
export async function handleGuideRouteRequest(
  req: http.IncomingMessage,
  res: http.ServerResponse,
  pathname: string,
  getState: () => Promise<RouteContext>,
): Promise<boolean> {
  if (pathname !== GUIDE_ROUTE_PATH) return false
  const method = (req.method || 'GET').toUpperCase()
  if (method === 'GET' || method === 'HEAD') {
    sendJson(res, 200, current, method === 'HEAD')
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
    body = await readJsonBody(req, MAX_ROUTE_BODY_BYTES)
  } catch (err) {
    sendJson(res, err instanceof PayloadTooLargeError ? 413 : 400, {
      error: err instanceof PayloadTooLargeError ? 'Payload too large' : 'Invalid JSON body',
    })
    return true
  }
  const post = parseRoutePost(body)
  if (!post) {
    sendJson(res, 400, { error: 'Invalid route' })
    return true
  }
  const built = buildRouteFeed(post, await getState())
  if (!built.ok) {
    sendJson(res, 409, { error: built.reason })
    return true
  }
  const feed = setGuideRouteFeed(built.feed)
  sendJson(res, 200, { seq: feed.seq, active: feed.active, points: feed.points.length, turns: feed.turns.length })
  return true
}
