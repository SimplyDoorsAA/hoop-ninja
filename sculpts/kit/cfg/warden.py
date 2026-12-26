from robe import *
K=1.25; HEIGHT=2*K; ZS=-.10; AHEAD=ZS*K; SMOOTH=8
_p=dict(skirt=[0,1.0,0],hem=[0,.86,0],trunk=[0,1.03,0],head=[0,1.48,0],cage=[0,1.48,0],skull=[0,1.55,-.01],jaw=[0,1.60,.0],armL=[.27,1.37,-.03],paulL=[.25,1.39,-.02],foreL=[.37,1.09,-.05],handL=[.43,.90,.0],stole=[0,.99,.13],chain=[.165,.96,.12],lockL=[.235,.92,.03])
PIV,STICKS=frame(K,_p,[.44,.72,.03]); EYES=[[s*.037*K,1.665*K,.095*K] for s in(1,-1)]; EYER=.045; MID=[0,1.25,0]; WIDE=1.6
def after(c):
    x,y,z=(c.P/K).T; r=np.hypot(x,z); F=c.F; hem(c,y,.86)
    # shoulder plates hang on the trunk and turn a little with the arm
    for e,s in(('L',1),('R',-1)): give(c,sm(.175,.225,x*s)*sm(1.19,1.25,y)*(y<1.62),'paul'+e)
    g=np.where((r<.118)&(y>1.505)&(y<1.765),2,np.where((y>1.465)&(r<np.where(y>1.62,.3,.19)),1,0)); g=split(c,g); x,y,z=(c.P/K).T; F=c.F; hold=lambda m,k:(F.__setitem__(m,0),F.__setitem__((m,c.ix[k]),1)); hold(g==1,'cage'); hold(g==2,'skull')
    j=((g==2)&(z>.01))*sm(1.592,1.578,y); give(c,j,'jaw')
    f=np.interp(y,[.28,.6,1.0],[.172,.145,.122]); give(c,((np.abs(x)<.105)&(y<1.0)&(y>.27)&(z>f))*sm(1.0,.80,y),'stole',.6); give(c,((x>.125)&(x<.205)&(y>.60)&(y<.96)&(z>.1))*sm(.96,.88,y),'chain')
    for e,s in(('L',1),('R',-1)): give(c,((x*s>.205)&(x*s<.275)&(y>.75)&(y<.90)&(np.abs(z)<.14))*sm(.92,.86,y),'lock'+e)
    print({k:int((F[:,i]>.5).sum()) for k,i in c.ix.items()})
