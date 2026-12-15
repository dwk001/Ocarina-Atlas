# Atlas Route Guide (Longshot mod)

Draws Ocarina Atlas's walkthrough route inside the game, the way a driver-assist display draws the road ahead:

- a **painted blue lane** on the ground ahead of Link, following the route and the height of the ground;
- glowing **`>>>` chevrons** standing at each turn ahead (the next two), pointing the way to turn and pulsing as
  the turn comes near;
- a **pin with the destination's name** (the exit or the walkthrough's next spot) where the route ends.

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

   Longshot asks once for the mod's two permissions: reading the game's state, and drawing in the world.

3. In Atlas, turn on walkthrough mode for your save and open the map of the place you are in. When Atlas draws its
   route there, the lane shows in the game.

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
6. **Is the loading hang the mod's?** If a load hangs, note where, then try the same load once with the mod off
   (start Longshot normally instead of `mod run`). A hang without the mod is Longshot's.

## Files

- `mod.toml`: the manifest.
- `mod/main.ts`: reads the route and draws it.
- `mod/route-geometry.ts`: the geometry (nearest point, lane tiles, turns), with no game calls; its tests are
  `scripts/longshot-route-geometry.test.ts` in Atlas, and `scripts/longshot-route-guide-main.test.ts` runs
  `main.ts` against a stand-in for the game.
- `models/lane.glb`, `images/*.png`: the lane tile and the pictures, made by `node tools/build-assets.mjs`.
- `src/atlas-route.json`: written by Atlas while it runs; not committed.
