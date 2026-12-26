from robe import *
K=1.325; HEIGHT=2*K; ZS=-.03; AHEAD=ZS*K; SMOOTH=8
_p=side(dict(skirt=[0,1.0,0],hem=[0,.9,0],trunk=[0,1.05,0],head=[0,1.56,.03],jaw=[0,1.62,.08],armL=[.23,1.41,-.01],fold=[0,1.30,0]))
u=lambda v:[v[0]*K,v[1]*K,v[2]*K]
PIV={k:u(v) for k,v in _p.items()}
STICKS=dict(skirt=[([0,.12*K,0],[0,.9*K,0],.2*K)],trunk=[([0,1.1*K,0],[0,1.4*K,0],.15*K)],head=[(u([0,1.6,.08]),u([0,1.78,.08]),.1*K)],fold=[(u([0,1.12,.24]),u([.1,1.1,.26]),.06*K)])
for e,s in(('L',1),('R',-1)): STICKS['arm'+e]=[(u([s*.23,1.38,-.01]),u([s*.31,1.10,0]),.08*K)]; STICKS['fold']+=[(u([s*.24,1.08,.12]),u([s*.05,1.05,.25]),.07*K),(u([s*.08,.86,.25]),u([s*.07,1.0,.25]),.05*K)]
EYES=[u([s*.046,1.685,.185]) for s in(1,-1)]; EYER=.05; MID=[0,1.35,0]; WIDE=1.8
def after(c):
    x,y,z=(c.P/K).T; r=np.hypot(x,y-1.7)
    ring=((z<.018)&(r>.133)&(y>1.525)&(np.abs(x)>.09))|((z<.018)&(y>1.845))|((z<-.030)&(y>1.56))|((z<-.075)&(y>1.505))
    keep=ring[c.I].sum(1)<2; print('ring triangles off',int((~keep).sum())); c.I=c.I[keep]
    v,inv=np.unique(c.I.ravel(),return_inverse=True); c.P,c.N,c.UV,c.F,c.vc=c.P[v],c.N[v],c.UV[v],c.F[v],c.vc[v]; c.I=inv.reshape(-1,3)
    x,y,z=(c.P/K).T; F=c.F; hem(c,y,.9); give(c,sm(1.545,1.60,y)*(np.abs(x)<.13)*sm(.0,.05,z+.6*(y-1.56)),'head')
    give(c,((np.abs(x)<.085)&(z>.10)&(y>1.52))*sm(1.592,1.574,y),'jaw')
    print({k:int((F[:,i]>.5).sum()) for k,i in c.ix.items()})
