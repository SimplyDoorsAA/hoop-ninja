from robe import *
K=1.25; HEIGHT=2*K; SMOOTH=8; CUBE=.03
q=lambda x,y,z:[x*K,y*K,z*K]
PIV=dict(body=[0,0,0],jaw=[0,0,0],noz=q(0,.43,.58),sack=q(0,.95,-.15),legL=q(.54,.45,-.10),legR=q(-.54,.45,-.10))
STICKS=dict(body=[(q(0,.6,-.4),q(0,1.3,-.1),.5*K)])
for e,s in(('L',1),('R',-1)): STICKS['leg'+e]=[(q(s*.54,.36,-.12),q(s*.55,.06,-.06),.17*K)]
EYES=[q(s*.22,1.31,.52) for s in(1,-1)]; EYER=.17*K; MID=[0,1.1,0]; WIDE=2
def after(c):
    x,y,z=(c.P/K).T; F=c.F
    leg=F[:,c.ix['legL']]+F[:,c.ix['legR']]; up=leg*sm(.42,.56,y); [F.__setitem__((slice(None),c.ix[k]),F[:,c.ix[k]]*(1-sm(.42,.56,y))) for k in('legL','legR')]; F[:,c.ix['body']]=np.maximum(0,1-F[:,c.ix['legL']]-F[:,c.ix['legR']])
    horn=(y>1.42)&(np.abs(x)>.30)&(z>-.18)&(z<.32)
    s=sm(.16,-.38,z)*(1-horn)*sm(.25,.6,y); give(c,s*F[:,c.ix['body']],'sack')
    j=sm(.27,.42,z)*sm(.40,.27,np.abs(x))*sm(.98,.90,y)*sm(.56,.72,y); give(c,j,'jaw')
    g=((z>.50)&(y<.63)&(y>.24)&(np.abs(x)<.17)).astype(int); g=split(c,g); F=c.F; F[g==1]=0; F[g==1,c.ix['noz']]=1
    print({k:int((F[:,i]>.5).sum()) for k,i in c.ix.items()})
