// Atlas Route Guide: draws Ocarina Atlas's walkthrough route inside the game.
//
// Ocarina Atlas writes the route it shows on its map to src/atlas-route.json in this folder (in the game's own
// coordinates, metres), and this mod reads that file twice a second. It draws:
//   - a painted blue lane on the ground ahead of Link, following the route and the ground's height;
//   - glowing ">>>" chevrons standing at each turn ahead, pointing the way to turn;
//   - a pin with the destination's name where the route ends.
// It only reads the game's state and draws its own shapes. It writes nothing to the game, its memory or its saves.
//
// Nothing here has been seen in a game run yet. Two things a first run has to confirm, both logged:
//   - that Atlas's positions are the game's metres (the log compares where each says Link is);
//   - which way a model's yaw turns (FLIP_YAW below): the lane tiles on a diagonal stretch should run along the route.

import game from "longshot/game";
import player from "longshot/player";
import gfx from "longshot/gfx";
import nav from "longshot/nav";
import files from "longshot/files";
import time from "longshot/time";
import log from "longshot/log";
import { NotFoundError } from "longshot";
import {
  aheadPath,
  chevronPlacements,
  closestOnPath,
  heightKey,
  laneTiles,
  parseRouteFile,
  pulse,
  upcomingTurns,
  withAlpha,
  type RouteFile,
  type XZ,
} from "./route-geometry.ts";
import { startQuestGuide } from "./quest-guide.tsx";

// ---- Settings: change here, save, and Longshot reloads the mod. ----

/** Set to true if the lane tiles on a diagonal stretch cross the route instead of running along it. */
const FLIP_YAW = false;
/** How far ahead of Link the lane is painted, in metres. */
const LANE_AHEAD = 40;
/** One lane tile every this many metres (the tile model is 0.5 m long). */
const LANE_SPACING = 0.5;
/** The lane starts this far in front of Link, so it does not paint over him. */
const LANE_START = 0.6;
/** The lane floats this far over the ground, so the ground does not cut it. */
const LANE_LIFT = 0.06;
/** Turns farther ahead than this get no chevrons yet. */
const TURN_AHEAD = 30;
/** How many turns ahead show chevrons at once. */
const TURNS_SHOWN = 2;
/** The chevrons' height, in metres, and how high their bottom edge stands over the ground. */
const CHEVRON_SIZE = 0.75;
const CHEVRON_LIFT = 0.5;
/** Hide everything when Link is farther than this from the route (another map, or the route is stale). */
const MAX_OFF_ROUTE = 25;
/** Hide everything when Atlas has not rewritten the route for this long (Atlas rewrites it every 5 s). */
const STALE_MS = 20_000;
/** Hide for this long after a map loads, until Atlas has caught up with the new map. */
const AFTER_LOAD_MS = 2_500;
/** Ground height lookups asked per tick (the game allows 64 a frame). */
const HEIGHT_QUERIES_PER_TICK = 16;
/** Ground height lookups waiting on the game at once, at most. */
const MAX_PENDING_HEIGHTS = 32;

const BLUE = "#2f8cff";
const ROUTE_FILE = "src/atlas-route.json";

// ---- State ----

type Shape = ReturnType<typeof gfx.world.line>;
type Model = Awaited<ReturnType<typeof gfx.model>>;

let route: RouteFile | null = null;
let routeUpdatedAt = -1;
let routeSeenAt = 0; // time.now() when updatedAt last changed
let loggedSeq = -1;
let hiddenUntil = 0;
let lastReadError = "";

let laneModel: Model | null = null;
let laneModelFailed = false;
const laneShapes: Shape[] = [];
const laneLines: Shape[] = [];
const chevronShapes: { left: Shape | null; right: Shape | null }[] = [];
let targetPin: Shape | null = null;
let targetRing: Shape | null = null;
let targetLabel: Shape | null = null;
let targetLabelText = "";
let visibleNow = false;

/** Ground heights by grid cell. A miss is kept as null so it is not asked again at once. */
const heights = new Map<string, number | null>();
const pending = new Set<string>();
let navWorks = true;
/** True from a map's load starting until it ends: the mod asks the game nothing then. */
let loading = false;
/** Counts map loads, so a height that comes back after the map changed is dropped. */
let mapEpoch = 0;
/** When the ground check for the current route was logged (its seq), and when the route was first seen. */
let groundLoggedSeq = -1;
let routeFirstSeenAt = 0;

// ---- Reading Atlas's file ----

async function readRoute(): Promise<void> {
  if (loading) return;
  try {
    const parsed = parseRouteFile(await files.json(ROUTE_FILE));
    lastReadError = "";
    if (!parsed) return;
    if (parsed.updatedAt !== routeUpdatedAt) {
      routeUpdatedAt = parsed.updatedAt;
      routeSeenAt = time.now();
    }
    if (!route || parsed.zone !== route.zone) heights.clear();
    route = parsed;
  } catch (e) {
    if (e instanceof NotFoundError) {
      route = null;
      return;
    }
    // A file caught half-written, or read while Atlas renames it: keep the last route and try again.
    const msg = String(e);
    if (msg !== lastReadError) log.warn(`Atlas Route Guide: could not read ${ROUTE_FILE}: ${msg}`);
    lastReadError = msg;
  }
}

// ---- Ground heights ----

function cachedHeight(at: XZ): number | null | undefined {
  return heights.get(heightKey(at));
}

function askHeight(at: XZ, nearY: number, budget: { left: number }): void {
  if (!navWorks || loading || budget.left <= 0 || pending.size >= MAX_PENDING_HEIGHTS) return;
  const key = heightKey(at);
  if (heights.has(key) || pending.has(key)) return;
  budget.left--;
  pending.add(key);
  const epoch = mapEpoch;
  nav
    .closest({ x: at.x, y: nearY + 1, z: at.z }, { radius: 4 })
    .then((p) => {
      if (epoch !== mapEpoch) return;
      // Keep the floor only when it is right under the point, not a ledge beside it.
      const ok = p && Math.hypot(p.position.x - at.x, p.position.z - at.z) < 1.5;
      heights.set(key, ok ? p.position.y : null);
    })
    .catch((e: unknown) => {
      if (epoch !== mapEpoch) return;
      if (String(e).includes("NotAvailable")) {
        navWorks = false;
        log.warn("Atlas Route Guide: ground height lookups are not available in this build; the lane follows Link's height.");
      }
      heights.set(key, null);
    })
    .finally(() => pending.delete(key));
  if (heights.size > 20_000) heights.clear();
}

/** Heights for points along a path: a known floor where there is one, else the last one seen, starting at `startY`. */
function groundAlong(points: XZ[], startY: number, budget: { left: number }): number[] {
  const ys: number[] = [];
  let y = startY;
  for (const p of points) {
    const h = cachedHeight(p);
    if (typeof h === "number") y = h;
    else askHeight(p, y, budget);
    ys.push(y);
  }
  return ys;
}

// ---- Shapes ----

function hideAll(): void {
  if (!visibleNow) return;
  for (const s of laneShapes) s.setVisible(false);
  for (const s of laneLines) s.setVisible(false);
  for (const c of chevronShapes) {
    c.left?.setVisible(false);
    c.right?.setVisible(false);
  }
  targetPin?.setVisible(false);
  targetRing?.setVisible(false);
  targetLabel?.setVisible(false);
  visibleNow = false;
}

function laneShape(i: number): Shape | null {
  while (laneModel && laneShapes.length <= i) {
    laneShapes.push(
      gfx.world.model(laneModel, { x: 0, y: -10_000, z: 0 }, { color: withAlpha("#ffffff", 0.9), occlude: "hide", maxDistance: LANE_AHEAD + 20 }),
    );
  }
  return laneShapes[i] ?? null;
}

function laneLine(i: number): Shape {
  while (laneLines.length <= i) {
    laneLines.push(gfx.world.line({ x: 0, y: -10_000, z: 0 }, { x: 0, y: -10_000, z: 0 }, { color: withAlpha(BLUE, 0.8), width: 10, occlude: "hide", maxDistance: LANE_AHEAD + 20 }));
  }
  return laneLines[i]!;
}

function chevronShape(i: number, side: "left" | "right"): Shape {
  while (chevronShapes.length <= i) chevronShapes.push({ left: null, right: null });
  const slot = chevronShapes[i]!;
  let s = slot[side];
  if (!s) {
    s = gfx.world.billboard({ x: 0, y: -10_000, z: 0 }, {
      image: side === "left" ? "images/chevrons-left.png" : "images/chevrons-right.png",
      size: CHEVRON_SIZE,
      color: "#ffffffff",
      occlude: "fade",
      maxDistance: TURN_AHEAD + 30,
    });
    slot[side] = s;
  }
  return s;
}

function drawLane(path: XZ[], playerY: number, budget: { left: number }): void {
  // `path` starts at the point of the route nearest Link. Skip the stretch right at his feet.
  const tiles = laneTiles(path, LANE_SPACING, FLIP_YAW)
    .map((t, i) => ({ ...t, along: (i + 0.5) * LANE_SPACING }))
    .filter((t) => t.along >= LANE_START);
  const ys = groundAlong(tiles.map((t) => t.at), playerY, budget);

  if (laneModel) {
    tiles.forEach((t, i) => {
      const s = laneShape(i);
      if (!s) return;
      // Fade the far end of the lane out.
      const fade = Math.min(1, (LANE_AHEAD - t.along) / (LANE_AHEAD * 0.3));
      s.moveTo({ x: t.at.x, y: ys[i]! + LANE_LIFT, z: t.at.z });
      s.setRotation({ yaw: t.yaw, pitch: 0, roll: 0 });
      s.setStyle({ color: withAlpha("#ffffff", 0.9 * Math.max(0.1, fade)) });
      s.setVisible(true);
    });
    for (let i = tiles.length; i < laneShapes.length; i++) laneShapes[i]!.setVisible(false);
  } else {
    // No model (an older build, or the file was refused): a thick line along the ground instead.
    const pts = path;
    const pys = groundAlong(pts, playerY, budget);
    for (let i = 0; i < pts.length - 1; i++) {
      const a = pts[i]!;
      const b = pts[i + 1]!;
      const s = laneLine(i);
      s.setPoints({ x: a.x, y: pys[i]! + LANE_LIFT, z: a.z }, { x: b.x, y: pys[i + 1]! + LANE_LIFT, z: b.z });
      s.setVisible(true);
    }
    for (let i = Math.max(0, pts.length - 1); i < laneLines.length; i++) laneLines[i]!.setVisible(false);
  }
}

function drawTurns(r: RouteFile, me: XZ, playerY: number, seconds: number, budget: { left: number }): void {
  const ahead = upcomingTurns(r.points, r.turns, me, TURN_AHEAD).slice(0, TURNS_SHOWN);
  const used = new Set<string>();
  ahead.forEach(({ turn, ahead: dist }, i) => {
    // One billboard a turn, a little way along the road out of it, so it stands where Link looks as he walks up.
    const spot = chevronPlacements(r.points, turn, 1, 2.2)[0];
    if (!spot) return;
    const [y] = groundAlong([spot.at], playerY, budget);
    const s = chevronShape(i, turn.direction);
    // Brighter and pulsing as the turn comes near.
    const near = 1 - Math.min(1, dist / TURN_AHEAD);
    const alpha = (0.55 + 0.45 * near) * pulse(seconds, 1.1, 0.55);
    s.moveTo({ x: spot.at.x, y: y! + CHEVRON_LIFT, z: spot.at.z });
    s.setStyle({ color: withAlpha("#ffffff", alpha) });
    s.setVisible(true);
    used.add(`${i}:${turn.direction}`);
  });
  chevronShapes.forEach((c, i) => {
    if (c.left && !used.has(`${i}:left`)) c.left.setVisible(false);
    if (c.right && !used.has(`${i}:right`)) c.right.setVisible(false);
  });
}

function drawTarget(r: RouteFile, playerY: number, seconds: number, budget: { left: number }): void {
  if (!r.target) {
    targetPin?.setVisible(false);
    targetRing?.setVisible(false);
    targetLabel?.setVisible(false);
    return;
  }
  const [y] = groundAlong([r.target], playerY, budget);
  const ground = { x: r.target.x, y: y!, z: r.target.z };
  if (!targetRing) targetRing = gfx.world.circle(ground, 0.9, { color: withAlpha(BLUE, 0.9), width: 4, occlude: "fade", maxDistance: 150 });
  if (!targetPin)
    targetPin = gfx.world.billboard(ground, { image: "images/target.png", size: 0.55, color: "#ffffffff", occlude: "fade", maxDistance: 150 });
  targetRing.moveTo({ x: ground.x, y: ground.y + 0.05, z: ground.z });
  targetRing.setStyle({ color: withAlpha(BLUE, 0.5 + 0.4 * pulse(seconds, 1.6)) });
  targetPin.moveTo({ x: ground.x, y: ground.y + 1.3, z: ground.z });
  targetRing.setVisible(true);
  targetPin.setVisible(true);

  const text = (r.label ?? "").replace(/[^\x20-\xff]/g, "?").slice(0, 60);
  if (text) {
    if (!targetLabel) {
      targetLabel = gfx.world.billboard(ground, { text, size: 0.3, color: "#ffffffff", background: "#0b2a55cc", occlude: "fade", maxDistance: 150 });
      targetLabelText = text;
    } else if (text !== targetLabelText) {
      targetLabel.setText(text);
      targetLabelText = text;
    }
    targetLabel.moveTo({ x: ground.x, y: ground.y + 2.0, z: ground.z });
    targetLabel.setVisible(true);
  } else {
    targetLabel?.setVisible(false);
  }
}

// ---- The tick ----

let lastTick = 0;

function tick(): void {
  const now = time.now();
  if (now - lastTick < 100) return; // ten times a second is plenty for walking speed
  lastTick = now;

  const r = route;
  const me = player.state();
  if (!r || !r.active || !me || !me.position || now < hiddenUntil || now - routeSeenAt > STALE_MS) {
    hideAll();
    return;
  }
  const pos = me.position;
  const here = { x: pos.x, z: pos.z };
  const near = closestOnPath(r.points, here);

  if (r.seq !== loggedSeq) {
    loggedSeq = r.seq;
    routeFirstSeenAt = now;
    const atlas = r.player ? `(${r.player.x.toFixed(2)}, ${r.player.z.toFixed(2)})` : "unknown";
    log.info(
      `Atlas Route Guide: route ${r.seq} in ${r.zone ?? "?"}, ${r.points.length} points, ${r.turns.length} turns. ` +
        `Link per game (${pos.x.toFixed(2)}, ${pos.z.toFixed(2)}), per Atlas ${atlas}; ` +
        `${near ? near.distance.toFixed(1) : "?"} m from the route.`,
    );
  }

  if (!near || near.distance > MAX_OFF_ROUTE) {
    hideAll();
    return;
  }

  visibleNow = true;
  const budget = { left: HEIGHT_QUERIES_PER_TICK };
  const seconds = now / 1000;
  const path = aheadPath(r.points, here, LANE_AHEAD);
  if (path.length < 2) {
    // At the end of the route: only the destination.
    for (const s of laneShapes) s.setVisible(false);
    for (const s of laneLines) s.setVisible(false);
  } else {
    drawLane(path, pos.y, budget);
  }
  drawTurns(r, here, pos.y, seconds, budget);
  drawTarget(r, pos.y, seconds, budget);
  logGround(r.seq, now, pos.y);
}

/** Once a route has been up a few seconds, says how many of its ground heights the game found. */
function logGround(seq: number, now: number, playerY: number): void {
  if (groundLoggedSeq === seq || now - routeFirstSeenAt < 4000) return;
  groundLoggedSeq = seq;
  let found = 0;
  let missed = 0;
  let low = Number.POSITIVE_INFINITY;
  let high = Number.NEGATIVE_INFINITY;
  for (const h of heights.values()) {
    if (typeof h === "number") {
      found++;
      low = Math.min(low, h);
      high = Math.max(high, h);
    } else missed++;
  }
  const range = found ? `, floor from ${low.toFixed(2)} to ${high.toFixed(2)} m (Link at ${playerY.toFixed(2)})` : "";
  log.info(
    `Atlas Route Guide: ground for route ${seq}: ${found} heights found, ${missed} not found${navWorks ? "" : " (lookups unavailable)"}${range}.`,
  );
}

// ---- Start ----

async function start(): Promise<void> {
  try {
    laneModel = await gfx.model("models/lane.glb");
  } catch (e) {
    laneModelFailed = true;
    log.warn(`Atlas Route Guide: the lane model was refused (${String(e)}); drawing the route as a line instead.`);
  }

  await readRoute();
  time.every(0.5, () => {
    void readRoute();
  });

  // During a load the mod asks the game nothing: no file reads, no ground lookups, no drawing.
  game.mapLoading.on(() => {
    loading = true;
    mapEpoch++;
    hiddenUntil = Number.POSITIVE_INFINITY;
    heights.clear();
    hideAll();
  });
  game.mapLoaded.on(() => {
    loading = false;
    hiddenUntil = time.now() + AFTER_LOAD_MS;
  });

  game.update.on(() => {
    try {
      tick();
    } catch (e) {
      log.error(`Atlas Route Guide: ${String(e)}`);
      hideAll();
    }
  });

  log.info(
    `Atlas Route Guide started (${laneModelFailed ? "line lane" : "model lane"}, yaw ${FLIP_YAW ? "flipped" : "as an actor's"}). ` +
      `Waiting for Ocarina Atlas to write ${ROUTE_FILE}.`,
  );

  // The quest guide (markers, tracker, Quest Guide tab, steps window) runs beside the route; a failure in it leaves
  // the route drawing.
  try {
    await startQuestGuide();
  } catch (e) {
    log.error(`Atlas Quest Guide could not start: ${String(e)}`);
  }
}

void start();
