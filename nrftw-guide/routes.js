// Route maps for each chapter, in our own words. Facts from data.js and the public walkthroughs listed there.
// d = the way you set off from the stop before (or from where the leg starts for the first stop). null = no source gives one.
// far = 1 close, 2 medium, 3 long, judged from the text. sure = 3 several sources, 2 two, 1 one, 0 not confirmed.
window.NRFTW_ROUTES = {
  sac1: {
    legs: [
      { name: 'The Shallows', place: 'shallows', stops: [
        { id: 'sac1-axe', d: 'N', far: 1, icon: 'tool', label: 'Woodcutter’s Axe', say: 'Walk north from where you wake, then a little east to the water.', via: ['Caged cave with a light'], sure: 2 },
        { id: 'sac1-talvic', d: 'NW', far: 1, icon: 'talk', label: 'Captain Talvic', say: 'Head north-west to the small bridge. He is hurt and sitting beside it.', sure: 2 },
        { id: 'sac1-weapon', d: 'W', far: 1, icon: 'item', label: 'First weapon', say: 'Cross the bridge going west and search the body.', sure: 2 },
        { id: 'sac1-soup', d: 'N', far: 1, icon: 'cook', label: 'Fire pit', say: 'Go just north, past the crabs. Cook your soup here.', via: ['Crabs on the sand'], sure: 2 },
        { id: 'sac1-saltborn', d: 'W', far: 1, icon: 'whisper', label: 'Saltborn Tower', say: 'Walk west from the fire pit. The checkpoint is in the tower.', sure: 2 },
        { id: 'sac1-rod', d: null, far: 2, icon: 'tool', label: 'Fishing rod', say: 'Search the sand south-west of Mariner’s Keep for a drowned body.', sure: 1 }
      ] },
      { name: 'Mariner’s Keep', place: 'keep', stops: [
        { id: 'sac1-keep', d: 'NE', far: 2, icon: 'gate', label: 'Hole in the wall', say: 'Go north-east up the beach and step through the crumbled wall.', sure: 2 },
        { id: 'sac1-pick', d: 'NW', far: 2, icon: 'tool', label: 'Copper Pickaxe', say: 'Take the smaller stairs on the left, climb the tower, then follow the ledge.', via: ['Small stone stairs', 'Spiral stairs'], sure: 2 },
        { id: 'sac1-shovel', d: null, far: 1, icon: 'tool', label: 'Shovel and key', say: 'From the first fire pit take the left stairs, then drop to the boards on the west side.', via: ['Wooden ladder', 'Gate watchtower'], sure: 1 },
        { id: 'sac1-ramp', d: 'up', far: 1, icon: 'whisper', label: 'Ramparts', say: 'Climb to the upper walls and wake the checkpoint.', sure: 2 },
        { id: 'sac1-messkey', d: 'E', far: 2, icon: 'key', label: 'Mess Hall Key', say: 'Go east to the locked door, then south and down to the boards over the water.', via: ['Wreckage', 'Locked gate'], sure: 3 },
        { id: 'sac1-fillmore', d: 'W', far: 2, icon: 'fight', label: 'Free Fillmore', say: 'Return west to the main courtyard. The mess hall is on its south side.', via: ['Main courtyard'], sure: 2 },
        { id: 'sac1-gate', d: 'N', far: 2, icon: 'lever', label: 'Fit the gate lever', say: 'Climb the broken cart to the north and follow the wall to the socket.', via: ['Broken cart', 'Walkway on the north wall'], sure: 3 }
      ] },
      { name: 'Orban Glades to the city', place: 'glades', stops: [
        { id: 'sac1-lift', d: 'N', far: 2, icon: 'lever', label: 'Lift lever', say: 'Follow the road to the blocked bridge, then go north to the lever and ride over.', via: ['Blocked bridge'], sure: 2 },
        { id: 'sac1-sage', d: 'E', far: 1, icon: 'whisper', label: 'Sage Road', say: 'Speak with the two hunters at the fire, then follow the path east.', via: ['Hunters’ fire pit'], sure: 2 },
        { id: 'sac1-glades', d: 'E', far: 2, icon: 'fight', label: 'Orban Glades', say: 'Keep going east into the woods. Circle back to the fire to cook.', sure: 2 },
        { id: 'sac1-warrick', d: 'E', far: 2, icon: 'boss', label: 'Warrick the Torn', say: 'Follow the main path east to the open arena before the city.', sure: 2 },
        { id: 'sac1-watcher', d: 'NE', far: 3, icon: 'talk', label: 'The Rookery', say: 'Go through the main gate, then east through town to the tall tower.', via: ['City gate', 'Rope bridge'], sure: 3 }
      ] }
    ],
    lost: [
      'The keep’s big east gate won’t open yet. The Mess Hall Key is on a body over the shore, just south of that gate.',
      'With the Gate Lever Handle in hand, climb the broken cart. The socket is up on the wall, not at the gate itself.',
      'The path splits at the keep. The right side is the main way, and the left side is a longer detour with loot.',
      'After the gate the bridge is blocked from the far side. Use the lift lever to the north instead.'
    ]
  },
  town: {
    legs: [
      { name: 'The market and Beggar’s Alley', place: 'sacrament', stops: [
        { id: 'town-market', d: null, far: 2, icon: 'whisper', label: 'Marketplace', say: 'Walk to the middle of town and wake the checkpoint.', sure: 2 },
        { id: 'town-danos', d: 'N', far: 1, icon: 'talk', label: 'Danos', say: 'He works just north of the market checkpoint.', sure: 1 },
        { id: 'town-mercy1', d: null, far: 2, icon: 'talk', label: 'Eleanor', say: 'Start at the Rookery and cross its bridge to find her.', via: ['Rookery bridge'], sure: 2 },
        { id: 'town-mercy2', d: 'down', far: 2, icon: 'talk', label: 'Maeve’s red door', say: 'Take the stairs on the left, a ladder, the passage, then a second ladder.', via: ['Stairs on the left', 'Ladder by the bridge'], sure: 2 },
        { id: 'town-mercy3', d: null, far: 1, icon: 'puzzle', label: 'Way inside', say: 'Break the boxes left of the stairs and cross the beams to the balcony hole.', via: ['Boxes', 'Small balcony'], sure: 2 },
        { id: 'town-mercy4', d: null, far: 2, icon: 'talk', label: 'Rune to Eleanor', say: 'Climb back out of the alley and return to the marketplace.', sure: 2 }
      ] },
      { name: 'Iona’s Cavern', place: 'iona', stops: [
        { id: 'town-iona1', d: 'S', far: 2, icon: 'cave', label: 'Markos', say: 'From the hunters’ old fire pit, take the ladder just south and climb down.', via: ['Hunters’ fire pit'], sure: 3 },
        { id: 'town-iona2', d: 'E', far: 2, icon: 'climb', label: 'Vines and ladder', say: 'Drop down on the right, go east and north, then climb to the north-west.', via: ['Vines', 'Ladder'], sure: 2 },
        { id: 'town-iona3', d: null, far: 1, icon: 'whisper', label: 'Iona’s Bloom', say: 'From the top of the vines go right, then north, to the checkpoint. The flower is just below it.', sure: 2 },
        { id: 'town-iona4', d: 'S', far: 2, icon: 'puzzle', label: 'Hidden platforms', say: 'Go south, then east over the platforms, up the vines and north to the door.', via: ['Vines', 'North door'], sure: 2 },
        { id: 'town-iona5', d: null, back: 0, far: 2, icon: 'talk', label: 'Back to Markos', say: 'Jump into the waterfall, swim out, then kick down the ladder to Markos.', sure: 2 }
      ] },
      { name: 'Back in town', place: 'sacrament', stops: [
        { id: 'town-ichor', d: 'NE', far: 2, icon: 'talk', label: 'Roan', say: 'Go to the Rookery, the tall tower north-east of the market checkpoint. The Watcher is there too.', via: ['Rope bridge'], sure: 2 },
        { id: 'town-bounty', d: 'SW', far: 2, icon: 'talk', label: 'Captain Randolph', say: 'He stands at the foot of the steps south of the square, across from the market checkpoint.', sure: 2 }
      ] }
    ],
    lost: [
      'Maeve’s inner door only unlocks from inside. The way in is over the beams to the balcony.',
      'In Iona’s Cavern the platforms only show after you touch the flower. Touch it again if you die.'
    ]
  },
  cruc: {
    legs: [
      { name: 'Down to the Crucible', place: 'sacrament', stops: [
        { id: 'cruc-elsa', d: 'N', far: 1, icon: 'talk', label: 'Elsa', say: 'From the market checkpoint, go north and up the stairs.', via: ['Market stairs'], sure: 2 },
        { id: 'cruc-altar', d: 'N', far: 2, icon: 'puzzle', label: 'Outer altar', say: 'Head for the cemetery and go below the stone mason’s shop.', via: ['Cemetery', 'Stone mason’s shop'], sure: 2 },
        { id: 'cruc-pool', d: null, far: 1, icon: 'whisper', label: 'The pool', say: 'Go inside, wake the checkpoint, talk to Elsa and offer a Fallen Ember.', via: ['Inner altars'], sure: 2 },
        { id: 'cruc-first', d: null, far: 2, icon: 'fight', label: 'First run', say: 'Step into the pool and fight from room to room.', sure: 2 }
      ] },
      { name: 'Elsa, Roan and the Echo Knight', place: 'crucible', stops: [
        { id: 'cruc-roan', d: null, far: 2, icon: 'talk', label: 'Elsa, then Roan', say: 'See Elsa first, then take her inscription to the Rookery.', sure: 2 },
        { id: 'cruc-cyv', d: null, far: 3, icon: 'boss', label: 'Cyvion', say: 'Start a new run from the pool and reach the last room.', via: ['The pool'], sure: 2 }
      ] }
    ],
    lost: [
      'The door is below the stone mason’s shop by the cemetery. It won’t let you in until you make an offering at the altar facing the statue.'
    ]
  },
  servant: {
    legs: [
      { name: 'Out of Sacrament', place: 'sacrament', stops: [
        { id: 'serv-lucian', d: null, far: 1, icon: 'talk', label: 'Speaker Lucian', say: 'He is at the cook fire just south of the marketplace.', sure: 2 },
        { id: 'serv-pass', d: 'NE', far: 3, icon: 'whisper', label: 'Nameless Pass', say: 'From the Rookery bridge turn right, up the slope, over the next bridge, then into the cave to the north.', via: ['Rookery bridge', 'East gate'], sure: 3 }
      ] },
      { name: 'Ashen Road and the Quarry', place: 'pass', stops: [
        { id: 'serv-ashen', d: 'up', far: 2, icon: 'climb', label: 'Ashen Road', say: 'Climb past the platform with the locked door, take the left bridge, then the slope south to the ladder.', via: ['Locked door', 'Left bridge'], sure: 2 },
        { id: 'serv-cottage', d: 'up', far: 2, icon: 'key', label: 'Old Cottage Key', say: 'The key is right of the shortcut ladder. The cottage is east, up the vines and over the broken bridge.', via: ['Ladder shortcut'], sure: 1 },
        { id: 'serv-quarry', d: 'down', far: 2, icon: 'whisper', label: 'The Quarry', say: 'Climb the vines and branch to the wooden lift, then ride it to the bottom.', via: ['Vines', 'Wooden lift'], sure: 3 },
        { id: 'serv-crane', d: null, far: 2, icon: 'puzzle', label: 'Two cranes', say: 'First to 5 o’clock, second to 11, then the first to 10. Cross and jump north.', via: ['Prisoner’s cell'], sure: 2 },
        { id: 'serv-dungeon', d: 'N', far: 1, icon: 'cave', label: 'Quarry Dungeon', say: 'Jump north from the crane. Past the checkpoint, pull the lever to open the gate to the cells.', via: ['Whisper inside'], sure: 2 },
        { id: 'serv-finley', d: 'W', far: 2, icon: 'key', label: 'Finley', say: 'Go west on the catwalk, climb north, keep left, then jump the hanging cages to his key.', via: ['Catwalk', 'Hanging cages'], sure: 1 }
      ] },
      { name: 'Mountain Gate to the Twins', place: 'pass', stops: [
        { id: 'serv-gate', d: 'up', far: 2, icon: 'gate', label: 'Mountain Gate', say: 'Climb the vines to the top checkpoint, then take the stairs down to the scene.', via: ['Vines', 'Top Whisper'], sure: 2 },
        { id: 'serv-chamber', d: 'W', far: 3, icon: 'cook', label: 'Cerim Chamber', say: 'Take the passage on the left that has just opened. Kick the pillar over and jump into the pool.', via: ['Whisper', 'Stone pillar', 'Pool'], sure: 3 },
        { id: 'serv-twins', d: null, far: 1, icon: 'boss', label: 'Riven Twins', say: 'Eat first, then follow the main path from the fire pit to the entrance.', via: ['Fire pit'], sure: 2 },
        { id: 'serv-altar', d: null, far: 1, icon: 'talk', label: 'Altar stone', say: 'The way is clear once they fall. Walk on to the stone.', sure: 2 },
        { id: 'serv-home', d: null, far: 3, icon: 'home', label: 'Back to market', say: 'Use the checkpoint to travel to Sacrament.', sure: 2 }
      ] }
    ],
    lost: [
      'If a crane jump looks too far, go back and turn the first crane again. It has to be moved twice.',
      'Finley’s key is not near his cell. Look in the hanging cages, and jump slowly, because a miss means a long run back.',
      'After the scene at the Mountain Gate, go back to where you came in. The passage on the left is now open.',
      'The wolf cave west of the quarry is pitch dark. Bring a torch, and leave by the south-west passage.'
    ]
  },
  rats: {
    legs: [
      { name: 'Out to the burning gate', place: 'glades', stops: [
        { id: 'rats-winnick', d: 'up', far: 1, icon: 'talk', label: 'Winnick', say: 'Take the stairs up from Danos and look left.', via: ['Danos'], sure: 2 },
        { id: 'rats-darak1', d: 'W', far: 2, icon: 'boss', label: 'Falstead Darak', say: 'Travel to the Forgotten Bridge checkpoint, then follow the path west.', via: ['Forgotten Bridge', 'Burning gate'], sure: 2 },
        { id: 'rats-report', d: null, far: 3, icon: 'talk', label: 'Winnick and Odessa', say: 'Travel back to town. Odessa’s cell is close to him.', via: ['Odessa’s cell'], sure: 2 }
      ] },
      { name: 'Rattigan and the sewer', place: 'sacrament', stops: [
        { id: 'rats-guards', d: 'S', far: 1, icon: 'talk', label: 'Rattigan’s cage', say: 'Walk south from Winnick and Odessa, then listen to the guards beyond it.', sure: 3 },
        { id: 'rats-key', d: 'W', far: 1, icon: 'key', label: 'Cage key', say: 'Go down to the lower fountain. The drunk guard is by the bench.', via: ['Fountain', 'Bench'], sure: 2 },
        { id: 'rats-drain', d: null, far: 3, icon: 'water', label: 'Sewer mouth', say: 'Travel to the Shallows and go north to the green water. Come at it from the south.', via: ['The Shallows'], sure: 2 }
      ] },
      { name: 'Into the Black Trench', place: 'trench', stops: [
        { id: 'rats-whisper1', d: 'NW', far: 1, icon: 'whisper', label: 'First checkpoint', say: 'Go left to the locked door, carry on north, then take the stairs down.', via: ['Locked door', 'Crossbow ledge'], sure: 2 },
        { id: 'rats-cellar', d: 'N', far: 2, icon: 'key', label: 'Drainage Cellars Key', say: 'Go down the stairs and north through the green mist to the blue glowing item.', via: ['Green mist'], sure: 2 },
        { id: 'rats-bridge1', d: 'W', far: 2, icon: 'lever', label: 'South bridge', say: 'Unlock the far west door and drop in. Pull the lever, cross south and jump.', via: ['Cellars door'], sure: 2 },
        { id: 'rats-water', d: 'N', far: 2, icon: 'water', label: 'Raise the water', say: 'Pull the north lever and swim back. Go west, then north, to the timed bridge.', via: ['Timed bridge'], sure: 2 },
        { id: 'rats-channel', d: 'up', far: 1, icon: 'key', label: 'Water Channel Key', say: 'Climb the stairs past the timed bridge and clear the room.', via: ['Locked north door'], sure: 2 }
      ] },
      { name: 'Central chamber to Darak', place: 'trench', stops: [
        { id: 'rats-plat', d: 'N', far: 2, icon: 'lever', label: 'Drain the room', say: 'Pull the north lever and run to the platform. Go west to the next lever.', via: ['Rising platform', 'Drained opening'], sure: 2 },
        { id: 'rats-handle', d: 'S', far: 1, icon: 'tool', label: 'Sewer Lever Handle', say: 'Drop down, go south, climb the stairs and cross the narrow planks.', via: ['Narrow planks'], sure: 2 },
        { id: 'rats-loop', d: 'up', far: 2, icon: 'water', label: 'Loop to the start', say: 'Ride the platform, go east and drop. Raise the water, then swim south to a ladder.', via: ['Bridge machine', 'South ladder'], sure: 2 },
        { id: 'rats-final', d: null, far: 1, icon: 'lever', label: 'Last bridge', say: 'Use the handle in the machine by the first checkpoint, then cross.', via: ['First Whisper'], sure: 2 },
        { id: 'rats-darak2', d: null, far: 1, icon: 'boss', label: 'Darak again', say: 'Follow the path straight ahead from the bridge.', sure: 2 },
        { id: 'rats-exit', d: null, far: 1, icon: 'climb', label: 'Balcony ladder', say: 'Walk to the balcony and take the ladder out.', sure: 2 }
      ] },
      { name: 'Gordon on the bridge', place: 'shallows', stops: [
        { id: 'town-caro', d: null, far: 2, icon: 'talk', label: 'Caroline', say: 'After both big quests, hear the speech in the square, then find her by Gordon’s empty kitchen.', sure: 2 },
        { id: 'cruc-tome', d: null, far: 2, icon: 'item', label: 'Roan’s tome', say: 'Meet Roan in the town square or the Rookery, then carry the book to Elsa in the Crucible.', via: ['Town square'], sure: 2 },
        { id: 'town-gordon1', d: 'up', far: 3, icon: 'climb', label: 'Gordon and his key', say: 'Travel to the Saltborn Tower Whisper, climb to the top and jump the gap in the bridge.', via: ['Saltborn Tower', 'Broken bridge'], sure: 3 },
        { id: 'town-gordon2', d: null, far: 3, icon: 'gate', label: 'Keep’s west door', say: 'Travel to the Ramparts Whisper. The locked door is close by, up a few steps.', via: ['Left stairs', 'Spiral stairs'], sure: 2 },
        { id: 'town-gordon3', d: null, far: 2, icon: 'climb', label: 'Kick the ladder', say: 'Open the iron gate with the wheel, then follow the path south until you stand above him.', via: ['Iron gate'], sure: 2 }
      ] }
    ],
    lost: [
      'No Gordon on the bridge? He only goes there once both Servant of God and Of Rats and Raiders are finished.',
      'You can’t free Gordon from his side. Take the key beside him to the west door of Mariner’s Keep and come round above him.',
      'If Rattigan is not at the sewer mouth, come at it from the south. One guide also says he only shows up at night.',
      'The broken-looking bridge by the first Whisper needs the Sewer Lever Handle. Leave it until the end.',
      'Raised platforms and stretched bridges are timed. Run the moment you pull the lever.',
      'Some crossbowmen stand on ledges you can’t reach. Ignore them and keep moving.'
    ]
  },
  sisters: {
    legs: [
      { name: 'The beggar’s letter', place: 'sacrament', stops: [
        { id: 'sis-dog', d: null, far: 2, icon: 'talk', label: 'Casper and Tuvult', say: 'Find the dog in town and follow him to the beggar.', sure: 2 },
        { id: 'sis-war', d: null, far: 2, icon: 'talk', label: 'War Room', say: 'Take the letter to Ellsworth before you leave for the Meadows.', sure: 2 }
      ] },
      { name: 'Meadows to the lookout', place: 'meadows', stops: [
        { id: 'sis-meadow', d: 'SE', far: 2, icon: 'whisper', label: 'Flooded bridge', say: 'Wake the checkpoint by the rock face, then take the muddy path south-east.', via: ['Sunflower fields', 'Rock face'], sure: 2 },
        { id: 'sis-hunters', d: 'E', far: 2, icon: 'talk', label: 'Hunters’ camp', say: 'Cross the marsh on the dry patches, then go down the ledges to the river.', via: ['Green water', 'Rock ledges'], sure: 2 },
        { id: 'sis-lift', d: 'W', far: 2, icon: 'climb', label: 'Lift to the lookout', say: 'Follow Lara up the mountain path to the western ridges and ride up.', via: ['Mountain path'], sure: 1 },
        { id: 'sis-tower', d: 'up', far: 1, icon: 'fight', label: 'Lookout tower', say: 'Break the planks right of the main stairs, climb to the rafters, then go out.', via: ['Main stairs', 'Rafters'], sure: 2 }
      ] },
      { name: 'The lumber mill', place: 'meadows', stops: [
        { id: 'sis-draw', d: 'down', far: 1, icon: 'lever', label: 'Drawbridge chain', say: 'Jump to the nearest hut roof, drop in between the spikes and pull it.', via: ['Hut roof', 'Spikes'], sure: 2 },
        { id: 'sis-mill', d: null, far: 2, icon: 'climb', label: 'Broken windmill', say: 'Cross the yard, climb the ladders and walk over the blades to the gate lever.', via: ['Windmill blades'], sure: 2 },
        { id: 'sis-drain', d: 'up', far: 1, icon: 'water', label: 'Drain the reservoir', say: 'Take the ramp at the back, then cross the hanging planks to the main lever.', via: ['Rear ramp', 'Hanging planks'], sure: 2 }
      ] },
      { name: 'Along the riverbed', place: 'meadows', stops: [
        { id: 'sis-adan', d: null, far: 2, icon: 'talk', label: 'Adan at the bridge', say: 'Go back through the mill to the first wooden bridge.', via: ['Drawbridge'], sure: 2 },
        { id: 'sis-boss', d: 'E', far: 2, icon: 'boss', label: 'The Lost Huntress', say: 'Return to the wrecked camp in the east, then follow the riverbed down.', via: ['Wrecked camp', 'Dry riverbed'], sure: 2 },
        { id: 'sis-cave', d: null, far: 1, icon: 'cave', label: 'Sisters’ cave', say: 'Leave the arena by the upper right, then jump over the mossy stones to the fire.', via: ['Last Whisper', 'Mossy stones'], sure: 2 }
      ] }
    ],
    lost: [
      'In the lookout tower the way up is hidden. Break the planks to the right of the main stairs to find the crawlspace.',
      'The windmill is a bridge. Climb to the high platform and walk along its blades.',
      'Once the reservoir is drained, go all the way back to the first bridge. The road to the boss starts from the hunters’ camp.'
    ]
  },
  roots: {
    legs: [
      { name: 'Into Marin Woods', place: 'marin', stops: [
        { id: 'roots-will', d: null, far: 1, icon: 'talk', label: 'Will', say: 'Find Fillmore’s apprentice at the smithy.', sure: 2 },
        { id: 'roots-bridge', d: null, far: 3, icon: 'whisper', label: 'Broken bridge', say: 'Follow the quest marker out of town. The checkpoint is over the ravine.', via: ['Ravine'], sure: 2 },
        { id: 'roots-spore', d: 'down', far: 1, icon: 'puzzle', label: 'First spore', say: 'Drop into the pond left of the clearing, wade over and climb the vines.', via: ['Pond', 'Vine wall'], sure: 2 },
        { id: 'roots-spore2', d: 'up', far: 2, icon: 'puzzle', label: 'Second spore', say: 'Follow the brick road past the campfire. Climb the vines on the right-hand rock.', via: ['Brick road', 'Campfire'], sure: 2 },
        { id: 'roots-cave', d: null, far: 2, icon: 'cave', label: 'Mushroom cave', say: 'Climb over the tipped cart, go in, and find the vines left of the waterfall.', via: ['Tipped cart', 'Waterfall'], sure: 2 }
      ] },
      { name: 'Marin Village', place: 'marin', stops: [
        { id: 'roots-village', d: 'N', far: 2, icon: 'whisper', label: 'Marin Village', say: 'Clear the root, go through the archway, then turn left.', via: ['Archway'], sure: 2 },
        { id: 'roots-odessa', d: 'up', far: 2, icon: 'talk', label: 'Odessa', say: 'Fetch a spore from behind the hut over the bridge. Clear the cart and climb.', via: ['Hut over the bridge', 'Blocked cart'], sure: 2 },
        { id: 'roots-short', d: 'N', far: 2, icon: 'climb', label: 'Village shortcuts', say: 'Take the north path to the first ladder, then go west to the second.', via: ['North ladder', 'Swaying beam'], sure: 2 },
        { id: 'roots-irm', d: 'W', far: 2, icon: 'cave', label: 'Irmgard', say: 'Crawl through the fungus cave and follow the stream to the stone cave.', via: ['Fungus cave', 'Stream'], sure: 2 },
        { id: 'roots-egg', d: null, far: 3, icon: 'item', label: 'Kestrel’s Egg', say: 'Go back through your shortcuts to Odessa in the village.', sure: 3 }
      ] },
      { name: 'Temple of Day and Night', place: 'marin', stops: [
        { id: 'roots-beak', d: 'up', far: 3, icon: 'puzzle', label: 'Winged Door', say: 'Climb the stairs from Irmgard’s cave to the giant stone beak.', via: ['Vine wall'], sure: 2 },
        { id: 'roots-temple', d: null, far: 2, icon: 'whisper', label: 'Temple checkpoint', say: 'Go up through the hanging hut, then jump to the far left platform.', via: ['Hanging hut', 'Hanging platforms'], sure: 2 },
        { id: 'roots-boss', d: 'down', far: 1, icon: 'boss', label: 'Caretaker and Tusk', say: 'Run down the big stone steps from the checkpoint.', via: ['Stone steps'], sure: 2 },
        { id: 'roots-end', d: 'up', far: 3, icon: 'talk', label: 'Irmgard, then Odessa', say: 'Climb the great stairs in the upper right, then return to the village.', via: ['Great stairs'], sure: 2 }
      ] }
    ],
    lost: [
      'No weapon cuts the living roots. Each one needs a spore, and it is always up some vines close by.',
      'In the village, the spore is at the back of the hut across the bridge. Drop through the floor gap, then jump to the platform.',
      'In the temple, jump to the far left hanging platform to reach the last Whisper.'
    ]
  },
  faith: {
    legs: [
      { name: 'Rookery to the guarded gate', place: 'pass', stops: [
        { id: 'faith-rook', d: 'up', far: 1, icon: 'talk', label: 'The Rookery', say: 'Climb the stone stairs to the tower near the middle of town.', sure: 2 },
        { id: 'faith-orvyn', d: 'E', far: 2, icon: 'talk', label: 'Orvyn', say: 'Go east towards the pass. He waits at the far end of the stone bridge.', via: ['Stone bridge'], sure: 2 },
        { id: 'faith-primus', d: 'up', far: 2, icon: 'talk', label: 'Primus Bainbridge', say: 'Cross the broken bridges to the guarded gate and take the ladder on its right.', via: ['Broken bridges', 'Iron gate'], sure: 2 }
      ] },
      { name: 'The deserters’ cave', place: 'pass', stops: [
        { id: 'faith-water', d: 'W', far: 2, icon: 'whisper', label: 'Waterfall beam', say: 'Drop off the west side, walk the beam under the falls and break the rubble.', via: ['Narrow beam', 'Rubble wall'], sure: 2 },
        { id: 'faith-desert', d: 'up', far: 1, icon: 'fight', label: 'Knight Insignia', say: 'Climb the ledges above the checkpoint. A chest sits left of their campfire.', via: ['Rock ledges'], sure: 2 },
        { id: 'faith-back', d: 'E', far: 2, icon: 'talk', label: 'Back to Bainbridge', say: 'Cross the beam again to the scaffold, then take the lift he sends down.', via: ['Narrow beam', 'Lift'], sure: 2 }
      ] },
      { name: 'Through the lava', place: 'pass', stops: [
        { id: 'faith-fire', d: null, far: 2, icon: 'fire', label: 'Lava field', say: 'Jump the boxes just left of the lift and cross the bridge. Climb the ladder.', via: ['Wooden boxes', 'Whisper cave'], sure: 2 },
        { id: 'faith-boulder', d: 'up', far: 2, icon: 'lever', label: 'Ride the boulder', say: 'Climb the steps and kick the ladder. The lever is on the right of the terrace.', via: ['Stone steps', 'Wooden ledge'], sure: 2 },
        { id: 'faith-vines', d: 'up', far: 2, icon: 'climb', label: 'Burning vines', say: 'Follow the rim, open the iron gate, then cross the vines between flames.', via: ['Pit rim', 'Iron gate'], sure: 2 },
        { id: 'faith-summit', d: 'up', far: 1, icon: 'whisper', label: 'The summit', say: 'Cross the stone bridge on the right and climb the last stairs.', via: ['Stone bridge', 'Last stairs'], sure: 2 }
      ] },
      { name: 'The Mountain Gate', place: 'pass', stops: [
        { id: 'faith-boss', d: null, far: 1, icon: 'boss', label: 'Winged Brood', say: 'Go through the stone archways into the courtyard.', via: ['Stone archways'], sure: 2 },
        { id: 'faith-cave', d: null, far: 1, icon: 'cave', label: 'Seline', say: 'Cross the wrecked arena and leave by the upper right.', sure: 1 },
        { id: 'faith-home', d: null, far: 3, icon: 'home', label: 'Tell the Watcher', say: 'Travel to Sacrament and climb to the Rookery.', via: ['The Rookery'], sure: 2 }
      ] }
    ],
    lost: [
      'The guarded gate stays shut. Climb the ladder to its right and speak to Bainbridge.',
      'The deserters’ cave is behind a rubble wall under the waterfall. Walk the narrow beam and break through.',
      'After the boulder, follow the narrow rim to the far side first. The vine wall below comes later.',
      'Jump off the boulder onto the wooden ledge before it sinks into the lava.'
    ]
  },
  end: {
    legs: [
      { name: 'Hunting the Pestilence', place: 'sacrament', stops: [
        { id: 'end-watch', d: 'NE', far: 2, icon: 'talk', label: 'The Watcher', say: 'From the market, go to the Rookery tower.', via: ['Rope bridge'], sure: 2 },
        { id: 'end-torn', d: null, far: 3, icon: 'fight', label: 'Infected area', say: 'Travel to an area with an outbreak, then bring back what you find.', sure: 2 },
        { id: 'end-effigy', d: null, far: 3, icon: 'fire', label: 'Burn the effigy', say: 'Collect it from the Watcher, then find a fire pit inside an outbreak.', via: ['The Watcher', 'Fire pit'], sure: 2 },
        { id: 'end-exalt', d: null, far: 2, icon: 'item', label: 'Exalt a weapon', say: 'Climb the Rookery with your materials.', sure: 1 }
      ] },
      { name: 'Hidden bosses and a home', place: 'marin', stops: [
        { id: 'end-egg', d: null, far: 3, icon: 'boss', label: 'Unbreakable Egg', say: 'Travel to Marin Woods and look above the treetops.', sure: 1 },
        { id: 'end-cyv', d: null, far: 3, icon: 'boss', label: 'Cyvion', say: 'Return to the pool below the stone mason’s shop and finish a run.', via: ['Crucible Atrium'], sure: 2 },
        { id: 'end-house', d: null, far: 2, icon: 'home', label: 'Your own house', say: 'Read the signs on houses around Sacrament.', via: ['House signs'], sure: 1 }
      ] }
    ],
    lost: [
      'The effigy only calls a boss at a fire pit inside an outbreak. A fire pit in a clean area won’t do.'
    ]
  }
};
