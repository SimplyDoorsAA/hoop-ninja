"""Wicked Guide: cuts the wide pictures out of the game's own map, pictures and figures. A screenshot in SHOTS with the same name wins.
   python3 tools/guide-art/real_scenes.py ITEMS FIGURES SHOTS OUT, then run real.py with OUT as SCENES."""
from PIL import Image,ImageDraw,ImageFilter,ImageEnhance
import json,os,sys
Image.MAX_IMAGE_PIXELS=None
RAW,FIG,SHOTS,D=sys.argv[1:5];D+='/';os.makedirs(D,exist_ok=True)
w=Image.open(RAW+'/Overworld_Map.jpg').convert('RGB');K=16.384
def bright(im,g=1.5):
  im=im.point(lambda v:int(255*(v/255)**(1/g)));return im
def m(n,x,y,s=100,boss=0):
  h=s*(9/16 if boss else .5);im=w.crop(tuple(int(v*K) for v in(x-s/2,y-h/2,x+s/2,y+h/2)));bright(im.resize((1280,720 if boss else 640),Image.LANCZOS),1.35).save(D+n+'.png')
for n,x,y,s in[('place-shallows',225,692,120),('place-keep',240,612,120),('place-glades',366,560,120),('place-iona',360,596,60),('place-crucible',478,384,70),('place-pass',765,395,140),('place-trench',330,628,70),('place-marin',505,215,140),('view-whisper',183,684,50),('view-quarry',835,372,110),('view-deep',535,560,90),('view-windmill',473,650,60),('view-temple',451,269,90)]:m(n,x,y,s)
A={'warrick':[434,599],'twins':[879,287],'brood':[828,212],'huntress':[590,772],'caretaker':[451,262],'egg':[523,228],'echo':[464,384],'darak':[318,548]}   # where each fight is, from atlas.js
for b,p in A.items():m('boss-'+b,p[0],p[1],{'brood':120,'huntress':90}.get(b,62),1)
r=RAW+'/'
def c(n,f,box):Image.open(f).convert('RGB').crop(box).save(D+n+'.png')
c('place-sacrament',r+'Sacrament_(quest)_-_Infobox_Thumbnail.jpg',(0,80,2560,1360))
c('place-meadows',r+'Lowland_meadows.png',(200,0,1920,860))
c('view-rookery',r+'NrftwThemeWhispersBg.jpg',(0,60,1240,680))
for f in os.listdir(SHOTS):Image.open(SHOTS+'/'+f).convert('RGB').save(D+f)   # clean cuts of the player's own screenshots: no name, no bars
g=bright(Image.open(r+'NrftwThemeSacramentBg.jpg').convert('RGB'),1.1);g.crop((0,100,1920,1060)).save(D+'view-valley.png')
bg=g.resize((1280,720)).crop((0,40,1280,680)).filter(ImageFilter.GaussianBlur(9));bg=Image.blend(bg,Image.new('RGB',bg.size,(8,22,40)),.62)
for n,l in{'class-born':['Cerim','Of_the_Primus','Preacher'],'class-guard':['Squire','Sacrament_Guardian','Captain'],'class-hunters':['Wretched_Archer','Ranger','Stalking_Jay'],'class-scuttlers':['Sailor','Mariner','Thieving_Drifter'],'class-severed':['Dark_Leather','Reaper','Mudstalker'],'class-unspoken':['Conjurer','Planeswalker','Apprentice']}.items():
  o=bg.convert('RGBA')
  for i,k in((0,380),(2,900),(1,640)):
    try:f=Image.open(f'{FIG}/{l[i]}_Set_Female.png').convert('RGBA')
    except Exception as e:print(e);continue
    z=1.2 if i==1 else 1.02;f=f.resize((int(f.width*z),int(f.height*z)),Image.LANCZOS);f=Image.merge('RGBA',(*ImageEnhance.Brightness(f.convert('RGB')).enhance(1.35).split(),f.split()[3]));o.alpha_composite(f,(k-int(f.width*.5),0),(0,max(0,int(690*z)-640)))
  o.convert('RGB').save(D+n+'.png')

# the island itself: the game's own map, black sea turned into the guide's night blue
if len(sys.argv)>5:
  art=sys.argv[5];small=w.resize((5120,5120),Image.LANCZOS)
  def sea(im):
    im=bright(im,1.3);n=Image.new('RGB',im.size,(9,26,44));from PIL import ImageChops;return ImageChops.screen(im,n)
  small=sea(small)
  for i in range(8):
    for j in range(8):small.crop((i*640,j*640,i*640+640,j*640+640)).save(f'{art}/map/{i}-{j}.webp',quality=64,method=6)
  small.resize((1280,1280),Image.LANCZOS).save(art+'/atlas.jpg',quality=80,optimize=True,progressive=True)
