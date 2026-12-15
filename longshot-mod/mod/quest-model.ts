// The quest guide's pure logic: reading Ocarina Atlas's guide file, picking the quest's targets out of a map's
// placements, and working out what the tracker, the markers and the steps window show. No game calls here, so the
// tests can run all of it without Longshot.

export type GuideQuest = {
  id: string;
  title: string;
  chapter: string;
  done: boolean;
  current: boolean;
  steps: string[];
  /** The quest's goal in a line ("" when Atlas gives none). */
  hint: string;
  /** Where each step happens, by Atlas's place name, or null; may be shorter than `steps`. */
  places: (string | null)[];
};

export type GuideTarget = {
  id: string;
  label: string;
  itemName: string;
  scene: string;
  actor: string;
  exclude?: string;
  countFlag?: string;
  /** "left": the flag counts how many are still to do (the captive Gorons), not how many are done. */
  countKind?: "left";
  expected?: number;
  step: number;
};

export type GuideItem = { id: string; cat: string; name: string; x: number; y: number | null; z: number; done: boolean };

export type GuideCurrent = {
  objectiveId: string;
  title: string;
  chapter: string;
  hint: string;
  stepIndex: number;
  stepCount: number;
  step: string | null;
};

export type GuideFile = {
  version: 1;
  seq: number;
  updatedAt: number;
  active: boolean;
  /** Which details file goes with this feed ("" when Atlas names none). */
  detailsRev: string;
  current: GuideCurrent | null;
  quests: GuideQuest[];
  targets: GuideTarget[];
  ticks: string[];
  scene: string | null;
  zone: string | null;
  items: GuideItem[];
};

/** Each step's full directions, by quest id and then by step: one paragraph an entry. */
export type GuideDetails = { rev: string; quests: Record<string, string[][]> };

/**
 * Reads Atlas's details file. Anything that does not look right gives null. Quests, steps and paragraphs are capped,
 * so a broken file cannot fill the mod's memory.
 */
export function parseGuideDetails(raw: unknown): GuideDetails | null {
  if (!isObject(raw) || raw.version !== 1 || !isString(raw.rev) || !isObject(raw.quests)) return null;
  const quests: Record<string, string[][]> = {};
  for (const [id, steps] of Object.entries(raw.quests).slice(0, 400)) {
    if (!Array.isArray(steps)) continue;
    quests[id] = steps
      .slice(0, 60)
      .map((step) => (Array.isArray(step) ? step.filter(isString).slice(0, 40).map((text) => text.slice(0, 2000)) : []));
  }
  return { rev: raw.rev.slice(0, 64), quests };
}

/** One target the mod found in the game's files: its placement id, where it stands, and whether it is done. */
export type FoundTarget = { key: string; x: number; y: number; z: number; done: boolean };

/** What the mod keeps in its global storage as "found": by map, then by target id. Atlas reads it back. */
export type FoundStore = { maps: Record<string, { targets: Record<string, FoundTarget[]> }> };

export type Placement = { id: string; actor: string; position: unknown };

const isObject = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null && !Array.isArray(v);
const isFinite = (v: unknown): v is number => typeof v === "number" && Number.isFinite(v);
const isString = (v: unknown): v is string => typeof v === "string";

/** Reads Atlas's guide file. Anything that does not look right gives null, and the mod keeps what it had. */
export function parseGuideFile(raw: unknown): GuideFile | null {
  if (!isObject(raw) || raw.version !== 1 || !isFinite(raw.seq) || !isFinite(raw.updatedAt)) return null;
  if (typeof raw.active !== "boolean") return null;
  const quests: GuideQuest[] = [];
  for (const q of Array.isArray(raw.quests) ? raw.quests.slice(0, 400) : []) {
    if (!isObject(q) || !isString(q.id) || !isString(q.title) || !isString(q.chapter)) continue;
    const steps = Array.isArray(q.steps) ? q.steps.filter(isString).slice(0, 60) : [];
    const places = Array.isArray(q.places) ? q.places.slice(0, 60).map((p) => (isString(p) ? p : null)) : [];
    const hint = isString(q.hint) ? q.hint : "";
    quests.push({ id: q.id, title: q.title, chapter: q.chapter, done: q.done === true, current: q.current === true, steps, hint, places });
  }
  const targets: GuideTarget[] = [];
  for (const t of Array.isArray(raw.targets) ? raw.targets.slice(0, 16) : []) {
    if (!isObject(t) || !isString(t.id) || !isString(t.label) || !isString(t.itemName)) continue;
    if (!isString(t.scene) || !isString(t.actor) || !isFinite(t.step)) continue;
    targets.push({
      id: t.id,
      label: t.label,
      itemName: t.itemName,
      scene: t.scene,
      actor: t.actor,
      exclude: isString(t.exclude) ? t.exclude : undefined,
      countFlag: isString(t.countFlag) ? t.countFlag : undefined,
      countKind: t.countKind === "left" ? "left" : undefined,
      expected: isFinite(t.expected) ? t.expected : undefined,
      step: t.step,
    });
  }
  const items: GuideItem[] = [];
  for (const i of Array.isArray(raw.items) ? raw.items.slice(0, 400) : []) {
    if (!isObject(i) || !isString(i.id) || !isString(i.cat) || !isString(i.name) || !isFinite(i.x) || !isFinite(i.z)) continue;
    items.push({ id: i.id, cat: i.cat, name: i.name, x: i.x, y: isFinite(i.y) ? i.y : null, z: i.z, done: i.done === true });
  }
  let current: GuideCurrent | null = null;
  const c = raw.current;
  if (isObject(c) && isString(c.objectiveId) && isString(c.title) && isFinite(c.stepIndex) && isFinite(c.stepCount)) {
    current = {
      objectiveId: c.objectiveId,
      title: c.title,
      chapter: isString(c.chapter) ? c.chapter : "",
      hint: isString(c.hint) ? c.hint : "",
      stepIndex: c.stepIndex,
      stepCount: c.stepCount,
      step: isString(c.step) ? c.step : null,
    };
  }
  return {
    version: 1,
    seq: raw.seq,
    updatedAt: raw.updatedAt,
    active: raw.active,
    detailsRev: isString(raw.detailsRev) ? raw.detailsRev.slice(0, 64) : "",
    current,
    quests,
    targets,
    ticks: Array.isArray(raw.ticks) ? raw.ticks.filter(isString).slice(0, 256) : [],
    scene: isString(raw.scene) ? raw.scene : null,
    zone: isString(raw.zone) ? raw.zone : null,
    items,
  };
}

/** The scene a Longshot map name is part of: `KokiriForest_Child` and `KokiriForest_Adult` are both `KokiriForest`. */
export function sceneOf(map: string): string {
  return map.replace(/_(Child|Adult)$/, "");
}

function regex(source: string | undefined): RegExp | null {
  if (!source) return null;
  try {
    return new RegExp(source, "i");
  } catch {
    return null;
  }
}

export function positionOf(value: unknown): { x: number; y: number; z: number } | null {
  if (Array.isArray(value) && value.length === 3 && value.every(isFinite)) return { x: value[0], y: value[1], z: value[2] };
  if (isObject(value) && isFinite(value.x) && isFinite(value.y) && isFinite(value.z)) return { x: value.x, y: value.y, z: value.z };
  return null;
}

/**
 * The placements that are this target's, in a stable order (by height, then x, then z), so "Goron 3" is the same Goron
 * on every visit. The ids are kept as the game gives them (16 hex digits).
 */
export function matchTargets(target: GuideTarget, placements: readonly Placement[]): FoundTarget[] {
  const want = regex(target.actor);
  if (!want) return [];
  const not = regex(target.exclude);
  const out: FoundTarget[] = [];
  const seen = new Set<string>();
  for (const p of placements) {
    if (!isString(p.id) || !isString(p.actor) || !want.test(p.actor) || (not?.test(p.actor) ?? false)) continue;
    const at = positionOf(p.position);
    const key = p.id.toLowerCase().replace(/^0x/, "");
    if (!at || !/^[0-9a-f]{1,16}$/.test(key) || seen.has(key)) continue;
    seen.add(key);
    out.push({ key, x: round(at.x), y: round(at.y), z: round(at.z), done: false });
  }
  out.sort((a, b) => a.y - b.y || a.x - b.x || a.z - b.z);
  return out.slice(0, 64);
}

const round = (n: number) => Math.round(n * 100) / 100;

/** The actor names a map has, for the log, so a wrong guess at a target's actor can be put right after one visit. */
export function actorSummary(placements: readonly Placement[], like: RegExp): string[] {
  const names = new Set<string>();
  for (const p of placements) if (isString(p.actor) && like.test(p.actor)) names.add(p.actor);
  return [...names].sort().slice(0, 40);
}

/** A target is checked off when the game says it is done, or the player ticked it in Atlas. */
export function isChecked(target: GuideTarget, found: FoundTarget, ticks: readonly string[]): boolean {
  return found.done || ticks.includes(`${target.id}:${found.key}`);
}

export type TrackerLine = { label: string; done: number; total: number | null; complete: boolean; left?: number };

/**
 * One line a target: "Free the carpenters", 3 of 4. The total is the known one, else how many were found. A target
 * whose game counter counts down (the captive Gorons) shows how many are left instead, as the game's own page does; it
 * is done at 0 only once the counter was seen above 0 (`peak`), so a counter not started yet never reads as done.
 */
export function trackerLine(
  target: GuideTarget,
  found: readonly FoundTarget[],
  ticks: readonly string[],
  counted?: number,
  peak?: number,
): TrackerLine {
  if (target.countKind === "left" && counted !== undefined) {
    return { label: target.label, done: 0, total: null, left: counted, complete: counted === 0 && (peak ?? 0) > 0 };
  }
  const checked = found.filter((f) => isChecked(target, f, ticks)).length;
  const done = Math.max(checked, counted ?? 0);
  const total = target.expected ?? (found.length > 0 ? found.length : null);
  return { label: target.label, done, total, complete: total !== null && done >= total };
}

/**
 * "3/6", or "0/?" while the mod has not found the things to count yet (so a bare 0 never reads as a total), or "5 left"
 * for a counter that counts down ("Done" at the end).
 */
export function formatCount(line: TrackerLine): string {
  if (line.left !== undefined) return line.complete ? "Done" : `${line.left} left`;
  return `${line.done}/${line.total === null ? "?" : line.total}`;
}

/**
 * Breaks text into lines of at most `width` characters, at spaces where it can, keeping at most `maxLines` (the last
 * one ending in "..." when text is left over). The HUD draws each line as its own one-line text: the game lays a
 * wrapped text out as one line high, so a second line would draw over the row under it.
 */
export function wrapText(text: string, width: number, maxLines = Number.POSITIVE_INFINITY): string[] {
  const words = text.replace(/\s+/g, " ").trim().split(" ").filter(Boolean);
  const lines: string[] = [];
  let line = "";
  for (let word of words) {
    while (word.length > width) {
      if (line) {
        lines.push(line);
        line = "";
      }
      lines.push(word.slice(0, width));
      word = word.slice(width);
    }
    if (!line) line = word;
    else if (line.length + 1 + word.length <= width) line += ` ${word}`;
    else {
      lines.push(line);
      line = word;
    }
  }
  if (line) lines.push(line);
  if (lines.length <= maxLines) return lines;
  const kept = lines.slice(0, Math.max(1, maxLines));
  const last = kept[kept.length - 1] ?? "";
  kept[kept.length - 1] = last.length + 3 <= width ? `${last}...` : `${last.slice(0, Math.max(0, width - 3)).trimEnd()}...`;
  return kept;
}

export type StepView = { index: number; text: string; state: "done" | "current" | "todo"; place: string | null; marked: boolean };

/**
 * The player's own ticks in the steps window: quest id, then step index, then done or not. A mark wins over where
 * Atlas has the guide; a step marked the way Atlas already has it is no mark at all, so Atlas's progress shows again.
 */
export type StepMarks = Record<string, Record<string, boolean>>;

/**
 * A quest's steps with each one's state: Atlas's (done before the step it is on, the step it is on, the rest to do)
 * unless the player ticked or unticked it in the steps window.
 */
export function stepsView(quest: GuideQuest, current: GuideCurrent | null, marks: StepMarks = {}): StepView[] {
  const own = marks[quest.id] ?? {};
  return quest.steps.map((text, index) => {
    let state: StepView["state"] = "todo";
    if (quest.done) state = "done";
    else if (quest.current && current && current.objectiveId === quest.id) {
      state = index < current.stepIndex ? "done" : index === current.stepIndex ? "current" : "todo";
    }
    const mark = own[String(index)];
    const place = quest.places[index] ?? null;
    if (mark === true) return { index, text, state: "done", place, marked: true };
    if (mark === false && state === "done") return { index, text, state: "todo", place, marked: true };
    return { index, text, state, place, marked: false };
  });
}

/** The marks after the player ticks (`done` true) or unticks a step; Atlas's own state for it is `atlasDone`. */
export function markStep(marks: StepMarks, questId: string, index: number, done: boolean, atlasDone: boolean): StepMarks {
  const own = { ...(marks[questId] ?? {}) };
  if (done === atlasDone) delete own[String(index)];
  else own[String(index)] = done;
  const next = { ...marks };
  if (Object.keys(own).length === 0) delete next[questId];
  else next[questId] = own;
  return next;
}

/** Stored marks as read back from the mod's storage; anything else is no marks. */
export function parseStepMarks(raw: unknown): StepMarks {
  const out: StepMarks = {};
  if (!isObject(raw)) return out;
  for (const [quest, steps] of Object.entries(raw)) {
    if (!isObject(steps)) continue;
    const own: Record<string, boolean> = {};
    for (const [i, v] of Object.entries(steps)) if (/^\d+$/.test(i) && typeof v === "boolean") own[i] = v;
    if (Object.keys(own).length > 0) out[quest] = own;
  }
  return out;
}

export function startQuestIndex(quests: readonly GuideQuest[]): number {
  const current = quests.findIndex((q) => q.current);
  if (current >= 0) return current;
  const open = quests.findIndex((q) => !q.done);
  return open >= 0 ? open : 0;
}

/** Steps through the quests, wrapping at either end. */
export function stepQuest(index: number, by: number, count: number): number {
  if (count <= 0) return 0;
  return (((index + by) % count) + count) % count;
}

/** The game map icon each kind of Atlas item is drawn with, when its own PNG cannot be used. */
export const ITEM_GAME_ICON = "MapIconTreasure_00";

/** The PNG each kind of Atlas item is drawn with (in images/). Kinds not here are not drawn on the minimap. */
export const ITEM_ICONS: Record<string, string> = {
  gs: "images/item-skulltula.png",
  heart: "images/item-heart.png",
  container: "images/item-container.png",
  bean: "images/item-bean.png",
  fairy: "images/item-fairy.png",
  bottle: "images/item-bottle.png",
};

export const TARGET_ICON = "images/quest-target.png";

/** The settings that pick which kinds of item go on the map. */
export type ItemFilter = { hideCollected: boolean };

export type ItemMarkerSpec = { id: string; cat: string; name: string; x: number; y: number | null; z: number; done: boolean };

/** The Atlas items to draw: the kinds with an icon, the collected ones left out when the player asked. */
export function itemMarkers(items: readonly GuideItem[], filter: ItemFilter): ItemMarkerSpec[] {
  return items
    .filter((item) => item.cat in ITEM_ICONS && !(filter.hideCollected && item.done))
    .slice(0, 200)
    .map((item) => ({ id: item.id, cat: item.cat, name: item.name, x: item.x, y: item.y, z: item.z, done: item.done }));
}

/** A marker id has to be 1 to 64 bytes, unique in its layer. */
export function markerId(prefix: string, id: string): string {
  return `${prefix}:${id}`.slice(0, 64);
}

/** The game's button names (the Switch's) as an Xbox pad labels them, for the shoulders and the two small buttons. */
const PAD_LABELS: Record<string, string> = { L: "LB", R: "RB", ZL: "LT", ZR: "RT", PLUS: "Menu", MINUS: "View" };

/**
 * The steps key as the pause-menu hint names it: the controller chord as the pause menu's own bar labels the pad
 * ("LB+RB"), then the keyboard key ("LB+RB or F6"). `value` is the keybind setting's value, `{ key, pad }`; a chord
 * the value does not give is the mod's own default (L+R, the shoulder buttons: the triggers aim the bow and most
 * other items in play).
 */
export function stepsKeyHint(value: unknown, defaultPad = "L+R"): string {
  const v = (isObject(value) ? value : isString(value) ? { key: value } : {}) as { key?: unknown; pad?: unknown };
  const pad = isString(v.pad) && v.pad.trim() !== "" ? v.pad : defaultPad;
  const padText = pad
    .split("+")
    .map((b) => b.trim())
    .filter((b) => b !== "")
    .map((b) => PAD_LABELS[b.toUpperCase()] ?? (b.length <= 2 ? b.toUpperCase() : b[0]!.toUpperCase() + b.slice(1)))
    .join("+");
  const key = isString(v.key) && v.key.trim() !== "" ? v.key : null;
  return key ? `${padText} or ${key}` : padText;
}

/**
 * The controller buttons the steps window opens with, read by the mod itself from the pad. Longshot 4.1's Keybinds
 * page cannot take a controller's buttons (fixed in Longshot after 4.1), so this setting is how to choose them there.
 * The first is none: only the keybind (its keyboard key and its controller buttons) opens the window.
 */
export const STEPS_PAD_CHOICES: readonly { label: string; chord: string | null }[] = [
  { label: "Keybind only", chord: null },
  { label: "LB+RB", chord: "l+r" },
  { label: "LB+LT", chord: "l+zl" },
  { label: "RB+RT", chord: "r+zr" },
  { label: "View+LT", chord: "minus+zl" },
  { label: "View+RT", chord: "minus+zr" },
];

/** The chord of a `steps_pad` choice, or null for none (or a value out of range). */
export function stepsPadChord(choice: unknown): string | null {
  return typeof choice === "number" && Number.isInteger(choice) ? (STEPS_PAD_CHOICES[choice]?.chord ?? null) : null;
}

/** The game's other names for a few buttons, so a chord matches whichever the pad state uses. */
const BUTTON_ALIASES: Record<string, readonly string[]> = {
  ls: ["ls", "lstick", "leftStick"],
  rs: ["rs", "rstick", "rightStick"],
  minus: ["minus", "select", "back"],
  plus: ["plus", "start"],
};

/** A chord's buttons in one order, so "zr+zl" and "zl+zr" are the same chord. */
export function chordKey(chord: string | null | undefined): string {
  if (!chord) return "";
  return chord
    .split("+")
    .map((b) => b.trim().toLowerCase())
    .filter((b) => b !== "")
    .sort()
    .join("+");
}

/** Whether every button of a chord is held in a pad state's `buttons`. */
export function chordHeld(buttons: unknown, chord: string | null): boolean {
  if (!chord || !isObject(buttons)) return false;
  const parts = chordKey(chord).split("+");
  if (parts.length === 0 || parts[0] === "") return false;
  return parts.every((b) => (BUTTON_ALIASES[b] ?? [b]).some((name) => buttons[name] === true));
}

/** The keybind setting's own controller chord, `{ key, pad }`'s pad, or the default. */
export function keybindPad(value: unknown, defaultPad = "l+r"): string {
  const v = isObject(value) ? value : {};
  return isString(v.pad) && v.pad.trim() !== "" ? v.pad : defaultPad;
}

/** The pause hint's buttons: the chosen chord when the player picked one, else the keybind's. */
export function stepsHint(keyValue: unknown, choice: unknown): string {
  const chosen = stepsPadChord(choice);
  if (!chosen) return stepsKeyHint(keyValue);
  const v = isObject(keyValue) ? keyValue : isString(keyValue) ? { key: keyValue } : {};
  return stepsKeyHint({ ...v, pad: chosen });
}
