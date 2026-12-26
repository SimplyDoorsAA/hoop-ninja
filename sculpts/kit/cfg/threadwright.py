from robe import *
K=1.45; HEIGHT=2*K; ZS=.11; AHEAD=ZS*K; SMOOTH=6; CUBE=.02
u=lambda v:[v[0]*K,v[1]*K,(v[2]+ZS)*K]
A=dict(armU=[.235,1.47,-.16],foreU=[.385,1.225,-.215],clawU=[.43,1.265,.03],armL=[.185,1.225,-.11],foreL=[.25,1.11,-.10],clawL=[.315,1.04,.06])
B={k+e:[v[0]*s,v[1],v[2]] for k,v in A.items() for e,s in(('L',1),('R',-1))}
# in the game the arms are called UL, UR, LL, LR (upper or lower, then side)
N={'armU':'armU','armL':'armL'}
_p=dict(trunk=[0,1.0,-.11],head=[0,1.63,-.09],jaw=[0,1.70,-.05],**B)
PUSH=[[.05,.50,.06],[-.09,.78,.05],[.10,.98,.05],[-.03,1.28,.06]]
for i,q in enumerate(PUSH): _p[f'push{i}']=[q[0],q[1],-.11]
PIV={k:u(v) for k,v in _p.items()}
STICKS=dict(trunk=[(u([0,.1,-.11]),u([0,1.45,-.13]),.17*K)],head=[(u([0,1.72,-.06]),u([0,1.82,-.08]),.1*K)])
for e,s in(('L',1),('R',-1)):
    m=lambda a:u([a[0]*s,a[1],a[2]])
    STICKS['armU'+e]=[(m([.25,1.42,-.17]),m([.37,1.25,-.21]),.05*K)]; STICKS['foreU'+e]=[(m([.39,1.225,-.20]),m([.43,1.26,.02]),.035*K)]; STICKS['clawU'+e]=[(m([.435,1.27,.04]),m([.44,1.26,.17]),.025*K),(m([.44,1.26,.17]),m([.405,1.14,.31]),.015*K)]
    STICKS['armL'+e]=[(m([.195,1.21,-.11]),m([.245,1.12,-.10]),.025*K)]; STICKS['foreL'+e]=[(m([.255,1.105,-.09]),m([.31,1.045,.05]),.025*K)]; STICKS['clawL'+e]=[(m([.315,1.03,.065]),m([.32,.905,.13]),.02*K),(m([.32,.905,.13]),m([.26,.71,.145]),.015*K)]
EYES=[u([s*.047,1.755,.055]) for s in(1,-1)]; EYER=.05; MID=[0,1.4,0]; WIDE=2
def after(c):
    x,y,z=(c.P/K).T; z=z-ZS; F=c.F; ax=np.abs(x)
    give(c,sm(1.60,1.70,y-.35*(z+.05).clip(-.1,.05))*(ax<.2),'head')
    give(c,((ax<.10)&(z>-.06)&(y>1.58)&(y<1.68))*sm(1.655,1.640,y)*sm(-.06,.0,z)*sm(1.585,1.60,y+.0),'jaw')
    body=(F[:,c.ix['trunk']]>.98)
    for i,q in enumerate(PUSH): give(c,np.exp(-((x-q[0])**2+(y-q[1])**2)/.095**2)*sm(-.16,-.06,z)*F[:,c.ix['trunk']],f'push{i}')
    print({k:int((F[:,i]>.5).sum()) for k,i in c.ix.items()})
