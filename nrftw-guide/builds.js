// Gear strategy for the live game (Together, Patch 1, Hotfix 9). Checked 30 December 2026 by reading, not by playing.
// null means nobody we found has written it down. sure: 3 several sources, 2 two, 1 one or rule-based, 0 not confirmed.
(() => {
  const S = {
    builds: 'https://www.slashskill.com/best-builds-in-no-rest-for-the-wicked-together-update/',
    weapons: 'https://www.slashskill.com/best-weapons-in-no-rest-for-the-wicked-breach-update/',
    tiers: 'https://powerupgaming.co.uk/2026/01/28/no-rest-for-the-wicked-tier-list-best-weapons-ranked/',
    uniques: 'https://www.gamepressure.com/no-rest-for-the-wicked/all-unique-weapons/z8113c0',
    runes: 'https://norestforthewicked.wiki.fextralife.com/Runes',
    fetid: 'https://norestforthewicked.wiki.fextralife.com/Fetid+Club',
    gems: 'https://forum.norestforthewicked.com/t/list-of-armor-weapon-gem-infusions/2170',
    patch: 'https://forum.norestforthewicked.com/t/patch-notes-together-patch-1/25662',
    early: 'https://noobfeed.com/articles/no-rest-for-the-wicked-early-game-weapons-sacrament',
    gold: 'https://noobfeed.com/articles/no-rest-for-the-wicked-gold-tier-weapons',
    mage: 'https://noobfeed.com/articles/no-rest-for-the-wicked-high-focus-pure-mage-build',
    battle: 'https://www.gamerguides.com/no-rest-for-the-wicked/guide/builds-and-equipment/builds/intelligence-battle-mage-build',
    bows: 'https://gamesfuze.com/tier-list/best-bows-in-no-rest-for-the-wicked/',
    meta: 'https://www.yardbarker.com/video_games/articles/no_rest_for_the_wicked_best_builds_2026_top_meta_setups_stats_and_stier_strategies/s1_17456_43517000'
  };
  const boss = n => 'https://www.noobfeed.com/articles/no-rest-for-the-wicked-' + n + '-boss';

  window.NRFTW_BUILDS = {
    gemNote: 'Gem slots follow a player list from 2024. The game has changed since, so read the gem’s own text before you socket it.',
    builds: [
      {
        id: 'strength', name: 'Strength', line: 'Slow, huge swings that knock enemies off balance in a hit or two.',
        ease: 3, range: 'close', weight: 'Medium',
        stats: { health: 4, stamina: 4, strength: 5, dexterity: 0, intelligence: 0, faith: 0, focus: 1, load: 2 },
        stages: [
          { name: 'Start to Sacrament', weapon: 'Claymore', where: 'Big iron chest by the ruined tower on the first shore, west of the first bridge', armour: 'Leather or whatever you find, but stay out of the Heavy class', stats: 'Strength until you can hold the Claymore, then health and stamina', next: 'When Warrick is down and the gates of Sacrament are open' },
          { name: 'Sacrament to the sewers', weapon: 'Claymore, upgraded by Fillmore', where: 'Fillmore’s smithy in Sacrament', armour: 'Medium class, with the sturdiest chest piece that still lets you roll', stats: 'Strength 16 or more, health and stamina near 15 by level 10', next: 'When you have 22 strength, or a better great sword drops' },
          { name: 'Last chapters', weapon: 'Corpse Smeared Blade if it drops, or your best great sword', where: 'Warrick, small chance. Also reported from the Crucible', armour: 'Medium class with higher armour pieces', stats: 'Health and stamina near 20, then back to strength', next: 'When you can finish a Crucible run' },
          { name: 'Endgame', weapon: 'Corpse Smeared Blade', where: 'Warrick, or the Crucible', armour: 'Medium class, white pieces built up with Eleanor', stats: 'Strength towards 42, where one 2026 guide says the gains slow down', next: 'Raise its numbers with a Radiant Ember' }
        ],
        gems: [
          ['Weapon', 'Spike', 'More physical damage. Gold weapons have one slot, so choose well'],
          ['Helmet', 'Emerald', 'Attacks cost less stamina, by the 2024 list'],
          ['Chest', 'Blood Stone', 'More health, by the 2024 list'],
          ['Legs', 'Emerald', 'Stamina comes back faster, by the 2024 list']
        ],
        runes: [
          ['Juggle Strike', 'A charged uppercut that breaks a block', 'Comes on the Claymore'],
          ['Balance Smash', 'Roll over the weapon and slam the ground. Breaks a block', 'Taken from Weeping Earth'],
          ['Stamina Wellspring', 'More stamina for two minutes', 'Eleanor'],
          ['Heal Aura', 'Slow healing for as long as you feed it focus', 'Eleanor']
        ],
        loop: ['Use Stamina Wellspring before a big fight.', 'Wait for the enemy to finish a combo.', 'Land one heavy swing, or two at most.', 'Roll out with stamina to spare.', 'Use Juggle Strike when they stagger or raise a shield.'],
        good: ['Needs one damage stat', 'The first weapon is in a fixed spot', 'Big hits stop enemies mid-attack'],
        bad: ['A missed swing leaves you open', 'Uses a lot of stamina', 'You must get close to every boss'],
        sure: 2, src: [S.builds, S.weapons, S.early, S.runes, S.gems, S.meta]
      },
      {
        id: 'faithtank', name: 'Faith tank', line: 'Heavy armour, a mace that staggers and your own healing.',
        ease: 2, range: 'close', weight: 'Heavy',
        stats: { health: 4, stamina: 4, strength: 1, dexterity: 0, intelligence: 0, faith: 5, focus: 2, load: 4 },
        stages: [
          { name: 'Start to Sacrament', weapon: 'Any mace you can hold, ideally the Cleric’s Mace, with a shield', where: null, armour: 'Medium class for now. You can’t carry heavy pieces well yet', stats: 'Meet the mace’s needs, then health and stamina', next: 'When you own a mace and a medium shield' },
          { name: 'Sacrament to the sewers', weapon: 'Cleric’s Mace and a medium shield', where: null, armour: 'Best armour you can carry in the Medium class', stats: 'Faith, then equip load near 12 to 18', next: 'When you have 26 faith and can carry a great club' },
          { name: 'Last chapters', weapon: 'Fetid Club if it drops, or keep the mace and shield', where: 'The Riven Twins, or Bloodbound Torment in an outbreak', armour: 'Heavy class once you own the Fetid Club, since weight adds damage', stats: 'By level 20: faith 30, health 20, stamina 20, load 18', next: 'When Heavy feels safe against normal enemies' },
          { name: 'Endgame', weapon: 'Fetid Club, with Heart’s Desire and a mace as the shield set', where: 'Farm the Riven Twins. No source says where Heart’s Desire drops', armour: 'The heaviest plate you can carry while still able to roll', stats: 'Equip load, then faith and health', next: 'Heart’s Desire needs 42 faith, so aim there next' }
        ],
        gems: [
          ['Weapon', 'Ruby', 'Fire damage, which suits several bosses'],
          ['Shield', 'Topaz', 'Focus when you block, to pay for healing'],
          ['Helmet', 'Blood Stone', 'Stronger healing, by the 2024 list'],
          ['Chest', 'Granite', 'Harder to stagger. The slot is a guess, so check the gem']
        ],
        runes: [
          ['Thrust', 'A forward stab that knocks down and breaks a block', 'Comes on the Cleric’s Mace'],
          ['Heal Aura', 'Slow healing. One 2026 guide uses it to keep a whole party alive', 'Eleanor'],
          ['Poise Shield', 'Much harder to stagger for two minutes', 'Eleanor'],
          ['Whirlwind', 'Spinning hits on everyone around you', 'One of the Fetid Club’s own runes']
        ],
        loop: ['Use Poise Shield before the pull.', 'Block or step out of the first combo.', 'Hit while they recover, and stagger them.', 'Knock them down with Thrust or a great club rune.', 'Step back and heal with your focus.'],
        good: ['Forgives small mistakes', 'Heals itself, and helps friends in co-op', 'The Fetid Club gets stronger with your armour'],
        bad: ['Slow roll, so some boss moves will catch you', 'Needs many points in equip load', 'You can’t use a shield with the two-handed Fetid Club'],
        sure: 2, src: [S.builds, S.weapons, S.fetid, S.uniques, S.gold, S.runes, S.gems]
      },
      {
        id: 'icemage', name: 'Ice mage', line: 'Slow and freeze enemies from a distance, then blink away.',
        ease: 1, range: 'far', weight: 'Light',
        stats: { health: 3, stamina: 2, strength: 0, dexterity: 0, intelligence: 5, faith: 0, focus: 4, load: 0 },
        stages: [
          { name: 'Start to Sacrament', weapon: 'Gnarled Staff. It throws fire, and ice comes later', where: 'Around the shipwrecks in the Shallows', armour: 'Cloth, in the Light class. Light armour gives more focus', stats: 'Intelligence for the staff, then health', next: 'When you can buy from Eleanor in Sacrament' },
          { name: 'Sacrament to the sewers', weapon: 'Any staff or wand with an ice rune', where: 'Look at Eleanor’s stock often. Drops are random', armour: 'Cloth, in the Light class', stats: 'Intelligence and focus, with health near 15 by level 10', next: 'When you have Blink and one ice rune that hits several enemies' },
          { name: 'Last chapters', weapon: 'Your best ice staff', where: null, armour: 'Light class, with effects that give focus', stats: 'Intelligence towards 42, and health near 20', next: 'When you reach 42 intelligence' },
          { name: 'Endgame', weapon: 'Falling Sky', where: 'The Crucible', armour: 'Light class, with cheaper runes and focus effects', stats: 'Focus and health. Falling Sky hits harder at full focus', next: 'Keep running the Crucible for better armour' }
        ],
        gems: [
          ['Weapon', 'Sapphire', 'Adds ice damage'],
          ['Helmet', 'Topaz', 'You gain more focus, by the 2024 list'],
          ['Chest', 'Moon Stone', 'Focus comes back. The slot is a guess, so check the gem'],
          ['Legs', 'Dianite', 'Cheaper runes. The slot is a guess, so check the gem']
        ],
        runes: [
          ['Blink', 'A short teleport that passes through enemies', 'Eleanor'],
          ['Channel', 'Turns your health into focus', 'Eleanor'],
          ['Icebolt', 'A ball of ice. It uses stamina, not focus', 'Taken from the Spherin'],
          ['Frost Nova', 'An icy burst around you', 'Taken from the Spherin'],
          ['Glacial Spike', 'Leap into a huge freezing burst', 'One of Falling Sky’s own runes']
        ],
        loop: ['Open with Icebolt from far away. It saves focus.', 'Use an area rune once they group up.', 'With Falling Sky, use the next rune within five seconds for more damage.', 'Save focus for one Blink.', 'Use Channel only when nothing is near you.'],
        good: ['Safe distance from most attacks', 'Frozen enemies can’t hit back', 'The best staff is made for it'],
        bad: ['Dies in a few hits', 'Runs out of focus early on', 'No guaranteed ice weapon at the start'],
        sure: 1, src: [S.weapons, S.tiers, S.uniques, S.runes, S.early, S.mage, S.gems]
      },
      {
        id: 'archer', name: 'Archer', line: 'Shoot from mid range, then use a quick blade to earn focus.',
        ease: 2, range: 'mid', weight: 'Light',
        stats: { health: 3, stamina: 4, strength: 0, dexterity: 5, intelligence: 0, faith: 0, focus: 3, load: 0 },
        stages: [
          { name: 'Start to Sacrament', weapon: 'Short Bow and any fast melee weapon', where: 'Fillmore sells the bow once you free him in Mariner’s Keep', armour: 'Light class, so you can quick step', stats: 'Dexterity for the bow, then stamina and health', next: 'When Warrick is down' },
          { name: 'Sacrament to the sewers', weapon: 'Short Bow, with a dagger such as the Pig Sticker', where: 'Whittacker sells bows in Sacrament', armour: 'Leather or cloth, in the Light class', stats: 'Dexterity, with stamina and focus near 15', next: 'When you reach 36 dexterity' },
          { name: 'Last chapters', weapon: 'Twined Recurve Bow', where: null, armour: 'Light class with stamina effects', stats: 'Stamina 20, health 15 to 20, the rest in dexterity', next: 'When you have 42 dexterity and the Lacquered Bow' },
          { name: 'Endgame', weapon: 'Lacquered Bow with an elemental quiver', where: 'The Riven Twins', armour: 'Light class with critical hit effects', stats: 'Dexterity to 42, then focus', next: 'Keep a Freezing and a Blasting quiver, and swap for each boss' }
        ],
        gems: [
          ['Weapon', 'Quartz', 'Lightning on the melee blade, as one 2026 guide suggests'],
          ['Helmet', 'Topaz', 'You gain more focus, by the 2024 list'],
          ['Chest', 'Emerald', 'More stamina, by the 2024 list'],
          ['Legs', 'Jade', 'Stamina comes back faster. The slot is a guess, so check the gem']
        ],
        runes: [
          ['Fire Arrow or Ice Arrow', 'A cheap elemental shot', 'Taken from the Lacquered Bow, says the wiki'],
          ['Evasive Shot', 'Leap back while you shoot', 'Taken from the Twined Recurve Bow'],
          ['Multi Shot', 'A volley that finds its targets. Slightly weaker since Patch 1', 'On the Short Bow, says one guide'],
          ['Arrowstorm', 'Arrows rain on an area. Patch 1 made that area larger', 'Taken from the Fungus Strung Bow']
        ],
        loop: ['Stay at mid range. Arrows lose power very far away.', 'Use cheap elemental arrows while the boss is busy.', 'Step in with the blade after a big miss to earn focus.', 'Leap back with Evasive Shot.', 'Spend the big rune when they recover or stand in a group.'],
        good: ['You see attacks coming', 'Bow and armour want the same stat', 'Easy to start, since Fillmore sells the bow'],
        bad: ['Runs dry without a melee weapon', 'Weak at very long range since Patch 1', 'Takes heavy damage when caught'],
        sure: 2, src: [S.builds, S.bows, S.uniques, S.tiers, S.patch, S.runes, S.early, S.gems]
      },
      {
        id: 'quickblade', name: 'Quick blade', line: 'Fast steps and fast cuts, strongest when you are nearly dead.',
        ease: 1, range: 'close', weight: 'Light',
        stats: { health: 3, stamina: 4, strength: 0, dexterity: 5, intelligence: 0, faith: 4, focus: 2, load: 0 },
        stages: [
          { name: 'Start to Sacrament', weapon: 'Scythe of Wretches if you find it, or any quick one-handed blade', where: 'Side paths and boxes before the mess hall in Mariner’s Keep. Not guaranteed', armour: 'Light class, so you can quick step', stats: 'Dexterity for the weapon, then stamina', next: 'When Warrick is down' },
          { name: 'Sacrament to the sewers', weapon: 'Your fastest blade that needs dexterity', where: 'Fillmore’s stock and random drops', armour: 'Leather, in the Light class', stats: 'Dexterity first, with health and stamina near 15 by level 10', next: 'When dexterity reaches 26' },
          { name: 'Last chapters', weapon: 'Your best katana or curved sword', where: null, armour: 'Light class with stamina effects', stats: 'Faith up to 26, so you can hold Wind of Death', next: 'When you have 26 dexterity and 26 faith' },
          { name: 'Endgame', weapon: 'Wind of Death', where: 'Cyvion, the Echo Knight', armour: 'Light class with barrier or critical hit effects', stats: 'Stamina and health, then dexterity and faith together', next: 'Add healing on hit only if low health scares you' }
        ],
        gems: [
          ['Weapon', 'Spike', 'More physical damage and bleed, which Patch 1 helped'],
          ['Helmet', 'Emerald', 'Attacks cost less stamina, by the 2024 list'],
          ['Gloves', 'Topaz', 'Focus when you parry. That gain was halved, so it is optional'],
          ['Legs', 'Jade', 'Stamina comes back faster. The slot is a guess, so check the gem']
        ],
        runes: [
          ['Plague Whirl', 'Six poison hits around you', 'One of Wind of Death’s own runes'],
          ['Slashing Dash', 'Dash into a heavy cut', 'On Wind of Death. Also taken from The Last Word'],
          ['Jump Cut', 'Leap into a downward cut that breaks a block', 'On Wind of Death. Also taken from the Wooden Sword'],
          ['Plague Enchantment', 'Poison on your blade for a minute', 'Eleanor']
        ],
        loop: ['Quick step past the first swing.', 'Cut two or three times from the side.', 'Leave before the next combo starts.', 'Close the gap again with Slashing Dash.', 'Stay healthy while you learn a boss. Low health is for later.'],
        good: ['The fastest dodge', 'Stays on a boss better than slow weapons', 'Wind of Death tops two 2026 lists'],
        bad: ['Two damage stats to raise', 'Wind of Death takes a little of your health with each hit', 'One mistake can end the fight'],
        sure: 1, src: [S.weapons, S.tiers, S.uniques, S.runes, S.early, S.gems, S.patch]
      },
      {
        id: 'battlemage', name: 'Battle mage', line: 'Hit with a hammer, then set the floor on fire.',
        ease: 2, range: 'close', weight: 'Medium',
        stats: { health: 4, stamina: 3, strength: 4, dexterity: 0, intelligence: 4, faith: 0, focus: 3, load: 2 },
        stages: [
          { name: 'Start to Sacrament', weapon: 'Claymore', where: 'Big iron chest by the ruined tower on the first shore, west of the first bridge', armour: 'Medium class', stats: 'Strength for the Claymore, then health and stamina', next: 'When a weapon that wants strength and intelligence turns up' },
          { name: 'Sacrament to the sewers', weapon: 'Climber’s Pick with an ice or fire throw rune', where: 'Orban Glades and Nameless Pass, says a 2024 guide', armour: 'Medium class', stats: 'Strength 16 and intelligence 16', next: 'As soon as both are 16, you are ready for Cinder & Stone' },
          { name: 'Last chapters', weapon: 'Cinder & Stone if you have it, or keep the Climber’s Pick', where: 'The Crucible', armour: 'Medium class with focus or stamina effects', stats: 'Health near 20, then intelligence', next: 'When Fire Whirlwind clears a room for you' },
          { name: 'Endgame', weapon: 'Cinder & Stone, or Icebreaker at 42 intelligence', where: 'The Crucible for Cinder & Stone. No source found for Icebreaker', armour: 'Medium class. An older guide wears Heavy to parry up close', stats: 'Pick one: intelligence for Icebreaker, or both evenly for the hammer', next: 'Try oils, so enemies carry two or three ailments at once' }
        ],
        gems: [
          ['Weapon', 'Ruby', 'More fire. Use Sapphire on an ice weapon'],
          ['Helmet', 'Topaz', 'You gain more focus, by the 2024 list'],
          ['Chest', 'Blood Stone', 'More health, by the 2024 list'],
          ['Legs', 'Emerald', 'Stamina comes back faster, by the 2024 list']
        ],
        runes: [
          ['Crushing Uppercut', 'A cheap spinning upswing that breaks a block', 'On Cinder & Stone'],
          ['Fire Whirlwind', 'Spin with fire around you', 'On Cinder & Stone'],
          ['Eruption', 'Leap and burst like a volcano. Knocks enemies down', 'On Cinder & Stone. Also taken from Festering Cleft'],
          ['Channel', 'Turns your health into focus', 'Eleanor, and on Cinder & Stone'],
          ['Ice Throw', 'Throws ice that can freeze', 'On the Risen Blade, says a 2024 guide']
        ],
        loop: ['Throw ice or fire while you walk in.', 'Break their guard with Crushing Uppercut.', 'Use Fire Whirlwind when two or more are close.', 'Save Eruption for a knocked down or resting boss.', 'Back off, eat, and rebuild focus with normal hits.'],
        good: ['Great against groups', 'Cinder & Stone has low needs', 'Can switch between fire and ice'],
        bad: ['Points are split between two stats', 'Swings are slow', 'Its best weapon is a random drop'],
        sure: 2, src: [S.builds, S.weapons, S.uniques, S.battle, S.runes, S.gems]
      }
    ],

    loadouts: {
      warrick: { bring: ['A full stack of Mushroom Soup', 'Repaired gear', 'Any weapon you know well', 'Bombs, if you have some'], wear: 'Light or Medium class. You need a quick roll here. No resistance is documented.', avoid: 'Don’t stand in the shallow pools at the edge. One guide says they slow you.', range: 'Mid range on dry stone. Step in when his combo ends.', sure: 1, src: [boss('warrick-the-torn')] },
      twins: { bring: ['Fire on your weapon: an oil, a Ruby or Heat Enchantment', 'Your best healing food', 'The Plague Resistance rune, if you have focus to spare'], wear: 'Medium or Light class. Plague resistance should help with the blisters.', avoid: 'Don’t use a plague weapon. They resist it.', range: 'Close, at their side. If you stay far away they throw an orb.', sure: 2, src: [boss('the-riven-twins'), S.runes] },
      darak: { bring: ['Fire on your weapon', 'All your healing food for the second fight', 'Bombs to help stagger him'], wear: 'Medium class with solid armour. His hits are physical.', avoid: 'Don’t back away in a straight line in the second fight. The tentacles reach far.', range: 'Close and behind him. Late in the fight, mid range is the danger zone.', sure: 1, src: [boss('torn-falstead-darak'), S.runes] },
      huntress: { bring: ['Ice or fire on your weapon', 'Food that also helps stamina', 'Fire bombs for her pauses'], wear: 'One guide wants sturdy plate, not cloth. Keep to Medium so you can still roll.', avoid: 'Don’t start a long combo. Her quick bite punishes it.', range: 'Near her side. Run round the edge during the triple bite.', sure: 1, src: [boss('lost-huntress')] },
      caretaker: { bring: ['Fire or ice on your weapon', 'Fish Salad or other food that keeps you moving', 'The Blink rune, if you have the focus'], wear: 'Light or Medium class. Heavy is slow to leave the overlapping circles.', avoid: 'Don’t hit both at once, and stay off the torn ground. It slows you.', range: 'Close to the Caretaker’s hip. Keep a wall behind you for the Tusk’s charge.', sure: 1, src: [boss('caretaker-tusk')] },
      brood: { bring: ['A weapon with wide swings, or a bow', 'Lightning or ice on it', 'Food that gives focus', 'Fire bombs for the flock'], wear: 'Medium class. You run a lot in stage three. No resistance is documented.', avoid: 'Don’t rely on a shield. One guide says the stomp goes through a block.', range: 'Close to the Wretch’s hind legs. Keep running from the Wraith.', sure: 1, src: [boss('winged-brood')] },
      echo: { bring: ['Healing on hit, or your best healing gear', 'Top food, plus a meal that lasts, eaten before the fight', 'The Plague Resistance rune for his orbs'], wear: 'The best armour you can carry in Medium. One guide warns against low armour.', avoid: 'Don’t stand by the horse’s legs or roll straight back from the charge.', range: 'Stay near enough to roll in after the fourth orb.', sure: 1, src: [boss('cyvion-echo-knight'), S.patch, S.runes] },
      egg: { bring: ['Fire on your weapon, or lightning', 'Good healing food and a long-lasting meal', 'One strong rune for after his fourth swing'], wear: 'Light or Medium class. Heavy can get caught halfway through a roll.', avoid: 'Don’t block, and don’t attack between his swings.', range: 'Close for the swings. Run far away when he jumps.', sure: 1, src: [boss('unbreakable-egg')] }
    },

    weapons: [
      { name: 'Claymore', type: 'Great sword', needs: null, does: 'Comes with Juggle Strike, an uppercut that breaks a block.', drop: 'Fixed chest by the ruined tower on the first shore', tier: null, for: ['strength', 'battlemage'], early: true, sure: 3, src: [S.early, S.builds, S.runes] },
      { name: 'Corpse Smeared Blade', type: 'Great sword', needs: { strength: 22 }, does: 'Plague damage, a chance to heal on hit, and much more stamina.', drop: 'Warrick, small chance. Also reported from the Crucible', tier: 'S+', for: ['strength'], early: false, sure: 3, src: [S.tiers, S.weapons, S.uniques, S.gold] },
      { name: 'Gnarled Saw', type: 'Great sword', needs: null, does: 'Slow, hard strength swings that eat stamina.', drop: null, tier: 'A', for: ['strength'], early: false, sure: 1, src: [S.tiers] },
      { name: 'Blood-Rusted Sword', type: 'Straight sword', needs: null, does: 'Cheap swings and a Spin rune. Forgiving with a shield.', drop: 'Fillmore, once you free him', tier: null, for: ['strength'], early: true, sure: 1, src: [S.early] },
      { name: 'Falstead’s Fury', type: 'Straight sword', needs: { strength: 22, faith: 22 }, does: 'Parries hurt the enemy. Hits harder at full health and against large enemies.', drop: 'Falstead Darak', tier: 'S', for: ['faithtank'], early: false, sure: 3, src: [S.tiers, S.weapons, S.uniques, S.gold] },
      { name: 'Governor’s Sword', type: 'Straight sword', needs: null, does: 'Steady middle-game damage that pairs well with a shield.', drop: null, tier: 'A', for: [], early: false, sure: 1, src: [S.tiers] },
      { name: 'Cleric’s Mace', type: 'Mace', needs: null, does: 'Staggers well. Its Thrust rune knocks enemies down.', drop: null, tier: 'A', for: ['faithtank'], early: true, sure: 2, src: [S.tiers, S.builds, S.runes] },
      { name: 'Fetid Club', type: 'Great club', needs: { faith: 26 }, does: 'Damage grows with the weight you wear. Best at staggering.', drop: 'The Riven Twins, or Bloodbound Torment in an outbreak', tier: 'S+', for: ['faithtank'], early: false, sure: 3, src: [S.tiers, S.weapons, S.uniques, S.fetid, S.gold] },
      { name: 'Heart’s Desire', type: 'Medium shield', needs: { faith: 42 }, does: 'Blocking costs less, staggers attackers, and healing works better.', drop: null, tier: null, for: ['faithtank'], early: false, sure: 1, src: [S.uniques] },
      { name: 'Falstead’s Barricade', type: 'Great shield', needs: { strength: 28 }, does: 'Gives focus when you block and never breaks. Its block damage may be cut back now.', drop: null, tier: null, for: [], early: false, sure: 1, src: [S.uniques] },
      { name: 'Gnarled Staff', type: 'Staff', needs: null, does: 'Throws Fireballs. One guide says it also has Channel for focus.', drop: 'Around the shipwrecks in the Shallows', tier: null, for: ['icemage'], early: true, sure: 1, src: [S.early] },
      { name: 'Falling Sky', type: 'Staff', needs: { intelligence: 42 }, does: 'Ice runes, including Blink. Each rune attack lifts rune damage for a few seconds.', drop: 'Crucible', tier: 'S+', for: ['icemage'], early: false, sure: 3, src: [S.tiers, S.weapons, S.uniques, S.gold] },
      { name: 'Tarnished Wand', type: 'Wand', needs: null, does: 'Casts often and has an extra rune slot.', drop: null, tier: 'S', for: ['icemage'], early: false, sure: 1, src: [S.tiers] },
      { name: 'Short Bow', type: 'Bow', needs: null, does: 'Safe early damage. Uses focus, so you need no arrows.', drop: 'Fillmore, once you free him', tier: null, for: ['archer'], early: true, sure: 2, src: [S.early, S.builds] },
      { name: 'Twined Recurve Bow', type: 'Bow', needs: { dexterity: 36 }, does: 'Draws fast and needs dexterity only. Has Evasive Shot.', drop: null, tier: null, for: ['archer'], early: false, sure: 1, src: [S.bows, S.runes] },
      { name: 'Lacquered Bow', type: 'Bow', needs: { dexterity: 42 }, does: 'Elemental hits build marks that raise critical hits and cut stamina costs.', drop: 'The Riven Twins', tier: 'S', for: ['archer'], early: false, sure: 2, src: [S.tiers, S.bows, S.uniques] },
      { name: 'Scythe of Wretches', type: 'Scythe', needs: null, does: 'Jumping cuts and a full circle sweep. Uses dexterity and faith.', drop: 'Side paths before the mess hall in Mariner’s Keep. Not guaranteed', tier: null, for: ['quickblade'], early: true, sure: 2, src: [S.early, S.weapons] },
      { name: 'Wind of Death', type: 'Katana', needs: { dexterity: 26, faith: 26 }, does: 'Stronger as your health drops, with cheaper dodges. Each hit costs you some health.', drop: 'Cyvion, the Echo Knight', tier: 'S+', for: ['quickblade'], early: false, sure: 3, src: [S.tiers, S.weapons, S.uniques] },
      { name: 'Sinew', type: 'Rapier', needs: { faith: 16, intelligence: 16 }, does: 'Heals you as you hit. Stronger against badly hurt enemies.', drop: 'The Riven Twins, or Bloodbound Torment in an outbreak', tier: 'S', for: [], early: false, sure: 2, src: [S.tiers, S.uniques, S.gold] },
      { name: 'Midnight Blade', type: 'Knife', needs: { dexterity: 16, intelligence: 16 }, does: 'Stronger against frozen enemies. Backstabs and parries give focus.', drop: 'Crucible', tier: 'S', for: [], early: false, sure: 2, src: [S.tiers, S.uniques, S.gold] },
      { name: 'Bleeder’s Delight', type: 'Double daggers', needs: { dexterity: 42 }, does: 'Bleed, and faster after a kill. Running costs no stamina.', drop: 'Plagued leaders in outbreaks', tier: 'S', for: ['quickblade'], early: false, sure: 2, src: [S.tiers, S.uniques] },
      { name: 'Proud Lance', type: 'Spear', needs: { strength: 38, dexterity: 38 }, does: 'Lightning damage, long reach and works with a shield. Weaker for a while after you get hit.', drop: 'Plagued leaders in outbreaks', tier: 'S', for: [], early: false, sure: 2, src: [S.tiers, S.uniques, S.weapons] },
      { name: 'Climber’s Pick', type: 'Hammer', needs: { strength: 11, intelligence: 11 }, does: 'Low needs. Can carry a rune that throws fire or ice.', drop: 'Orban Glades and Nameless Pass, says a 2024 guide', tier: 'B', for: ['battlemage'], early: true, sure: 1, src: [S.tiers, S.battle, S.builds] },
      { name: 'Cinder & Stone', type: 'Great hammer', needs: { strength: 16, intelligence: 16 }, does: 'Fire around you, heat after a parry, and hard to stagger.', drop: 'Crucible', tier: 'S+', for: ['battlemage'], early: false, sure: 3, src: [S.tiers, S.weapons, S.uniques, S.battle] },
      { name: 'Icebreaker', type: 'Great hammer', needs: { intelligence: 42 }, does: 'An ice hammer that runs on intelligence alone.', drop: null, tier: null, for: ['battlemage', 'icemage'], early: false, sure: 2, src: [S.battle, S.builds] }
    ]
  };
})();
