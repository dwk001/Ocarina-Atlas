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
    {
      text: 'Follow the path past Mido to the Great Deku Tree. After he speaks, walk into his open mouth.', at: kf(0.81, 0.42),
      details: [
        'From the village, walk up the path past Mido to the clearing where the Great Deku Tree stands.',
        'Stand in front of him and he speaks to you. When he is done his mouth opens. Walk in.',
      ],
    },
    {
      text: 'On the ground floor, climb the vine wall and follow the ledge around the trunk to the door on the second floor. The Fairy Slingshot is in that room.',
      details: [
        'Inside, a Deku Baba (a biting plant) guards the bottom of the ladder by the entrance. Kill it, climb up and follow the wooden walkway that runs round the inside of the trunk.',
        'The big chest on that walkway holds the Dungeon Map.',
        'Keep along the walkway to the door at its end. Hop the short gaps on the way.',
        'Behind the door a Deku Scrub spits nuts at you. Your sword does nothing. Hold up the Deku Shield so a nut bounces back and hits it, then walk up to the stunned Scrub and it opens the door.',
        'Cross the stone platform to the big chest: the Fairy Slingshot. If the platform drops, climb the vines instead. Put the Slingshot on a button.',
        'To get out, shoot the ladder that hangs folded over the doorway so it drops, then climb down and back out through the Scrub’s room to the main room.',
      ],
    },
    {
      text: 'Keep climbing to the top ledge. Jump down onto the web in the middle of the ground floor to break through to the basement.',
      details: [
        'In the main room, Skulltulas (big spiders) hang on the vine wall above the map chest. Shoot all three off with the Slingshot.',
        'Climb that vine wall. Near the top, move right and drop onto the higher walkway.',
        'Side room on this floor: step on the floor switch to raise three platforms, cross them, and open the chest on the far wall for the Compass. A Gold Skulltula is in the left alcove.',
        'Light a Deku Stick on the burning torch in that room and touch it to the unlit torch to open the way out. The Deku Baba there gives you more sticks.',
        'Back on the high walkway, kill the Skulltula hanging where the walkway overlooks the middle of the room. Hit it when it turns and shows its belly.',
        'Below you is the big web over a hole in the middle of the ground floor. Line up with its centre and jump off onto it. You crash through to the basement.',
      ],
    },
    {
      text: 'In the basement, light a Deku Stick on a burning torch and touch it to the web on the floor or the unlit torches to open the next room.',
      details: [
        'You land in a basement pool. Two Gold Skulltulas are here: one on the vines above the Deku Baba ledge, one on the bars by the shallow water.',
        'Step on the switch on the ledge to bring up a lit torch. Light a Deku Stick on it, walk along the shallow water strip, jump to the ledge by the doorway covered in web, and burn the web.',
        'In the next room a Deku Scrub tells you a number order, 2, 3, 1. Reflect its nut with your shield, then shoot the eye above the far door with the Slingshot to open it.',
        'Dive down and press the switch under the water on the left side. The water drops for a while. Ride the moving platform under the bar of spikes to the far ledge.',
        'Kill the Skulltula ahead, then push the big block along its track until it stops. Climb on it to reach the door up high.',
        'Torch room: light both unlit torches with a burning stick to open the next door. Deku Babas here give you more sticks.',
        'Next room: small Gohma larvae drop from the middle. Kill the hanging Skulltula, burn the web over the low crawlspace and crawl through. The other webbed way leads to a cracked wall you can only bomb on a later visit.',
        'The crawlspace brings you out on the high side of the first pool. Push the block off this ledge into the water. It makes a step up from the pool.',
        'Light a fresh stick at the lit torch across the pool, climb back up by the block, and roll onto the web on the floor with the stick still burning. The web burns and you drop to the lowest room.',
      ],
    },
    {
      text: 'Hold up your shield in front of the three Deku Scrubs so their nuts bounce back. Hit them in the order two, three, one.',
      details: [
        'Three Deku Scrubs stand in a row. Hit them in the order the earlier Scrub gave you, 2, 3, 1: the middle one first, then the right one, then the left one.',
        'For each, hold up your shield so its nut flies back and hits it. If you get the order wrong they all come back and you start again.',
        'After the third one, walk up to the Scrub on the left. It talks to you and the way to the boss opens.',
      ],
    },
    {
      text: 'In Gohma’s room, look up to find her. Shoot her eye with the slingshot when it turns red, then strike while she is down. Step into the blue light for the Kokiri’s Emerald.',
      details: [
        'Queen Gohma is a giant one-eyed spider. When you walk in, look up: she hangs on the ceiling.',
        'Her eye turns red just before she attacks. That is your moment: shoot the red eye with the Slingshot (a Deku Nut thrown up close stuns her too).',
        'While she lies stunned, run in and hit her eye with your sword (a Deku Stick hits harder). Back off when she gets up.',
        'When she climbs back to the ceiling, shoot her red eye again to bring her down before she drops eggs. If eggs land, break them before they hatch.',
        'When she dies, take the Heart Container and step into the blue light. The Great Deku Tree gives you the Kokiri’s Emerald.',
      ],
    },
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
    {
      text: 'Leave Goron City and walk down the trail to the ledge above the sealed cave. Pick up the Bomb Flower and drop it onto the boulder below.', at: { zone: 'death-mountain-trail', at: { x: 0.36, y: 0.55 } },
      details: [
        'You need the Goron’s Bracelet first, so you can lift Bomb Flowers. A Hylian Shield helps too, because Fire Keese can set a wooden Deku Shield alight.',
        'Leave Goron City and walk down Death Mountain Trail to about halfway. A Bomb Flower grows on the ledge above the big boulder that seals the cave.',
        'Pick the Bomb Flower up, face the boulder below (toward the west) and throw it down onto the boulder. The blast breaks it.',
      ],
    },
    {
      text: 'Walk down to the opened cave and go in.', at: { zone: 'death-mountain-trail', at: { x: 0.33, y: 0.6 } },
      details: [
        'Walk down to where the boulder was. The cave opening behind it is Dodongo’s Cavern. Go in.',
      ],
    },
    {
      text: 'Blow up the cracked walls with Bomb Flowers. In the big room, set off the line of Bomb Flowers around the staircase to lower it.',
      details: [
        'Straight ahead inside the entrance is a cracked wall. Carry a Bomb Flower to it and let it blow up.',
        'Big lava hall: ride the platforms that rise out of the lava to the middle, where a Beamos (a statue that fires a beam) stands. Your sword bounces off it, so blow it up with a Bomb Flower or just keep moving.',
        'On the left side of the hall, bomb the cracked recess. The chest inside holds the Dungeon Map.',
        'Cross on the moving platforms to the other side. Carry a Bomb Flower past the Beamos and blow open the cracked wall there (south-east).',
        'In the corridor beyond, push the nearest statue onto the blue floor switch. It opens the door ahead. Baby Dodongos here blow up a moment after you hit them, so step back.',
        'Lizalfos room: two lizard swordsmen take turns. Block with your shield and hit back after each swing. Both must die to open the doors.',
        'Next room has big Dodongos that breathe fire. Walk round to the tail and hit it, then back off before it blows up. Light a Deku Stick and light the three unlit torches along the right wall.',
        'Through the door that opens, step on the switch and drop back into the main hall. This opens the room with the staircase.',
        'In the staircase room, bomb the cracked wall on the left. The chest behind it holds the Compass. The Armos statue there comes alive if you touch it: stun it with a Deku Nut and hit it, or blow it up, and keep clear when it spins.',
        'The staircase in this room is raised. Two rows of Bomb Flowers lie in front of it with one gap. Put a Bomb Flower in the gap. They all go off one after another and the stairs come down.',
      ],
    },
    {
      text: 'Go upstairs and follow the path to the Bomb Bag chest.',
      details: [
        'Climb the stairs. In the next room, shoot the Fire Keese first. Push the statue that stands in front of the ladder out of the way, climb up and press the switch at the top. It opens a door.',
        'Go through and cross the high bridge over the main hall. Jump the gap in its middle.',
        'Blade Trap room: a spiked block slides along the floor. Let it pass, then follow behind it as it goes back.',
        'Pull the block out of the wall until it stops. Climb it and the platform behind to a Bomb Flower next to the cracked wall above the ladder. Pick it up, hold it until it flashes quickly, then throw it at the wall.',
        'Climb through the hole. A wall of fire blocks the way. Shoot the diamond-shaped eye at the back with the Slingshot to put the fire out.',
        'Beat the second pair of Lizalfos.',
        'In the next room, shoot the eye above the arch, jump to the middle platform, turn left and shoot the second eye. Cross the last gap.',
        'You come back out on the upper level of the Blade Trap room. Stay up high and jump to the platform on the right with the big chest: the Bomb Bag. Put bombs on a button.',
      ],
    },
    {
      text: 'From the bridge above the giant skull, drop a bomb into each eye to open its mouth.',
      details: [
        'Go through the door beside the Bomb Bag chest. The switch outside it adds a moving platform, a shortcut back from the entrance hall.',
        'Walk out onto the bridge that hangs over the giant Dodongo skull in the main hall. There are two holes in the bridge, one above each eye.',
        'Drop a bomb through each hole so it lands in the eye socket. When both eyes glow red, the skull opens its mouth.',
        'Go down to the middle and walk into the mouth.',
        'Inside, a blue floor switch holds the exit shut. Take the passage on the right instead, kill the Fire Keese, climb the stacked blocks and follow the walkway round the room.',
        'At its far end, drop down, turn round and push the block off the ledge. Climb back onto the walkway, drop at its end and follow the tunnel.',
        'The tunnel brings you out above the switch room. Push its block off the ledge, pull it out from the wall and push it into the middle hollow so it sits on the switch. The door opens.',
        'In that room, refill your bombs from the chest, bomb the dark patch of floor, and drop through the hole.',
      ],
    },
    {
      text: 'In the boss room, throw a bomb into King Dodongo’s mouth while he breathes in, then strike him. Take the blue light for the Goron’s Ruby.',
      details: [
        'King Dodongo is a huge lizard in a ring of lava. Stay off the lava at the edge.',
        'When he opens his mouth wide to breathe in, throw a bomb into it. His breath cannot be blocked, so get the bomb in before he breathes out.',
        'He swallows the bomb and falls stunned. Run up and hit his head once or twice, then back away.',
        'He then curls up and rolls round the arena. Stand on the sloped inner edge or hold up your shield until he stops.',
        'Repeat until he falls. Take the Heart Container, then step into the blue light. Darunia gives you the Goron’s Ruby.',
      ],
    },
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
    {
      text: 'Walk behind King Zora’s throne to reach Zora’s Fountain.', at: { zone: 'zoras-domain', at: { x: 0.945, y: 0.752 } },
      details: [
        'You need King Zora to move first. Show him Ruto’s Letter in a bottle (it is found in Lake Hylia) and he shuffles aside.',
        'Walk past the spot where he sat, behind his throne, and follow the path out to Zora’s Fountain.',
      ],
    },
    {
      text: 'Stand on the platform in front of Jabu-Jabu and release the fish from your bottle. Jabu-Jabu swallows you.', at: { zone: 'zoras-fountain', at: { nino: { x: 0.41, y: 0.35 } } },
      details: [
        'You need a fish in a bottle. Catch one in the shallow water on the first floor of Zora’s Domain by swinging the empty bottle at it.',
        'At Zora’s Fountain, walk out onto the platform in front of the huge fish, Lord Jabu-Jabu.',
        'Use the bottle with the fish in front of his mouth. He sucks in the fish and you with it.',
      ],
    },
    {
      text: 'Find Ruto and drop down the hole after her. Pick her up and carry her wherever you go from here.',
      details: [
        'Inside, Octoroks spit rocks. Hold up your shield to bounce them back. Shoot the switch hanging from the ceiling with the Slingshot to open the door ahead.',
        'Electric jellyfish (Biri and Bari) shock you if you hit them with the sword. Use the Slingshot or a Deku Nut on them. Hug the edge of the room and take the far door.',
        'In the room full of holes you find Princess Ruto. She drops down a hole. Jump down after her.',
        'Talk to her until she lets you carry her. You now carry her on your head almost everywhere. You cannot use items while you hold her, so set her down first.',
        'Walk right up against a door before you open it while carrying her. Pressing the button from further back throws her instead.',
      ],
    },
    {
      text: 'Open the Boomerang chest, then use the Boomerang to cut the hanging tentacles that block the doors.',
      details: [
        'Water room: set Ruto on the near ledge, go down and step on the floor switch to raise the water. Throw her over to the far ledge when the water is low, raise the water again, swim across and pick her up.',
        'Pop the floating Shabom bubbles, shoot the hanging switch with the Slingshot and carry Ruto through the door. Bounce back the Octorok’s rock and ride the lift up when it comes down.',
        'Go back to the room where you first met her. Follow the right-hand wall to the far door, keeping off the holes.',
        'At the fork, take the right way to a floor switch. Stand on it while carrying Ruto and the door opens.',
        'Inside, set Ruto down and kill every Stinger (a flying stingray). Hit them with the Slingshot. Then open the chest for the Boomerang and put it on a button.',
        'Thick tentacles hang across some doorways. Throw the Boomerang at one to cut it and clear the way.',
      ],
    },
    {
      text: 'Use Ruto’s weight on the floor switches. When she spots the Spiritual Stone, follow the cleared path to the boss.',
      details: [
        'Carry Ruto across the middle junction to the blue floor switch on the far side and leave her on it. She keeps the switch down.',
        'Go into the room next to it alone. Walk round the hanging tentacle until it drops low, then hit it with the Boomerang. The Dungeon Map chest appears.',
        'Pick Ruto up again. Take the first door on the left. Clear the Shabom bubbles with the Boomerang in time and open the chest for the Compass.',
        'Go into the room on the right and kill the second tentacle the same way, then take the middle door from the junction and kill the third.',
        'Back in the room of holes, follow the right wall and drop into the hole a tentacle used to block, with Ruto in your arms.',
        'Throw Ruto onto the platform in the middle and go up to it. Big Octo appears. Hit it with the Boomerang to stun it, wait for it to turn its back, and slash the glowing spot there. Keep near the spikes but do not touch them. When it dies, stand on the middle platform to ride up.',
        'Upstairs, hit each flailing platform with the Boomerang so it holds still, then cross. Ride the next one down. From here on you no longer need Ruto.',
        'Put a wooden crate on the blue switch in the side hallway to hold the door open.',
        'In the last room, climb the vines to the tall platform. Stand at its left edge and throw the Boomerang so it curves round the thin wall and hits the switch behind it. The boss door opens.',
      ],
    },
    {
      text: 'Hit Barinade with the Boomerang to knock off its jellyfish, then strike the body. Leave with Ruto to receive Zora’s Sapphire.',
      details: [
        'Barinade is a big creature joined to the ceiling by three cords. Walk round it and cut all three with the Boomerang.',
        'Its body drops and it spins jellyfish round itself. Stun the body with the Boomerang, then kill the jellyfish.',
        'When they are gone, stun the body again and slash it with your sword. It moves round firing electric bolts, so keep moving and strafe to the side.',
        'Repeat until it dies. Take the Heart Container and step into the blue light with Ruto. She gives you Zora’s Sapphire.',
      ],
    },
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
    {
      text: 'Cross the Lost Woods toward the Sacred Forest Meadow. Play Saria’s Song for Mido if he blocks the way.', at: { zone: 'lost-woods', at: { x: 0.6, y: 0.08 } },
      details: [
        'You need the Hookshot (from Dampé’s race in the Kakariko Graveyard) and the Song of Time before this temple.',
        'In Kokiri Forest, climb the vines on the slope behind Mido’s house and go into the hollow log. That is the Lost Woods.',
        'From that entrance take these exits in turn: right, left, right, left, straight ahead, left, right. If you come out back in Kokiri Forest, you took a wrong one; start again from the entrance.',
        'After the first right, left, right, adult Mido stands in the way. Play Saria’s Song for him and he lets you past.',
      ],
    },
    {
      text: 'Get past the Moblins in the meadow maze. Step aside when one charges at you.', at: { zone: 'sacred-forest-meadow', at: { x: 0.472, y: 0.6 } },
      details: [
        'The last exit brings you to the Sacred Forest Meadow, a maze of hedges.',
        'Moblins with spears walk the hedge corridors. Stop at each corner and look before you go on. When one charges, step to the side out of its line.',
        'At the last slope up, a big Moblin with a club sends shockwaves along the ground. Step out of their path, get behind it, and hit it.',
      ],
    },
    {
      text: 'At the top, Sheik teaches you the Minuet of Forest. Hookshot onto the branch above the entrance to reach the temple door.', at: { zone: 'sacred-forest-meadow', at: { x: 0.47, y: 0.06 } },
      details: [
        'At the top of the climb Sheik appears and teaches you the Minuet of Forest. Later you can play it to warp straight here.',
        'The steps up to the temple are broken. Look up at the tree branch above them and fire the Hookshot at it to pull yourself up. The temple door is behind.',
      ],
    },
    {
      text: 'Find the small keys in the entry hall and both courtyards, then move the big blocks to reach the twisted corridors.',
      details: [
        'First courtyard: kill the Wolfos. Climb the vines on the tree on the right, walk out along its branch and Hookshot to the chest on the other tree. Small key.',
        'Go past the hanging Skulltula into the main hall (Hookshot kills it fast). Four Poe sisters steal the flames from the four torches. The lift in the middle will not work until all four are back.',
        'Take the door at the north side up the stairs. Beat the two Stalfos at the far end (hit them just after they land or swing). A chest with a small key appears.',
        'Back in the main hall, take the door at the north-west. A blue block blocks the way: stand beside it and play the Song of Time to move it.',
        'In this courtyard, shoot the Skulltulas off the vine wall and climb up its right edge to the door at the top. Kill the Blue Bubble (a flaming skull) inside: the Dungeon Map chest appears.',
        'Go out the other door onto a high balcony above the next courtyard. Hookshot the target across the gap and step on the switch there. The well in the courtyard drains.',
        'Drop down, climb into the well and follow the dry passage under the ground to a chest: small key. Climb out at the far end.',
        'Back in the main hall, use a key on the door up on the west side. In the big block room, climb the ladders and push the block along the arrows painted on the floor, then go round by the side passage and push it into its slot.',
        'Push the red block all the way in from the side you can now reach, climb onto it, and go through the locked door by the Blue Bubbles.',
        'The next corridor is twisted round, so you walk on the wall. At the end room a Wallmaster (a big hand) drops from the ceiling where its shadow grows. Run when you see it, or it sends you back to the entrance.',
      ],
    },
    {
      text: 'Defeat the Stalfos for the Fairy Bow, then shoot the Poe paintings and defeat the four Poe sisters to bring back the elevator.',
      details: [
        'Climb the ladder and unlock the door above. A stairway lined with paintings leads down to a room with two Stalfos. Kill them close together, because one that falls gets back up if the other is left standing. The chest that appears holds the Fairy Bow.',
        'Take the blue-carpet door to a stairway with Poe paintings. Shoot each painting while the ghost shows in it, from a distance (they vanish if you get close).',
        'Follow the last one down and shoot the Poe sister when she takes shape, then hit her. Her chest holds the Compass. Do the same on the other painting stairway for a small key.',
        'Shoot the eye above the twisted corridor’s door so it straightens. In the room at its end, kill the Wallmaster, open the big chest for the Boss Key, and drop through the hole in the floor.',
        'Kill the Bubbles below, go out to the west courtyard ledge. In the side room a Floormaster (a big hand) guards a small key: hit it, then kill the three small hands it splits into before they grow back.',
        'Shoot the eye again to twist the corridor back, cross it, and go up to the next door. In the room beyond, stand on the turning platform and shoot an arrow through the lit torch at the frozen eye. The fire melts the ice.',
        'Go through the corridor’s end room and drop through the hole. In the room where the ceiling falls, watch it come down once; the dark tiles on the floor are where it lands. Go left, step on the switch by the right wall, and cross to the exit.',
        'In the next room, shoot the Poe painting. A block puzzle starts: slide the blocks so they make the Poe’s picture before the timer runs out. Pull the spare blue block out of the way first. Then beat the Poe that appears.',
        'Go back to the main hall. The last sister appears in the middle and splits into four copies. The real one spins round once. Shoot that one with an arrow. The last torch lights and the lift comes back.',
      ],
    },
    {
      text: 'Push the basement walls around to reach the boss door. Shoot Phantom Ganon when he rides out of a painting, then hit his magic back with your sword.',
      details: [
        'Ride the lift down to the basement. The walls round the basement can be pushed so the whole room turns.',
        'Push one of the stone slabs sticking out of the wall, always the same way round. After each turn, check the new openings and step on the floor switches in them. There are three switches.',
        'When all three are pressed, take the tunnel with the blue carpet to the boss door and open it with the Boss Key.',
        'Phantom Ganon rides his horse out of the paintings round the room. Only one is the real one: it is brighter. Shoot it with an arrow as it comes out.',
        'Next he floats and throws balls of energy. Swing your sword to hit each ball back at him. Keep hitting it back and forth until he is struck and falls, then run in and slash him.',
        'When he dies, take the Heart Container and step into the blue light for the Forest Medallion.',
      ],
    },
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
