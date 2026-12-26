# places below were read off a drawing 1.6 m tall; K brings them to the size her joints had (the game doubles her)
HEIGHT=1.9; K=HEIGHT/1.6
def side(d): return {**d,**{k[:-1]+'R':[-v[0],v[1],v[2]] for k,v in d.items() if k.endswith('L')}}
_p=side(dict(pelvis=[0,.50,-.05],trunk=[0,.50,-.05],gut=[0,.72,.10],neck=[0,1.20,.0],head=[0,1.26,.10],jaw=[0,1.27,.17],clavL=[.17,1.18,-.08],armL=[.37,1.17,-.06],foreL=[.55,.84,-.10],handL=[.59,.55,.0],legL=[.23,.46,-.02],shinL=[.27,.30,.05],footL=[.28,.10,-.05]))
_t=side(dict(handL=[.55,.36,.05],footL=[.32,.03,.16]))
_s=lambda a,b,r:[(_p[a] if isinstance(a,str) else a,_p[b] if isinstance(b,str) else b,r)]
_k=dict(pelvis=[([-.15,.48,-.05],[.15,.48,-.05],.22)],trunk=[([0,.62,0],[0,1.12,-.10],.34)],gut=[([0,.70,.2],[0,.70,.22],.02)],neck=_s([0,1.20,-.05],[0,1.24,.04],.13),head=[([0,1.32,.14],[0,1.38,.22],.14)])
for e,s in(('L',1),('R',-1)): _k.update({'clav'+e:_s('clav'+e,'arm'+e,.12),'arm'+e:_s('arm'+e,'fore'+e,.12),'fore'+e:_s('fore'+e,'hand'+e,.09),'hand'+e:_s('hand'+e,_t['hand'+e],.07),'leg'+e:_s('leg'+e,'shin'+e,.13),'shin'+e:_s('shin'+e,'foot'+e,.11),'foot'+e:_s('foot'+e,_t['foot'+e],.07)})
_strips=[[[0,.50,.17],[0,.33,.19],[0,.13,.19]],[[0,.60,-.29],[0,.42,-.31],[0,.22,-.31]]]
for i,s in enumerate(_strips): _p[f'rag{i}a']=s[0]; _p[f'rag{i}b']=s[1]
u=lambda v:[x*K for x in v]; PIV={k:u(v) for k,v in _p.items()}; STICKS={k:[(u(a),u(b),r*K) for a,b,r in l] for k,l in _k.items()}
EYES=[u([s*.05,1.335,.33]) for s in(1,-1)]; EYER=.11*K; MID=[0,.95,0]; WIDE=1.35; CUBE=.02
EXTRA=dict(rag=dict(on='pelvis',apart=True,strips=[[u(p) for p in s] for s in _strips],round=[['legL','shinL',.14*K],['legR','shinR',.14*K]]))
def after(c):
    x,y,z=(c.P/K).T; ix,F=c.ix,c.F
    # the face belongs to the skull and the jaw only; the jaw lies under the line from the hinge to the middle of the open mouth
    dy,dz=y-1.27,z-.17; ang=np.degrees(np.arctan2(dy,np.maximum(dz,1e-4))); j=sm(-14,-22,ang)*sm(-.01,.06,dz)*(y>1.03)*sm(.19,.15,np.abs(x))
    face=(sm(1.17,1.27,y)*sm(.0,.10,z+.35*np.maximum(y-1.35,0)+.0)); horn=(y>1.40)&(np.abs(x)>.09); face=np.where(horn|((y>1.45)&(z>-.03)),1.,face); face*=np.where((np.abs(x)>.30)&~horn,0,1); face=np.maximum(face,j)
    F[:]*=(1-face)[:,None]; F[:,ix['head']]+=face*(1-j); F[:,ix['jaw']]+=face*j
    F[:,ix['trunk']]+=F[:,ix['gut']]; F[:,ix['gut']]=0   # the belly breathes: it swells a little about its own middle
    g=np.exp(-((x/.24)**2+((y-.70)/.22)**2)*1.1)*sm(.05,.25,z); F[:,ix['gut']]=F[:,ix['trunk']]*g; F[:,ix['trunk']]*=1-g
    belly=sm(.40,.50,y)*sm(.28,.33,z)*(np.abs(x)<.4); w=F[:,[ix['legL'],ix['legR'],ix['shinL'],ix['shinR']]].sum(1)*belly
    for k in('legL','legR','shinL','shinR'): F[:,ix[k]]*=1-belly
    F[:,ix['trunk']]+=w
    # her rags hang from the hips, in front and behind
    for i,(m,top) in enumerate([((np.abs(x)<.155)&(z>.095)&(z<.285)&(y<.50)&(y>.08),.50),((z<-.165)&(y<.62)&(y>.17)&(np.abs(x)<.38),.60)]):
        d=top-y[m]; a=sm(0,.07,d)[:,None]; lo=sm(.10,.26,d); new=np.zeros_like(F[m]); new[:,ix[f'rag{i}a']]=1-lo; new[:,ix[f'rag{i}b']]=lo; F[m]=F[m]*(1-a)+new*a; print('flap',i,m.sum())
    m=(np.abs(x)>.31)&(np.abs(x)<.43)&(y>.33)&(y<.62)&(z<-.02)&(z>-.2); q=F[m][:,[ix['legL'],ix['legR']]].sum(1); print('hip rags',m.sum(),q.mean() if m.sum() else 0)
    print({k:int((F[:,i]>.5).sum()) for k,i in ix.items()})
