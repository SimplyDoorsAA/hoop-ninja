import numpy as np
from PIL import Image
S=1024; R=np.random.default_rng(5); OUT='game/assets/tex-grim/'
load=lambda n,s=S:np.asarray(Image.open(f'surf/{n}.png').convert('RGB').resize((s,s),Image.LANCZOS),float)/255
lum=lambda c:c@np.array([.3,.59,.11])
fx=np.fft.fftfreq(S)*S; K=np.hypot(*np.meshgrid(fx,fx))
def blur(h,r):  # gaussian, wraps
    return np.fft.ifft2(np.fft.fft2(h)*np.exp(-2*(np.pi*r*K/S)**2)).real
def noise(lo,hi,p=1.0,seed=0):  # tileable fbm between two frequencies
    r=np.random.default_rng(seed); f=np.fft.fft2(r.normal(size=(S,S))); k=np.maximum(K,1); m=((K>=lo)&(K<=hi))/k**p; h=np.fft.ifft2(f*m).real; h-=h.mean(); return h/h.std()
def unit(h,s=.16): h=h-h.mean(); return np.clip(.5+h/h.std()*s,0,1)
def save(name,c,h,k,mean=None):
    lin=c**2.2
    if mean is not None:
        for _ in range(3): lin=np.clip(lin*(np.array(mean)/lin.reshape(-1,3).mean(0)),0,1)
    gx=(np.roll(h,1,1)-np.roll(h,-1,1))*k; gy=(np.roll(h,-1,0)-np.roll(h,1,0))*k   # lean to the right, lean to the top of the picture
    n=np.stack([.5+gx/2,.5+gy/2,h],-1)
    Image.fromarray((np.clip(lin,0,1)**(1/2.2)*255).astype('uint8')).save(OUT+name+'.webp',quality=90); Image.fromarray((np.clip(n,0,1)*255).astype('uint8')).save(OUT+name+'-n.webp',quality=93); print(name,n[...,0].std().round(3),h.mean().round(2))
desat=lambda c,k:lum(c)[...,None]*(1-k)+c*k
def flat(c,r=90):  # no big light or dark places, so the repeat is not seen
    l=lum(c); return c*(l.mean()/blur(l,r))[...,None]
# plain ground
p=flat(load('path')); h=unit(lum(p)-blur(lum(p),30)+ .03*noise(6,60,1,3)); save('earth',desat(p,.8),h*.8,3.2,[.075,.058,.042])
m=flat(load('mud')); m2=desat(m,.45); save('moss',m2,unit(lum(m)-blur(lum(m),40),.2),2.6,[.050,.046,.030])
r=flat(load('rock')); rl=lum(r); hr=unit(rl-blur(rl,24)*.8,.17); save('rock',desat(r,.55),hr,2.8,[.118,.112,.100])
b=flat(load('bark')); save('bark',desat(b,.6),unit(lum(b)-blur(lum(b),40),.2),3,[.034,.027,.020])
w=load('wood'); w=np.rot90(w) if False else w; save('wood',desat(flat(w,60),.6),unit(lum(w)-blur(lum(w),40),.13)+.12,2.4,[.060,.046,.034])
# flagstones: each its own cut, lean, tone and piece of rock
def stones(cells,warp,gap,seed):
    r_=np.random.default_rng(seed); Y,X=np.mgrid[0:S,0:S].astype(float); X=(X+warp*noise(2,9,1.2,seed+1)+warp*.28*noise(12,60,1,seed+2))/S; Y=(Y+warp*noise(2,9,1.2,seed+3)+warp*.28*noise(12,60,1,seed+4))/S
    d1=np.full((S,S),9.);d2=d1.copy();who=np.zeros((S,S),int); P=cells
    D=[]
    for i,(px,py,ax,ay) in enumerate(P):
        dx=(X-px+.5)%1-.5; dy=(Y-py+.5)%1-.5; D.append((i,dx,dy))
        d=np.hypot(dx*ax,dy*ay); n=d<d1; d2=np.where(n,d1,np.minimum(d2,d)); who=np.where(n,i,who); d1=np.where(n,d,d1)
    return d1,d2,who,D,r_
def paved(name,P,warp,seed,wide,mean,tilt=.10):
    d1,d2,who,D,r_=stones(P,warp,0,seed); e=(d2-d1)/wide; chip=.16*noise(10,70,1.1,seed+9); e=e+chip*.5
    top=np.clip((e-.14)/.30,0,1); top=top*top*(3-2*top); N=len(P)
    rk=load('rock'); rk=flat(rk); c=np.zeros((S,S,3)); hh=np.zeros((S,S)); tone=r_.uniform(.68,1.22,N); warm=r_.uniform(-.05,.07,N); lift=r_.uniform(.62,.86,N); tx=r_.uniform(-1,1,N)*tilt; ty=r_.uniform(-1,1,N)*tilt
    for i,dx,dy in D:
        q=who==i; ox,oy=r_.integers(0,S,2); t=int(r_.integers(0,4)); a=np.rot90(np.roll(rk,(ox,oy),(0,1)),t); al=lum(a); ah=al-blur(al,24)*.85; c[q]=(a*tone[i]*np.array([1+warm[i],1,1-warm[i]]))[q]; hh[q]=(lift[i]+(dx*tx[i]+dy*ty[i])*9+ah*.55)[q]
    g=flat(load('mud')); gl=lum(g); gh=.20+(gl-gl.mean())*.35+.03*noise(4,40,1,seed+20)
    top=np.clip(top+.0,0,1); h=gh*(1-top)+hh*top; col=desat(g,.5)*.62*(1-top[...,None])+desat(c,.5)*top[...,None]; dirt=np.clip(.5+.5*noise(3,40,1.1,seed+30)+(1-e)*.6,0,1)*top; col=col*(1-dirt[...,None]*np.array([.28,.34,.42]))
    col*=np.clip(.55+e*.9,.4,1)[...,None]; save(name,col,np.clip(h,0,1),3.4,mean)
n=9; q=R.permutation(n*n); P=[((i%n+.5+R.uniform(-.36,.36))/n,(i//n+.5+R.uniform(-.36,.36))/n,R.uniform(.85,1.2),R.uniform(.85,1.2)) for i in range(n*n)]; paved('cobble',P,5,40,.040,[.060,.056,.048])
def rows(name,nr,w0,w1,wide,mean,seed):  # courses of cut stone
    r_=np.random.default_rng(seed); P=[]; Y,X=np.mgrid[0:S,0:S].astype(float); X+=3*noise(8,60,1,seed); Y+=3*noise(8,60,1,seed+1); X%=S; Y%=S; who=np.zeros((S,S),int); e=np.zeros((S,S)); k=0; H=S/nr
    for j in range(nr):
        cuts=[0]
        while cuts[-1]<S-w0*.9: cuts.append(cuts[-1]+r_.uniform(w0,w1))
        cuts=np.array(cuts[:-1]+[S]) if len(cuts)>2 else np.array([0,S]); o=r_.uniform(0,S)
        x=(X-o)%S; row=(Y//H).astype(int)==j; i=np.searchsorted(cuts,x,'right')-1; i=np.clip(i,0,len(cuts)-2); dx=np.minimum(x-cuts[i],cuts[i+1]-x); dy=np.minimum(Y-j*H,(j+1)*H-Y); who=np.where(row,k+i,who); e=np.where(row,np.minimum(dx,dy)/wide,e); k+=len(cuts)-1
    e=e+.12*noise(8,60,1.1,seed+9); top=np.clip((e-.2)/.5,0,1); top=top*top*(3-2*top); rk=flat(load('rock')); al=lum(rk); ah=al-blur(al,24)*.85; off=r_.integers(0,S,(k,2)); tone=r_.uniform(.66,1.25,k); lift=r_.uniform(.58,.84,k); yy,xx=np.mgrid[0:S,0:S]; a=(yy+off[who,0])%S; b=(xx+off[who,1])%S
    c=rk[a,b]*tone[who][...,None]; h=(lift[who]+ah[a,b]*.55)*top+.22*(1-top); col=desat(c,.5)*(.28+.72*top[...,None]); save(name,col,np.clip(h,0,1),3.2,mean)
rows('masonry',6,120,260,16,[.074,.069,.060],60); rows('slate',9,90,150,9,[.050,.052,.055],70)
# in place of the brush: soft clouds for shade and smoke, a fine grain for the normals
b1=unit(noise(3,200,1.5,80),.11); g=unit(noise(40,400,.6,81),.13); gx=(np.roll(g,1,1)-np.roll(g,-1,1)); gy=(np.roll(g,-1,0)-np.roll(g,1,0))
Image.fromarray((b1*255).astype('uint8')).convert('RGB').save(OUT+'brush.webp',quality=92); Image.fromarray((np.clip(np.stack([.5+gx*.5,.5+gy*.5,g],-1),0,1)*255).astype('uint8')).save(OUT+'brush-n.webp',quality=92)
import shutil
for f in ('cloth','cloth-n'): shutil.copy(f'game/assets/tex/{f}.webp',OUT+f+'.webp')
W=Image.new('RGB',(2048,1024))
for i,k in enumerate(['cobble','cobble-n','masonry','slate','earth','moss','rock','brush']): W.paste(Image.open(OUT+k+'.webp').convert('RGB').resize((512,512)),(i%4*512,i//4*512))
W.save('surf/made.jpg')
