from robe import *
K=1.27; HEIGHT=2*K; SMOOTH=5; CUBE=.02
u=lambda v:[a*K for a in v]
# the joints stand exactly where the older body has them (pilgrim.js), in the same order, because he, his look-alikes and his pieces share one set
PIV=dict(hips=[0,1.17,-.02],chest=[0,1.44,-.03],head=[0,2.05,-.01],jaw=[0,2.20,.14],armL=[.26,1.94,-.03],foreL=[.33,1.55,-.02],handL=[.09,1.73,.30],armR=[-.26,1.94,-.03],foreR=[-.33,1.55,-.02],handR=[-.09,1.73,.30],slab=[0,2.01,-.23])
H=[(0,.21),(.20,.14),(.28,-.02),(.20,-.18),(0,-.25),(-.20,-.18),(-.28,-.02),(-.20,.14)]
for i,(x,z) in enumerate(H): PIV[f'hem{i}']=[x,1.12,z]
STICKS=dict(hips=[(u([0,.5,0]),u([0,1.0,0]),.15*K)],chest=[(u([0,1.12,0]),u([0,1.6,0]),.13*K)],head=[(u([0,1.72,.05]),u([0,1.9,.1]),.1*K)],slab=[(u([0,1.15,-.2]),u([0,1.65,-.2]),.1*K)])
for e,s in(('L',1),('R',-1)):
    m=lambda a:u([a[0]*s,a[1],a[2]])
    STICKS['arm'+e]=[(m([.235,1.5,-.01]),m([.305,1.24,.0]),.07*K)]; STICKS['fore'+e]=[(m([.30,1.18,.03]),m([.09,1.35,.24]),.05*K),(m([.17,1.0,.24]),m([.16,1.28,.24]),.04*K),(m([.25,1.08,.10]),m([.2,1.1,.2]),.05*K)]; STICKS['hand'+e]=[(m([.035,1.42,.28]),m([.02,1.60,.36]),.03*K)]
MID=[0,1.35,0]; WIDE=1.9; EYES=[u([s*.042,1.822,.215]) for s in(1,-1)]
LOW=.98
def after(c):
    x,y,z=(c.P/K).T; ax=np.abs(x)
    # sleeves and hands lie against each other and against his front in the sculpt: they are cut apart there, so that his arms can open
    F=c.F; ix=c.ix; arm=lambda F,e:F[:,ix['fore'+e]]+F[:,ix['hand'+e]]; front=(z>.10)&(y>.92)&(y<1.68)&(ax<.34)
    sleeve=(arm(F,'L')+arm(F,'R')>.5)|(front&(z>.215)&(y<1.66)&(ax<.24)&(y>1.0)&~((ax<.075)&(z<.235)&(y>1.6)))
    sleeve&=~((y>1.62)&(z<.27)); sleeve&=y>LOW; g=np.where(sleeve,np.where(x>0,1,2),0); g=split(c,g); x,y,z=(c.P/K).T; ax=np.abs(x); F=c.F; k=np.maximum(sm(.05,.12,z),sm(LOW+.04,LOW,y))
    body=[ix[n] for n in('hips','chest','head','slab','jaw')]+[ix[f'hem{q}'] for q in range(8)]
    for e,q,o in(('L',1,'R'),('R',2,'L')):
        m=g==q; take=body+[ix[n+o] for n in('arm','fore','hand')]; got=F[np.ix_(m,take)].sum(1)*k[m]; F[np.ix_(m,take)]*=(1-k[m])[:,None]; F[m,ix['fore'+e]]+=got
    m=g==0; take=[ix[n+e] for n in('fore','hand') for e in 'LR']; got=F[np.ix_(m,take)].sum(1)*k[m]; F[np.ix_(m,take)]*=(1-k[m])[:,None]; F[m,ix['chest']]+=got*sm(1.0,1.15,y[m]); F[m,ix['hips']]+=got*(1-sm(1.0,1.15,y[m]))
    hand=(z>.235)&(y>1.33)&(ax<.10)&(g>0); g=g-1
    for e,k in(('L',0),('R',1)):
        q=hand&(g==k); w=sm(1.36,1.42,y)[q]; F[q]=0; F[q,c.ix['hand'+e]]=w; F[q,c.ix['fore'+e]]=1-w
    give(c,sm(1.655,1.71,y+.25*z.clip(-.1,.1))*(ax<.185)*(z>-.12)*(g<0),'head')
    j=(g<0)&(ax<.075)&(z>.155)&(y>1.63)&(y<1.735); F[j]=0; F[j,c.ix['jaw']]=1
    s=sm(-.135,-.155,z)*(ax<.24)*(y>1.08); give(c,s,'slab')
    low=y<.90; b=sm(.90,.55,y); a=np.arctan2(x*K,z*K+.02)/(np.pi/4); a=a%8; i0=np.floor(a).astype(int)%8; f=a-np.floor(a); n=np.flatnonzero(low&(g<0)&(F[:,[c.ix[k] for k in c.ix if k[:4] in('fore','hand')]].sum(1)<.5))
    F[n]=0; F[n,c.ix['hips']]=1-b[n]
    for i,w in((i0,1-f),((i0+1)%8,f)): F[n,np.array([c.ix[f'hem{q}'] for q in range(8)])[i[n]]]+=(w*b)[n]
    c.P[j,1]+=.028*K
    print(list(c.ix)[:12]); print({k:int((F[:,i]>.5).sum()) for k,i in c.ix.items()})
