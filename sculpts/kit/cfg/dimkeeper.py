from robe import *
K=1.3; HEIGHT=2*K; ZS=-.05; AHEAD=ZS*K; SMOOTH=8
_p=dict(skirt=[0,1.0,0],hem=[0,.9,0],trunk=[0,1.05,0],head=[0,1.55,.0],jaw=[0,1.61,.10],armL=[.23,1.38,-.01],foreL=[.36,1.08,-.01],handL=[.43,.90,.05])
PIV,STICKS=frame(K,_p,[.43,.70,.08]); EYES=[[s*.046*K,1.668*K,.2*K] for s in(1,-1)]; EYER=.05; MID=[0,1.25,0]; WIDE=1.65
def after(c):
    x,y,z=(c.P/K).T; F=c.F; hem(c,y,.9); give(c,sm(1.50,1.60,y)*(np.abs(x)<.2),'head')
    give(c,((np.abs(x)<.075)&(z>.13)&(y>1.49))*sm(1.590,1.572,y),'jaw')
    print({k:int((F[:,i]>.5).sum()) for k,i in c.ix.items()})
