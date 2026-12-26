from robe import *
K=1.38; HEIGHT=2*K; FL=-.12; FLOOR=FL*K; SMOOTH=5; CUBE=.03   # places read off a drawing 2 m tall, the rim at 0.12
q=lambda x,y,z:[x*K,(y+FL)*K,z*K]
PIV=dict(body=[0,0,0],jaw=q(0,.74,.16))
STICKS=dict(body=[(q(0,.35,0),q(0,1.5,0),.42*K)])
for e,s in(('L',1),('R',-1)):
    PIV['arm'+e]=q(s*.49,1.14,-.02); PIV['fore'+e]=q(s*.70,.82,-.02)
    STICKS['arm'+e]=[(q(s*.53,1.10,-.02),q(s*.70,.82,-.02),.13*K)]; STICKS['fore'+e]=[(q(s*.72,.79,-.02),q(s*.95,.45,.05),.1*K),(q(s*.95,.45,.05),q(s*.88,.1,.07),.1*K)]
EYES=[q(s*.16,1.165,.36) for s in(1,-1)]; EYER=.15*K; MID=[0,1.2,0]; WIDE=2
def after(c):
    x,y,z=(c.P/K).T; y=y-FL; r=np.hypot(x,z); F=c.F
    # the bronze does not bend: only the skin right at the shoulder gives
    b=(r<np.interp(y,[.12,.5,1.3],[.80,.60,.44]))&~((np.abs(x)>.43)&(y<1.33)&(y>.85)&(np.abs(z)<.23)&(r>.44)); give(c,b,'body')
    g=((y>.655)&(y<.87)&(z>np.interp(y,[.65,.72,.87],[.38,.30,.34]))&(np.abs(x)<.27)).astype(int); g=split(c,g); F=c.F; F[g==1]=0; F[g==1,c.ix['jaw']]=1
    print({k:int((F[:,i]>.5).sum()) for k,i in c.ix.items()})
