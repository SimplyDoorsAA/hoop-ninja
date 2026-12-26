from robe import *
K=1.45; HEIGHT=2*K; F0=-.207; FLOOR=F0*K; ZS=.04; AHEAD=ZS*K; SMOOTH=8
u=lambda v:[v[0]*K,(v[1]+F0)*K,(v[2]+ZS)*K]
S=[[0,.207,-.02],[0,.42,-.02],[0,.63,-.05],[0,.84,-.13],[0,1.06,-.19],[0,1.28,-.2],[0,1.46,-.17]]
_p={f'b{i}':p for i,p in enumerate(S)}; _p.update(jaw=[0,1.37,.13],gillL=[.19,1.43,.03],gillR=[-.19,1.43,.03],hook0=[.29,.47,.0],hook1=[.27,.76,-.15])
PIV={k:u(v) for k,v in _p.items()}
E_=S+[[0,1.55,.3]]
STICKS={f'b{i}':[(u(E_[i] if i else [0,.0,-.02]),u(E_[i+1]),.22*K)] for i in range(7)}
EYES=[u([s*.165,1.548,.455]) for s in(1,-1)]; EYER=.075*K; MID=[0,1.2,.1]; WIDE=2.6
def after(c):
    x,y,z=(c.P/K).T; y=y-F0; z=z-ZS; F=c.F; ax=np.abs(x)
    # along the neck by the distance on its middle line, the head from the gills forward as one piece
    P=np.stack([y,z],1); L=np.array([[a[1],a[2]] for a in S]+[[1.62,.0]]); D=[np.linalg.norm(b-a) for a,b in zip(L,L[1:])]; at=np.concatenate([[0],np.cumsum(D)]); best=np.full(len(y),9e9); s=np.zeros(len(y))
    for i,(a,b) in enumerate(zip(L,L[1:])):
        t=((P-a)@(b-a))/((b-a)@(b-a)); t=np.clip(t,-3 if i==0 else 0,1); d=np.linalg.norm(P-a-t[:,None]*(b-a),axis=1); m=d<best-1e-9; best[m]=d[m]; s[m]=(at[i]+t*D[i])[m]
    # joint i carries the stretch from at[i] to at[i+1]; next to a joint two of them share
    F[:]=0; w=.09
    for i in range(7): F[:,c.ix[f'b{i}']]=(sm(at[i]-w,at[i]+w,s) if i else 1)*(1-sm(at[i+1]-w,at[i+1]+w,s) if i<6 else 1)
    give(c,sm(-.06,.06,z+.35*(y-1.35).clip(-1,.12))*sm(1.08,1.13,y+.3*z.clip(0,.3)),'b6')
    line=1.40-.10/.55*(z-.15); give(c,sm(.012,-.012,y-line)*sm(.02,.19,z)*sm(1.02,1.07,y)*(z>.02),'jaw')
    r=c.vc[:,0]-1.25*c.vc[:,1]; q=255. if c.vc.max()>2 else 1.
    for e,sg in(('L',1),('R',-1)): give(c,sm(.205,.26,x*sg)*sm(-.13,-.10,z)*sm(.13,.10,z)*sm(1.22,1.26,y)*sm(1.62,1.58,y),'gill'+e)
    g=np.zeros(len(y),int); g[(x>.285+.02*(y<.5))&(y>.28)&(y<.53)&(z>-.16)&(z<.10)]=1; g[(x>.285)&(y>.62)&(y<.80)&(z>-.30)&(z<-.04)]=2
    k=sm(.12,0,y); c.P[:,1]-=.12*K*k; c.P[:,0]*=1-.22*k; c.P[:,2]=(c.P[:,2]+.02*K)*(1-.22*k)-.02*K
    g=split(c,g); F=c.F
    for i in(1,2): F[g==i]=0; F[g==i,c.ix[f'hook{i-1}']]=1
    print({k:int((F[:,i]>.5).sum()) for k,i in c.ix.items()})
