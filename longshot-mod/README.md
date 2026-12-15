# Atlas Route Guide (Longshot mod)

Draws Ocarina Atlas's walkthrough route inside the game, the way a driver-assist display draws the road ahead:

- a **painted blue lane** on the ground ahead of Link, following the route and the height of the ground;
- glowing **`>>>` chevrons** standing at each turn ahead (the next two), pointing the way to turn and pulsing as
  the turn comes near;
- a **pin with the destination's name** (the exit or the walkthrough's next spot) where the route ends.

Since 0.2.0 it also has a **quest guide**, from the same walkthrough:

- **Quest item markers**: each thing the current step asks for (each captive Goron in the Fire Temple, each
  carpenter in Gerudo Fortress) as a marker on the pause map and the minimap, checked off once done. Atlas shows
  the same ones on its own map, numbered, with a checklist under the step.
- **Atlas items on the map**: Atlas's Gold Skulltulas, Pieces of Heart, Heart Containers, beans, fairies and
  bottles for the area Link is in, on the pause map and the minimap, checked off once Atlas has them as collected.
- **A quest tracker** in a small box at the side of the screen: the quest's name and one line an objective with
  its count, like "Free the carpenters 3/4" or "Free the Gorons 5 left". The step's full text is in the steps window, not the tracker.
- **A Quest Guide tab** in the pause menu (after Collection): every quest, each opening to its Atlas steps.
- **A steps window**: press F6, or ZL+ZR on a controller (both triggers, LT+RT on an Xbox pad), from any page of the pause menu or in
  play; or the **Quest steps** button on the pause menu's System page, or **Steps window** (X) on the Quest Guide
  tab. It shows the quest Atlas is on with the done steps checked off. Left and Right on the quest switch quests; Up
  and Down go through the steps; A ticks a step off (or back), and the mod keeps your ticks; Right reaches the step's
  **Details**: the whole step, where it happens, the quest's goal and what it counts, with Mark done and Back. The
  buttons are listed at the foot of the window. B closes it.

It is the same route Atlas draws on its map in walkthrough mode. The mod only reads the game's state (Link's
position, the ground's height) and draws its own shapes. It writes nothing to the game, its memory or its saves.

## How it works

1. Ocarina Atlas's map page sends the route it shows (`/api/guide/route`) to Atlas's own server about once a
   second while walkthrough mode is on and the game is live.
2. Atlas turns it into the game's own coordinates (metres) and, **only if you set
   `OCARINA_ATLAS_ROUTE_MOD_DIR`** to this folder, writes it to `src/atlas-route.json` here. With the variable
   unset, Atlas writes nothing outside itself.
3. This mod reads that file twice a second and draws the route. Files under `src/` do not reload the mod, so the
   route can change as often as it likes.

The route is cleared when Atlas stops, and the mod hides everything when the file is older than 20 seconds, when
Link is more than 25 m from the route, and for a moment after each map load.

## What you need

- A Longshot build with the script mod API: **4.1.0 or later, or a recent nightly** (the mod API, `gfx.world` and
  `longshot/files` are from December 2026). Longshot's releases page lists the versions.
- Ocarina Atlas from this branch, run from source or built.

## Setting it up (Windows)

1. Tell Atlas where this folder is, then start Atlas again:

   ```powershell
   setx OCARINA_ATLAS_ROUTE_MOD_DIR "C:\path\to\Ocarina-Atlas\longshot-mod"
   ```

   (`setx` applies to programs started after it. For one PowerShell session only:
   `$env:OCARINA_ATLAS_ROUTE_MOD_DIR = "C:\path\to\Ocarina-Atlas\longshot-mod"`, then start Atlas from it.)

2. Load the mod in Longshot, in developer mode, straight from this folder:

   ```powershell
   Longshot.exe mod check "C:\path\to\Ocarina-Atlas\longshot-mod"
   Longshot.exe mod run "C:\path\to\Ocarina-Atlas\longshot-mod"
   ```

   Longshot asks once for the mod's permissions: reading the game's state, drawing in the world, and, for the quest
   guide, drawing on the map, reading the game's placements, keeping its own data, the HUD, the pause menu, a window
   and a key. If the map markers do not show the first time, restart the game once: the map makes room for a mod's
   markers only when a mod that draws on it is running as the game starts.

3. In Atlas, turn on walkthrough mode for your save and open the map of the place you are in. When Atlas draws its
   route there, the lane shows in the game.

## The quest guide's settings

In the mod's settings page (Mods tab):

- **Quest item markers**, **Atlas items on the map**, **Hide collected items** and **Quest tracker** switch each
  part on or off.
- **Quest tracker size** (50 to 100%) and **Show the step on the tracker** (off by default; on, it adds one short
  line with the step under the quest's name). Move the tracker on the HUD layout page; the game does not let a HUD
  element be dragged to a size.
- **Quest steps window** (F6, or ZL+ZR on a controller) and **Check off nearest quest item** (F7) can be changed in the
  Mods tab. In Longshot 4.1 the Keybinds page's controller field does not take a controller's buttons (it waits for a
  keyboard key, and the value is then refused); Longshot fixed that after 4.1 (its pull request 4000). Until then,
  **Controller buttons for the steps window** picks them: LT+RT (the default), LB+LT, RB+RT, View+LT or View+RT, read
  by the mod itself from the pad, or Keybind only. If the hint still says LB+RB, the keybind kept a chord saved
  earlier: select its controller field and press Delete to clear it. The default is the triggers because LB and RB
  switch pause tabs, X and A are used on Threads of Time, and LS+RS opens Progress.

How the pieces talk: Atlas writes `src/atlas-guide.json` here (the quests, their steps, where the walkthrough is,
the quest items to find and the area's Atlas items), as it writes the route. The mod reads the game's own
placements to find the quest items, and keeps what it found in its Longshot storage
(`%APPDATA%\Longshot\modstore\global\local~atlas-route-guide.json` with the launcher on Windows). Atlas reads that
file back to put the same items on its map; set `OCARINA_ATLAS_MODSTORE_DIR` to the `modstore` folder if yours is
elsewhere.

What is approximate or not possible:

- **Threads of Time itself can't be changed.** A mod cannot change the game's own pause pages or tell which row is
  highlighted on them, so the steps are in the Quest Guide tab and the steps window instead, opened from any page.
  For the same reason the window's button can't be added to the hints along the bottom of Threads of Time: a mod's
  button hints show only on its own page, so the Quest Guide tab's bottom row lists **Steps window** (X). On every
  other pause tab the mod draws its own small "Quest steps LT+RT or F6" hint at the bottom middle of the screen,
  hidden while the steps window is open. A mod can tell the pause menu is open but not which stock tab it is on, so the hint shows on all of them.
  Move it on the HUD layout page if it sits in a bad spot.
- **Which actors are the quest items is a guess** until a game run confirms it (the Gorons by an actor name with
  "Goron" in it, leaving out Darunia and the shop Goron). The log names what it found on each map, on a line
  starting `Atlas Quest Guide: FireTemple:`, and the actor names like it, so a wrong guess can be fixed in
  `src/lib/quest-targets.ts`.
- **When a quest item is done.** The game has a counter for the carpenters, which the mod reads. For the Gorons the
  mod reads `NumberOfCoughtGoron`, which looks like the count the game's page shows as "Gorons held captive", and
  shows it as "5 left". That reading is a guess until a game run: if the tracker's number goes up as you free them,
  the flag counts the other way. Each Goron's own marker is checked off by a tick in Atlas's checklist, or by
  standing by it and pressing F7.
- **Atlas items' places** are Atlas's map pins turned into the game's metres, so they can be a little off the
  game's own spot; in a dungeon they are put on the floor Atlas has them on.
- **Done steps are checked off** with a tick and greyed out, not struck through: the game's text has no
  strike-through.

## Checking it on the first run

None of this has been seen in a game run yet, so a first run should check two things. Both are in Longshot's log
(`Longshot.exe mod where` says where `longshot_log.txt` is), on a line starting `Atlas Route Guide: route`:

- **Units.** The line gives where the game says Link is and where Atlas says he is. They should be within a
  metre or two of each other, and "m from the route" should be small. If they are far apart, the two do not use the
  same units, and the lane will not show (it hides when Link is more than 25 m from the route).
- **Facing.** On a diagonal stretch of the route, the lane's tiles should run along it. If they cross it at an
  angle instead, open `mod/main.ts`, set `FLIP_YAW = true`, and save: Longshot reloads the mod.

Other settings (how far ahead the lane goes, the chevrons' size and height) are constants at the top of
`mod/main.ts`.

What the first run on Dec 15 showed, on Longshot `nightly-1542-8517336a`: the mod passed `mod check`, the lane drew
flat on the Fire Temple floor from Link toward the door, and the game's and Atlas's positions were 0.0 to 0.2 m
apart (units match). Longshot asks for the mod's permissions again each time it starts in developer mode.

## Play-test checklist

Play normally (walk, take doors) rather than using Longshot's debug teleport, which hung on a loading screen twice
in the first run. Atlas on, walkthrough mode on, the map open on the place you are in.

1. **A route with turns.** Pick a step whose route bends, in an overworld place (Kakariko, Hyrule Field). The lane
   should run along the route and around the bends, and a `>>>` (or `<<<`) should stand just past each of the next
   two turns, pointing the way to go and pulsing brighter as you get near.
2. **Tile facing on a diagonal.** On a stretch that runs diagonally, the lane's edges should run along the route.
   If the tiles sit crossways, set `FLIP_YAW = true` in `mod/main.ts` and save.
3. **Ground height.** Walk the lane up a slope or stairs. It should stay on the ground instead of floating or
   sinking. A few seconds after a route appears, the log has a line `ground for route N: X heights found, Y not
   found, floor from A to B m`: many "not found" means the game's ground lookups are not finding the floor.
4. **The destination pin.** Walk until the route's end is in view: a blue pin with a ring on the ground and the
   destination's name above it.
5. **Doors and loads.** Go through a door or a loading zone with the lane showing. Everything should vanish during
   the load and come back about three seconds after, with the new place's route.
6. **Quest items.** In the Fire Temple, on the step that frees the Gorons, the log should name the Gorons found
   (`Atlas Quest Guide: FireTemple: N Goron found`). Open the map: an orange marker for each, and Atlas's map shows
   the same numbered dots. Free one, press F7 beside it: its marker should turn to the done look, and Atlas's
   checklist tick it within a few seconds.
7. **Tracker and steps.** The tracker should be a small box: the quest's name and "Free the Gorons N left", N the
   same as the game's "Gorons held captive" on Threads of Time, going down as you free them. Pause: the Quest Guide
   tab lists every quest. Press F6 or LT+RT on a controller (or the System page's Quest steps): the window opens on
   the current quest, done steps ticked; Left and Right switch quests, Up and Down go through the steps, A ticks one,
   Right then A opens its Details.
8. **Is the loading hang the mod's?** If a load hangs, note where, then try the same load once with the mod off
   (start Longshot normally instead of `mod run`). A hang without the mod is Longshot's.

## Files

- `mod.toml`: the manifest.
- `mod/main.ts`: reads the route and draws it, and starts the quest guide.
- `mod/quest-guide.tsx`: the quest guide (map markers, tracker, Quest Guide tab, steps window); `mod/quest-model.ts`
  its logic with no game calls. Their tests are `scripts/longshot-quest-model.test.ts` and
  `scripts/longshot-quest-guide.test.ts`.
- `mod/route-geometry.ts`: the geometry (nearest point, lane tiles, turns), with no game calls; its tests are
  `scripts/longshot-route-geometry.test.ts` in Atlas, and `scripts/longshot-route-guide-main.test.ts` runs
  `main.ts` against a stand-in for the game.
- `models/lane.glb`, `images/*.png`: the lane tile and the pictures, made by `node tools/build-assets.mjs`.
- `src/atlas-route.json`, `src/atlas-guide.json`: written by Atlas while it runs; not committed.
