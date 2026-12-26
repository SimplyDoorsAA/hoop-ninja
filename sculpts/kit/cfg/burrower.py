HEIGHT=1.12
def side(d): return {**d,**{k[:-1]+'R':[-v[0],v[1],v[2]] for k,v in d.items() if k.endswith('L')}}
PIV=side(dict(trunk=[0,.5,-.1],head=[0,.66,.48],jaw=[0,.53,.70],tail=[0,.42,-.82],armL=[.33,.62,.17],foreL=[.44,.35,.08],legL=[.3,.5,-.56],shinL=[.36,.28,-.42]))
PIV.update(starA=[0,.64,1.03],starB=[0,.64,1.03])
STICKS=dict(trunk=[([0,.62,-.5],[0,.64,.3],.3)],head=[([0,.68,.62],[0,.66,.9],.16)],tail=[([0,.36,-.9],[0,.15,-1.15],.06)])
for e,s in(('L',1),('R',-1)): STICKS.update({'arm'+e:[([s*.36,.58,.17],PIV['fore'+e],.10)],'fore'+e:[(PIV['fore'+e],[s*.42,.08,.34],.08),([s*.42,.08,.34],[s*.38,.06,.7],.06)],'leg'+e:[([s*.32,.48,-.56],PIV['shin'+e],.12)],'shin'+e:[(PIV['shin'+e],[s*.40,.1,-.64],.08),([s*.40,.1,-.64],[s*.42,.04,-.36],.06)]})
EYES=[[s*.155,.73,.845] for s in(1,-1)]; EYER=.025; MID=[0,.6,0]; WIDE=1.4
def after(c):
    x,y,z=c.P.T; ix,F=c.ix,c.F
    face=(y>.31)|((np.abs(x)<.16)&(y>.26)); h=sm(.42,.60,z)*face
    F[~face,ix['trunk']]+=F[~face,ix['head']]; F[~face,ix['head']]=0
    up=sm(.70,.84,y)*(z<.6); F*=(1-up)[:,None]; F[:,ix['trunk']]+=up
    F*=(1-h)[:,None]; F[:,ix['head']]+=h
    dy,dz=y-.53,z-.70; R=np.hypot(dy,dz); ang=np.degrees(np.arctan2(dy,dz)); j=sm(3,-16,ang+7)*sm(.70,.80,z)*h*sm(.0,.07,R); F*=(1-j)[:,None]; F[:,ix['jaw']]+=j
    s=sm(1.015,1.055,z)*(y>.48); a=sm(-.04,.04,x); F*=(1-s)[:,None]; F[:,ix['starA']]+=s*a; F[:,ix['starB']]+=s*(1-a)
    print({k:int((F[:,i]>.5).sum()) for k,i in ix.items()})
    for q in EYES:
        d=np.linalg.norm(c.P-np.array(q),axis=1); print('eye near',c.P[np.argsort(d)[:4]].round(3).tolist())
