// Makes the route guide's pictures and its lane model, with nothing but Node itself:
//   node longshot-mod/tools/build-assets.mjs
// Writes images/chevrons-right.png, images/chevrons-left.png, images/target.png, the map markers' pictures
// (images/quest-target.png, images/item-*.png) and models/lane.glb.
// The files are committed, so this only needs running again to change how they look.
import { mkdirSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { deflateSync } from 'node:zlib'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')

// The lane's blue, close to the blue of a driver-assist display.
const BLUE = [47, 140, 255]

// ---------- PNG ----------
const crcTable = new Uint32Array(256).map((_, n) => {
  let c = n
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1
  return c >>> 0
})
function crc32(buf) {
  let c = 0xffffffff
  for (const b of buf) c = crcTable[(c ^ b) & 0xff] ^ (c >>> 8)
  return (c ^ 0xffffffff) >>> 0
}
function chunk(type, data) {
  const len = Buffer.alloc(4)
  len.writeUInt32BE(data.length)
  const body = Buffer.concat([Buffer.from(type, 'ascii'), data])
  const crc = Buffer.alloc(4)
  crc.writeUInt32BE(crc32(body))
  return Buffer.concat([len, body, crc])
}
/** RGBA pixels (width*height*4, 0-255) to a PNG file. */
function png(width, height, rgba) {
  const ihdr = Buffer.alloc(13)
  ihdr.writeUInt32BE(width, 0)
  ihdr.writeUInt32BE(height, 4)
  ihdr[8] = 8 // bit depth
  ihdr[9] = 6 // RGBA
  const raw = Buffer.alloc((width * 4 + 1) * height)
  for (let y = 0; y < height; y++) {
    raw[y * (width * 4 + 1)] = 0 // no filter
    Buffer.from(rgba.buffer, rgba.byteOffset + y * width * 4, width * 4).copy(raw, y * (width * 4 + 1) + 1)
  }
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk('IHDR', ihdr),
    chunk('IDAT', deflateSync(raw, { level: 9 })),
    chunk('IEND', Buffer.alloc(0)),
  ])
}

const clamp01 = (v) => Math.max(0, Math.min(1, v))
const smooth = (e0, e1, v) => {
  const t = clamp01((v - e0) / (e1 - e0))
  return t * t * (3 - 2 * t)
}
function segDist(px, py, ax, ay, bx, by) {
  const dx = bx - ax
  const dy = by - ay
  const t = clamp01(((px - ax) * dx + (py - ay) * dy) / (dx * dx + dy * dy))
  return Math.hypot(px - (ax + dx * t), py - (ay + dy * t))
}

/**
 * Three glowing chevrons, ">>>" (or "<<<"): a white core, a blue body and a soft blue glow, on a clear background.
 * The billboard draws it in the colour it is given, so the mod can pulse it.
 */
function chevrons(left) {
  const W = 384
  const H = 160
  const px = new Uint8ClampedArray(W * H * 4)
  const core = 7
  const body = 15
  const glow = 30
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const sx = left ? W - 1 - x : x
      let d = Infinity
      for (let i = 0; i < 3; i++) {
        const x0 = 70 + i * 100
        const tipX = x0 + 62
        d = Math.min(d, segDist(sx, y, x0, 28, tipX, H / 2), segDist(sx, y, tipX, H / 2, x0, H - 28))
      }
      const bodyA = 1 - smooth(body - 2, body + 1, d)
      const glowA = 0.55 * (1 - smooth(body, glow, d)) ** 1.6
      const coreA = 1 - smooth(core - 2, core + 1, d)
      const a = Math.max(bodyA, glowA)
      if (a <= 0) continue
      // White at the core, blue elsewhere.
      const w = coreA * 0.85
      const o = (y * W + x) * 4
      px[o] = BLUE[0] + (255 - BLUE[0]) * w
      px[o + 1] = BLUE[1] + (255 - BLUE[1]) * w
      px[o + 2] = BLUE[2] + (255 - BLUE[2]) * w
      px[o + 3] = 255 * a
    }
  }
  return png(W, H, px)
}

/** A round pin for where the route ends: a blue disc with a white ring and a soft glow. */
function target() {
  const S = 128
  const px = new Uint8ClampedArray(S * S * 4)
  const c = (S - 1) / 2
  for (let y = 0; y < S; y++) {
    for (let x = 0; x < S; x++) {
      const r = Math.hypot(x - c, y - c)
      const disc = 1 - smooth(34, 37, r)
      const ring = (1 - smooth(4, 6.5, Math.abs(r - 30))) * disc
      const glow = 0.5 * (1 - smooth(36, 62, r)) ** 1.5
      const a = Math.max(disc * 0.95, glow)
      if (a <= 0) continue
      const w = ring
      const o = (y * S + x) * 4
      px[o] = BLUE[0] + (255 - BLUE[0]) * w
      px[o + 1] = BLUE[1] + (255 - BLUE[1]) * w
      px[o + 2] = BLUE[2] + (255 - BLUE[2]) * w
      px[o + 3] = 255 * a
    }
  }
  return png(S, S, px)
}

/**
 * The lane's texture, across its width (u) and along it (v): a see-through blue fill with a brighter edge line on
 * each side, fading to nothing at the very edge. Even along its length, so tiles laid end to end read as one lane.
 */
function laneTexture() {
  const W = 64
  const H = 8
  const px = new Uint8ClampedArray(W * H * 4)
  for (let x = 0; x < W; x++) {
    const u = (x + 0.5) / W // 0..1 across
    const e = Math.min(u, 1 - u) // 0 at the edge, 0.5 in the middle
    const fill = 0.32
    const line = 1 - smooth(0.0, 0.05, Math.abs(e - 0.09))
    const fadeOut = smooth(0.0, 0.04, e)
    const a = Math.max(fill * smooth(0.06, 0.12, e), 0.9 * line) * fadeOut
    const w = line * 0.35
    for (let y = 0; y < H; y++) {
      const o = (y * W + x) * 4
      px[o] = BLUE[0] + (255 - BLUE[0]) * w
      px[o + 1] = BLUE[1] + (255 - BLUE[1]) * w
      px[o + 2] = BLUE[2] + (255 - BLUE[2]) * w
      px[o + 3] = 255 * a
    }
  }
  return png(W, H, px)
}

// ---------- glTF ----------
/**
 * A flat quad lying on y = 0, `width` across x and `length` along z, centred on its origin, facing up, with a
 * blended PNG texture: one tile of the painted lane. Its front (+z) is along the lane.
 */
function laneGlb(width, length, texture) {
  const hw = width / 2
  const hl = length / 2
  const positions = new Float32Array([-hw, 0, -hl, -hw, 0, hl, hw, 0, hl, hw, 0, -hl])
  const normals = new Float32Array([0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0])
  const uvs = new Float32Array([0, 1, 0, 0, 1, 0, 1, 1])
  // Counter-clockwise seen from above, so the front faces point up.
  const indices = new Uint16Array([0, 1, 2, 0, 2, 3])

  const parts = []
  let offset = 0
  const views = []
  function addView(buf, target) {
    const pad = (4 - (offset % 4)) % 4
    if (pad) {
      parts.push(Buffer.alloc(pad))
      offset += pad
    }
    const view = { buffer: 0, byteOffset: offset, byteLength: buf.length }
    if (target) view.target = target
    views.push(view)
    parts.push(buf)
    offset += buf.length
    return views.length - 1
  }
  const asBuf = (arr) => Buffer.from(arr.buffer, arr.byteOffset, arr.byteLength)
  const vPos = addView(asBuf(positions), 34962)
  const vNor = addView(asBuf(normals), 34962)
  const vUv = addView(asBuf(uvs), 34962)
  const vIdx = addView(asBuf(indices), 34963)
  const vImg = addView(texture)
  const tail = (4 - (offset % 4)) % 4
  if (tail) parts.push(Buffer.alloc(tail))
  const bin = Buffer.concat(parts)

  const gltf = {
    asset: { version: '2.0', generator: 'ocarina-atlas route guide build-assets.mjs' },
    scene: 0,
    scenes: [{ nodes: [0] }],
    nodes: [{ mesh: 0, name: 'lane' }],
    meshes: [
      {
        name: 'lane',
        primitives: [{ attributes: { POSITION: 0, NORMAL: 1, TEXCOORD_0: 2 }, indices: 3, material: 0, mode: 4 }],
      },
    ],
    materials: [
      {
        name: 'lane',
        pbrMetallicRoughness: { baseColorFactor: [1, 1, 1, 1], baseColorTexture: { index: 0 }, metallicFactor: 0, roughnessFactor: 1 },
        alphaMode: 'BLEND',
        doubleSided: true,
      },
    ],
    textures: [{ sampler: 0, source: 0 }],
    samplers: [{ magFilter: 9729, minFilter: 9729, wrapS: 33071, wrapT: 10497 }],
    images: [{ bufferView: vImg, mimeType: 'image/png' }],
    accessors: [
      { bufferView: vPos, componentType: 5126, count: 4, type: 'VEC3', min: [-hw, 0, -hl], max: [hw, 0, hl] },
      { bufferView: vNor, componentType: 5126, count: 4, type: 'VEC3' },
      { bufferView: vUv, componentType: 5126, count: 4, type: 'VEC2' },
      { bufferView: vIdx, componentType: 5123, count: 6, type: 'SCALAR' },
    ],
    bufferViews: views,
    buffers: [{ byteLength: bin.length }],
  }
  let json = Buffer.from(JSON.stringify(gltf), 'utf8')
  const jpad = (4 - (json.length % 4)) % 4
  if (jpad) json = Buffer.concat([json, Buffer.alloc(jpad, 0x20)])

  const header = Buffer.alloc(12)
  header.writeUInt32LE(0x46546c67, 0) // "glTF"
  header.writeUInt32LE(2, 4)
  header.writeUInt32LE(12 + 8 + json.length + 8 + bin.length, 8)
  const jsonHead = Buffer.alloc(8)
  jsonHead.writeUInt32LE(json.length, 0)
  jsonHead.writeUInt32LE(0x4e4f534a, 4) // "JSON"
  const binHead = Buffer.alloc(8)
  binHead.writeUInt32LE(bin.length, 0)
  binHead.writeUInt32LE(0x004e4942, 4) // "BIN\0"
  return Buffer.concat([header, jsonHead, json, binHead, bin])
}

/**
 * A map marker's picture: a disc in one colour with a white ring, and with `dot` a white centre (the quest items,
 * so they stand out from the Atlas items). The game puts its own tick over a done one.
 */
function marker(rgb, dot) {
  const S = 64
  const px = new Uint8ClampedArray(S * S * 4)
  const c = (S - 1) / 2
  for (let y = 0; y < S; y++) {
    for (let x = 0; x < S; x++) {
      const r = Math.hypot(x - c, y - c)
      const disc = 1 - smooth(26, 28.5, r)
      if (disc <= 0) continue
      const ring = 1 - smooth(2.5, 4, Math.abs(r - 24))
      const centre = dot ? 1 - smooth(7, 9, r) : 0
      const w = Math.max(ring, centre)
      const o = (y * S + x) * 4
      px[o] = rgb[0] + (255 - rgb[0]) * w
      px[o + 1] = rgb[1] + (255 - rgb[1]) * w
      px[o + 2] = rgb[2] + (255 - rgb[2]) * w
      px[o + 3] = 255 * disc
    }
  }
  return png(S, S, px)
}

function write(rel, data) {
  const file = join(root, rel)
  mkdirSync(dirname(file), { recursive: true })
  writeFileSync(file, data)
  console.log(`${rel}  ${data.length} bytes`)
}

write('images/chevrons-right.png', chevrons(false))
write('images/chevrons-left.png', chevrons(true))
write('images/target.png', target())
write('images/quest-target.png', marker([255, 140, 26], true))
write('images/item-skulltula.png', marker([214, 170, 40], false))
write('images/item-heart.png', marker([226, 64, 82], false))
write('images/item-container.png', marker([160, 30, 60], false))
write('images/item-bean.png', marker([92, 170, 60], false))
write('images/item-fairy.png', marker([226, 120, 200], false))
write('images/item-bottle.png', marker([70, 150, 230], false))
// 1 m wide, 0.5 m long: the mod lays one every 0.5 m, end to end. Short, so a tile on a slope stays near the ground.
write('models/lane.glb', laneGlb(1.0, 0.5, laneTexture()))
