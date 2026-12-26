HEIGHT=1.2; BIG=1.23
def side(d): return {**d,**{k[:-1]+'R':[-v[0],v[1],v[2]] for k,v in d.items() if k.endswith('L')}}
PIV=side(dict(body=[0,0,0],head=[0,.66,.42],jaw=[0,.625,.50],tail=[0,.62,-.62],foreL=[.27,.60,.13],foreLowL=[.31,.36,.06],hindL=[.2,.58,-.42],hindLowL=[.25,.36,-.40]))
STICKS=dict(body=[([0,.65,-.42],[0,.65,.28],.24)],head=[([0,.68,.50],[0,.70,.70],.12)],tail=[([0,.56,-.68],[0,.30,-.83],.05)])
for e,s in(('L',1),('R',-1)): STICKS.update({'fore'+e:[([s*.28,.58,.13],PIV['foreLow'+e],.10)],'foreLow'+e:[(PIV['foreLow'+e],[s*.32,.06,.22],.08)],'hind'+e:[([s*.21,.54,-.43],PIV['hindLow'+e],.10)],'hindLow'+e:[(PIV['hindLow'+e],[s*.27,.2,-.54],.07),([s*.27,.2,-.54],[s*.27,.04,-.46],.07)]})
EYES=[[s*.103,.672,.70] for s in(1,-1)]; EYER=.034; MID=[0,.7,0]; WIDE=1.5
def after(c):
    x,y,z=c.P.T; ix,F=c.ix,c.F
    k=(np.abs(x)<.11)&(z>-.31)&(z<-.08)&(y<.335); c.P[k,1]=.325+(y[k]-.335)*.12   # a smooth belly
    up=sm(.64,.75,y)*sm(.50,.44,z); F*=(1-up)[:,None]; F[:,ix['body']]+=up
    h=np.where(y>.77,sm(.465,.50,z),sm(.35,.49,z)); F*=(1-h)[:,None]; F[:,ix['head']]+=h; low=(z<.36); F[low,ix['body']]+=F[low,ix['head']]; F[low,ix['head']]=0
    dy,dz=y-.625,z-.50; R=np.hypot(dy,dz); ang=np.degrees(np.arctan2(dy,dz)); line=np.interp(R,[.05,.15,.24,.33],[-10,-24,-30,-31.5]); j=sm(2.5,-2.5,ang-line)*sm(.425,.475,z)*h; j=np.where(R<.04,j*R/.04,j); F*=(1-j)[:,None]; F[:,ix['jaw']]+=j
    print({k:int((F[:,i]>.5).sum()) for k,i in ix.items()},'belly',k if False else '')
