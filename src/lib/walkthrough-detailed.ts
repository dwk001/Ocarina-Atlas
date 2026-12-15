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
    {
      text: 'Walk to the training ground in the bottom-left corner of the village and crawl into the small hole at the back of it.', at: kf(0.25, 0.75),
      details: [
        'The Forest Training Center is the fenced area in the southwest corner of Kokiri Forest, near the village’s lower edge. At the back of it, between the rocks, is a low hole. Stand in front of it and press A to crawl in.',
      ],
    },
    {
      text: 'Follow the passage. A boulder rolls along it, so step into a side gap whenever it comes toward you. The Kokiri Sword is in the chest at the far end.',
      details: [
        'Inside is a narrow path where a large boulder rolls back and forth. When it heads your way, step into one of the dips in the wall and let it pass.',
        'Follow the path round, climb the ladder, and jump the gap to the raised platform. Open the chest there for the Kokiri Sword. There is a blue rupee (5) along this route too.',
      ],
    },
    {
      text: 'Back in the village, cut grass and lift rocks until you have 40 rupees.',
      details: [
        'The Deku Shield costs 40 rupees. Good places to find them: the Training Center itself, the chests in Mido’s house, the stepping stones in the pond by the shop, and the grass and rocks around the village.',
        'There are also rupees hidden behind the back corner of the shop. Blue rupees are worth 5, green ones 1.',
      ],
    },
    {
      text: 'Buy the Deku Shield in the Kokiri Shop. Open the pause menu and equip the sword and the shield.',
      details: [
        'The Kokiri Shop is the building beside the pond on the east side of the village. Talk to the shopkeeper and buy the Deku Shield.',
        'Owning them is not enough. Open the pause menu, go to the equipment screen, and select both the Kokiri Sword and the Deku Shield so Link is holding them.',
      ],
    },
    {
      text: 'Talk to Mido, who stands in front of the path to the Great Deku Tree on the east side of the village. He lets you through now.', at: kf(0.62, 0.56),
      details: [
        'Mido stands in the passage on the east side of the village that leads to the Great Deku Tree. With the sword and shield equipped, talk to him and he steps aside.',
        'On the path beyond, beat the Deku Babas (snapping plants). They drop Deku Sticks; carry two or three into the Deku Tree for lighting torches.',
      ],
    },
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
    {
      text: 'Leave the village through the tunnel on its west side. Saria gives you the Fairy Ocarina on the bridge.', at: kf(0.056, 0.329),
      details: [
        'After the Great Deku Tree, head for the village exit on the west side, a tunnel through the hollow log that leads to a wooden bridge.',
        'Saria is waiting on the bridge. She gives you the Fairy Ocarina before you cross into Hyrule Field.',
      ],
    },
    {
      text: 'Cross Hyrule Field to the drawbridge at the north. It is raised at night, so arrive during the day.', at: { zone: 'hyrule-field', at: { x: 0.58, y: 0.09 } },
      details: [
        'Hyrule Castle Town is to the north of Hyrule Field, behind a moat and a drawbridge. The drawbridge is raised at night, so if you arrive after dark, wait by the gate until morning.',
      ],
    },
    {
      text: 'Cross the market square and take the road on its north side up to the castle.', at: { zone: 'hyrule-castle-town', at: { nino: { x: 0.495, y: 0.138 } } },
      details: [
        'Cross the market square and leave by the road on its north side. It winds up toward Hyrule Castle.',
      ],
    },
    {
      text: 'Talk to Malon by the castle road to get the Weird Egg. It hatches into a Cucco once a night has passed.', at: { zone: 'hyrule-castle', at: { nino: { x: 0.56, y: 0.66 } } },
      details: [
        'Malon, the farm girl, waits beside the vines near the castle gate. Talk to her and she gives you the Weird Egg.',
        'The egg hatches into a Cucco (chicken) once a night has passed. Keep it in your items; you need it to wake her father.',
      ],
    },
    {
      text: 'Climb the vines beside the gate to get past the guard. Talon sleeps by the crates near the castle wall. Use the Cucco on him to wake him.', at: { zone: 'hyrule-castle', at: { nino: { x: 0.17, y: 0.44 } } },
      details: [
        'Climb the vines beside where Malon stood and follow the high ledge to the gate arch, then drop down past the guard on the other side. Stay on the grassy slope to the left, away from the guard at its edge.',
        'Cross the upper grass, climb the brick wall at the far side, and drop down by the moat. Follow the water to the shallow corner.',
        'Talon, Malon’s father, is asleep against some milk crates along that wall. Talking won’t wake him. Use the hatched Cucco on him and he runs off home.',
      ],
    },
    {
      text: 'Push the crates into the moat to make a step, climb up, and crawl through the drain in the castle wall.',
      details: [
        'Push the first crate into the gap at the edge of the moat, then push the second one onto it. Climb the stack and jump into the small drain opening in the castle wall.',
      ],
    },
    {
      text: 'Sneak through the courtyard and stay out of the guards’ sight lines. If one spots you, you are sent back out.',
      details: [
        'You come out in the castle courtyard. The guards walk set routes; wait behind hedges and fountains until a guard turns away, then move to the next cover. Stay on the side opposite the nearest guard.',
        'Take the upper plank route past the rupees. In the last hedge section, circle the central bush in the same direction as the guards. If one spots you, you are thrown out at the gate and have to come back in.',
      ],
    },
    {
      text: 'Talk to Zelda at the window at the far end. On your way out, Impa teaches you Zelda’s Lullaby.', at: { zone: 'hyrule-castle', at: { nino: { x: 0.33, y: 0.12 } } },
      details: [
        'Go through the last arch into the small inner garden. Zelda is at the window at the far end. Talk to her and she gives you Zelda’s Letter.',
        'As you leave, Impa teaches you Zelda’s Lullaby and walks you out. You need the Lullaby for many doors and Triforce marks from here on, and the letter opens the gate up to Death Mountain.',
      ],
    },
  ],
  saria: [
    {
      text: 'From Kokiri Forest, take the tunnel at the top of the village into the Lost Woods.', at: kf(0.397, 0.1),
      details: [
        'In Kokiri Forest, climb the ledge behind Mido’s house and use the vines to reach the upper slope. The hollow log there is the way into the Lost Woods.',
      ],
    },
    {
      text: 'From the Kokiri entrance, turn right, left, right, left, straight, left, right. If you get lost, pick the tunnel where the music is loudest.', at: { zone: 'lost-woods', at: { x: 0.447, y: 0.604 } },
      details: [
        'From the first clearing, the turns are: right, left, right, left, straight, left, right. Count each clearing you enter as one turn.',
        'If you take a wrong exit, you end up back at the entrance or in Kokiri Forest; start the count again. The music gets louder near the correct exit, which helps if you lose count.',
      ],
    },
    {
      text: 'Leave by the exit at the top of the Lost Woods map to reach the Sacred Forest Meadow.', at: { zone: 'lost-woods', at: { x: 0.6, y: 0.047 } },
      details: [
        'The last exit takes you to the Sacred Forest Meadow (also called the Sacred Grove in some guides).',
      ],
    },
    {
      text: 'Defeat the Wolfos at the meadow entrance to open the gate, then work through the hedge maze.', at: { zone: 'sacred-forest-meadow', at: { x: 0.472, y: 0.9 } },
      details: [
        'A Wolfos blocks the gate at the meadow entrance. Hold up your shield, wait for its claw swipe to miss, then hit it. Beating it lowers the bars.',
        'Past the bars, take the right-hand hedge passage. Deku Scrubs pop up and spit nuts: hold your shield toward them to bounce the nuts back, then finish them with your sword.',
        'Follow the patch of grass across the wall, go on to the water, swim to the far ledge, and turn toward the stairs. Two more Scrubs guard the climb.',
      ],
    },
    {
      text: 'Climb the stairs at the far end and talk to Saria on the stump. Play back the song she teaches you.', at: { zone: 'sacred-forest-meadow', at: { x: 0.47, y: 0.08 } },
      details: [
        'Saria sits on a tree stump at the top of the stairs. Talk to her, then play back the notes she plays. You learn Saria’s Song, which you need for Darunia in Goron City.',
      ],
    },
  ],
  bracelet: [
    {
      text: 'In Kakariko Village, show Zelda’s Letter to the guard at the gate at the top of the village.', at: both('kakariko-village', 0.566, 0.059),
      details: [
        'You need Zelda’s Letter, Zelda’s Lullaby and Saria’s Song before this works.',
        'The gate is at the top of Kakariko Village, at the foot of Death Mountain. Show the letter to the guard and he opens it for good.',
      ],
    },
    {
      text: 'Climb Death Mountain Trail and enter Goron City by the opening on the upper part of the trail.', at: { zone: 'death-mountain-trail', at: { x: 0.471, y: 0.309 } },
      details: [
        'On Death Mountain Trail, watch for Tektites (jumping spiders, two hits each) and falling rocks.',
        'About halfway up the trail, turn left into the opening in the mountainside. That is Goron City.',
      ],
    },
    {
      text: 'Go down to the lowest floor. Stand on the rug in front of Darunia’s big door and play Zelda’s Lullaby.', at: { zone: 'goron-city', at: { x: 0.54, y: 0.2 } },
      details: [
        'Goron City is three round floors stacked around a central pit. Go down to the bottom floor.',
        'Darunia’s door is there, with a Triforce mark on the floor in front of it. Stand on the mark and play Zelda’s Lullaby, and the door opens.',
      ],
    },
    {
      text: 'Inside, play Saria’s Song for Darunia. He dances and gives you Goron’s Bracelet.', at: { zone: 'goron-city', at: { x: 0.54, y: 0.2 } },
      details: [
        'Darunia is in a bad mood. Play Saria’s Song for him; he starts dancing, cheers up, and gives you Goron’s Bracelet.',
        'The bracelet lets you pick up Bomb Flowers. To open Dodongo’s Cavern, go back down the trail to the ledge above the boulder that blocks its entrance, pick up the Bomb Flower there, and drop it over the railing onto the boulder.',
      ],
    },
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
    {
      text: 'Cross Hyrule Field to the river on its east side. Bomb the rocks at the entrance to Zora’s River.', at: { zone: 'hyrule-field', at: { x: 0.944, y: 0.408 } },
      details: [
        'You need bombs first (from Dodongo’s Cavern). Zora’s River starts at the east side of Hyrule Field. Bomb the boulders blocking the way in.',
      ],
    },
    {
      text: 'Follow the river upstream to the waterfall. Stand on the mark and play Zelda’s Lullaby to open Zora’s Domain.', at: { zone: 'zoras-river', at: { x: 0.945, y: 0.283 } },
      details: [
        'Follow the river upstream to the waterfall at the far end. Stand on the marked platform facing the falls and play Zelda’s Lullaby. The water parts; jump through the gap into Zora’s Domain.',
      ],
    },
    {
      text: 'Find the Zora who runs the diving game at the top of the waterfall. Win it by collecting all five scales before time runs out to earn the Silver Scale.', at: { zone: 'zoras-domain', at: { x: 0.36, y: 0.38 } },
      details: [
        'Bring about 10 rupees. Take the passage to the left of King Zora’s throne up to the top of the waterfall. The Zora there runs the diving game.',
        'Pay and dive. Collect all five scales on the bottom before the timer runs out. Swim right over each one before you dive, because extra dives waste time.',
        'Talk to the Zora again afterwards to collect the Silver Scale. It lets you dive much deeper.',
      ],
    },
    {
      text: 'Dive into the deep pool at the bottom of the Domain and swim through the tunnel. It comes out in Lake Hylia.', at: { zone: 'zoras-domain', at: { x: 0.12, y: 0.78 } },
      details: [
        'Go to the lowest pool in Zora’s Domain. Dive down into the underwater tunnel on the side opposite the waterfall and swim through. It comes out in Lake Hylia.',
      ],
    },
    {
      text: 'The bottle with Ruto’s letter lies on the lake bed near the tunnel. Dive down to pick it up.', at: { zone: 'lake-hylia', at: { x: 0.65, y: 0.34 } },
      details: [
        'A bottle lies on the lake bed near where the tunnel comes out. Dive down and pick it up. It holds Princess Ruto’s letter.',
      ],
    },
    {
      text: 'Swim back through the tunnel and show the letter to King Zora on his throne. He moves aside.', at: { zone: 'zoras-domain', at: { x: 0.74, y: 0.75 } },
      details: [
        'Swim back through the tunnel, climb to King Zora, and show him the letter. He slides aside, opening the path behind his throne to Zora’s Fountain. You keep the bottle.',
      ],
    },
    {
      text: 'Catch a fish in the empty bottle before you leave, or buy one at the Zora shop.',
      details: [
        'Scoop up a fish with the empty bottle from the shallow water at the bottom of Zora’s Domain, or buy one at the Zora shop.',
        'At Zora’s Fountain, stand right in front of Lord Jabu-Jabu, the giant fish, and let the fish out of the bottle. He swallows you and the dungeon begins.',
      ],
    },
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
    {
      text: 'Go to the drawbridge in Hyrule Field. After Zelda rides past, dive into the moat for the Ocarina of Time and learn the Song of Time.', at: { zone: 'hyrule-field', at: { x: 0.58, y: 0.09 } },
      details: [
        'Once you have all three Spiritual Stones (Deku Tree, Dodongo’s Cavern and Jabu-Jabu), go to the drawbridge into Castle Town. Zelda rides past with Impa and throws something into the moat.',
        'Dive into the moat where it landed to get the Ocarina of Time. You learn the Song of Time in the scene that follows.',
      ],
    },
    {
      text: 'Walk into Castle Town and take the road on the right of the square to the Temple of Time.', at: both('hyrule-castle-town', 0.8, 0.28),
      details: [
        'In Castle Town, cross the market square and take the road on the right (northeast). It leads to the Temple of Time.',
      ],
    },
    {
      text: 'Play the Song of Time at the altar, go through the Door of Time, and pull the Master Sword.', at: both('hyrule-castle-town', 0.8, 0.24),
      details: [
        'Walk up to the altar at the back. With the three Spiritual Stones, play the Song of Time and the Door of Time behind the altar opens.',
        'Walk through and pull the Master Sword from its pedestal. You wake up as an adult. Putting the sword back in the pedestal later turns you into a child again.',
      ],
    },
  ],
  hookshot: [
    {
      text: 'From Kakariko Village, take the path on the east side to the Graveyard.', at: both('kakariko-village', 0.945, 0.65),
      details: [
        'As an adult, take the path on the east side of Kakariko Village to the Graveyard.',
      ],
    },
    {
      text: 'Go to Dampé’s grave, stand behind it, and pull it back. Drop into the hole.', at: both('graveyard', 0.395, 0.6),
      details: [
        'Dampé’s grave is on the left-hand side of the Graveyard, the one with flowers in front of it. Stand behind it, grab it, and pull it back. Drop into the hole underneath.',
      ],
    },
    {
      text: 'Race Dampé’s ghost through the tunnels and keep close to him. Reach the end with him to get the Hookshot.',
      details: [
        'Dampé’s ghost starts racing as soon as you get near. Stay right behind him; he drops fire as he goes, so step around the flames rather than running through them.',
        'Follow his exact turns at each bend and go through the doors quickly. Side corridors full of rupees are not part of the race, so turn back if you end up in one.',
        'Reach the last room with him, talk to him, and open the chest to take the Hookshot.',
      ],
    },
    {
      text: 'Play the Song of Time in front of the blue block to clear it and climb out into the windmill.',
      details: [
        'Past the chest there is a blue block. Play the Song of Time next to it and it disappears.',
        'Climb the stairs behind it. You come out on a high ledge inside the Kakariko windmill. A Piece of Heart sits nearby across the turning platform, if you want it before you drop down.',
      ],
    },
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
    {
      text: 'Walk behind King Zora’s frozen throne to reach Zora’s Fountain.', at: { zone: 'zoras-domain', at: { x: 0.945, y: 0.752 } },
      details: [
        'Bring at least one empty bottle, two if you have them. You need them for Blue Fire inside the cavern and again for King Zora afterwards.',
        'As an adult, go up Zora’s River from the northeast of Hyrule Field and play Zelda’s Lullaby at the waterfall at the far end to enter Zora’s Domain. The whole domain is frozen.',
        'Climb to King Zora’s ledge on the upper level. He is sealed in a block of red ice. Walk past him along the side of the throne; the passage behind it leads out to Zora’s Fountain.',
      ],
    },
    {
      text: 'Jump across the floating ice to the Ice Cavern entrance at the north of the fountain.', at: { zone: 'zoras-fountain', at: { adulto: { x: 0.62, y: 0.09 } } },
      details: [
        'The fountain is frozen over, with chunks of ice drifting on the water. Hop from floe to floe toward the cave mouth at the back (north) of the fountain.',
        'If you fall in, climb back onto a floe further out. The floe closest to the shore can’t be climbed from the water, so aim for the next one.',
        'Optional: a Piece of Heart sits on the ice to the east, past the slowly turning floes.',
        'Inside the cave entrance, the first room has icicles. Break the ones on the ground with your sword. The ones that drop from the ceiling miss you if you keep walking.',
      ],
    },
    {
      text: 'Fill an empty bottle with Blue Fire and pour it on the red ice to melt it.',
      details: [
        'Freezard room: four Freezards (ice statues that breathe frost). Hookshot up close, wait for a breath to end, then slash. Beating all four opens the way on.',
        'Spinning blade room: a large blade sweeps the middle of the floor. Collect five silver rupees: three out in the blade’s path, one among the blue icicles, and one on the raised platform. The snowy rim around the edge is safe ground to wait on. Getting all five opens the gate.',
        'Blue Fire room: climb the ledges on the right and hop across the platforms. Ice Keese (blue bats) freeze you, so shoot them with your bow as they come. Stand in front of the blue flame and use an empty bottle to scoop up Blue Fire.',
        'Pour Blue Fire on the red ice around the chest in this room to get the Dungeon Map. Scoop up more Blue Fire before you leave.',
        'Go back to the spinning blade room and pour Blue Fire on the red ice wall on the west side. That is the way forward.',
        'Optional: red ice on the blade room’s east side hides the Compass and, further in, a Piece of Heart. Neither is needed to finish.',
      ],
    },
    {
      text: 'In the sliding block room, push the block to reach every silver rupee and open the exit.',
      details: [
        'This room has a big ice block you push, and slippery ice that keeps it sliding until it hits something. Five silver rupees open the exit.',
        'One rupee can be reached without the block. Three are on high spots: slide the block next to each ledge and climb on it to step across. The last one is sealed in red ice, so pour Blue Fire on it.',
        'If the block slides into the water it comes back to where it started, so you can try again.',
        'There is a Blue Fire brazier in the southwest corner. Refill your bottles here before you leave, ideally two of them, so you have Blue Fire for King Zora.',
        'When all five are collected the door to the next area opens.',
      ],
    },
    {
      text: 'Defeat the White Wolfos to reach the Iron Boots. Sheik teaches you the Serenade of Water on the way out.',
      details: [
        'Melt the red ice in the corridor ahead with Blue Fire to reach the White Wolfos, a white wolf that dodges and then lunges.',
        'Keep a little distance and hold your shield up. When it lunges and misses, slash it straight away, or sidestep and hit it from the side. Don’t swing first, or it will dodge.',
        'Beating it makes a chest appear with the Iron Boots. Sheik then appears and teaches you the Serenade of Water, which warps you to Lake Hylia.',
        'To leave, equip the Iron Boots and drop into the water hole behind the chest. Walk through the underwater door back to the Freezard room, then take the boots off, since they make you very slow.',
        'Refill Blue Fire if you need to, go back to Zora’s Domain, and pour Blue Fire on King Zora’s red ice. Talk to him and he gives you the Zora Tunic, which lets you breathe underwater. You need both the tunic and the boots for the Water Temple.',
      ],
    },
  ],
  water: [
    {
      text: 'Go to Lake Hylia. Equip the Zora Tunic and the Iron Boots and sink to the lake bed by the temple.', at: { zone: 'lake-hylia', at: { x: 0.48, y: 0.64 } },
      details: [
        'Before you go, make sure you have the Zora Tunic, the Iron Boots, the Hookshot, bombs, your bow and Din’s Fire if you have it. Without the Zora Tunic you drown after a short time underwater.',
        'Play the Serenade of Water to warp to the island in Lake Hylia. The lake has drained to a small pool around the temple.',
        'Put on the Zora Tunic, walk to the north side of the island, equip the Iron Boots and drop into the water. You sink straight to the lake bed in front of the temple’s gate.',
      ],
    },
    {
      text: 'Hookshot the switch above the sunken door to open it.',
      details: [
        'Above the closed gate there is a diamond-shaped crystal switch. Hookshot it and the gate rises.',
        'Walk inside, take off the Iron Boots, and you float up to the entrance ledge. Ahead is the main hall: a huge flooded room with a tall tower in the middle. The temple has three water levels, and the whole dungeon is about changing between them with Zelda’s Lullaby at Triforce plaques on the walls.',
        'Put the boots back on and sink to the bottom floor of the main hall.',
      ],
    },
    {
      text: 'Follow Ruto up to the first Triforce mark and play Zelda’s Lullaby to change the water level. Check the lower doors each time the water drops.',
      details: [
        'On the bottom floor, take the east passage between two unlit torches. Princess Ruto is in the room at the end. Take off the boots and follow her as she swims up the shaft to the top.',
        'In the room up there, beat the Spikes (round spiked creatures that roll at you). Block them with your shield or Hookshot them to flip them, then hit them. The Dungeon Map appears.',
        'Go back out next to the shaft and play Zelda’s Lullaby at the Triforce plaque on the wall. The water drains to the lowest level.',
        'Small key 1: drop back down Ruto’s shaft to the bottom. Light the two torches by the door, by shooting arrows through a lit flame or with Din’s Fire. Behind the door, Shell Blades (clams) only take damage when they open, so Hookshot the pink inside of each. The chest has a key.',
        'Small key 2: back in the drained main hall, find the passage on the ground floor with a large block. Push the block into the water channel, sink through with the boots, and take them off at the far end to climb out. Shoot the Tektite across the gap and hit the crystal switch to raise a water spout you can cross on.',
        'In the next room a strong current flows past a dragon statue. Let it carry you to the sunken ledge opposite the entrance and put the boots on. Hookshot the target in the side tunnel, shoot the switch inside the dragon’s mouth, then Hookshot through the gate before it shuts. Pass the Shell Blades, take the boots off to rise, and open the chest for the key.',
      ],
    },
    {
      text: 'At the middle level, look under the floating platform in the central tower.',
      details: [
        'Middle water level: in the main hall, unlock the door at the base of the central tower. At the end of the walkway inside, look up, Hookshot the target above, and play Zelda’s Lullaby at the plaque there. The water rises to the middle level.',
        'Small key 3: equip the Iron Boots and sink through the opening under the floating square platform in the tower. Keep clear of the spikes by the walkway. In the room below, hit the crystal switch near the entrance, then beat the Shell Blades and Spikes it releases. A grate opens in the ceiling; stand under it, take off the boots, float up, and open the chest.',
        'Small key 4: leave the tower, sink to the east torch passage, and go back to Ruto’s room. Rise to the new ledge at middle height and bomb the cracked wall. The chest behind it has a key.',
        'Compass: at middle water level, take the passage marked by two pots. Use the Hookshot targets to get past the spike wall. The big chest sits behind a water spout; shoot the crystal in the corner so the spout drops, then open the chest while it is down.',
      ],
    },
    {
      text: 'Defeat Dark Link for the Longshot, then use it to reach the Boss Key and the boss route from the highest water level.',
      details: [
        'High water level: in the main hall, unlock the west door on the second floor. Stand on the water spout inside, shoot the crystal switch with your bow, and ride the spout up through the opening in the ceiling. Clear the Tektites, go through the door above, and play Zelda’s Lullaby at the third plaque. The temple fills to the top.',
        'While the water is high, go into the east passage on the top floor and pull the large block toward you until it stops. This opens a key route you use later.',
        'Take the west door at high water. Clear the Keese, drop onto the lower platforms, and Hookshot your way up the platforms as they sink to reach the door at the top.',
        'Dragon statue room: shoot the Tektites, then hit the central crystal switch to raise the water and lift the dragon heads. Hookshot from head to head and to the wall target, and ride the last head up to the exit. In the next room, shoot the Like Like across the spikes and Hookshot the ceiling target to get past.',
        'Dark Link: you enter a misty room with a single tree on a small island and water underfoot. Walk to the locked door on the far side, then turn back toward the tree; Dark Link appears next to it. He copies your moves and blocks sword swings. The Megaton Hammer or Din’s Fire hits him reliably. Get close and use them rather than trading sword slashes.',
        'When he falls, the room clears. Go through the north door and open the chest for the Longshot, a Hookshot with double the reach.',
        'Small key 5: behind the Longshot chest, play the Song of Time at the plaque to open the floor. Swim down the river without the boots and steer around the whirlpools. If one catches you, you start over. At the end, Longshot to the far target, shoot the eye switch on the far wall with your bow, and Longshot to the chest behind the gate before it closes.',
        'Small key 6: lower the water fully again at the east plaque, then go into the central tower and raise it to the middle level. Outside, shoot the eye switch under the east middle-level gate and Longshot through. Push the block you pulled earlier as far as it goes, turn right, and open the chest.',
        'Boss Key: at the lowest water level, take the northern passage on the bottom floor. Longshot across the spikes, unlock the door, then swim past whirlpools and rolling boulders to the far side. In the next room, bomb the far wall and push the block until it stops, then bomb the short wall on the other side, pull the block out, and push it off its ledge to raise the water. Cross the three water spouts after the floor switch, put on the boots before the boulder channel, wait for a boulder to pass, and turn right underwater. Beat the Shell Blade, surface, unlock the last door, and open the big chest.',
        'Head back to the main hall and raise the water to the highest level again at the west third-floor plaque.',
      ],
    },
    {
      text: 'Pull Morpha’s core out of the water with the Longshot and hit it with your sword.',
      details: [
        'Boss route: from the upper part of the central tower at high water, Longshot to the north dragon head. Through the next door, time your run past the blade traps and climb the slippery slope by heading mostly straight up. Unlock the boss door at the top with the Boss Key.',
        'Morpha is a living pool of water with a red core (nucleus) that moves inside it. Step onto a platform to start the fight, then stay on the solid ground around the outer edge.',
        'It throws water tentacles out of the pool that grab you and slam you, so keep your distance. When the core rises into a tentacle, Longshot it out of the water and slash it with your sword. Pulling it toward a corner helps, since it can’t get back to the pool as fast.',
        'Later it makes more tentacles at once. Keep doing the same thing and don’t let yourself get trapped between two.',
        'Collect the Heart Container and step into the blue light. You get the Water Medallion, and Lake Hylia fills back up.',
      ],
    },
  ],
  lens: [
    {
      text: 'As an adult, talk to the music box man in the Kakariko windmill to learn the Song of Storms.', at: both('kakariko-village', 0.78, 0.5),
      details: [
        'The man with the music box in the Kakariko windmill teaches you the Song of Storms. Stand near him as an adult and play your ocarina to learn it.',
      ],
    },
    {
      text: 'Return the Master Sword in the Temple of Time to become a child again.', at: both('hyrule-castle-town', 0.8, 0.24),
      details: [
        'Go to the Temple of Time and put the Master Sword back in its pedestal to become a child.',
      ],
    },
    {
      text: 'As a child, play the Song of Storms in the windmill to drain the well.', at: both('kakariko-village', 0.78, 0.5),
      details: [
        'As a child, go back into the windmill and play the Song of Storms. The windmill speeds up and the water in the village well drains away.',
      ],
    },
    {
      text: 'Climb down into the well and follow the water channel to the Triforce mark. Play Zelda’s Lullaby.', at: { zone: 'kakariko-village', at: { nino: { x: 0.635, y: 0.51 } } },
      details: [
        'Climb down into the well, crawl through the opening, and go down the ladder. The wall beside the skeleton near the start is fake; walk through it.',
        'Follow the shallow water channel around the main room. A Green Bubble (flying skull) and a Skulltula wait in the northwest corner.',
        'At the far end, water pours out of a stone mouth. The Triforce mark is underneath it. Stand on it and play Zelda’s Lullaby; the flow stops and the pools drain.',
      ],
    },
    {
      text: 'Back near the entrance, crawl through the new opening and defeat Dead Hand. Open the chest for the Lens of Truth.',
      details: [
        'Go back toward the fake entrance wall and drop into the pool that has now drained. Open the chest there, then crawl through the low opening behind it.',
        'Kill the Skulltula, climb the ledge, and enter Dead Hand’s room. Let one of the floor hands grab you, mash to break free, and Dead Hand comes over and lowers its head. Hit its head, and step back when it burrows. Repeat until the chest appears with the Lens of Truth.',
        'The Lens shows fake walls, hidden chests and invisible enemies, but it uses magic while it is on, so turn it off between checks.',
      ],
    },
  ],
  'dins-fire': [
    {
      text: 'Climb Death Mountain Trail to the summit.', at: { zone: 'death-mountain-trail', at: { x: 0.6, y: 0.22 } },
      details: [
        'Climb Death Mountain Trail past the turn for Goron City. Watch for falling rocks near the top and climb the last wall to the summit clearing.',
      ],
    },
    {
      text: 'Bomb the cracked wall by the owl’s perch and go in.', at: { zone: 'death-mountain-trail', at: { x: 0.62, y: 0.16 } },
      details: [
        'Beside the summit clearing, where the owl perches, there is a cracked wall. Blow it up with a bomb or a Bomb Flower and go into the fountain.',
      ],
    },
    {
      text: 'Stand on the Triforce mark, play Zelda’s Lullaby, and pay the Great Fairy 25 rupees for the magic meter and Din’s Fire.',
      details: [
        'Stand on the Triforce mark and play Zelda’s Lullaby. The Great Fairy appears. Pay her 25 rupees and you get the magic meter and Din’s Fire.',
        'Din’s Fire is a ring of fire around you that lights every torch in reach at once. Each cast uses some magic.',
      ],
    },
  ],
  shadow: [
    {
      text: 'Visit Kakariko as an adult. Sheik teaches you the Nocturne of Shadow.', at: both('kakariko-village', 0.5, 0.5),
      details: [
        'Go to Kakariko Village as an adult once you have finished the Water Temple. Sheik meets you there and teaches you the Nocturne of Shadow.',
        'Before you go in, have Din’s Fire, the Lens of Truth, the Longshot, bombs and your bow. The Hover Boots come from inside the temple, and the Iron Boots help in one room.',
      ],
    },
    {
      text: 'Play the Nocturne of Shadow to warp to the ledge behind the Graveyard.', at: { zone: 'graveyard', at: { adulto: { x: 0.9, y: 0.5 } } },
      details: [
        'Play the Nocturne of Shadow. It drops you on a high ledge at the back of the Graveyard, above the gravestones.',
        'Walk down the stairs from the warp to a round area ringed by unlit torches. That is the temple entrance.',
      ],
    },
    {
      text: 'Cast Din’s Fire to light every torch at the entrance at once.', at: { zone: 'graveyard', at: { adulto: { x: 0.93, y: 0.5 } } },
      details: [
        'Stand in the middle of the ring of torches and cast Din’s Fire. The blast lights every torch at once and the entrance opens.',
        'If the torches go out before they all catch, move to the exact centre and cast it again.',
      ],
    },
    {
      text: 'Use the Lens of Truth to tell real walls and floors from fake ones. Defeat Dead Hand for the Hover Boots.',
      details: [
        'Inside, Hookshot or Longshot the target across the first pit. From here on, keep the Lens of Truth handy: many walls are fake, and some floors and platforms are invisible.',
        'Go through the fake wall into the room with the bird statue. With the Lens on, look at the pillars around it: only one of them shows a skull. Remember which one.',
        'Find the way to the room with the talking skull wall, then go through the fake wall on the right. Beat the ReDead (freeze-scream zombie, don’t stand next to it) and the Keese, and the Dungeon Map chest appears.',
        'Follow the fake walls and turns further in to Dead Hand’s room. Pale hands sprout from the floor. Let one grab you, mash to break free, and Dead Hand comes over and lowers its head. Hit the head several times, and back off when it burrows. Repeat until it dies and the Hover Boots chest appears.',
        'Back in the bird statue room, push the block under the statue to turn the bird until its beak points at the pillar that showed a skull. The way across the big gap opens. If you pick the wrong one, the floor drops you back near the entrance.',
      ],
    },
    {
      text: 'Cross the gaps with the Hover Boots and work down through the lower rooms.',
      details: [
        'Put on the Hover Boots, line up with the ledge across the big gap, and run straight across. They let you hover for a moment, so don’t stop. Switch back to normal boots after, since they slide on solid ground.',
        'Spinning blade room: collect the silver rupees while dodging the blade. A chest with a small key appears. Watch for an invisible hole in the floor at the end of the side hallway.',
        'Compass: in the branch opposite, two Gibdos (mummies) wait. Play the Sun’s Song to freeze them, then beat them for the chest.',
        'Bomb the Beamos (spinning eye turret), then bomb the cracked wall to its right and unlock the door.',
        'Guillotine corridor: wait for each blade to rise before you cross. In the big cavern, watch for a Wallmaster’s shadow on the floor. Ride the rising platform at its lowest point to the far ledge, bomb the Beamos there, and collect its silver rupees to open the gate.',
        'Falling spike room: use the Lens to find the block behind a fake wall. Pull it out and push it under each spike slab in turn as cover, climb up and press the switch. The chest has a key.',
        'Next, near the guillotines, use the Lens to find invisible platforms. In the side room with Keese and a giant skull, toss a Bomb Flower into the skull to free a key.',
        'Fan corridor: wear the Iron Boots to walk against the fans, and Longshot to the wooden beam. Block the eye’s fire with your shield. At the final fan, switch to the Hover Boots when it pauses and run through the door.',
        'Beat the Gibdos and dodge the flying jars. Bomb the pile of skulls near the entrance and use the Lens to find an invisible chest with another key.',
      ],
    },
    {
      text: 'Play Zelda’s Lullaby on the ferry and jump off before it sinks. Stun both of Bongo Bongo’s hands with arrows, then use the Lens to shoot its eye.',
      details: [
        'Ship room: pull the block on the left onto the middle track and slide it under the ladder, then climb onto the ship’s deck.',
        'Stand on the Triforce mark on the deck and play Zelda’s Lullaby. The ship sails across the dark river and starts to sink. Beat or avoid the two Stalfos, and jump to the far ledge as the ship reaches it.',
        'Boss Key: through the right door is a maze of invisible walls; keep the Lens on and watch for Floormasters (hands that split into small hands). Work round to the north door, burn the spiked walls with Din’s Fire, beat the ReDeads, and open the big chest. The invisible Floormaster in the south room guards one more small key.',
        'Back at the ship landing, stand between the two pots and shoot the Bomb Flower beside the statue across the pit. The statue falls over to make a bridge. Cross it and unlock the door.',
        'Last room: with the Hover Boots and the Lens, cross the invisible platforms to the boss door. Unlock it and drop into the arena.',
        'Bongo Bongo plays the floor like a drum with two giant hands. Shoot each hand with an arrow to stun it; once both are stunned, put the Lens on to see its body and shoot the single eye. Then run in and slash it.',
        'Its drumming bounces you around. The Hover Boots stop the bouncing, but take them off before you run in to slash. Collect the Heart Container and step into the light for the Shadow Medallion.',
      ],
    },
  ],
  fortress: [
    {
      text: 'Cross Gerudo Valley to the broken bridge. Use the Longshot on the tree across it, or jump it with Epona.', at: { zone: 'gerudo-valley', at: { x: 0.5, y: 0.55 } },
      details: [
        'Gerudo Valley is to the west of Hyrule Field. The bridge over the gorge is broken. Longshot to the target across the gap, or jump it on Epona. Bring plenty of arrows.',
      ],
    },
    {
      text: 'Sneak into the fortress. If a guard spots you, you are thrown in a cell and have to climb out.', at: { zone: 'gerudos-fortress', at: { x: 0.107, y: 0.551 } },
      details: [
        'Go past the carpenters’ tent to the fortress. The guards catch you if they see you. Shoot one with an arrow from cover to stun her, then slip past.',
        'If you are caught you are thrown in a cell. Hookshot the wooden beam above the cell window, drop out, and take the first door on the left.',
      ],
    },
    {
      text: 'Find each of the four imprisoned carpenters. Defeat the guard in each area for the cell key and free them.', at: { zone: 'gerudos-fortress', at: { x: 0.4, y: 0.35 } },
      details: [
        'Each carpenter is in a cell guarded by a Gerudo fighter. Beat her for the key: sidestep her leaping attack, hit her after she lands, and back off from her spin.',
        'Ichiro: through the left-hand doorway near the prison window, in the first cell. Leave by the exit near his cell and take the next left door, dealing with the guard by the crate at the far end.',
        'Jiro: outside, stun the guard on the left ledge, climb up, and go in. Sabooru: leave Jiro’s room by the passage right of the cells, climb down the vines, and go through the door straight ahead.',
        'Shiro: from the top of the vines, take the left door and stay on the high route above the guards. Cross to the far ramp, go outside, drop to the doorway on the right, stun the guard, and turn right to his cell.',
      ],
    },
    {
      text: 'After the last rescue, accept the Gerudo pass and talk to the guard at the desert gate.', at: { zone: 'gerudos-fortress', at: { x: 0.12, y: 0.12 } },
      details: [
        'After the fourth rescue a Gerudo gives you the Gerudo membership card. Guards leave you alone from now on.',
        'Climb up to the guard above the desert gate at the back of the fortress and talk to her. She opens it for the Haunted Wasteland.',
      ],
    },
  ],
  gauntlets: [
    {
      text: 'As an adult, go through the desert gate and follow the flags across the Haunted Wasteland.', at: { zone: 'gerudos-fortress', at: { x: 0.058, y: 0.068 } },
      details: [
        'Bring the Lens of Truth with magic, and the Longshot or the Hover Boots. Leave Epona behind.',
        'Just past the gate a river of quicksand blocks the way. Longshot from the crate near the entrance to the crate on the far side, or hover across with the Hover Boots.',
        'Then walk from flag to flag through the sandstorm, keeping the last flag behind you. Ignore the Leevers (burrowing sand creatures).',
      ],
    },
    {
      text: 'At the stone shelter, use the Lens of Truth to see the ghost guide and follow it to Desert Colossus.', at: { zone: 'haunted-wasteland', at: { x: 0.5, y: 0.5 } },
      details: [
        'At the stone shelter, climb the ramp to the roof and turn on the Lens of Truth. A ghost (Poe) appears. Follow it closely, and don’t stop to fight, or you can lose it in the storm.',
        'Near the end it makes a long straight run toward a single far-off flag. Keep going in that direction and you reach Desert Colossus.',
      ],
    },
    {
      text: 'Walk to the Spirit Temple. Step out again and Sheik teaches you the Requiem of Spirit.', at: { zone: 'desert-colossus', at: { x: 0.17, y: 0.48 } },
      details: [
        'Walk into the Spirit Temple, the giant statue in the cliff. As an adult you can’t fit through the small crawlspace inside, so step back out. Sheik meets you there and teaches you the Requiem of Spirit.',
      ],
    },
    {
      text: 'Return the Master Sword in the Temple of Time, then play the Requiem of Spirit as a child to warp back.', at: both('hyrule-castle-town', 0.8, 0.24),
      details: [
        'Play the Prelude of Light to warp to the Temple of Time and put the Master Sword back to become a child. Then play the Requiem of Spirit to warp to Desert Colossus as a child.',
      ],
    },
    {
      text: 'Talk to Nabooru inside, then crawl into the child route. Work through the sun switches and defeat the Iron Knuckle to reach the Silver Gauntlets chest.', at: { zone: 'desert-colossus', at: { x: 0.17, y: 0.48 } },
      details: [
        'Inside, talk to Nabooru at the far left of the entrance and agree to fetch the Silver Gauntlets. Crawl through the small hole into the child route.',
        'Stalfos room: stun them with the Boomerang, then hit them. Hit the switch behind the fence with the Boomerang to make a bridge. Fire Keese can burn a Deku Shield, so carry the Hylian Shield if it fits.',
        'Collect the silver rupees (one behind a torch, four on the fence), and light both torches with a Deku Stick or Din’s Fire for a small key. Use it on the far door and climb up.',
        'Upstairs, hit the high switch for a chest of Bombchus and use one on the cracked wall. Carry flame from the torch at the top of the stairs to the two statue torches for the map, then push the statue off the edge onto the switch.',
        'Bomb the three Beamos, collect the silver rupees, light the other torches for a key, and push the sun block into the sunlight to open the door.',
        'Iron Knuckle: you can’t block its axe as a child. Sidestep the overhead chop and step back from the side swings, hitting it after each. When it falls, go outside onto the statue’s hand and open the chest for the Silver Gauntlets.',
      ],
    },
  ],
  spirit: [
    {
      text: 'Warp to Desert Colossus as an adult and enter the Spirit Temple.', at: { zone: 'desert-colossus', at: { x: 0.17, y: 0.48 } },
      details: [
        'This is the adult half. You need the Silver Gauntlets from the child half first (the Silver Gauntlets quest).',
        'Bring the Longshot, Hover Boots, Megaton Hammer, Din’s Fire, the Lens of Truth, bombs and your bow.',
        'As an adult, play the Requiem of Spirit to warp to the Desert Colossus, then walk into the Spirit Temple, the huge statue carved into the cliff.',
      ],
    },
    {
      text: 'Use the Silver Gauntlets to push the large block at the entrance, then work through the adult rooms.',
      details: [
        'Climb the entrance stairs, turn right, and push the large silver block into the gap.',
        'In the next room, bomb the Beamos and Longshot the crystal switch on the ceiling.',
        'Left door: beat the Wolfos and play Zelda’s Lullaby on the Triforce mark. A chest appears up high; Longshot to it for the Compass. This room is a dead end.',
        'Right door: rolling boulders. Collect five silver rupees, using the Hover Boots for the ones in the air. The chest has a small key. Watch for the Like Like, which can eat your shield or tunic.',
        'Unlock the middle door and climb up. In the mirror room, use the Lens to find and beat the invisible Floormaster first. Turn the mirror until the light hits the correct sun on the wall. One sun is a trap that calls in a Wallmaster, so if enemies drop in, turn the mirror away from it.',
        'Big statue hall: from the upper floor, hover onto the statue’s left hand with the Hover Boots and play Zelda’s Lullaby. Chests open on both hands. Longshot to the right hand’s chest for a small key.',
        'Unlock the upper door. Bomb the Beamos and burn the Anubis enemies with Din’s Fire.',
        'Armos room: four Armos statues stand around a blue floor switch. Wake one and lure it onto the switch so it holds the door open, then go through while it stands there.',
      ],
    },
    {
      text: 'Defeat the Iron Knuckle to reach the Mirror Shield.',
      details: [
        'Climb the stairs to the Iron Knuckle, a giant armoured knight with a huge axe.',
        'Keep just outside its reach. Each swing takes a long time and leaves it open, so hit it right after it swings, then back off. When its armour breaks it gets faster, so give it more room.',
        'Go out behind its throne onto the statue’s outdoor hand. The chest there holds the Mirror Shield.',
      ],
    },
    {
      text: 'Reflect sunlight with the Mirror Shield onto the sun switches to open the way up.',
      details: [
        'Back in the Armos room, stand in the beam of sunlight, hold up the Mirror Shield, and aim the reflected light at the sun carving next to the door. Turning off Z-targeting makes aiming easier. The door opens to a small key.',
        'Boss Key: through the next door, bomb the Beamos and ride the moving wall up with the Longshot, then play Zelda’s Lullaby on the Triforce mark at the top of the stairs.',
        'In the fire room, smash the fake door in the corner with the Megaton Hammer, shoot the hidden eye switch, Longshot to the platform, and step on its switch. The flames around the big chest go out, and it holds the Boss Key.',
        'Mirror rooms: hit the crystal switch behind the bars with a spin attack, bomb the cracked wall, and turn both mirrors so the light carries on into the next room.',
        'In the room with the giant statue face, reflect sunlight onto the sun on the wall to move the platform toward the statue. Then hold the light on the statue’s face for a few seconds until it crumbles. Longshot through the opening.',
        'Unlock the boss door, beat the last Iron Knuckle the same way as before, and go behind its throne to reach the arena.',
      ],
    },
    {
      text: 'In the boss room, bounce one witch’s beam into the other. When they merge, take three hits of the same element on the shield, then release it and strike.',
      details: [
        'Twinrova starts as two witches: Koume shoots fire, Kotake shoots ice. Hold up the Mirror Shield to catch one witch’s blast and send it back into the other witch. Fire hurts the ice witch and ice hurts the fire witch.',
        'After a few hits they merge into one. Now catch three blasts of the same element in a row with the shield, then point the shield at her to fire them back. Dodge any blast of the other element while you charge, or the charge resets.',
        'When she falls to the floor stunned, run over and slash her. Repeat until she is beaten.',
        'Collect the Heart Container and step into the light for the Spirit Medallion.',
      ],
    },
  ],
  'light-arrows': [
    {
      text: 'Go to the Temple of Time as an adult and talk to Zelda for the Light Arrows.', at: { zone: 'hyrule-castle-town', at: { adulto: { x: 0.8, y: 0.24 } } },
      details: [
        'Once you have all six medallions (after the Spirit Temple), go to the Temple of Time as an adult. A scene plays and you are given the Light Arrows.',
      ],
    },
    {
      text: 'Walk up to Ganon’s Castle. The sages build a bridge over the lava.', at: { zone: 'hyrule-castle', at: { adulto: { x: 0.5, y: 0.1 } } },
      details: [
        'Go to where Hyrule Castle stood, past Castle Town. The six Sages build a bridge of light across the lava, and you can cross into Ganon’s Castle.',
      ],
    },
  ],
  castle: [
    {
      text: 'Cross the bridge into Ganon’s Castle.', at: { zone: 'hyrule-castle', at: { adulto: { x: 0.5, y: 0.1 } } },
      details: [
        'You need all six medallions. Go to where Hyrule Castle stood as an adult. The Sages build a bridge of light, and you cross it into Ganon’s Castle.',
        'Bring everything: Fire Arrows, Light Arrows, Din’s Fire, the Lens of Truth, the Longshot, both boots, the Goron Tunic, the Mirror Shield, the Megaton Hammer, bombs, Bombchus, and an empty bottle for Blue Fire.',
        'Inside, the great hall has a tower in the middle sealed by a barrier, and six trial doors around it. Pots in the hall refill your supplies between trials.',
      ],
    },
    {
      text: 'Enter each trial door around the barrier. In the Shadow trial, pick up the Golden Gauntlets.',
      details: [
        'Do the Shadow trial first: it gives the Golden Gauntlets, which you need for the Fire and Light trials. Light the brazier with a Fire Arrow to make a platform, use the Lens for the hidden path, and hit the rusted floor switch with the Megaton Hammer. The gauntlets are in the big chest.',
        'Fire trial: wear the Goron Tunic and the Hover Boots. Collect five silver rupees over the lava, lift the big pillar with the Golden Gauntlets to reach the hidden one, then Longshot to the far door.',
        'Light trial: lift the pillar blocking the door. Use the Lens to find the invisible enemies for a key, then play Zelda’s Lullaby on the Triforce mark for a second key. Collect five silver rupees within one minute while dodging boulders.',
        'Spirit trial: collect the silver rupees past the blades. Send a Bombchu through the bars to hit the crystal switch, burn the cobweb on the ceiling with a Fire Arrow, then aim sunlight from the Mirror Shield at the correct sun carving. The wrong one brings in enemies.',
        'Forest trial: light the braziers with Din’s Fire and a Fire Arrow for the high one. Collect five silver rupees among the strong fan winds, using the Song of Time for a block and the Hover Boots for gaps.',
        'Water trial: beat the Freezards, scoop up Blue Fire in a bottle, and melt the red ice. Push the ice blocks into place within the time limit, then hit the switch to open the way to the end.',
      ],
    },
    {
      text: 'Shoot the energy core at the end of each trial with a Light Arrow.',
      details: [
        'At the back of each trial there is a glowing orb. Shoot it with a Light Arrow. A Sage appears, that barrier fades, and you are sent back to the great hall.',
        'When all six orbs are gone the barrier around the central tower disappears. Refill your magic and arrows from the hall’s pots before you go up.',
      ],
    },
    {
      text: 'Once the barrier falls, fight up the tower to Ganondorf.',
      details: [
        'Climb the stairs to the tower. Fire Keese line the way; you can run past them.',
        'First room: two Dinolfos. Second room: two Stalfos; when they jump at you they leave themselves open. The chest that appears after both fall holds the Boss Key.',
        'Third room: two Iron Knuckles. Pull one toward you and fight it alone, hitting it right after each axe swing.',
        'Unlock the big door with the Boss Key and climb the long staircase to Ganondorf. Save before you go through the top door, and keep the pots nearby for the fight.',
      ],
    },
  ],
  ganon: [
    {
      text: 'Hit Ganondorf’s magic back at him with your sword. Shoot him with a Light Arrow while he is stunned and strike.',
      details: [
        'Ganondorf floats above the middle of the room and throws balls of energy. Swing your sword as one reaches you to hit it back. You trade shots until he misses and is stunned, then shoot him with a Light Arrow and run in and slash him.',
        'Parts of the floor fall away during the fight, so stay near the solid edges of the room. You can Longshot to the walls to get back to safe ground.',
        'When he charges up a big ball of dark energy, a spin attack or a Light Arrow knocks him down. If you need health, go back down the stairs; he waits until you return.',
      ],
    },
    {
      text: 'Follow Zelda down the collapsing tower.',
      details: [
        'The tower starts to collapse. You have three minutes to get out. Follow Zelda down; she opens the barred doors for you.',
        'Partway down, fire traps Zelda and two Stalfos appear. Beat them to free her, then keep going down and out across the bridge.',
      ],
    },
    {
      text: 'In the final fight, attack Ganon’s tail. When Zelda calls, pick up the Master Sword and finish him.',
      details: [
        'Outside, Ganon knocks the Master Sword out of your hand at the start. Use Biggoron’s Sword or the Megaton Hammer until you get it back.',
        'Hitting him from the front does nothing. His tail is the weak spot. Shoot him in the face with a Light Arrow to stun him, or roll between his legs when he pauses, then hit the tail.',
        'After enough tail hits he falls and Zelda calls to you. Pick up the Master Sword from near her and keep hitting him. When Zelda holds him with her light, strike the last blow.',
      ],
    },
  ],
}
