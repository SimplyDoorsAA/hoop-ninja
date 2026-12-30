"""Writes nrftw-guide/marks.js, the small marks on the island map (chests, ore, herbs and so on).
Source: seroperson/nrftw-interactive-map (GPL-2.0), https://github.com/seroperson/nrftw-interactive-map
Fetch that repository into its own folder first, then:   python3 -I tools/guide-art/marks.py <that folder> [out.js]
It only reads two tables there as plain data (item_coordinates.csv, item_disabled.json) and the area offsets."""
import csv, json, os, re, sys, zlib, collections
SRC = os.path.join(sys.argv[1], 'src/assets'); HERE = os.path.dirname(os.path.abspath(__file__))
OUT = sys.argv[2] if len(sys.argv) > 2 else os.path.join(HERE, '../../nrftw-guide/marks.js')
OFF = {r['region']: (float(r['scaling']), int(r['offset_x']), int(r['offset_y'])) for r in csv.DictReader(open(SRC + '/region_offsets.csv'))}
OUTOF = set(json.load(open(SRC + '/item_disabled.json')))
AREA = {'coast': 'shallows', 'fortress': 'keep', 'outskirts': 'glades', 'hills': 'meadows', 'marinWoods': 'marin', 'willsFarm': 'marin', 'mountainPass': 'pass', 'caylen': 'pass', 'finleyActivities': 'pass'}
AREAS = ['shallows', 'keep', 'glades', 'sacrament', 'pass', 'marin', 'meadows']
# kind, words on the card. First match wins. Order of KINDS is the order in the filter list.
RULES = [('big', 'Large or special chest', r'^(largeChest(SpecialChest|MediumChest\w*)?|specialChest|tier3(Large|Special)Chest)'), ('chest', 'Medium or small chest', r'^(mediumChest\w*|smallChest|tier3MediumChest)'),
 ('shiny', 'Special shiny', r'^(specialShiny|tier3Shiny)'), ('shiny', 'Shiny or small chest', r'^shinySmallChest'), ('shiny', 'Shiny', r'^(shinyLoot|tier[12]Shiny)'),
 ('key', 'Key', r'KeyPickup'), ('key', 'Watering can', r'^wateringCan'), ('key', 'Hoe', r'^hoeTool'), ('key', 'Wheat seeds', r'^wheatSeeds'),
 ('dig', 'Digging spot, best tier', r'^tier3Dig'), ('dig', 'Digging spot, middle tier', r'^tier2Dig'), ('dig', 'Digging spot, first tier', r'^tier1Dig'),
 ('whisper', 'Whisper', r'^cerimWhisper'), ('fire', 'Campfire', r'^(fireplace|bonfire)'),
 ('lift', 'Ladder you kick down', r'^kickdownLadder'), ('lift', 'Ladder', r'^(ladder|potionSellerCaveLadder)'), ('lift', 'Lift', r'levator(LEFT|RIGHT|$)'), ('lift', 'Bridge you kick down', r'^kickDownBridge'), ('lift', 'Drawbridge', r'rawBridge'),
 ('lift', 'Trap door', r'^trapDoor'), ('lift', 'Wheel to push', r'ushCog'), ('lift', 'Lever', r'[lL]ever'), ('door', 'Door you can break', r'^destructible\w*Door'), ('door', 'Wall you can break', r'^destructibleWoodenWall'),
 ('door', 'Grated door', r'HingeGrid'), ('door', 'Door', r'^(door(One|Right|Left)|doorView|shipGraveyardDoor|churchStorageDoor|graveyardDoor|cottageDoor|sewerDoor|odessage)'), ('door', 'House door', r'^house(Entry|CEntry)'),
 ('door', 'Way inside', r'^(toSewer|teleport|doorTo|potionSellerCaveTele|\w+Teleporter$|sewerTeleport|lodgingTeleport)'), ('note', 'Plaque on a statue', r'^readableViewStatue'), ('note', 'Words on a grave', r'^readableViewGrave'), ('note', 'Poster or notice', r'^readableViewPoster'), ('note', 'Note to read', r'^readable'),
 ('elite', 'Elite boarskin', r'^boarskinElite'), ('elite', 'Elite Risen', r'^risen\w*Elite'), ('elite', 'Elite beast', r'^beastElite'),
 ('copper', 'Copper ore', r'^copper'), ('iron', 'Iron ore', r'^iron'), ('silver', 'Silver ore', r'^silver'), ('bass', 'Bass', r'^bassFishing'), ('trout', 'Trout', r'^troutFishing'), ('carp', 'Carp', r'^carpFishing'),
 ('herb', 'Dire Nettle Spores', r'^(direNettle|creepPlant)'), ('herb', 'Artemisia', r'^artemisia'), ('herb', 'Dracaena', r'^dracaena'), ('herb', 'Lithops', r'^lithops'), ('mush', 'Mushroom', r'^mushroom'),
 ('food', 'Horseshoe Crab', r'^horseshoe'), ('food', 'Potatoes', r'^potato'), ('food', 'Tomatoes', r'^tomato'), ('food', 'Blueberries', r'^blueberry'), ('food', 'Firebrand Berries', r'^firebrand'), ('food', 'Apples', r'^apples')]
WOOD = {'pine': 'Pine', 'spruce': 'Spruce', 'birch': 'Birch'}
KINDS = ['big', 'chest', 'shiny', 'key', 'dig', 'whisper', 'fire', 'lift', 'door', 'note', 'elite', 'copper', 'iron', 'silver', 'wood', 'bass', 'trout', 'carp', 'herb', 'mush', 'food']
atlas = open(os.path.join(HERE, '../../nrftw-guide/atlas.js'), encoding='utf-8').read()
KNOWN = [(float(a), float(b), i) for i, a, b in re.findall(r'\["([\w-]+)","[^"]+","w","\w+",([\d.]+),([\d.]+)', atlas)]; WH = {}
def b36(n): 
    s = ''
    while n: n, d = divmod(n, 36); s = '0123456789abcdefghijklmnopqrstuvwxyz'[d] + s
    return s or '0'
words, marks, ids, seen = [], [], set(), collections.defaultdict(list)
for r in sorted(csv.DictReader(open(SRC + '/item_coordinates.csv')), key=lambda r: r['id']):
    if r['id'] in OUTOF: continue
    name = re.sub(r'\s*\(.*|\s+$', '', r['Name']); path = r['File'].split('/'); kind = word = None
    if r['Type'] == 'wood': kind, word = 'wood', WOOD.get(r['Subtype'])
    elif r['Type'] in ('spawner', 'digging', 'whisper', 'bonfire', 'interactible', 'fishing', 'ore', 'herb', 'food', 'destructible') or 'Elite' in name:
        for k, w, rx in RULES:
            if re.search(rx, name): kind, word = k, w; break
    if not word: continue
    s, ox, oy = OFF.get(path[3], (30, 160, 2400)); x = (int(r['RawX']) / 1e6 + 443.5 / s) / (1732 / s) * 1000 + ox / 16.384; y = 1000 - (int(r['RawZ']) / 1e6 + 252 / s) / (1732 / s) * 1000 - oy / 16.384; h = int(r['RawY']) / 65536
    if kind == 'whisper':                                                                             # named ones live in atlas.js, only their height is kept
        k = [i for a, b, i in KNOWN if abs(x - a) + abs(y - b) < 6]
        if k: WH[k[0]] = round(h); continue
    if any(abs(x - a) + abs(y - b) < .9 and abs(h - c) < 3 for a, b, c in seen[kind]): continue       # same thing stored twice
    seen[kind].append((x, y, h)); n = zlib.crc32(r['id'].encode()); i = 'm' + b36(n)
    while i in ids: n += 1; i = 'm' + b36(n)
    ids.add(i); key = [KINDS.index(kind), word]
    if key not in words: words.append(key)
    marks.append([i, key, round(x, 1), round(y, 1), round(h), AREAS.index(AREA.get(path[3], 'sacrament'))])
words.sort(); count = collections.Counter(KINDS[m[1][0]] for m in marks); marks.sort(key=lambda m: (words.index(m[1]), m[5], m[3]))
with open(OUT, 'w', encoding='utf-8') as f:
    f.write('''/* The small marks on the island map. Made by tools/guide-art/marks.py.
   DERIVED FILE. The positions come from seroperson/nrftw-interactive-map, https://github.com/seroperson/nrftw-interactive-map
   Copyright its authors, licensed under the GNU General Public License version 2 (GPL-2.0). This file is derived from it and is under the same licence.
   What to know: the positions were read from the game's files in early 2026. A few may not appear in the game, or may have moved since.
   The Black Trench and the Crucible lie under the island and are not here.
   words: [kind, words on the card]. marks: [id, word, x, y, height in metres, area]. x and y use the same 1000 x 1000 frame as atlas.js.
   whispers: how high the named Whispers in atlas.js stand.
   An id is made from the id in the source table, so saved ticks survive a rebuild. */
window.NRFTW_MARKS = {
kinds: %s,
areas: %s,
whispers: %s,
words: %s,
marks: [
''' % (json.dumps(KINDS), json.dumps(AREAS), json.dumps(WH), json.dumps(words, ensure_ascii=False)))
    rows = [json.dumps([m[0], words.index(m[1])] + [int(v) if v == int(v) else v for v in m[2:]], separators=(',', ':')) for m in marks]
    f.write('\n'.join(','.join(rows[i:i + 10]) + (',' if i + 10 < len(rows) else '') for i in range(0, len(rows), 10)) + '\n]};\n')
print(len(marks), 'marks', os.path.getsize(OUT) // 1024, 'KB', dict(count))
print(collections.Counter(AREAS[m[5]] for m in marks))
