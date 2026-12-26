HEIGHT=1.5
def side(d): return {**d,**{k[:-1]+'R':[-v[0],v[1],v[2]] for k,v in d.items() if k.endswith('L')}}
PIV=side(dict(trunk=[0,0,0],jaw=[0,.66,.16],cap=[0,1.08,0],legL=[.165,.34,0]))
STICKS=dict(trunk=[([0,.44,0],[0,.95,0],.2)],cap=[([0,1.3,0],[0,1.35,0],.3)])
for e,s in(('L',1),('R',-1)): STICKS['leg'+e]=[([s*.175,.26,0],[s*.185,.05,0],.09)]
EYES=[[s*.10,1.047,.185] for s in(1,-1)]; EYER=.027; MID=[0,.75,0]; WIDE=1.2; CUBE=.016
def after(c):
    x,y,z=c.P.T; ix,F=c.ix,c.F; r=np.hypot(x,z)
    k=np.maximum((r-.235)/.05,(y-(1.105+.22*z))/.07); k=np.where((np.abs(x)<.20)&(z>.05)&(y<1.125)&(z<.262),(y-1.10)/.05,k); k=sm(0,1,k)*sm(.91,.95,y)
    l=F[:,ix['legL']]+F[:,ix['legR']]; l=np.where(y>.42,0,l); share=np.where(x>0,1.,0.)
    # the lower lip, its teeth and the tongue rise together to shut the mouth; the cheeks fold up above them, the chin stretches below
    j=sm(.44,.61,y)*sm(.885,.765,y)*sm(.0,.13,z)*sm(.215,.125,np.abs(x))
    F[:]=0; F[:,ix['cap']]=k; F[:,ix['jaw']]=(1-k)*j; F[:,ix['legL']]=l*share*(1-j); F[:,ix['legR']]=l*(1-share)*(1-j); F[:,ix['trunk']]=1-F.sum(1)
    print({k:int((F[:,i]>.5).sum()) for k,i in ix.items()})
