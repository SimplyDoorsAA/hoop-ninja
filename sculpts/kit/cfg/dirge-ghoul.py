# places below were read off a drawing 2.12 m tall; K brings them to the size in the game
HEIGHT=1.92; K=HEIGHT/2.12
def side(d): return {**d,**{k[:-1]+'R':[-v[0],v[1],v[2]] for k,v in d.items() if k.endswith('L')}}
_p=side(dict(pelvis=[0,.80,-.03],trunk=[0,.80,-.03],neck=[0,1.60,-.05],head=[0,1.74,.04],jaw=[0,1.79,.14],clavL=[.16,1.50,-.10],armL=[.42,1.42,-.10],foreL=[.60,1.07,-.15],handL=[.67,.80,.0],legL=[.22,.70,-.08],shinL=[.24,.46,-.02],footL=[.25,.13,-.13],bellA=[0,1.365,.30],bellBL=[.11,1.395,.25]))
_p['bellB']=_p.pop('bellBL'); _p['bellC']=_p.pop('bellBR')
_t=side(dict(handL=[.66,.52,.08],footL=[.32,.03,.18]))
_s=lambda a,b,r:[(_p[a] if isinstance(a,str) else a,_p[b] if isinstance(b,str) else b,r)]
_k=dict(pelvis=[([-.15,.72,-.03],[.15,.72,-.03],.20)],trunk=[([0,.95,-.02],[0,1.42,-.08],.24)],neck=_s([0,1.60,-.06],'head',.09),head=[([0,1.80,.10],[0,1.95,.14],.13)])
for e in 'LR': _k.update({'clav'+e:_s('clav'+e,'arm'+e,.08),'arm'+e:_s('arm'+e,'fore'+e,.08),'fore'+e:_s('fore'+e,'hand'+e,.07),'hand'+e:_s('hand'+e,_t['hand'+e],.06),'leg'+e:_s('leg'+e,'shin'+e,.11),'shin'+e:_s('shin'+e,'foot'+e,.09),'foot'+e:_s('foot'+e,_t['foot'+e],.06)})
_strips=[[[0,.665,.185],[0,.51,.19],[0,.29,.175]],[[0,.70,-.33],[0,.53,-.32],[0,.35,-.32]]]
for i,s in enumerate(_strips): _p[f'rag{i}a']=s[0]; _p[f'rag{i}b']=s[1]
u=lambda v:[x*K for x in v]; PIV={k:u(v) for k,v in _p.items()}; STICKS={k:[(u(a),u(b),r*K) for a,b,r in l] for k,l in _k.items()}
EYES=[u([s*.077,1.825,.315]) for s in(1,-1)]; EYER=.03; MID=[0,.9,0]; WIDE=1.35
EXTRA=dict(rag=dict(on='pelvis',apart=True,strips=[[u(p) for p in s] for s in _strips],round=[['legL','shinL',.13*K],['legR','shinR',.13*K]]),wicks=[])
def after(c):
    x,y,z=(c.P/K).T; ix,F=c.ix,c.F; hold=lambda m,k:(F.__setitem__(m,0),F.__setitem__((m,ix[k]),1))
    # jaw: under the line from the hinge below the ear to the middle of the open mouth
    dy,dz=y-1.79,z-.14; ang=np.degrees(np.arctan2(dy,np.maximum(dz,1e-4))); w=np.interp(dz,[.02,.10],[20,3]); j=sm(-31+w,-31-w,ang)*sm(.0,.05,dz)*(y>1.50); h=F[:,ix['head']]+F[:,ix['neck']]; h=np.where((np.abs(x)<.17)&(dz>.05),np.maximum(h,0),h)
    F[:,ix['jaw']]=h*j; F[:,ix['head']]*=1-j; F[:,ix['neck']]*=1-j
    face=(y>1.60)&(z>.18)&(np.abs(x)<.2); rest=F[face].sum(1)-F[face][:,ix['head']]-F[face][:,ix['jaw']]; F[face,ix['head']]+=rest*(1-j[face]); F[face,ix['jaw']]+=rest*j[face]
    for k in c.names:
        if k not in('head','jaw'): F[face,ix[k]]=0
    hold((np.abs(x)<.085)&(y>1.19)&(y<1.362)&(z>.285),'bellA')
    for k,s in(('bellB',1),('bellC',-1)): hold((x*s>.068)&(x*s<.158)&(y>1.262)&(y<1.392)&(z>.222)&(z<.32),k)
    for i,(m,top) in enumerate([((np.abs(x)<.175)&(z>.13)&(y<.655),.655),((np.abs(x)<.21)&(z<-.235)&(y<.70)&(y>.25),.69)]):
        d=top-y[m]; a=sm(0,.07,d)[:,None]; lo=sm(.10,.24,d); new=np.zeros_like(F[m]); new[:,ix[f'rag{i}a']]=1-lo; new[:,ix[f'rag{i}b']]=lo; old=F[m]; F[m]=old*(1-a)+new*a; print('flap',i,m.sum())
    q=(y>2.0); g=c.P[q]; W=[]
    for sx in(1,-1):
        for lo,hi in((-.1,.15),(.15,.4)):
            k=q&(x*sx>.04)&(z>lo)&(z<hi)&(np.abs(x)<.13); t=c.P[k]; t=t[t[:,1]>t[:,1].max()-.02]; W.append([round(float(v),4) for v in t.mean(0)])
    EXTRA['wicks']=W; print('wicks',W)
    print({k:int((F[:,i]>.5).sum()) for k,i in ix.items()})
