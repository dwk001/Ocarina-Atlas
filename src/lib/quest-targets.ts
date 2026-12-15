/**
 * Things a walkthrough objective asks you to find several of, like the captive Gorons in the Fire Temple.
 *
 * Atlas has no positions for these. The in-game mod (longshot-mod/) finds them in the game's own placement files by
 * actor name, keeps what it found in its Longshot storage, and Atlas reads that back to draw them on its map. The actor
 * names below are a best guess from the game's naming (`Npc_...`): the mod logs the names it sees in each map, so a
 * guess that finds nothing can be corrected after one visit.
 */
export type QuestTarget = {
  id: string
  /** The walkthrough objective this belongs to. */
  objectiveId: string
  /** The detailed step that asks for it, counted from 0. The checklist shows under that step. */
  step: number
  /** The tracker's line, as in "Free the Gorons 3/6": short, as the tracker's box is small. */
  label: string
  /** What one of them is called in a list: "Goron" gives "Goron 1", "Goron 2"... */
  itemName: string
  /** Telemetry scene key (and Longshot map name, less any _Child/_Adult ending) the targets are in. */
  scene: string
  /** Regular expression (case-insensitive) an actor name must match. */
  actor: string
  /** Regular expression (case-insensitive) that rules an actor name out again. */
  exclude?: string
  /** A game flag that counts them, when the game keeps one. */
  countFlag?: string
  /** What the flag counts: how many are done (the default), or how many are left, as the game's own page shows it. */
  countKind?: 'done' | 'left'
  /** How many there are, when known for sure. Otherwise the count is how many the mod found. */
  expected?: number
}

export const questTargets: readonly QuestTarget[] = [
  {
    id: 'fire-gorons',
    objectiveId: 'fire',
    step: 3,
    label: 'Free the Gorons',
    itemName: 'Goron',
    scene: 'FireTemple',
    actor: 'Goron',
    exclude: 'Darunia|Boss|Volvagia|Big|Roll|Shop|Statue',
    // The game's Threads of Time page says "Gorons held captive: 5", counting down as each is freed. Longshot's list of
    // the game's flags has NumberOfCoughtGoron, a number in the world's flags, which reads as that count; the tracker
    // shows it as "5 left". Not yet seen in a game run: if it counts the other way, countKind goes.
    countFlag: 'NumberOfCoughtGoron',
    countKind: 'left',
  },
  {
    id: 'fortress-carpenters',
    objectiveId: 'fortress',
    step: 2,
    label: 'Free the carpenters',
    itemName: 'Carpenter',
    scene: 'GerudoFortress',
    actor: 'Carpenter|Daiku',
    exclude: 'Boss|Mutoh|Muto',
    countFlag: 'GerudoFortress_Meet_FourCarpenter_NumOfCarpenterHelped',
    expected: 4,
  },
]

export function targetsForObjective(objectiveId: string | null | undefined): QuestTarget[] {
  if (!objectiveId) return []
  return questTargets.filter((target) => target.objectiveId === objectiveId)
}

/** A found target's key in tick lists: the target's id and the game's placement id. */
export function tickKey(targetId: string, placementKey: string): string {
  return `${targetId}:${placementKey}`
}
