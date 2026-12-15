import { EventEmitter } from 'node:events'
import fs from 'node:fs'
import type http from 'node:http'
import os from 'node:os'
import path from 'node:path'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import {
  buildRouteFeed,
  clearGuideRouteFeed,
  dedupePoints,
  findTurns,
  flushGuideRoutePersistence,
  getGuideRouteFeed,
  GUIDE_ROUTE_PATH,
  handleGuideRouteRequest,
  MAX_ROUTE_BODY_BYTES,
  parseRoutePost,
  resetGuideRouteForTests,
  resolveRouteFilePath,
  ROUTE_STALE_MS,
  type RouteContext,
} from './guide-route-server'
import { placesById, projectToPlaceMap, unprojectFromPlaceMap } from './lichii/coordinate-projection'

const kokiri = placesById.get('kokiri')!
const market = placesById.get('ciudadela')!

const liveKokiri: RouteContext = {
  scene: 'KokiriForest',
  placeSlug: 'kokiri-forest',
  mapId: 'principal',
  position: { x: 10, y: 1.5, z: -4, yaw: 0 },
}

function mockReq(method: string, body?: string, headers?: http.IncomingHttpHeaders): http.IncomingMessage {
  const req = new EventEmitter() as http.IncomingMessage
  req.method = method
  req.headers = headers ?? (body !== undefined ? { 'content-type': 'application/json' } : {})
  req.destroy = (() => req) as typeof req.destroy
  queueMicrotask(() => {
    if (body !== undefined) req.emit('data', Buffer.from(body))
    req.emit('end')
  })
  return req
}

function mockRes() {
  const res = {
    statusCode: 0,
    headers: {} as Record<string, string>,
    body: '',
    headersSent: false,
    setHeader(name: string, value: string) {
      res.headers[name.toLowerCase()] = value
    },
    writeHead(status: number, headers: Record<string, string>) {
      res.statusCode = status
      for (const [k, v] of Object.entries(headers)) res.headers[k.toLowerCase()] = v
      res.headersSent = true
    },
    end(chunk?: string) {
      res.body = chunk ?? ''
    },
  }
  return res
}

async function call(method: string, body?: unknown, state: RouteContext = liveKokiri, headers?: http.IncomingHttpHeaders) {
  const res = mockRes()
  const handled = await handleGuideRouteRequest(
    mockReq(method, body === undefined ? undefined : typeof body === 'string' ? body : JSON.stringify(body), headers),
    res as unknown as http.ServerResponse,
    GUIDE_ROUTE_PATH,
    async () => state,
  )
  return { handled, status: res.statusCode, json: res.body ? JSON.parse(res.body) : null }
}

const validPost = {
  active: true,
  zone: 'kokiri-forest',
  mapId: 'principal',
  points: [
    { x: 0.5, y: 0.5 },
    { x: 0.6, y: 0.5 },
    { x: 0.6, y: 0.6 },
  ],
  target: 'exit',
  label: 'Exit to the Lost Woods',
  step: null,
}

describe('unprojectFromPlaceMap', () => {
  it('undoes projectToPlaceMap inside the map', () => {
    for (const [x, z] of [
      [0, 0],
      [25.5, -40.25],
      [-60, 30],
    ] as const) {
      const fraction = projectToPlaceMap('KokiriForest', kokiri, 'principal', x, z)!
      const back = unprojectFromPlaceMap('KokiriForest', kokiri, 'principal', fraction)!
      // The forward projection rounds to 4 decimals, so allow a little slack.
      expect(back.x).toBeCloseTo(x, 0)
      expect(back.z).toBeCloseTo(z, 0)
    }
  })

  it('handles maps with explicit calibration', () => {
    const fraction = projectToPlaceMap('Market', market, 'adulto', 47.21, -33.14)!
    const back = unprojectFromPlaceMap('Market', market, 'adulto', fraction)!
    expect(back.x).toBeCloseTo(47.21, 0)
    expect(back.z).toBeCloseTo(-33.14, 0)
  })

  it('returns null for unknown scenes and bad input', () => {
    expect(unprojectFromPlaceMap('NoSuchScene', kokiri, 'principal', { x: 0.5, y: 0.5 })).toBeNull()
    expect(unprojectFromPlaceMap('KokiriForest', kokiri, null, { x: 0.5, y: 0.5 })).toBeNull()
    expect(unprojectFromPlaceMap('KokiriForest', kokiri, 'principal', { x: Number.NaN, y: 0.5 })).toBeNull()
  })
})

describe('parseRoutePost', () => {
  it('accepts a valid route and an off switch', () => {
    expect(parseRoutePost(validPost)).toMatchObject({ active: true, zone: 'kokiri-forest', target: 'exit' })
    expect(parseRoutePost({ active: false })).toEqual({ active: false })
  })

  it('rejects malformed routes', () => {
    expect(parseRoutePost(null)).toBeNull()
    expect(parseRoutePost([])).toBeNull()
    expect(parseRoutePost({ ...validPost, active: 'yes' })).toBeNull()
    expect(parseRoutePost({ ...validPost, zone: '../etc' })).toBeNull()
    expect(parseRoutePost({ ...validPost, mapId: 'a b' })).toBeNull()
    expect(parseRoutePost({ ...validPost, points: [{ x: 0.5, y: 0.5 }] })).toBeNull()
    expect(parseRoutePost({ ...validPost, points: [{ x: 0.5, y: '1' }, { x: 0.5, y: 0.5 }] })).toBeNull()
    expect(parseRoutePost({ ...validPost, points: [{ x: 9, y: 0.5 }, { x: 0.5, y: 0.5 }] })).toBeNull()
    expect(parseRoutePost({ ...validPost, points: Array(2001).fill({ x: 0.5, y: 0.5 }) })).toBeNull()
    expect(parseRoutePost({ ...validPost, target: 'door' })).toBeNull()
    expect(parseRoutePost({ ...validPost, label: 7 })).toBeNull()
  })

  it('strips control characters and caps text', () => {
    const post = parseRoutePost({ ...validPost, label: 'a\u0000b\nc', step: 'x'.repeat(1000) })
    expect(post && post.active && post.label).toBe('a b c')
    expect(post && post.active && post.step?.length).toBe(400)
  })
})

describe('findTurns', () => {
  it('finds left and right corners with X east and Z south', () => {
    // East, then south (a right turn seen from above), then east again (a left turn).
    const points = [
      { x: 0, z: 0 },
      { x: 10, z: 0 },
      { x: 10, z: 10 },
      { x: 20, z: 10 },
    ]
    expect(findTurns(points)).toEqual([
      { index: 1, at: { x: 10, z: 0 }, direction: 'right', angle: 90 },
      { index: 2, at: { x: 10, z: 10 }, direction: 'left', angle: 90 },
    ])
  })

  it('ignores gentle bends', () => {
    expect(findTurns([{ x: 0, z: 0 }, { x: 10, z: 0 }, { x: 20, z: 2 }])).toEqual([])
  })

  it('drops repeated points', () => {
    expect(dedupePoints([{ x: 0, z: 0 }, { x: 0.01, z: 0 }, { x: 5, z: 0 }])).toEqual([
      { x: 0, z: 0 },
      { x: 5, z: 0 },
    ])
  })
})

describe('buildRouteFeed', () => {
  it('converts a live route to world coordinates with turns and the target', () => {
    const result = buildRouteFeed(parseRoutePost(validPost)!, liveKokiri)
    expect(result.ok).toBe(true)
    if (!result.ok) return
    const { feed } = result
    expect(feed.active).toBe(true)
    expect(feed.scene).toBe('KokiriForest')
    expect(feed.points).toHaveLength(3)
    const start = unprojectFromPlaceMap('KokiriForest', kokiri, 'principal', { x: 0.5, y: 0.5 })!
    expect(feed.points[0]!.x).toBeCloseTo(start.x, 1)
    expect(feed.points[0]!.z).toBeCloseTo(start.z, 1)
    // Map right then map down is east then south: a right turn.
    expect(feed.turns).toHaveLength(1)
    expect(feed.turns[0]).toMatchObject({ index: 1, direction: 'right', angle: 90 })
    expect(feed.target).toMatchObject({ kind: 'exit', x: feed.points[2]!.x, z: feed.points[2]!.z })
    expect(feed.player).toEqual({ x: 10, y: 1.5, z: -4 })
  })

  it('refuses a route for a map the player is not on', () => {
    expect(buildRouteFeed(parseRoutePost({ ...validPost, zone: 'lost-woods' })!, liveKokiri).ok).toBe(false)
    expect(buildRouteFeed(parseRoutePost(validPost)!, { ...liveKokiri, scene: null }).ok).toBe(false)
  })
})

describe('guide route endpoint', () => {
  let dir: string
  beforeEach(() => {
    resetGuideRouteForTests()
    dir = fs.mkdtempSync(path.join(os.tmpdir(), 'atlas-route-'))
  })
  afterEach(() => {
    vi.unstubAllEnvs()
    vi.useRealTimers()
    resetGuideRouteForTests()
    fs.rmSync(dir, { recursive: true, force: true })
  })

  it('ignores other paths', async () => {
    const res = mockRes()
    const handled = await handleGuideRouteRequest(mockReq('GET'), res as unknown as http.ServerResponse, '/api/other', async () => liveKokiri)
    expect(handled).toBe(false)
  })

  it('serves an inactive route before anything is posted', async () => {
    const { status, json } = await call('GET')
    expect(status).toBe(200)
    expect(json).toMatchObject({ version: 1, active: false, seq: 0, points: [] })
  })

  it('stores a posted route and serves it', async () => {
    const posted = await call('POST', validPost)
    expect(posted.status).toBe(200)
    expect(posted.json).toEqual({ seq: 1, active: true, points: 3, turns: 1 })
    const { json } = await call('GET')
    expect(json).toMatchObject({ active: true, seq: 1, zone: 'kokiri-forest', label: 'Exit to the Lost Woods' })
    // The same route again does not bump seq.
    expect((await call('POST', validPost)).json.seq).toBe(1)
    expect((await call('POST', { active: false })).json).toMatchObject({ seq: 2, active: false })
  })

  it('rejects bad requests', async () => {
    expect((await call('PUT', validPost)).status).toBe(405)
    expect((await call('POST', validPost, liveKokiri, { 'content-type': 'text/plain' })).status).toBe(415)
    expect(
      (await call('POST', validPost, liveKokiri, { 'content-type': 'application/json', origin: 'https://evil.example', host: 'localhost:3000' }))
        .status,
    ).toBe(403)
    expect((await call('POST', '{nope')).status).toBe(400)
    expect((await call('POST', { active: true })).status).toBe(400)
    expect((await call('POST', 'x'.repeat(MAX_ROUTE_BODY_BYTES + 1))).status).toBe(413)
    expect((await call('POST', { ...validPost, zone: 'lost-woods' })).status).toBe(409)
    expect(getGuideRouteFeed().active).toBe(false)
  })

  it('switches a route off when nobody refreshes it', async () => {
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'Date'] })
    await call('POST', validPost)
    expect(getGuideRouteFeed().active).toBe(true)
    vi.advanceTimersByTime(ROUTE_STALE_MS + 10)
    expect(getGuideRouteFeed().active).toBe(false)
  })

  it('writes no file unless a mod folder is set up', async () => {
    vi.stubEnv('OCARINA_ATLAS_ROUTE_MOD_DIR', '')
    expect(resolveRouteFilePath()).toBeNull()
    vi.stubEnv('OCARINA_ATLAS_ROUTE_MOD_DIR', dir)
    // A folder without mod.toml is not a mod folder.
    expect(resolveRouteFilePath()).toBeNull()
    await call('POST', validPost)
    await flushGuideRoutePersistence()
    expect(fs.readdirSync(dir)).toEqual([])
  })

  it('writes the route into the mod folder when set up, and clears it on shutdown', async () => {
    fs.writeFileSync(path.join(dir, 'mod.toml'), 'id = "local/test"\n')
    vi.stubEnv('OCARINA_ATLAS_ROUTE_MOD_DIR', dir)
    const file = path.join(dir, 'src', 'atlas-route.json')
    expect(resolveRouteFilePath()).toBe(file)
    await call('POST', validPost)
    await flushGuideRoutePersistence()
    const written = JSON.parse(fs.readFileSync(file, 'utf8'))
    expect(written).toMatchObject({ version: 1, active: true, seq: 1, zone: 'kokiri-forest' })
    expect(written.points).toHaveLength(3)
    expect(fs.readdirSync(path.join(dir, 'src'))).toEqual(['atlas-route.json'])
    await clearGuideRouteFeed()
    expect(JSON.parse(fs.readFileSync(file, 'utf8'))).toMatchObject({ active: false, seq: 2 })
  })
})
