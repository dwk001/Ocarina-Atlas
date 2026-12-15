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
//   - a "Quest Guide" tab in the pause menu with every quest, each opening to its Atlas steps;
//   - a steps window, opened with its key (or the System page's "Quest steps" button), with the quest's steps and
//     the done ones checked off; Left and Right switch quests.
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
import { action } from "longshot/input";
import { read } from "longshot/content";
import { global as store } from "longshot/storage";
import { layer, pageAt } from "longshot/map";
import { Box, Icon, Scroll, Text, Window, createPausePage, mount, styles } from "longshot/ui";
import { Choice, Note, Section } from "longshot/ui/kit";
import {
  ITEM_GAME_ICON,
  ITEM_ICONS,
  TARGET_ICON,
  actorSummary,
  formatCount,
  isChecked,
  itemMarkers,
  markerId,
  matchTargets,
  parseGuideFile,
  sceneOf,
  startQuestIndex,
  stepsKeyHint,
  stepsView,
  trackerLine,
  wrapText,
  type FoundStore,
  type FoundTarget,
  type GuideFile,
  type GuideQuest,
  type Placement,
} from "./quest-model.ts";

const GUIDE_FILE = "src/atlas-guide.json";
/** Atlas rewrites the guide every few seconds while it is open: past this, its markers and tracker are hidden. */
const STALE_MS = 30_000;
/** How near Link has to be to a quest item for the "check off" key to reach it, in metres. */
const CHECK_REACH = 8;

// ---- What the mod knows ----

let guide: GuideFile | null = null;
let guideSeenAt = 0;
let guideUpdatedAt = -1;
let lastReadError = "";
let mapName: string | null = null;
let loading = false;
/** The quest items found on each map, as Atlas reads them back from the mod's storage. */
let found: FoundStore = readFound();
/** The game's own counts of the quest items done, for targets that have one (the carpenters freed). */
let counts: Record<string, number> = readCounts();
/** The quest the steps window shows, by its place in the guide's list. */
let windowQuest = 0;
/**
 * Counts every redraw. The game draws a component again only when its props change, and these components read the
 * mod's own state rather than props, so each redraw hands them a new `rev`: without it a window mounted before Atlas's
 * guide was read kept showing "Open the walkthrough" for good.
 */
let rev = 0;
/** Whether the game's own pause menu is open, from the game's `paused` event. */
let gamePaused = false;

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

/** The game's own counters for the targets that have one. */
function readCountFlags(): void {
  if (!guide) return;
  const flags = (gameNs as unknown as { flags?: { get(name: string): number } }).flags;
  if (!flags) return;
  let changedAny = false;
  for (const target of guide.targets) {
    if (!target.countFlag) continue;
    try {
      const value = Number(flags.get(target.countFlag));
      if (!Number.isFinite(value)) continue;
      const count = Math.max(0, Math.min(64, Math.round(value)));
      // The highest the counter was seen at, so a count-down at 0 reads as done only after it was above 0.
      const peakKey = `${target.id}#peak`;
      if (count > (counts[peakKey] ?? 0)) {
        counts[peakKey] = count;
        changedAny = true;
      }
      if (counts[target.id] !== count) {
        counts[target.id] = count;
        changedAny = true;
      }
    } catch {
      // a flag this build does not have: the count comes from the checks alone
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
  // A window draws no fill of its own, so without one the pause page behind it shows through its text.
  window: { background: "$surface", padding: "$space.5", borderRadius: "$radius.card", boxShadow: { x: 0, y: 8, blur: 32, spread: 0, color: "#000000cc" } },
  scroll: { flexGrow: 1, gap: "$space.2" },
  hint: {
    flexDirection: "row",
    gap: "$space.2",
    alignItems: "center",
    padding: { left: "$space.3", right: "$space.3", top: "$space.1", bottom: "$space.1" },
    background: "$shade",
    borderRadius: "$radius.pill",
    margin: { top: 12, right: 24 },
  },
  hintLabel: { color: "$ink", fontSize: "$text.small" },
  hintKeys: { color: "$inkBright", fontSize: "$text.small", fontWeight: "bold" },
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
  const current = guide?.current;
  if (!current) return <Box />;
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

function drawTracker(): void {
  if (!hud) return;
  const on = setting("tracker", true) && fresh();
  hud.update(on ? <Tracker showStep={setting("tracker_step", false)} rev={++rev} /> : <Box />);
}

// ---- A quest's steps, for the pause tab and the window ----

/**
 * Characters a step line holds in the window and the pause tab. Wrapped here, one text a line, as in the tracker. The
 * game cut 55 characters to fit a 720-wide window, so 52 in the wider window leaves room, and no step is cut.
 */
const STEP_CHARS = 52;

function Steps({ quest }: { quest: GuideQuest }) {
  const steps = stepsView(quest, guide?.current ?? null);
  if (steps.length === 0) return <Note tone="muted">Atlas has no steps for this quest.</Note>;
  return (
    <>
      {steps.map((step) => (
        <Box key={String(step.index)} style={s.stepRow}>
          <Icon name={step.state === "done" ? "check" : step.state === "current" ? "chevron-right" : "dot"} style={step.state === "done" ? s.mark : s.bullet} />
          <Box style={s.stepLines}>
            {wrapText(step.text, STEP_CHARS).map((text, i) => (
              <Text key={`line-${i}`} style={step.state === "done" ? s.stepDone : step.state === "current" ? s.stepNow : s.stepTodo} maxLines={1}>
                {text}
              </Text>
            ))}
          </Box>
        </Box>
      ))}
    </>
  );
}

function QuestGuidePage(_: { rev: number }) {
  if (!guide || guide.quests.length === 0) {
    return <Note tone="muted">Open the walkthrough in Ocarina Atlas, and its quests show here.</Note>;
  }
  return (
    <Scroll page="atlas-quest-guide" style={s.scroll}>
      {guide.quests.map((quest) => (
        <Section
          key={quest.id}
          id={`quest-${quest.id}`}
          title={quest.title}
          value={quest.done ? "Done" : quest.current ? "Now" : quest.chapter}
          shut={!quest.current}
        >
          <Steps quest={quest} />
        </Section>
      ))}
    </Scroll>
  );
}

function StepsWindow(_: { rev: number }) {
  const quests = guide?.quests ?? [];
  const quest = quests[windowQuest];
  return (
    <Window title="Quest steps" width={860} height={680} closeOn="quest_steps_key" style={s.window}>
      <Box style={s.body}>
        {quest ? (
          <>
            <Choice
              label="Quest"
              help="Left and Right switch quests."
              options={quests.map((q) => (q.done ? `${q.title} (done)` : q.title))}
              value={windowQuest}
              onChange={(i: number) => {
                windowQuest = i;
                drawWindow();
              }}
            />
            <Scroll style={s.scroll}>
              <Steps quest={quest} />
            </Scroll>
          </>
        ) : (
          <Note tone="muted">Open the walkthrough in Ocarina Atlas, and its quests show here.</Note>
        )}
      </Box>
    </Window>
  );
}

let pageBody: { update(el: unknown): void } | null = null;
let stepsWindow: (ReturnType<typeof mount> & { open(): void; close(): void; isOpen: boolean }) | null = null;

function drawPage(): void {
  pageBody?.update(<QuestGuidePage rev={++rev} />);
}

function drawWindow(): void {
  if (stepsWindow?.isOpen) stepsWindow.update(<StepsWindow rev={++rev} />);
}

function openSteps(): void {
  if (!stepsWindow) return;
  if (stepsWindow.isOpen) {
    stepsWindow.close();
    return;
  }
  windowQuest = startQuestIndex(guide?.quests ?? []);
  stepsWindow.update(<StepsWindow rev={++rev} />);
  stepsWindow.open();
}

// ---- The pause menu hint ----

/**
 * A mod cannot add to the game's own button bar at the foot of a stock pause tab (Threads of Time's "See Tapestry",
 * "Back"), and cannot tell which stock tab is open. So while the game's pause menu is open the mod draws its own small
 * hint in the top right corner, beside the tab bar where the page has no text, naming the steps window's buttons; on
 * the Quest Guide tab it hides, as that tab's own bar has its Steps window button.
 */
function PauseHint({ keys }: { keys: string }) {
  return (
    <Box style={s.hint}>
      <Text style={s.hintLabel} maxLines={1}>
        Quest steps
      </Text>
      <Text style={s.hintKeys} maxLines={1}>
        {keys}
      </Text>
    </Box>
  );
}

let hint: ReturnType<typeof mount> | null = null;
let questPage: { isActive(): boolean } | null = null;

function drawHint(): void {
  if (!hint) return;
  let onOwnTab = false;
  try {
    onOwnTab = questPage?.isActive() ?? false;
  } catch {
    onOwnTab = false;
  }
  const show = gamePaused && !onOwnTab;
  hint.update(show ? <PauseHint keys={stepsKeyHint(setting<unknown>("quest_steps_key", null))} /> : <Box />);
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

  tryStart("the Quest Guide tab", () => {
    if (!has("game.pauseMenu.addPage")) throw new Error("this game build cannot add pause menu tabs");
    const page = createPausePage({ id: "quest-guide", label: "Quest Guide" }, { after: "collection" });
    pageBody = page.mount(<QuestGuidePage rev={++rev} />);
    questPage = page;
    page.onEnter.on(() => {
      drawPage();
      drawHint();
    });
    page.onExit?.on(() => drawHint());
    if (has("game.pauseMenu.addFooterButton")) {
      const button = page.addFooterButton({ label: "Steps window", button: "x" });
      button.pressed.on(() => openSteps());
    }
  });

  tryStart("the steps window", () => {
    stepsWindow = mount(<StepsWindow rev={++rev} />, { focus: true }) as typeof stepsWindow;
    const key = action("quest_steps_key");
    key.pressed.on(() => openSteps());
  });

  tryStart("the System page button", () => {
    if (!has("game.pauseMenu")) throw new Error("this game build cannot add System page buttons");
    const button = gameNs.pauseMenu.addButton({ label: "Quest steps" });
    button.pressed.on(() => openSteps());
  });

  tryStart("the pause menu hint", () => {
    // Shown over the game's pause menu, where the game's own HUD (and the mods' with it) is hidden.
    hint = mount(<Box />, { surface: "hud", region: "top-right", id: "steps-hint", title: "Quest steps hint", hideWithGame: false });
    gameNs.paused.on((e: { game?: boolean }) => {
      gamePaused = e.game === true;
      drawHint();
    });
    settingChanged.on("quest_steps_key", () => drawHint());
  });

  tryStart("the check-off key", () => {
    action("quest_check_key").pressed.on(() => checkNearest());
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
