import type { ZoneSpot } from './walkthrough-route'

/**
 * Detailed, one-action-at-a-time directions for each story objective.
 * A step with `at` moves the map pin and the trail to that spot while it is
 * the current step. Written from the original game's layout, so a few rooms
 * may differ in the remake.
 */
export type DetailedStep = {
  /** The step in a line or two, as the step lists show it. */
  text: string
  at?: ZoneSpot
  /**
   * The step whole, as a walkthrough gives it: one paragraph an entry, in the order you do them (the room and its
   * floor, what to look for, what to press). Shown on the step's Details screen. Leave it out for a step its line
   * already says in full.
   */
  details?: readonly string[]
}

const kf = (x: number, y: number): ZoneSpot => ({ zone: 'kokiri-forest', at: { x, y } })
const both = (zone: string, x: number, y: number): ZoneSpot => ({ zone, at: { nino: { x, y }, adulto: { x, y } } })

export const detailedSteps: Readonly<Record<string, readonly DetailedStep[]>> = {
  'equip-link': [
    { text: 'Walk to the training ground in the bottom-left corner of the village and crawl into the small hole at the back of it.', at: kf(0.25, 0.75) },
    { text: 'Follow the passage. A boulder rolls along it, so step into a side gap whenever it comes toward you. The Kokiri Sword is in the chest at the far end.' },
    { text: 'Back in the village, cut grass and lift rocks until you have 40 rupees.' },
    { text: 'Buy the Deku Shield in the Kokiri Shop. Open the pause menu and equip the sword and the shield.' },
    { text: 'Talk to Mido, who stands in front of the path to the Great Deku Tree on the east side of the village. He lets you through now.', at: kf(0.62, 0.56) },
  ],
  'deku-tree': [
    { text: 'Follow the path past Mido to the Great Deku Tree. After he speaks, walk into his open mouth.', at: kf(0.81, 0.42) },
    { text: 'On the ground floor, climb the vine wall and follow the ledge around the trunk to the door on the second floor. The Fairy Slingshot is in that room.' },
    { text: 'Keep climbing to the top ledge. Jump down onto the web in the middle of the ground floor to break through to the basement.' },
    { text: 'In the basement, light a Deku Stick on a burning torch and touch it to the web on the floor or the unlit torches to open the next room.' },
    { text: 'Hold up your shield in front of the three Deku Scrubs so their nuts bounce back. Hit them in the order two, three, one.' },
    { text: 'In Gohma’s room, look up to find her. Shoot her eye with the slingshot when it turns red, then strike while she is down. Step into the blue light for the Kokiri’s Emerald.' },
  ],
  zelda: [
    { text: 'Leave the village through the tunnel on its west side. Saria gives you the Fairy Ocarina on the bridge.', at: kf(0.056, 0.329) },
    { text: 'Cross Hyrule Field to the drawbridge at the north. It is raised at night, so arrive during the day.', at: { zone: 'hyrule-field', at: { x: 0.58, y: 0.09 } } },
    { text: 'Cross the market square and take the road on its north side up to the castle.', at: { zone: 'hyrule-castle-town', at: { nino: { x: 0.495, y: 0.138 } } } },
    { text: 'Talk to Malon by the castle road to get the Weird Egg. Keep walking and it hatches into a Cucco.', at: { zone: 'hyrule-castle', at: { nino: { x: 0.56, y: 0.66 } } } },
    { text: 'Climb the vines beside the gate to get past the guard. Talon sleeps by the crates near the castle wall. Use the Cucco on him to wake him.', at: { zone: 'hyrule-castle', at: { nino: { x: 0.17, y: 0.44 } } } },
    { text: 'Push the crates into the moat to make a step, climb up, and crawl through the drain in the castle wall.' },
    { text: 'Sneak through the courtyard and stay out of the guards’ sight lines. If one spots you, you are sent back out.' },
    { text: 'Talk to Zelda at the window at the far end. On your way out, Impa teaches you Zelda’s Lullaby.', at: { zone: 'hyrule-castle', at: { nino: { x: 0.33, y: 0.12 } } } },
  ],
  saria: [
    { text: 'From Kokiri Forest, take the tunnel at the top of the village into the Lost Woods.', at: kf(0.397, 0.1) },
    { text: 'From the Kokiri entrance, turn right, left, right, left, straight, left, right. If you get lost, pick the tunnel where the music is loudest.', at: { zone: 'lost-woods', at: { x: 0.447, y: 0.604 } } },
    { text: 'Leave by the exit at the top of the Lost Woods map to reach the Sacred Forest Meadow.', at: { zone: 'lost-woods', at: { x: 0.6, y: 0.047 } } },
    { text: 'Defeat the Wolfos at the meadow entrance to open the gate, then work through the hedge maze.', at: { zone: 'sacred-forest-meadow', at: { x: 0.472, y: 0.9 } } },
    { text: 'Climb the stairs at the far end and talk to Saria on the stump. Play back the song she teaches you.', at: { zone: 'sacred-forest-meadow', at: { x: 0.47, y: 0.08 } } },
  ],
  bracelet: [
    { text: 'In Kakariko Village, show Zelda’s Letter to the guard at the gate at the top of the village.', at: both('kakariko-village', 0.566, 0.059) },
    { text: 'Climb Death Mountain Trail and enter Goron City by the opening on the upper part of the trail.', at: { zone: 'death-mountain-trail', at: { x: 0.471, y: 0.309 } } },
    { text: 'Go down to the lowest floor. Stand on the rug in front of Darunia’s big door and play Zelda’s Lullaby.', at: { zone: 'goron-city', at: { x: 0.54, y: 0.2 } } },
    { text: 'Inside, play Saria’s Song for Darunia. He dances and gives you Goron’s Bracelet.', at: { zone: 'goron-city', at: { x: 0.54, y: 0.2 } } },
  ],
  dodongo: [
    { text: 'Leave Goron City and walk down the trail to the ledge above the sealed cave. Pick up the Bomb Flower and drop it onto the boulder below.', at: { zone: 'death-mountain-trail', at: { x: 0.36, y: 0.55 } } },
    { text: 'Walk down to the opened cave and go in.', at: { zone: 'death-mountain-trail', at: { x: 0.33, y: 0.6 } } },
    { text: 'Blow up the cracked walls with Bomb Flowers. In the big room, set off the line of Bomb Flowers around the staircase to lower it.' },
    { text: 'Go upstairs and follow the path to the Bomb Bag chest.' },
    { text: 'From the bridge above the giant skull, drop a bomb into each eye to open its mouth.' },
    { text: 'In the boss room, throw a bomb into King Dodongo’s mouth while he breathes in, then strike him. Take the blue light for the Goron’s Ruby.' },
  ],
  'ruto-letter': [
    { text: 'Cross Hyrule Field to the river on its east side. Bomb the rocks at the entrance to Zora’s River.', at: { zone: 'hyrule-field', at: { x: 0.944, y: 0.408 } } },
    { text: 'Follow the river upstream to the waterfall. Stand on the mark and play Zelda’s Lullaby to open Zora’s Domain.', at: { zone: 'zoras-river', at: { x: 0.945, y: 0.283 } } },
    { text: 'Find the Zora who runs the diving game. Win it by grabbing every rupee before time runs out to earn the Silver Scale.', at: { zone: 'zoras-domain', at: { x: 0.36, y: 0.38 } } },
    { text: 'Dive into the deep pool at the bottom of the Domain and swim through the tunnel. It comes out in Lake Hylia.', at: { zone: 'zoras-domain', at: { x: 0.12, y: 0.78 } } },
    { text: 'The bottle with Ruto’s letter lies on the lake bed near the tunnel. Dive down to pick it up.', at: { zone: 'lake-hylia', at: { x: 0.65, y: 0.34 } } },
    { text: 'Swim back through the tunnel and show the letter to King Zora on his throne. He moves aside.', at: { zone: 'zoras-domain', at: { x: 0.74, y: 0.75 } } },
    { text: 'Catch a fish in the empty bottle before you leave, or buy one at the Zora shop.' },
  ],
  jabu: [
    { text: 'Walk behind King Zora’s throne to reach Zora’s Fountain.', at: { zone: 'zoras-domain', at: { x: 0.945, y: 0.752 } } },
    { text: 'Stand on the platform in front of Jabu-Jabu and release the fish from your bottle. Jabu-Jabu swallows you.', at: { zone: 'zoras-fountain', at: { nino: { x: 0.41, y: 0.35 } } } },
    { text: 'Find Ruto and drop down the hole after her. Pick her up and carry her wherever you go from here.' },
    { text: 'Open the Boomerang chest, then use the Boomerang to cut the hanging tentacles that block the doors.' },
    { text: 'Use Ruto’s weight on the floor switches. When she spots the Spiritual Stone, follow the cleared path to the boss.' },
    { text: 'Hit Barinade with the Boomerang to knock off its jellyfish, then strike the body. Leave with Ruto to receive Zora’s Sapphire.' },
  ],
  'master-sword': [
    { text: 'Go to the drawbridge in Hyrule Field. After Zelda rides past, dive into the moat for the Ocarina of Time and learn the Song of Time.', at: { zone: 'hyrule-field', at: { x: 0.58, y: 0.09 } } },
    { text: 'Walk into Castle Town and take the road on the right of the square to the Temple of Time.', at: both('hyrule-castle-town', 0.8, 0.28) },
    { text: 'Play the Song of Time at the altar, go through the Door of Time, and pull the Master Sword.', at: both('hyrule-castle-town', 0.8, 0.24) },
  ],
  hookshot: [
    { text: 'From Kakariko Village, take the path on the east side to the Graveyard.', at: both('kakariko-village', 0.945, 0.65) },
    { text: 'Go to Dampé’s grave, stand behind it, and pull it back. Drop into the hole.', at: both('graveyard', 0.395, 0.6) },
    { text: 'Race Dampé’s ghost through the tunnels and keep close to him. Reach the end with him to get the Hookshot.' },
    { text: 'Play the Song of Time in front of the blue block to clear it and climb out into the windmill.' },
  ],
  forest: [
    { text: 'Cross the Lost Woods toward the Sacred Forest Meadow. Play Saria’s Song for Mido if he blocks the way.', at: { zone: 'lost-woods', at: { x: 0.6, y: 0.08 } } },
    { text: 'Get past the Moblins in the meadow maze. Step aside when one charges at you.', at: { zone: 'sacred-forest-meadow', at: { x: 0.472, y: 0.6 } } },
    { text: 'At the top, Sheik teaches you the Minuet of Forest. Hookshot onto the branch above the entrance to reach the temple door.', at: { zone: 'sacred-forest-meadow', at: { x: 0.47, y: 0.06 } } },
    { text: 'Find the small keys in the entry hall and both courtyards, then move the big blocks to reach the twisted corridors.' },
    { text: 'Defeat the Stalfos for the Fairy Bow, then shoot the Poe paintings and defeat the four Poe sisters to bring back the elevator.' },
    { text: 'Push the basement walls around to reach the boss door. Shoot Phantom Ganon when he rides out of a painting, then hit his magic back with your sword.' },
  ],
  fire: [
    {
      text: 'In Goron City as an adult, stop the small rolling Goron with a bomb and talk to him for the Goron Tunic.',
      at: { zone: 'goron-city', at: { x: 0.5, y: 0.5 } },
      details: [
        'Go to Goron City as an adult. The town is a stack of round floors. The small Goron rolls round the floor one level down from the entrance you came in by.',
        'He slows down near the Bomb Flowers on that floor, where his loop starts and ends. That is the easiest place to stop him.',
        'Set a bomb from your bag on his path just before he reaches it. Your own bombs blow up sooner than a Bomb Flower, so they are easier to time. If you miss, wait for him to come round again.',
        'Once the blast stops him, talk to him. He is Darunia’s son. Go through all of his questions and agree to help. He gives you the Goron Tunic for free (the shop sells it later for 600 Rupees).',
      ],
    },
    {
      text: 'Go through Darunia’s room into Death Mountain Crater and equip the Goron Tunic.',
      at: { zone: 'goron-city', at: { x: 0.541, y: 0.055 } },
      details: [
        'Open the menu and put on the Goron Tunic now. The crater’s heat drains your hearts quickly without it.',
        'Drop to the bottom floor of Goron City and go through the door on the north side into Darunia’s room.',
        'At the back of that room stands a big stone statue. Grab it and pull it out from the wall. The opening behind it leads to Death Mountain Crater.',
      ],
    },
    {
      text: 'Hookshot across the gap in the bridge and follow the path down to the temple.',
      at: { zone: 'death-mountain-crater', at: { x: 0.61, y: 0.08 } },
      details: [
        'Coming into the crater from Goron City, turn left. A bridge runs off to the left with a gap in the middle.',
        'Stand at the near end of the gap and fire the Hookshot at the far side of the bridge to pull yourself across.',
        'Walk on a little and Sheik appears and teaches you the Bolero of Fire. Later you can play it to warp straight to this spot.',
        'After Sheik leaves, turn left and climb the stairs. The Fire Temple’s door is at the top.',
      ],
    },
    {
      text: 'Free each imprisoned Goron to get their key. Climb through the boulder maze and the fire walls to the Megaton Hammer.',
      details: [
        'Guides number the small keys differently, so go by the rooms below, not by key numbers.',
        'Entrance hall: climb the stairs and take the door on the left. Darunia is in this big lava room. Talk to him, then cross the platforms on the left side of the room and step on the switch there. It opens the first Goron’s cell, and he gives you a small key.',
        'Back in the entrance hall, use the key on the door straight ahead. It leads to a large room with a bridge over the lava.',
        'Lava bridge room: a caged Goron sits on the left side (key). On the right side a wall has cracks in it. Blow it open with a bomb for another Goron (key).',
        'Climb the metal fence on the wall to the floor above. Push the stone block onto the jet of fire so it rides up like a lift to the next floor.',
        'Pink crystal switches turn off the walls of fire for a short time. Hit one with your sword, then run through before the fire comes back.',
        'Boulder maze: rolling boulders run along set paths, so wait for one to pass. The Dungeon Map chest is on the left side. On the right side, bomb the cracked wall to reach another Goron (key).',
        'Find the stone eye on the wall and shoot it with an arrow. A door opens. The Compass chest is in a small alcove nearby.',
        'Hop across the platforms to another caged Goron (key). Then find the big crack in the floor, bomb it, and drop through to the Goron below (key).',
        'Use a key on the locked door into the fire wall maze. Walls of fire block most paths, so keep to the narrow safe lanes. Carry the small block onto the floor switch to shut the fire walls off, then reach the Goron there (key).',
        'The last door leads to Flare Dancer, a fire creature. Hit its flames with the Hookshot to knock its core out, then slash the core. When it falls, ride the pillar in the middle of the room up.',
        'Upstairs, hit the pink crystal to drop the fire walls, then step on the floor switch. Stone steps rise out of the lava for a few seconds. Run up them to the big chest: the Megaton Hammer.',
      ],
    },
    {
      text: 'Hammer down to the rusted switches, drop the pillar to the boss door, and get the Boss Key on the first floor.',
      details: [
        'Rusted switches are flat, brown, rusty plates in the floor. Your sword does nothing to them, but one hit from the Hammer pushes them in. Equip the Hammer on a button first.',
        'Near the Hammer chest, a big stone block with a face on it sticks up out of the floor. Hammer it down. This opens the way down a floor. Hammer the face statue that blocks the doorway there and go through.',
        'In that room, hammer the face block in the middle to make a set of stairs. Pick up a wooden crate, carry it down and set it on the blue floor switch. That holds the door open.',
        'In the next room you are above the fire wall maze. Stand on the face block in the floor and hammer it. It sinks and you drop into a closed-off part of the maze.',
        'Turn around: the first rusted switch is right behind you. Hammer it to open the door. Smash any black stones in the way.',
        'Stand by the blue block and play the Song of Time to move it, then cross. The second rusted switch is by a caged Goron. Hammer it, and he gives you a key.',
        'Hammer the big face block next to him. It falls through the floor into Darunia’s room and becomes the bridge to the boss door. Drop down to the first floor.',
        'In the entrance hall, the statue to the right of the stairs (east side) can be hammered out of the way. Use your new key on the door behind it.',
        'Inside: Torch Slugs crawl about. Hammer the floor near one to flip it, then hit it.',
        'Next come floor tiles that fly at you and a Like Like. Take off the Goron Tunic and your shield before you fight it, because it swallows them. They come back when it dies.',
        'Then a second Flare Dancer. Hookshot it out of its flames and slash the core, as before.',
        'The third rusted switch is past it. Hammer it to free the last Goron. The Boss Key is in the big chest.',
        'Leave by the door that takes you back to the entrance hall. Climb the stairs, take the left door into Darunia’s room, cross on the fallen pillar and open the boss door.',
      ],
    },
    {
      text: 'Hit Volvagia with the Hammer when it pokes out of a hole, then slash it with your sword.',
      details: [
        'Keep the Goron Tunic on and the Hammer on a button.',
        'Volvagia is a fire dragon that rises from the holes of lava round the arena. Some flare up as a fake. Watch which hole flares last: that is where it comes out.',
        'When its head pokes out, run over and hit it with the Hammer. While it is stunned, slash it with your sword as many times as you can.',
        'When it flies up, it breathes fire and drops rocks from the ceiling. Watch for the dark shadows on the floor and step out of them.',
        'Once it falls, take the Heart Container, then step into the blue light to leave. You get the Fire Medallion.',
      ],
    },
  ],
  'iron-boots': [
    { text: 'Walk behind King Zora’s frozen throne to reach Zora’s Fountain.', at: { zone: 'zoras-domain', at: { x: 0.945, y: 0.752 } } },
    { text: 'Jump across the floating ice to the Ice Cavern entrance at the north of the fountain.', at: { zone: 'zoras-fountain', at: { adulto: { x: 0.62, y: 0.09 } } } },
    { text: 'Fill an empty bottle with Blue Fire and pour it on the red ice to melt it.' },
    { text: 'In the sliding block room, push the block to reach every silver rupee and open the exit.' },
    { text: 'Defeat the White Wolfos to reach the Iron Boots. Sheik teaches you the Serenade of Water on the way out.' },
  ],
  water: [
    { text: 'Go to Lake Hylia. Equip the Zora Tunic and the Iron Boots and sink to the lake bed by the temple.', at: { zone: 'lake-hylia', at: { x: 0.48, y: 0.64 } } },
    { text: 'Hookshot the switch above the sunken door to open it.' },
    { text: 'Follow Ruto up to the first Triforce mark and play Zelda’s Lullaby to change the water level. Check the lower doors each time the water drops.' },
    { text: 'At the middle level, look under the floating platform in the central tower.' },
    { text: 'Defeat Dark Link for the Longshot, then use it to reach the Boss Key and the boss route from the highest water level.' },
    { text: 'Pull Morpha’s core out of the water with the Longshot and hit it with your sword.' },
  ],
  lens: [
    { text: 'As an adult, talk to the music box man in the Kakariko windmill to learn the Song of Storms.', at: both('kakariko-village', 0.78, 0.5) },
    { text: 'Return the Master Sword in the Temple of Time to become a child again.', at: both('hyrule-castle-town', 0.8, 0.24) },
    { text: 'As a child, play the Song of Storms in the windmill to drain the well.', at: both('kakariko-village', 0.78, 0.5) },
    { text: 'Climb down into the well and follow the water channel to the Triforce mark. Play Zelda’s Lullaby.', at: { zone: 'kakariko-village', at: { nino: { x: 0.635, y: 0.51 } } } },
    { text: 'Back near the entrance, crawl through the new opening and defeat Dead Hand. Open the chest for the Lens of Truth.' },
  ],
  'dins-fire': [
    { text: 'Climb Death Mountain Trail to the summit.', at: { zone: 'death-mountain-trail', at: { x: 0.6, y: 0.22 } } },
    { text: 'Bomb the cracked wall by the owl’s perch and go in.', at: { zone: 'death-mountain-trail', at: { x: 0.62, y: 0.16 } } },
    { text: 'Stand on the Triforce mark, play Zelda’s Lullaby, and pay the Great Fairy 25 rupees for the magic meter and Din’s Fire.' },
  ],
  shadow: [
    { text: 'Visit Kakariko as an adult. Sheik teaches you the Nocturne of Shadow.', at: both('kakariko-village', 0.5, 0.5) },
    { text: 'Play the Nocturne of Shadow to warp to the ledge behind the Graveyard.', at: { zone: 'graveyard', at: { adulto: { x: 0.9, y: 0.5 } } } },
    { text: 'Cast Din’s Fire to light every torch at the entrance at once.', at: { zone: 'graveyard', at: { adulto: { x: 0.93, y: 0.5 } } } },
    { text: 'Use the Lens of Truth to tell real walls and floors from fake ones. Defeat Dead Hand for the Hover Boots.' },
    { text: 'Cross the gaps with the Hover Boots and work down through the lower rooms.' },
    { text: 'Play Zelda’s Lullaby on the ferry and jump off before it sinks. Stun both of Bongo Bongo’s hands with arrows, then use the Lens to shoot its eye.' },
  ],
  fortress: [
    { text: 'Cross Gerudo Valley to the broken bridge. Use the Longshot on the tree across it, or jump it with Epona.', at: { zone: 'gerudo-valley', at: { x: 0.5, y: 0.55 } } },
    { text: 'Sneak into the fortress. If a guard spots you, you are thrown in a cell and have to climb out.', at: { zone: 'gerudos-fortress', at: { x: 0.107, y: 0.551 } } },
    { text: 'Find each of the four imprisoned carpenters. Defeat the guard in each area for the cell key and free them.', at: { zone: 'gerudos-fortress', at: { x: 0.4, y: 0.35 } } },
    { text: 'After the last rescue, accept the Gerudo pass and talk to the guard at the desert gate.', at: { zone: 'gerudos-fortress', at: { x: 0.12, y: 0.12 } } },
  ],
  gauntlets: [
    { text: 'As an adult, go through the desert gate and follow the flags across the Haunted Wasteland.', at: { zone: 'gerudos-fortress', at: { x: 0.058, y: 0.068 } } },
    { text: 'At the stone shelter, use the Lens of Truth to see the ghost guide and follow it to Desert Colossus.', at: { zone: 'haunted-wasteland', at: { x: 0.5, y: 0.5 } } },
    { text: 'Walk to the Spirit Temple. Step out again and Sheik teaches you the Requiem of Spirit.', at: { zone: 'desert-colossus', at: { x: 0.17, y: 0.48 } } },
    { text: 'Return the Master Sword in the Temple of Time, then play the Requiem of Spirit as a child to warp back.', at: both('hyrule-castle-town', 0.8, 0.24) },
    { text: 'Talk to Nabooru inside, then crawl into the child route. Work through the sun switches and defeat the Iron Knuckle to reach the Silver Gauntlets chest.', at: { zone: 'desert-colossus', at: { x: 0.17, y: 0.48 } } },
  ],
  spirit: [
    { text: 'Warp to Desert Colossus as an adult and enter the Spirit Temple.', at: { zone: 'desert-colossus', at: { x: 0.17, y: 0.48 } } },
    { text: 'Use the Silver Gauntlets to push the large block at the entrance, then work through the adult rooms.' },
    { text: 'Defeat the Iron Knuckle to reach the Mirror Shield.' },
    { text: 'Reflect sunlight with the Mirror Shield onto the sun switches to open the way up.' },
    { text: 'In the boss room, bounce one witch’s beam into the other. When they merge, take three hits of the same element on the shield, then release it and strike.' },
  ],
  'light-arrows': [
    { text: 'Go to the Temple of Time as an adult and talk to Zelda for the Light Arrows.', at: { zone: 'hyrule-castle-town', at: { adulto: { x: 0.8, y: 0.24 } } } },
    { text: 'Walk up to Ganon’s Castle. The sages build a bridge over the lava.', at: { zone: 'hyrule-castle', at: { adulto: { x: 0.5, y: 0.1 } } } },
  ],
  castle: [
    { text: 'Cross the bridge into Ganon’s Castle.', at: { zone: 'hyrule-castle', at: { adulto: { x: 0.5, y: 0.1 } } } },
    { text: 'Enter each trial door around the barrier. In the Shadow trial, pick up the Golden Gauntlets.' },
    { text: 'Shoot the energy core at the end of each trial with a Light Arrow.' },
    { text: 'Once the barrier falls, fight up the tower to Ganondorf.' },
  ],
  ganon: [
    { text: 'Hit Ganondorf’s magic back at him with your sword. Shoot him with a Light Arrow while he is stunned and strike.' },
    { text: 'Follow Zelda down the collapsing tower.' },
    { text: 'In the final fight, attack Ganon’s tail. When Zelda calls, pick up the Master Sword and finish him.' },
  ],
}
