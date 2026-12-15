// Pure geometry for the route guide: no game calls here, so it can be tested anywhere.
// World X runs east and Z south (seen from above, like Ocarina Atlas's zone maps); Y is up. Metres.

export type XZ = { x: number; z: number };

export type RouteTurn = { index: number; at: XZ; direction: "left" | "right"; angle: number };

export type RouteFile = {
  seq: number;
  updatedAt: number;
  active: boolean;
  zone: string | null;
  points: XZ[];
  turns: RouteTurn[];
  target: (XZ & { kind: "exit" | "pin" }) | null;
  label: string | null;
  player: { x: number; y: number; z: number } | null;
};

export type Closest = {
  /** Index of the segment's first point. */
  segment: number;
  /** How far along that segment, 0 to 1. */
  t: number;
  at: XZ;
  /** Distance from the asked point to the path. */
  distance: number;
  /** Distance along the path from its start to `at`. */
  along: number;
};

export type Placement = { at: XZ; yaw: number };

const num = (v: unknown): v is number => typeof v === "number" && Number.isFinite(v);
const isXZ = (v: unknown): v is XZ =>
  typeof v === "object" && v !== null && num((v as XZ).x) && num((v as XZ).z);

/** Checks the file Ocarina Atlas writes. Anything unexpected reads as no route. */
export function parseRouteFile(value: unknown): RouteFile | null {
  if (typeof value !== "object" || value === null || Array.isArray(value)) return null;
  const v = value as Record<string, unknown>;
  if (v.version !== 1 || !num(v.seq) || !num(v.updatedAt) || typeof v.active !== "boolean") return null;
  const points = Array.isArray(v.points) ? v.points.filter(isXZ).map((p) => ({ x: p.x, z: p.z })) : [];
  const turns: RouteTurn[] = [];
  if (Array.isArray(v.turns)) {
    for (const t of v.turns) {
      if (typeof t !== "object" || t === null) continue;
      const r = t as Record<string, unknown>;
      if (!num(r.index) || !isXZ(r.at) || (r.direction !== "left" && r.direction !== "right") || !num(r.angle)) continue;
      if (r.index <= 0 || r.index >= points.length - 1) continue;
      turns.push({ index: r.index, at: { x: r.at.x, z: r.at.z }, direction: r.direction, angle: r.angle });
    }
  }
  const t = v.target as Record<string, unknown> | null | undefined;
  const kind = t?.kind;
  const target: RouteFile["target"] =
    t && isXZ(t) && (kind === "exit" || kind === "pin") ? { x: t.x, z: t.z, kind: kind as "exit" | "pin" } : null;
  const p = v.player as Record<string, unknown> | null | undefined;
  const player = p && num(p.x) && num(p.y) && num(p.z) ? { x: p.x, y: p.y, z: p.z } : null;
  return {
    seq: v.seq,
    updatedAt: v.updatedAt,
    active: v.active && points.length >= 2,
    zone: typeof v.zone === "string" ? v.zone : null,
    points,
    turns,
    target,
    label: typeof v.label === "string" ? v.label.slice(0, 120) : null,
    player,
  };
}

const dist = (a: XZ, b: XZ) => Math.hypot(b.x - a.x, b.z - a.z);

/** Where on the path a point is nearest. */
export function closestOnPath(points: readonly XZ[], p: XZ): Closest | null {
  if (points.length === 0) return null;
  if (points.length === 1) return { segment: 0, t: 0, at: points[0]!, distance: dist(points[0]!, p), along: 0 };
  let best: Closest | null = null;
  let along = 0;
  for (let i = 0; i < points.length - 1; i++) {
    const a = points[i]!;
    const b = points[i + 1]!;
    const dx = b.x - a.x;
    const dz = b.z - a.z;
    const len2 = dx * dx + dz * dz;
    const t = len2 === 0 ? 0 : Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.z - a.z) * dz) / len2));
    const at = { x: a.x + dx * t, z: a.z + dz * t };
    const d = dist(at, p);
    // Ties go to the later segment, so standing on a corner counts as past it.
    if (!best || d <= best.distance + 1e-9) best = { segment: i, t, at, distance: d, along: along + Math.sqrt(len2) * t };
    along += Math.sqrt(len2);
  }
  return best;
}

/** The path from the point nearest `p` onward, cut after `maxAhead` metres. */
export function aheadPath(points: readonly XZ[], p: XZ, maxAhead: number): XZ[] {
  const near = closestOnPath(points, p);
  if (!near || points.length < 2) return [];
  const out: XZ[] = [near.at];
  let left = maxAhead;
  let from = near.at;
  for (let i = near.segment + 1; i < points.length && left > 0; i++) {
    const to = points[i]!;
    const d = dist(from, to);
    if (d >= left) {
      const k = left / d;
      out.push({ x: from.x + (to.x - from.x) * k, z: from.z + (to.z - from.z) * k });
      left = 0;
      break;
    }
    if (d > 0) out.push(to);
    left -= d;
    from = to;
  }
  return out.length >= 2 ? out : [];
}

/**
 * The facing that turns a model's +z front toward `to`, in degrees, as an actor's yaw. A yaw of 90 is taken to turn
 * +z toward +x (a turn about +y); if the game turns the other way, `flip` mirrors it.
 */
export function yawOf(from: XZ, to: XZ, flip = false): number {
  const deg = (Math.atan2(to.x - from.x, to.z - from.z) * 180) / Math.PI;
  const yaw = flip ? -deg : deg;
  return Math.round(((yaw % 360) + 360) % 360 * 10) / 10;
}

/** Tiles for the painted lane: one every `spacing` metres along the path, each facing along it. */
export function laneTiles(path: readonly XZ[], spacing: number, flip = false): Placement[] {
  const tiles: Placement[] = [];
  if (path.length < 2 || spacing <= 0) return tiles;
  let next = spacing / 2;
  let walked = 0;
  for (let i = 0; i < path.length - 1; i++) {
    const a = path[i]!;
    const b = path[i + 1]!;
    const len = dist(a, b);
    if (len === 0) continue;
    const yaw = yawOf(a, b, flip);
    while (next <= walked + len) {
      const k = (next - walked) / len;
      tiles.push({ at: { x: a.x + (b.x - a.x) * k, z: a.z + (b.z - a.z) * k }, yaw });
      next += spacing;
    }
    walked += len;
  }
  return tiles;
}

/** The turns still ahead of `p`, nearest first, with how far along the path each is. */
export function upcomingTurns(
  points: readonly XZ[],
  turns: readonly RouteTurn[],
  p: XZ,
  maxAhead: number,
): { turn: RouteTurn; ahead: number }[] {
  const near = closestOnPath(points, p);
  if (!near) return [];
  const out: { turn: RouteTurn; ahead: number }[] = [];
  for (const turn of turns) {
    if (turn.index <= near.segment) continue;
    let ahead = dist(near.at, points[near.segment + 1]!);
    for (let i = near.segment + 1; i < turn.index; i++) ahead += dist(points[i]!, points[i + 1]!);
    if (ahead <= maxAhead) out.push({ turn, ahead });
  }
  return out.sort((a, b) => a.ahead - b.ahead);
}

/**
 * Where the turn chevrons go: `count` of them in a row just past the corner, along the way out, all pointing that
 * way. They stand where the player looks while walking up to the turn.
 */
export function chevronPlacements(
  points: readonly XZ[],
  turn: RouteTurn,
  count: number,
  gap: number,
  flip = false,
): Placement[] {
  const corner = points[turn.index];
  const out = points[turn.index + 1];
  if (!corner || !out) return [];
  const len = dist(corner, out);
  if (len === 0) return [];
  const yaw = yawOf(corner, out, flip);
  const ux = (out.x - corner.x) / len;
  const uz = (out.z - corner.z) / len;
  // Keep the row on the way out, squeezed if that leg is short.
  const step = Math.min(gap, len / (count + 0.5));
  const placements: Placement[] = [];
  for (let i = 0; i < count; i++) {
    const d = step * (i + 0.75);
    placements.push({ at: { x: corner.x + ux * d, z: corner.z + uz * d }, yaw });
  }
  return placements;
}

/** Whether Atlas wrote the route recently enough to trust. Atlas rewrites a live route every few seconds. */
export function isFresh(updatedAt: number, now: number | null, maxAgeMs: number): boolean {
  if (now === null) return true;
  return now - updatedAt <= maxAgeMs;
}

/** A key for caching ground heights on a grid of `cell` metres. */
export function heightKey(at: XZ, cell = 0.5): string {
  return `${Math.round(at.x / cell)},${Math.round(at.z / cell)}`;
}

/** A gentle pulse between `low` and 1, `period` seconds long. */
export function pulse(seconds: number, period = 1.2, low = 0.45): number {
  const s = 0.5 + 0.5 * Math.sin((seconds / period) * Math.PI * 2);
  return low + (1 - low) * s;
}

/** `#rrggbb` with an alpha from 0 to 1, as `#rrggbbaa`. */
export function withAlpha(rgb: string, alpha: number): string {
  const a = Math.max(0, Math.min(255, Math.round(alpha * 255)));
  return `${rgb}${a.toString(16).padStart(2, "0")}`;
}
