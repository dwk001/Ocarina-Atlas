/** @jsxImportSource longshot/ui */
// Atlas Quest Guide: the quest side of the Atlas mod.
//
// Ocarina Atlas writes the guide it shows (every quest, its steps, the quest and step it is on, the things to find
// for that step, and the Atlas items of the area Link is in) to src/atlas-guide.json, and this part of the mod reads
// it twice a second. From it the mod shows:
//   - quest item markers: each thing the step asks for (each captive Goron) as a marker on the pause map and the
//     minimap, checked off once done;
//   - Atlas items (Gold Skulltulas, Pieces of Heart, Heart Containers, beans, fairies, bottles) on both maps;
//   - a small quest tracker on the HUD: the quest, its next step and "Free the Gorons 3/6";
//   - a "Quest Guide" tab in the pause menu, the home for the steps: Left and Right on the quest switch quests, Up and
//     Down go through its steps, A ticks one off (or back), and Details shows a step whole with where it happens;
//   - the same steps in a window, a backup for a game build without the tab, opened with its key or controller
//     buttons (or the System page's "Quest steps" button).
// The things to find are read from the game's own placements, where the game puts them, and written to the mod's
// storage so Atlas can show them on its map too. Nothing here writes to the game, its memory or its saves.
//
// Nothing here has been seen in a game run yet. What a first run has to confirm is in longshot-mod/README.md.

import * as longshot from "longshot";
import { NotFoundError } from "longshot";
import game, * as gameNs from "longshot/game";
import player from "longshot/player";
import files from "longshot/files";
import time from "longshot/time";
import log from "longshot/log";
import settings, { changed as settingChanged } from "longshot/settings";
import { action, pad } from "longshot/input";
import { read } from "longshot/content";
import { global as store } from "longshot/storage";
import { layer, pageAt } from "longshot/map";
import { Box, Icon, Pressable, Scroll, Text, Window, createPausePage, mount, styles } from "longshot/ui";
import { Button, Choice, Note } from "longshot/ui/kit";
import {
  ITEM_GAME_ICON,
  ITEM_ICONS,
  TARGET_ICON,
  actorSummary,
  formatCount,
  chordHeld,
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
  stepsPadChord,
  stepsView,
  trackerLine,
  wrapText,
  type FoundStore,
  type FoundTarget,
  type GuideDetails,
  type GuideFile,
  type GuideQuest,
  type Placement,
  type StepMarks,
  type StepView,
} from "./quest-model.ts";

const GUIDE_FILE = "src/atlas-guide.json";
/** Each step's full directions, written by Atlas beside the feed. Read again only when the feed names a new one. */
const DETAILS_FILE = "src/atlas-guide-details.json";
/** Atlas rewrites the guide every few seconds while it is open: past this, its markers and tracker are hidden. */
const STALE_MS = 30_000;
/** How near Link has to be to a quest item for the "check off" key to reach it, in metres. */
const CHECK_REACH = 8;

// ---- What the mod knows ----

let guide: GuideFile | null = null;
let details: GuideDetails | null = null;
/** The details file being read, so a slow read is not started twice. */
let detailsReading = "";
let guideSeenAt = 0;
let guideUpdatedAt = -1;
let lastReadError = "";
let mapName: string | null = null;
let loading = false;
/** The quest items found on each map, as Atlas reads them back from the mod's storage. */
let found: FoundStore = readFound();
/** The game's own counts of the quest items done, for targets that have one (the carpenters freed). */
let counts: Record<string, number> = readCounts();
/** The quest the tab and the steps window show, by its place in the guide's list; -1 is the quest the guide is on. */
let viewQuest = -1;
/** The step the steps window shows whole (its Details), or null for the list of steps. */
let detailStep: number | null = null;
/** The step to put the focus on when the list shows again (after Details). */
let focusStep: number | null = null;
/** The steps the player ticked or unticked in the steps window, kept in the mod's storage. */
let marks: StepMarks = readMarks();
/**
 * Counts every redraw. The game draws a component again only when its props change, and these components read the
 * mod's own state rather than props, so each redraw hands them a new `rev`: without it a window mounted before Atlas's
 * guide was read kept showing "Open the walkthrough" for good.
 */
let rev = 0;

const has = (feature: string): boolean => {
  try {
    return longshot.has(feature);
  } catch {
    return false;
  }
};

const setting = <T,>(id: string, fallback: T): T => {
  try {
    const value = settings.get(id) as T | undefined;
    return value ?? fallback;
  } catch {
    return fallback;
  }
};

const fresh = (): boolean => guide !== null && guide.active && time.now() - guideSeenAt < STALE_MS;

// ---- Storage: the bridge back to Atlas ----

function readFound(): FoundStore {
  try {
    const value = store.get("found") as unknown;
    if (value && typeof value === "object" && "maps" in value) return value as FoundStore;
  } catch (e) {
    log.warn(`Atlas Quest Guide: could not read the stored quest items: ${String(e)}`);
  }
  return { maps: {} };
}

function readCounts(): Record<string, number> {
  try {
    const value = store.get("counts") as unknown;
    if (value && typeof value === "object") return value as Record<string, number>;
  } catch {
    // none yet
  }
  return {};
}

function readMarks(): StepMarks {
  try {
    return parseStepMarks(store.get("stepMarks") as unknown);
  } catch {
    return {};
  }
}

function saveMarks(): void {
  try {
    store.set("stepMarks", marks);
  } catch (e) {
    log.warn(`Atlas Quest Guide: could not store the step ticks: ${String(e)}`);
  }
}

function saveFound(): void {
  try {
    store.set("found", found);
  } catch (e) {
    log.warn(`Atlas Quest Guide: could not store the quest items: ${String(e)}`);
  }
}

function saveCounts(): void {
  try {
    store.set("counts", counts);
  } catch (e) {
    log.warn(`Atlas Quest Guide: could not store the counts: ${String(e)}`);
  }
}

/** Every quest item found for a target, on every map of its scene. */
function foundFor(targetId: string, scene: string): FoundTarget[] {
  const out: FoundTarget[] = [];
  for (const [map, entry] of Object.entries(found.maps)) {
    if (sceneOf(map) !== scene) continue;
    out.push(...(entry.targets[targetId] ?? []));
  }
  return out;
}

// ---- Reading Atlas's guide ----

async function readGuide(): Promise<void> {
  if (loading) return;
  try {
    const parsed = parseGuideFile(await files.json(GUIDE_FILE));
    lastReadError = "";
    if (!parsed) return;
    const changedSeq = !guide || parsed.seq !== guide.seq;
    if (parsed.updatedAt !== guideUpdatedAt) {
      guideUpdatedAt = parsed.updatedAt;
      guideSeenAt = time.now();
    }
    const targetsChanged = !guide || JSON.stringify(guide.targets) !== JSON.stringify(parsed.targets);
    guide = parsed;
    if (parsed.detailsRev && parsed.detailsRev !== details?.rev && parsed.detailsRev !== detailsReading) {
      void readDetails(parsed.detailsRev);
    }
    if (targetsChanged && mapName) void findTargets(mapName);
    if (changedSeq) refresh();
  } catch (e) {
    if (e instanceof NotFoundError) {
      if (guide) {
        guide = null;
        refresh();
      }
      return;
    }
    const msg = String(e);
    if (msg !== lastReadError) log.warn(`Atlas Quest Guide: could not read ${GUIDE_FILE}: ${msg}`);
    lastReadError = msg;
  }
}

async function readDetails(rev: string): Promise<void> {
  detailsReading = rev;
  try {
    const parsed = parseGuideDetails(await files.json(DETAILS_FILE));
    if (parsed) {
      details = parsed;
      drawPage();
      drawWindow();
    }
  } catch (e) {
    if (!(e instanceof NotFoundError)) log.warn(`Atlas Quest Guide: could not read ${DETAILS_FILE}: ${String(e)}`);
  } finally {
    // A file that was not there yet, or was not right, is tried again with the next feed.
    if (details?.rev !== rev) detailsReading = "";
  }
}

// ---- Finding the quest items in the game's placements ----

const placementsRead = new Map<string, Placement[]>();

async function placementsOf(map: string): Promise<Placement[] | null> {
  const known = placementsRead.get(map);
  if (known) return known;
  try {
    const list = (await read.placements(map)) as Placement[] | null;
    if (!list) return null;
    placementsRead.set(map, list);
    return list;
  } catch (e) {
    log.warn(`Atlas Quest Guide: could not read ${map}'s placements: ${String(e)}`);
    return null;
  }
}

async function findTargets(map: string): Promise<void> {
  const targets = guide?.targets ?? [];
  const scene = sceneOf(map);
  const here = targets.filter((t) => t.scene === scene);
  if (here.length === 0) return;
  const placements = await placementsOf(map);
  if (!placements || mapName !== map) return;
  const entry = found.maps[map] ?? { targets: {} };
  for (const target of here) {
    const before = new Map((entry.targets[target.id] ?? []).map((f) => [f.key, f]));
    const matched = matchTargets(target, placements).map((f) => ({ ...f, done: before.get(f.key)?.done ?? false }));
    entry.targets[target.id] = matched;
    const like = new RegExp(target.itemName.replace(/[^A-Za-z0-9]/g, "") || ".", "i");
    log.info(
      `Atlas Quest Guide: ${map}: ${matched.length} ${target.itemName} found for "${target.label}". ` +
        `Actors like it here: ${actorSummary(placements, like).join(", ") || "none"}.`,
    );
  }
  found.maps[map] = entry;
  saveFound();
  refresh();
}

/** Marks a found quest item done (or not), so the map, the tracker and Atlas all show it. */
function setDone(targetId: string, key: string, done: boolean): boolean {
  for (const entry of Object.values(found.maps)) {
    const item = entry.targets[targetId]?.find((f) => f.key === key);
    if (item && item.done !== done) {
      item.done = done;
      saveFound();
      refresh();
      return true;
    }
  }
  return false;
}

/** The check-off key: the nearest quest item within reach of Link, done or not done again. */
function checkNearest(): void {
  const at = player.state()?.position;
  if (!at || !guide || !mapName) return;
  let best: { targetId: string; item: FoundTarget; d: number } | null = null;
  for (const target of guide.targets) {
    for (const item of found.maps[mapName]?.targets[target.id] ?? []) {
      const d = Math.hypot(item.x - at.x, item.y - at.y, item.z - at.z);
      if (d <= CHECK_REACH && (!best || d < best.d)) best = { targetId: target.id, item, d };
    }
  }
  if (best) setDone(best.targetId, best.item.key, !best.item.done);
}

type Flags = { get(name: string): number; has?(name: string): boolean };

/**
 * The name the game's flag list knows a counter by. Longshot names a flag by its group and name
 * ("PlayerStatus.Life"), and a few by the name alone; Atlas gives the name alone, so the mod tries it with the groups
 * a counter of the world can be in, once, and logs which one the game has.
 */
const flagNames = new Map<string, string | null>();
const FLAG_GROUPS = ["", "World.", "WorldData.", "GameData.", "Event.", "Scene."];

function flagName(flags: Flags, name: string): string | null {
  if (flagNames.has(name)) return flagNames.get(name) ?? null;
  let found: string | null = null;
  for (const group of FLAG_GROUPS) {
    const candidate = name.includes(".") && group !== "" ? null : `${group}${name}`;
    if (!candidate) continue;
    try {
      if (flags.has ? flags.has(candidate) : Number.isFinite(Number(flags.get(candidate)))) {
        found = candidate;
        break;
      }
    } catch {
      // not this one
    }
  }
  // Without has(), a get that failed may only mean no save is loaded yet: try again next time.
  if (!found && !flags.has) return null;
  flagNames.set(name, found);
  log.info(
    found
      ? `Atlas Quest Guide: reading the game's counter ${found}.`
      : `Atlas Quest Guide: the game has no flag ${name} (tried ${FLAG_GROUPS.map((g) => g + name).join(", ")}); its count comes from the ticks.`,
  );
  return found;
}

/** The game's own counters for the targets that have one: the carpenters freed, the Gorons still held captive. */
function readCountFlags(): void {
  if (!guide) return;
  const flags = (gameNs as unknown as { flags?: Flags }).flags;
  if (!flags) return;
  let changedAny = false;
  for (const target of guide.targets) {
    if (!target.countFlag) continue;
    const name = flagName(flags, target.countFlag);
    if (!name) continue;
    try {
      const value = Number(flags.get(name));
      if (!Number.isFinite(value)) continue;
      const count = Math.max(0, Math.min(64, Math.round(value)));
      // The highest the counter was seen at, so a count-down at 0 reads as done only after it was above 0.
      const peakKey = `${target.id}#peak`;
      if (count > (counts[peakKey] ?? 0)) {
        counts[peakKey] = count;
        changedAny = true;
      }
      if (counts[target.id] !== count) {
        if (counts[target.id] !== undefined) log.info(`Atlas Quest Guide: ${name} is now ${count} (was ${counts[target.id]}).`);
        counts[target.id] = count;
        changedAny = true;
      }
    } catch {
      // the game had no value for it this time; the next read tries again
    }
  }
  if (changedAny) {
    saveCounts();
    refresh();
  }
}

// ---- The map markers ----

type Layer = ReturnType<typeof layer>;
type Marker = {
  id: string;
  at: { page: string; pos: { x: number; y: number; z: number } };
  floor?: number;
  icon: { file: string } | { game: string };
  state: "todo" | "done";
  scale: number;
};
let targetLayer: Layer | null = null;
let itemLayer: Layer | null = null;
let filesAllowed = false;

function pointOf(x: number, y: number | null, z: number) {
  const linkY = player.state()?.position?.y ?? 0;
  const pos = { x, y: y ?? linkY, z };
  const page = pageAt(pos);
  if (!page) return null;
  return { page: page.page, floor: y === null ? undefined : (page.floor ?? undefined), pos };
}

function drawMarkers(): void {
  const show = fresh() && !loading;
  if (targetLayer) {
    const markers: Marker[] = [];
    if (show && setting("quest_markers", true) && guide && mapName) {
      for (const target of guide.targets) {
        if (target.scene !== sceneOf(mapName)) continue;
        for (const item of found.maps[mapName]?.targets[target.id] ?? []) {
          const at = pointOf(item.x, item.y, item.z);
          if (!at) continue;
          markers.push({
            id: markerId("t", `${target.id}:${item.key}`),
            at: { page: at.page, pos: at.pos },
            ...(at.floor === undefined ? {} : { floor: at.floor }),
            icon: filesAllowed ? { file: TARGET_ICON } : { game: ITEM_GAME_ICON },
            state: isChecked(target, item, guide.ticks) ? "done" : "todo",
            scale: 1.2,
          });
        }
      }
    }
    setLayer(targetLayer, markers);
  }
  if (itemLayer) {
    const markers: Marker[] = [];
    if (show && setting("atlas_items", true) && guide) {
      for (const item of itemMarkers(guide.items, { hideCollected: setting("hide_collected", false) })) {
        const at = pointOf(item.x, item.y, item.z);
        if (!at) continue;
        const file = ITEM_ICONS[item.cat];
        markers.push({
          id: markerId("i", item.id),
          at: { page: at.page, pos: at.pos },
          ...(at.floor === undefined ? {} : { floor: at.floor }),
          icon: filesAllowed && file ? { file } : { game: ITEM_GAME_ICON },
          state: item.done ? "done" : "todo",
          scale: 0.8,
        });
      }
    }
    setLayer(itemLayer, markers);
  }
}

let lastLayerError = "";
function setLayer(target: Layer, markers: Marker[]): void {
  try {
    target.set(markers);
  } catch (e) {
    const msg = String(e);
    if (msg !== lastLayerError) log.warn(`Atlas Quest Guide: the map refused the markers: ${msg}`);
    lastLayerError = msg;
  }
}

// ---- The HUD tracker ----

const s = styles({
  hud: { flexDirection: "column", gap: "$space.1", padding: "$space.3", background: "$shade", borderRadius: "$radius", maxSize: { width: 520 } },
  quest: { color: "$accent", fontSize: "$text.body", fontWeight: "bold" },
  step: { color: "$ink", fontSize: "$text.small" },
  waiting: { color: "$muted", fontSize: "$text.small" },
  line: { flexDirection: "row", gap: "$space.2", alignItems: "center" },
  lineText: { color: "$ink", fontSize: "$text.small", flexGrow: 1 },
  count: { color: "$inkBright", fontSize: "$text.small", fontWeight: "bold", fontVariantNumeric: "tabular" },
  doneText: { color: "$muted", fontSize: "$text.small", flexGrow: 1 },
  stepRow: { flexDirection: "row", gap: "$space.3", alignItems: "flexStart", padding: { top: 6, bottom: 6 } },
  stepTodo: { color: "$ink", flexGrow: 1, flexShrink: 1 },
  stepDone: { color: "$muted", flexGrow: 1, flexShrink: 1 },
  stepNow: { color: "$accent", fontWeight: "bold", flexGrow: 1, flexShrink: 1 },
  stepLines: { flexDirection: "column", flexGrow: 1, flexShrink: 1 },
  mark: { size: { width: 20, height: 20 }, color: "$good" },
  bullet: { size: { width: 20, height: 20 }, color: "$muted" },
  body: { flexDirection: "column", gap: "$space.3", flexGrow: 1 },
  // The tab's pane spans the whole menu. Its steps sit in a centred column, so each Details button stays beside its
  // step, and the keys line keeps clear of the bottom edge, where the pane cut it off.
  pageOuter: { flexDirection: "column", alignItems: "center", flexGrow: 1, padding: { bottom: 56 } },
  page: { flexDirection: "column", gap: "$space.3", flexGrow: 1, size: { width: "100%" }, maxSize: { width: 1080 } },
  // A window draws no fill of its own, so without one the pause page behind it shows through its text.
  window: { background: "$surface", padding: "$space.5", borderRadius: "$radius.card", boxShadow: { x: 0, y: 8, blur: 32, spread: 0, color: "#000000cc" } },
  scroll: { flexGrow: 1, gap: "$space.2" },
  // One step in the window: the step itself (A ticks it) and its Details button beside it (Right reaches it).
  stepItem: { flexDirection: "row", gap: "$space.2", alignItems: "center" },
  stepPress: {
    flexDirection: "row",
    gap: "$space.3",
    alignItems: "flexStart",
    flexGrow: 1,
    flexShrink: 1,
    padding: { left: "$space.2", right: "$space.2", top: 6, bottom: 6 },
    borderRadius: "$radius",
    border: 2,
    borderColor: "#00000000",
    hover: { background: "$hover" },
    // A gold fill under the gold current step left it unreadable. The focus shows as a gold border on a light wash.
    focus: { borderColor: "$focus", background: "$hover" },
  },
  details: { flexDirection: "column", gap: "$space.2" },
  detailHead: { color: "$accent", fontSize: "$text.small", fontWeight: "bold" },
  detailText: { color: "$inkBright" },
  detailLabel: { color: "$muted", fontSize: "$text.small" },
  detailInfo: { color: "$ink", fontSize: "$text.small" },
  detailButtons: { flexDirection: "row", gap: "$space.3", margin: { top: "$space.3", bottom: "$space.2" } },
  // A paragraph of a step's directions: a focus stop for scrolling, its border alone showing the focus so the text
  // keeps its contrast.
  detailPara: {
    flexDirection: "column",
    padding: { left: "$space.2", right: "$space.2", top: 4, bottom: 4 },
    borderRadius: "$radius",
    border: 2,
    borderColor: "#00000000",
    focus: { borderColor: "$focus" },
  },
  detailParaText: { color: "$inkBright" },
  questTitle: { color: "$accent", fontWeight: "bold" },
  footer: { flexDirection: "row", justifyContent: "center", padding: { top: "$space.2" } },
  footerText: { color: "$muted", fontSize: "$text.small" },
});

type Line = { label: string; count: string; complete: boolean };

function trackerLines(): Line[] {
  if (!guide) return [];
  return guide.targets.map((target) => {
    const line = trackerLine(target, foundFor(target.id, target.scene), guide?.ticks ?? [], counts[target.id], counts[`${target.id}#peak`]);
    return { label: line.label, count: formatCount(line), complete: line.complete };
  });
}

/** Characters a tracker line holds at its widest. The size setting scales the whole tracker, so this holds at any size. */
const TRACKER_CHARS = 40;

/**
 * The tracker, kept small like a quest log's side tracker: the quest's name, then one line an objective with its count
 * ("Free the Gorons 0/9"). The step's own text stays in the steps window and the Quest Guide tab; it shows here
 * only as one short line, when the step has no objectives to count or the player turns it on. Every line is a one-line
 * text cut to fit, because the game sizes a wrapping text as one line high and the next row then draws over it.
 */
function Tracker({ showStep }: { showStep: boolean; rev: number }) {
  const current = fresh() ? guide?.current : null;
  if (!current) {
    // Atlas stopped sending (its link to the game dropped, or it closed): the last quest stays up for a while, and the
    // line under it says why its counts are not moving, rather than the tracker vanishing in the middle of play.
    if (!lastQuest) return <Box />;
    return (
      <Box style={s.hud} density={Math.min(1, Math.max(0.5, setting("tracker_size", 80) / 100))}>
        <Text style={s.quest} maxLines={1}>
          {wrapText(lastQuest, TRACKER_CHARS, 1)[0] ?? ""}
        </Text>
        <Text style={s.waiting} maxLines={1}>
          Waiting for Atlas
        </Text>
      </Box>
    );
  }
  const lines = trackerLines();
  const step = current.step && (showStep || lines.length === 0) ? wrapText(current.step, TRACKER_CHARS, 1)[0] : undefined;
  return (
    <Box style={s.hud} density={Math.min(1, Math.max(0.5, setting("tracker_size", 80) / 100))}>
      <Text style={s.quest} maxLines={1}>
        {wrapText(current.title, TRACKER_CHARS, 1)[0] ?? ""}
      </Text>
      {step ? (
        <Text style={s.step} maxLines={1}>
          {step}
        </Text>
      ) : null}
      {lines.map((line) => (
        <Box key={line.label} style={s.line}>
          <Icon name={line.complete ? "check" : "dot"} style={line.complete ? s.mark : s.bullet} />
          <Text style={line.complete ? s.doneText : s.lineText} maxLines={1}>
            {wrapText(line.label, TRACKER_CHARS - 6, 1)[0] ?? ""}
          </Text>
          <Text style={s.count} maxLines={1}>
            {line.count}
          </Text>
        </Box>
      ))}
    </Box>
  );
}

let hud: ReturnType<typeof mount> | null = null;

// The game's own HUD is hidden in the pause menu, so the tracker is too: over the menu it covered the tab's buttons.
let gamePaused = false;

/** How long the last quest stays on the tracker after Atlas stops sending, marked as waiting. */
const HOLD_MS = 5 * 60_000;
let lastQuest: string | null = null;
let lastQuestAt = 0;

/** What the game is doing ("play", "paused", "loading", "movie"), or null where this build cannot say. */
function gameMode(): string | null {
  try {
    const mode = (game as unknown as { state?: () => { mode?: string } | null }).state?.()?.mode;
    return typeof mode === "string" ? mode : null;
  } catch {
    return null;
  }
}

function drawTracker(): void {
  if (!hud) return;
  // The pause event can be missed (a pause that began before the mod started listening, or a reload under it), which
  // left the tracker hidden in play: the game's own mode puts that right.
  if (gamePaused && gameMode() === "play") gamePaused = false;
  const current = fresh() ? guide?.current : null;
  if (current) {
    lastQuest = current.title;
    lastQuestAt = time.now();
  } else if (lastQuest && time.now() - lastQuestAt >= HOLD_MS) {
    lastQuest = null;
  }
  const on = setting("tracker", true) && (current || lastQuest) && !gamePaused;
  hud.update(on ? <Tracker showStep={setting("tracker_step", false)} rev={++rev} /> : <Box />);
}

// ---- A quest's steps, for the pause tab and the window ----

/**
 * Characters a step line holds. Wrapped here, one text a line, as in the tracker. The game cut 55 characters to fit a
 * 720-wide window, so 52 fits the pause tab, and 46 leaves the 860-wide window room for each step's Details button.
 */
const STEP_CHARS = 46;
/** The tab's centred column is wider than the window, so its steps take longer lines. */
const PAGE_STEP_CHARS = 64;
const DETAIL_CHARS = 60;

const stepIcon = (step: StepView) => (step.state === "done" ? "check" : step.state === "current" ? "chevron-right" : "dot");
const stepStyle = (step: StepView) => (step.state === "done" ? s.stepDone : step.state === "current" ? s.stepNow : s.stepTodo);

function StepLines({ step, width }: { step: StepView; width: number }) {
  return (
    <Box style={s.stepLines}>
      {wrapText(step.text, width).map((text, i) => (
        <Text key={`line-${i}`} style={stepStyle(step)} maxLines={1}>
          {text}
        </Text>
      ))}
    </Box>
  );
}

/** Ticks a step off, or back, on the Quest Guide tab or in the steps window. */
function toggleStep(quest: GuideQuest, index: number): void {
  const atlas = stepsView(quest, guide?.current ?? null)[index];
  const shown = stepsView(quest, guide?.current ?? null, marks)[index];
  if (!atlas || !shown) return;
  marks = markStep(marks, quest.id, index, shown.state !== "done", atlas.state === "done");
  saveMarks();
  focusStep = index;
  drawPage();
  drawWindow();
}

function showDetails(index: number | null): void {
  if (index === null && detailStep !== null) focusStep = detailStep;
  detailStep = index;
  drawPage();
  drawWindow();
}

/** A quest's steps to work through: Up and Down go through them, A ticks one, Right is its Details. */
function StepList({ quest, width = STEP_CHARS }: { quest: GuideQuest; width?: number }) {
  const steps = stepsView(quest, guide?.current ?? null, marks);
  if (steps.length === 0) return <Note tone="muted">Atlas has no steps for this quest.</Note>;
  return (
    <>
      {steps.map((step) => (
        <Box key={String(step.index)} style={s.stepItem}>
          <Pressable
            focusKey={`step-${step.index}`}
            autoFocus={focusStep === step.index}
            label={`Step ${step.index + 1}`}
            help={step.state === "done" ? "A marks it not done." : "A marks it done."}
            style={s.stepPress}
            onPress={() => toggleStep(quest, step.index)}
          >
            <Icon name={stepIcon(step)} style={step.state === "done" ? s.mark : s.bullet} />
            <StepLines step={step} width={width} />
          </Pressable>
          <Button variant="ghost" focusKey={`details-${step.index}`} onPress={() => showDetails(step.index)}>
            Details
          </Button>
        </Box>
      ))}
    </>
  );
}

/** The objectives Atlas counts for a step of the quest the guide is on, as the tracker shows them. */
function stepObjectives(quest: GuideQuest, index: number): string[] {
  if (!guide || !quest.current) return [];
  return guide.targets
    .filter((target) => target.step === index)
    .map((target) => {
      const line = trackerLine(target, foundFor(target.id, target.scene), guide?.ticks ?? [], counts[target.id], counts[`${target.id}#peak`]);
      return `${line.label}: ${formatCount(line)}`;
    });
}

/** A step's full directions from Atlas's details file, one paragraph an entry, or none. */
function stepDetails(quest: GuideQuest, index: number): string[] {
  return details?.quests[quest.id]?.[index] ?? [];
}

/**
 * One step whole: its text, where it happens, what it counts, a button to tick it, then its full directions. The
 * buttons come first, where the focus starts, so the top of the page shows. Each paragraph is a focus stop of its
 * own: the game scrolls a page to the focus, so Down reads on through a long one with the D-pad or the stick.
 */
function StepDetails({ quest, index }: { quest: GuideQuest; index: number }) {
  const steps = stepsView(quest, guide?.current ?? null, marks);
  const step = steps[index];
  if (!step) return <Note tone="muted">This step is gone from Atlas's guide.</Note>;
  const where = step.state === "done" ? ", done" : step.state === "current" ? ", the one you are on" : "";
  const paragraphs = stepDetails(quest, index);
  return (
    <Box style={s.details}>
      <Text style={s.questTitle} maxLines={1}>
        {wrapText(quest.title, DETAIL_CHARS, 1)[0] ?? ""}
      </Text>
      <Text style={s.detailHead} maxLines={1}>
        {`Step ${index + 1} of ${steps.length}${where}`}
      </Text>
      {wrapText(step.text, DETAIL_CHARS).map((text, i) => (
        <Text key={`text-${i}`} style={s.detailText} maxLines={1}>
          {text}
        </Text>
      ))}
      {step.place ? (
        <Text style={s.detailInfo} maxLines={1}>
          {wrapText(`Where: ${step.place}`, DETAIL_CHARS, 1)[0] ?? ""}
        </Text>
      ) : null}
      {/* The quest's own hint reads as its first step, which misled on later ones; a step with directions needs none. */}
      {quest.hint && paragraphs.length === 0
        ? wrapText(`Goal: ${quest.hint}`, DETAIL_CHARS + 6).map((text, i) => (
            <Text key={`goal-${i}`} style={s.detailInfo} maxLines={1}>
              {text}
            </Text>
          ))
        : null}
      {stepObjectives(quest, index).map((text) => (
        <Text key={text} style={s.detailInfo} maxLines={1}>
          {wrapText(text, DETAIL_CHARS + 6, 1)[0] ?? ""}
        </Text>
      ))}
      {step.marked ? (
        <Text style={s.detailLabel} maxLines={1}>
          You marked this step yourself.
        </Text>
      ) : null}
      <Box style={s.detailButtons}>
        {/* The primary style could draw its label dark on a clear fill. Both buttons share the plain style now. */}
        <Button focusKey="detail-mark" autoFocus onPress={() => toggleStep(quest, index)}>
          {step.state === "done" ? "Mark not done" : "Mark done"}
        </Button>
        <Button focusKey="detail-back" onPress={() => showDetails(null)}>
          Back to steps
        </Button>
      </Box>
      {paragraphs.length ? (
        <Text style={s.detailHead} maxLines={1}>
          {`How to do it, ${paragraphs.length} parts (Down reads on)`}
        </Text>
      ) : null}
      {paragraphs.map((paragraph, i) => (
        <Pressable
          key={`para-${i}`}
          focusKey={`detail-para-${i}`}
          label={`Part ${i + 1} of ${paragraphs.length}`}
          help="Up and Down read the directions."
          style={s.detailPara}
          onPress={() => {}}
        >
          {wrapText(`${i + 1}. ${paragraph}`, DETAIL_CHARS + 4).map((text, j) => (
            <Text key={`para-${i}-${j}`} style={s.detailParaText} maxLines={1}>
              {text}
            </Text>
          ))}
        </Pressable>
      ))}
    </Box>
  );
}

/** The quest the steps are shown for. Left and Right switch quests. */
/** The place of the quest the steps are shown for, in the guide's list of quests. */
function shownQuest(quests: readonly GuideQuest[]): number {
  return viewQuest < 0 || viewQuest >= quests.length ? startQuestIndex(quests) : viewQuest;
}

function QuestChoice({ quests }: { quests: readonly GuideQuest[] }) {
  return (
    <Choice
      label="Quest"
      help="Left and Right switch quests."
      options={quests.map((q) => (q.done ? `${q.title} (done)` : q.title))}
      value={shownQuest(quests)}
      onChange={(i: number) => {
        viewQuest = i;
        detailStep = null;
        focusStep = null;
        drawPage();
        drawWindow();
      }}
    />
  );
}

const PAGE_KEYS = "Up and Down: steps   A: tick   Right: Details";
const PAGE_DETAIL_KEYS = "Up and Down: read on   A: press";

/** The Quest Guide tab: the quest's steps to go through and tick off, or one step's details. */
function QuestGuidePage(_: { rev: number }) {
  const quests = guide?.quests ?? [];
  const quest = quests[shownQuest(quests)];
  if (!quest) {
    return <Note tone="muted">Open the walkthrough in Ocarina Atlas, and its quests show here.</Note>;
  }
  const details = detailStep !== null;
  return (
    <Box style={s.pageOuter}>
      <Box style={s.page}>
        {detailStep !== null ? (
          <Scroll page="atlas-quest-guide" style={s.scroll}>
            <StepDetails quest={quest} index={detailStep} />
          </Scroll>
        ) : (
          <>
            <QuestChoice quests={quests} />
            <Scroll page="atlas-quest-guide" style={s.scroll}>
              <StepList quest={quest} width={PAGE_STEP_CHARS} />
            </Scroll>
          </>
        )}
        <Box style={s.footer}>
          <Text style={s.footerText} maxLines={1}>
            {details ? PAGE_DETAIL_KEYS : PAGE_KEYS}
          </Text>
        </Box>
      </Box>
    </Box>
  );
}

const LIST_KEYS = "Up and Down: steps   A: tick   Right: Details   B: close";
const DETAIL_KEYS = "Up and Down: read on   A: press   B: close";

function StepsWindow(_: { rev: number }) {
  const quests = guide?.quests ?? [];
  const quest = quests[shownQuest(quests)];
  const details = quest && detailStep !== null;
  return (
    <Window title="Quest steps" width={860} height={680} closeOn="quest_steps_key" style={s.window} onClose={() => onStepsClosed()}>
      <Box style={s.body}>
        {quest && detailStep !== null ? (
          <Scroll style={s.scroll}>
            <StepDetails quest={quest} index={detailStep} />
          </Scroll>
        ) : quest ? (
          <>
            <QuestChoice quests={quests} />
            <Scroll style={s.scroll}>
              <StepList quest={quest} />
            </Scroll>
          </>
        ) : (
          <Note tone="muted">Open the walkthrough in Ocarina Atlas, and its quests show here.</Note>
        )}
      </Box>
      <Box style={s.footer}>
        <Text style={s.footerText} maxLines={1}>
          {details ? DETAIL_KEYS : LIST_KEYS}
        </Text>
      </Box>
    </Window>
  );
}

let pageBody: { update(el: unknown): void } | null = null;
// The mod keeps its pause menu handles for as long as it runs.
const keep: unknown[] = [];
let stepsWindow: (ReturnType<typeof mount> & { open(): void; close(): void; isOpen: boolean }) | null = null;

function drawPage(): void {
  pageBody?.update(<QuestGuidePage rev={++rev} />);
}

function drawWindow(): void {
  if (stepsWindow?.isOpen) stepsWindow.update(<StepsWindow rev={++rev} />);
}

function onStepsClosed(): void {
  detailStep = null;
  focusStep = null;
  drawPage();
}

/**
 * The window's key, its controller buttons and the buttons on the pause menu all come here. The keybind and the
 * mod's own read of the pad can both see one press of the same buttons, so a second call within a moment is the
 * same press and does nothing.
 */
let lastToggle = -1_000;
function openSteps(): void {
  if (!stepsWindow) return;
  const now = time.now();
  if (now - lastToggle < 300) return;
  lastToggle = now;
  if (stepsWindow.isOpen) {
    stepsWindow.close();
    onStepsClosed();
    return;
  }
  viewQuest = -1;
  detailStep = null;
  focusStep = null;
  stepsWindow.update(<StepsWindow rev={++rev} />);
  stepsWindow.open();
}

// ---- Putting it together ----

function refresh(): void {
  drawMarkers();
  drawTracker();
  drawPage();
  drawWindow();
}

function tryStart(what: string, start: () => void): void {
  try {
    start();
  } catch (e) {
    log.warn(`Atlas Quest Guide: ${what} is off: ${String(e)}`);
  }
}

export async function startQuestGuide(): Promise<void> {
  filesAllowed = has("map.layer.file");

  tryStart("the map markers", () => {
    if (!has("map.layer")) throw new Error("this game build has no map layers");
    targetLayer = layer("atlas-quest-targets", { order: 2 });
    itemLayer = layer("atlas-items", { order: 1 });
    if (!has("map.layer.minimap")) log.info("Atlas Quest Guide: this build shows the markers on the pause map only, not the minimap.");
  });

  tryStart("the quest tracker", () => {
    hud = mount(<Box />, { surface: "hud", region: "top-right", id: "tracker", title: "Quest tracker" });
  });

  tryStart("hiding the tracker in the pause menu", () => {
    gameNs.paused.on((e: { game?: boolean }) => {
      gamePaused = e.game === true;
      drawTracker();
    });
  });

  tryStart("the Quest Guide tab", () => {
    if (!has("game.pauseMenu.addPage")) throw new Error("this game build cannot add pause menu tabs");
    const page = createPausePage({ id: "quest-guide", label: "Quest Guide" }, { after: "collection" });
    keep.push(page);
    pageBody = page.mount(<QuestGuidePage rev={++rev} />);
    // Each visit starts on the quest the guide is on, at its list of steps.
    let entered = false;
    page.onEnter.on(() => {
      if (!entered) log.info("Atlas Quest Guide: the Quest Guide tab opened.");
      entered = true;
      if (!stepsWindow?.isOpen) {
        viewQuest = -1;
        detailStep = null;
        focusStep = null;
      }
      drawPage();
    });
    page.onExit?.on(() => {
      detailStep = null;
      focusStep = null;
    });
    // As the build where the tab last showed had it: X opens the steps window from the tab too.
    if (has("game.pauseMenu.addFooterButton")) {
      const button = page.addFooterButton({ label: "Steps window", button: "x" });
      keep.push(button);
      button.pressed.on(() => openSteps());
    }
    page.setVisible?.(true);
    log.info("Atlas Quest Guide: added the Quest Guide tab after Collection.");
  });

  tryStart("the steps window", () => {
    stepsWindow = mount(<StepsWindow rev={++rev} />, { focus: true }) as typeof stepsWindow;
    const key = action("quest_steps_key");
    keep.push(key);
    key.pressed.on(() => openSteps());
  });

  tryStart("the steps window's controller buttons", () => {
    // Longshot 4.1's Keybinds page cannot take a controller's buttons, so the mod also reads the pad itself for the
    // buttons the "Controller buttons for the steps window" setting picks, and opens the window when they go down.
    let held = false;
    let warned = false;
    game.update.on(() => {
      const chord = stepsPadChord(setting<unknown>("steps_pad", 1));
      if (!chord) {
        held = false;
        return;
      }
      let now = false;
      try {
        now = chordHeld(pad.state()?.buttons, chord);
      } catch (e) {
        if (!warned) log.warn(`Atlas Quest Guide: could not read the controller: ${String(e)}`);
        warned = true;
      }
      if (now && !held) openSteps();
      held = now;
    });
  });

  tryStart("the System page button", () => {
    if (!has("game.pauseMenu")) throw new Error("this game build cannot add System page buttons");
    const button = gameNs.pauseMenu.addButton({ label: "Quest steps" });
    keep.push(button);
    button.pressed.on(() => openSteps());
  });

  tryStart("the check-off key", () => {
    const check = action("quest_check_key");
    keep.push(check);
    check.pressed.on(() => checkNearest());
  });

  tryStart("the settings", () => {
    for (const id of ["quest_markers", "atlas_items", "hide_collected", "tracker", "tracker_size", "tracker_step"]) {
      settingChanged.on(id, () => refresh());
    }
  });

  await readGuide();
  time.every(0.5, () => {
    void readGuide();
  });
  let wasFresh = fresh();
  time.every(2, () => {
    tryStart("the counters", readCountFlags);
    // Atlas stopped without clearing its file (or started again): hide or show everything.
    if (fresh() !== wasFresh) {
      wasFresh = fresh();
      refresh();
    } else drawTracker();
  });

  game.mapLoading.on(() => {
    loading = true;
    drawMarkers();
  });
  game.mapLoaded.on((e: { map?: string }) => {
    loading = false;
    mapName = typeof e?.map === "string" ? e.map : null;
    if (mapName) void findTargets(mapName);
    refresh();
  });

  // A map already loaded when the mod starts (a reload while playing).
  try {
    const state = (game as unknown as { state?: () => { map?: string } | null }).state?.();
    if (state?.map) {
      mapName = state.map;
      void findTargets(mapName);
    }
  } catch {
    // the next map load tells the mod where Link is
  }

  refresh();
  log.info(`Atlas Quest Guide started. Waiting for Ocarina Atlas to write ${GUIDE_FILE}.`);
}
