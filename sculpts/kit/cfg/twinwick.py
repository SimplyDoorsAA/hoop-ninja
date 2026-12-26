HEIGHT=1.56; FLOOR=-.74
def side(d): return {**d,**{k[:-1]+'R':[-v[0],v[1],v[2]] for k,v in d.items() if k.endswith('L')}}
PIV=side(dict(body=[0,0,0],jawL=[.19,.05,.20],handL=[.36,.05,-.33],drips=[0,-.22,-.03]))
STICKS=dict(body=[([0,0,0],[0,.3,0],.3)])
EYES=[[.10,.172,.375],[.27,.16,.335]]; EYER=.062; MID=[0,0,0]; WIDE=1.05; EXTRA=dict(wicks=[[-.206,.672,.19],[.188,.672,.19]])
def after(c):
    x,y,z=c.P.T; ix,F,I=c.ix,c.F,c.I; r,g,b=c.vc.T
    E=np.unique(np.sort(np.r_[I[:,[0,1]],I[:,[1,2]],I[:,[2,0]]],1),axis=0)
    # points that lie on one spot (seams of the picture) move as one
    _,at=np.unique(np.round(c.P,5),axis=0,return_inverse=True); at=at.ravel(); m=at.max()+1; n=np.bincount(at,minlength=m); A,B=at[E].T
    def soft(w,k):
        w=np.bincount(at,w,m)/n; deg=np.bincount(A,minlength=m)+np.bincount(B,minlength=m)+1
        for _ in range(k): w=(w+np.bincount(A,w[B],m)+np.bincount(B,w[A],m))/deg
        return w[at]
    dy,dz=y-.055,z-.20; R=np.hypot(dy,dz); ang=np.degrees(np.arctan2(dy,dz)); line=np.interp(R,[.05,.10,.19,.33],[-30,-40,-52,-33])
    j=sm(3,-3,ang-line)*sm(.115,.165,z)*sm(.025,.05,np.abs(x)); j*=(y>-.62)*sm(.415,.385,np.abs(x)); j=np.where(R<.05,j*R/.05,j)
    brown=((r-b)>18)&((r+g+b)<480)&(np.abs(x)>.24)&(z<.19)&(y<.46)&(y>-.27)&(np.hypot(x,z-.0)>.36); out=np.hypot(x,z); h=soft(brown.astype(float),6); h=sm(.15,.5,h)*sm(-.36,-.05,z)*sm(.30,.36,np.abs(x))
    d=sm(-.24,-.46,y)*(1-j); h=h*(1-j)*(1-d); L=x>0
    F[:]=0; F[:,ix['jawL']]=j*L; F[:,ix['jawR']]=j*~L; F[:,ix['handL']]=h*L; F[:,ix['handR']]=h*~L; F[:,ix['drips']]=d; F[:,ix['body']]=1-F.sum(1)
    c.I=I[~(y[I]>.655).all(1)]; print({k:int((F[:,i]>.5).sum()) for k,i in ix.items()},'flames cut',len(I)-len(c.I))
_a=after
def after(c):
    x,y,z=c.P.T; r,g,b=c.vc.T; q=(b-1.12*r>4)&(z>.2)&(y>0)&(y<.35)
    for lo,hi in((0,.2),(.2,.45)):
        k=q&(np.abs(x)>lo)&(np.abs(x)<hi); print('eye',k.sum(),np.abs(x[k]).mean().round(3),np.median(y[k]).round(3),np.percentile(z[k],[10,50,90]).round(3),'blue',np.percentile((b-1.12*r)[k],[50,90]).round())
    _a(c)
