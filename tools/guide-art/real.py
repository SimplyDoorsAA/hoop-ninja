"""Wicked Guide: packs the game's own pictures into the guide, all in one frame and one light.
   python3 tools/guide-art/real.py ITEMS FIGURES SCENES NAMES.json
   ITEMS: folder of item pictures from nrftw.wiki.gg (256 px). FIGURES: X_Set_Female.png, 480 px wide. SCENES: folder of <art name>.jpg|png, already without names or menus.
   NAMES.json: {w: [weapon names], r: [runes], g: [goods]} from the guide's own data. The pictures belong to the game's makers: keep the credit under More, About this guide."""
import json, math, os, re, sys, unicodedata
from PIL import Image, ImageDraw, ImageEnhance, ImageFilter, ImageOps
Image.MAX_IMAGE_PIXELS = None
ITEMS, FIG, SCENES, NAMES = sys.argv[1:5]
OUT = os.path.join(os.path.dirname(__file__), '..', '..', 'nrftw-guide'); ART = OUT + '/art'
key = lambda s: re.sub(r'[^a-z0-9]', '', unicodedata.normalize('NFKD', s).lower())
FILES = {key(os.path.splitext(f)[0]): ITEMS + '/' + f for f in sorted(os.listdir(ITEMS))}
# our name -> the name in the file, where they differ
ALSO = {'Lacquered Bow': 'Laquered Bow', 'Yewn Longbow': 'Yew Longbow', 'Gilded Twibill': 'Gilded Twibil', 'Pinwheel': 'Pinwheel Staff', 'Sanglier Staff': 'Sanglier', 'Heart’s Desire': "Heart's Desire Icon", 'Granite Gem': 'Chipped Granite', 'Feather': 'Tiny Feather', 'Birch Sap': 'Spruce Sap',
        'Bronze coin': 'MoneyBronze', 'Copper coin': 'MoneyBronze', 'Silver coin': 'MoneySilver', 'Gold coin': 'MoneyGold'}
def find(n):
    for q in (ALSO.get(n, n), 'Chipped ' + n):
        if key(q) in FILES: return Image.open(FILES[key(q)]).convert('RGBA')
def fit(im, s, pad=.04):
    b = im.split()[3].point(lambda v: 255 if v > 12 else 0).getbbox(); im = im.crop(b); m = int(s * (1 - 2 * pad)); k = m / max(im.size)
    im = im.resize((max(1, round(im.width * k)), max(1, round(im.height * k))), Image.LANCZOS); o = Image.new('RGBA', (s, s)); o.alpha_composite(im, ((s - im.width) // 2, (s - im.height) // 2)); return o

names, index = json.load(open(NAMES)), {}
for sheet, size in (('w', 128), ('r', 88), ('g', 112)):
    got = [(n, find(n)) for n in names[sheet]]; miss = [n for n, i in got if not i]; got = [x for x in got if x[1]]; c = math.ceil(math.sqrt(len(got))); r = math.ceil(len(got) / c)
    W = Image.new('RGBA', (c * size, r * size))
    for i, (n, im) in enumerate(got): W.paste(fit(im, size), (i % c * size, i // c * size))
    W.save(f'{ART}/it-{sheet}.webp', quality=74, alpha_quality=80, method=6); index[sheet] = [c, r, [n for n, _ in got]]; print(sheet, len(got), 'missing', miss, os.path.getsize(f'{ART}/it-{sheet}.webp') // 1024, 'KB')

os.makedirs(ART + '/set', exist_ok=True); sets = {}
BOX = (0, 0, 480, 710)
for f in sorted(os.listdir(FIG)):
    n = f.replace('_Set_Female.png', '').replace('_', ' '); im = Image.open(f'{FIG}/{f}').convert('RGBA').crop(BOX).resize((320, 473), Image.LANCZOS)
    im = Image.merge('RGBA', (*ImageEnhance.Brightness(im.convert('RGB')).enhance(1.25).split(), im.split()[3]))
    im.save(f'{ART}/set/{key(n)}.webp', quality=72, alpha_quality=75, method=6); a = im.split()[3].crop((40, 0, 280, 172)).point(lambda v: 255 if v > 90 else 0).getbbox() or (90, 60, 160, 172); z = max(84, min(168, 176 - a[1], ) + 8); head = im.split()[3].crop((40, 110, 280, 160)).point(lambda v: 255 if v > 90 else 0).getbbox() or a; mid = min(max(40 + (a[0] + a[2]) // 2, 150), 176) if a[2] - a[0] < 200 else 163; sets[key(n)] = [mid - z // 2, 180 - z, z]
sil = Image.open(FIG + '/Thieving_Drifter_Set_Female.png').convert('RGBA').crop(BOX).resize((320, 473), Image.LANCZOS)
Image.merge('RGBA', (*Image.new('RGB', sil.size, '#2a5580').split(), sil.split()[3].point(lambda v: int(v * .75)))).save(ART + '/set/none.webp', quality=60)
print('sets', len(sets), sum(os.path.getsize(f'{ART}/set/{x}') for x in os.listdir(ART + '/set')) // 1024, 'KB')
with open(OUT + '/icons.js', 'w') as o:
    o.write("/* Wicked Guide: where each game picture sits on its sheet. Made by tools/guide-art/real.py, don't edit by hand. [columns, rows, names] */\nwindow.NRFTW_ICONS = " + json.dumps({**index, 'sets': sets}, ensure_ascii=False, separators=(',', ':')) + ';\n')

# the small picture of a section: one thing from the game on the same dark blue ground
def ground(s):
    g = Image.new('RGB', (s, s)); p = g.load()
    for y in range(s):
        for x in range(s):
            d = min(1, math.hypot(x - s * .5, y - s * .42) / (s * .72)); p[x, y] = tuple(int(a + (b - a) * d) for a, b in zip((52, 92, 130), (9, 24, 42)))
    return g
G = ground(176)
def tile(n, out):
    im = fit(Image.open(FILES[key(n)]).convert('RGBA'), 176, .1); sh = Image.new('RGBA', im.size); sh.putalpha(im.split()[3].point(lambda v: int(v * .6))); sh = sh.filter(ImageFilter.GaussianBlur(7))
    o = G.convert('RGBA'); o.alpha_composite(sh.transform(sh.size, Image.AFFINE, (1, 0, 0, 0, 1, -5))); im = Image.merge('RGBA', (*ImageEnhance.Brightness(im.convert('RGB')).enhance(1.15).split(), im.split()[3])); o.alpha_composite(im); o.convert('RGB').save(f'{ART}/th/{out}.webp', quality=78, method=6)
TH = {'altar': "Champion's Statue", 'anvil': 'Forged Anvil', 'banner': 'ActivitiesCampaign', 'bed': "Voyager's Rejuvenation Bed", 'boat': 'Moon Shard', 'bones': 'Bear Skull', 'book': 'Stack of Tomes', 'boots': 'EversolKnightGreaves', 'bow': 'Twined Recurve Bow', 'checklist': 'Research Paper', 'chest': 'Engraved Hearthside Chest', 'cloth': 'Wool Garment',
      'coins': 'MoneyGold', 'compass': 'Captain\'s Quarters Key', 'crate': 'Medium Chest', 'cups': 'Purifying Brew', 'door': 'Mess Hall Key', 'echo': 'Moon Stone', 'ember': 'Corrupting Ember', 'feather': 'Tiny Feather', 'fish': 'Raw Trout', 'flag': 'Gate Lever Handle', 'frame': 'Moon Shard', 'gems': 'Mottled Sapphire', 'gloves': 'VagabondGloves', 'greatsword': 'Claymore',
      'hammer': "Builder's Workbench", 'heart': 'Large Vial of Stamina', 'helmet': 'EversolKnightHelmet', 'herbs': 'Dracaena Herb', 'hide': 'Supple Hide', 'horn': 'Stag Antlers', 'hourglass': 'Noble Candle Holder', 'house': 'Chimney', 'ingots': 'Copper Ingot', 'journal': 'Carved Lectern Stand', 'key': 'Crooked Key', 'lantern': 'Iron Brazier', 'letter': 'Research Paper',
      'logs': 'Lumber Stack', 'map': 'Old Cottage Key', 'meat': 'Chewy Steak', 'moon': 'Refined Candle Holder', 'mushrooms': 'Mushroom', 'ore': 'Copper Ore', 'planks': 'Pine Planks', 'pot': 'Mushroom Soup', 'potion': 'Large Experience Potion', 'purse': 'MoneySilver', 'quill': 'Tiny Feather', 'ring': 'FierceRing', 'rune': 'Heal', 'scales': 'Heavy', 'scroll': 'Novice Scribe Table',
      'shield': 'WorldLocations', 'sign': 'Gloamseed', 'skull': 'Malformed Skull', 'staff': 'Stag of Embers', 'stairs': 'Large Experience Potion', 'sun': 'BoonCurrency', 'swords': 'Shellguard Gauntlets', 'target': 'Bolt', 'thorns': 'Torn Husk', 'tree': 'Bud of the Everlasting Tree'}
TH.update({'echo': 'BoonCurrency', 'scales': "Governor's Sword", 'gems': 'Chipped Sapphire', 'sun': 'Sublime Ember', 'target': 'Arrow', 'swords': 'Hunter\'s Axe', 'quill': 'Mottled Feather'})
bad = [k for k, v in TH.items() if key(v) not in FILES]; print('no picture for', bad)
for k, v in TH.items():
    if k not in bad: tile(v, k)

# scenes: one crop shape, one light. The painted ones that still wait for a screenshot get the same light, so nothing sticks out.
def light(im):
    im = ImageEnhance.Color(im).enhance(.92); sh = Image.new('RGB', im.size, (10, 28, 50)); im = Image.blend(im, sh, .10)
    v = Image.new('L', im.size); d = ImageDraw.Draw(v); d.rectangle((0, 0, *im.size), fill=70); d.ellipse((-im.width * .1, -im.height * .25, im.width * 1.1, im.height * 1.2), fill=0); v = v.filter(ImageFilter.GaussianBlur(im.width // 9)); im.paste(sh, (0, 0), v); return im
for f in sorted(os.listdir(SCENES)):
    n = os.path.splitext(f)[0]; im = light(ImageOps.fit(Image.open(f'{SCENES}/{f}').convert('RGB'), (1280, 720 if n.startswith('boss') else 640), Image.LANCZOS)); im.save(f'{ART}/{n}.jpg', quality=82, optimize=True, progressive=True)
    if n in ('view-camp', 'view-deep', 'view-quarry', 'view-smithy', 'view-temple', 'view-valley', 'view-market'): continue   # full screen only, no section uses a small one
    c = json.load(open(SCENES + '.json')).get(n, .5) if os.path.exists(SCENES + '.json') else .5
    ImageOps.fit(im, (176, 176), Image.LANCZOS, centering=(c, .5)).save(f'{ART}/th/{n}.webp', quality=80, method=6); print('scene', n)
