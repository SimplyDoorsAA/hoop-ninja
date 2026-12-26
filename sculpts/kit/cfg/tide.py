from robe import *
from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import connected_components
K=2.2; HEIGHT=2*K; FLOOR=-.02*K; SMOOTH=8; CUBE=.045
u=lambda v:[a*K for a in v]
_p=side(dict(skirt=[0,.93,.03],base=[0,.02,0],trunk=[0,.95,.03],head=[0,1.45,.12],jaw=[0,1.49,.20],armL=[.32,1.40,.01],foreL=[.425,1.11,.02],handL=[.525,.85,.11],fingL=[.55,.745,.15],plateL=[.27,1.42,.02]))
PIV={k:u(v) for k,v in _p.items()}
STICKS=dict(skirt=[(u([0,.2,.02]),u([0,.88,.03]),.2*K)],trunk=[(u([0,1.0,.05]),u([0,1.36,.06]),.2*K)],head=[(u([0,1.52,.22]),u([0,1.62,.22]),.1*K)])
for e,s in(('L',1),('R',-1)):
    m=lambda a:u([a[0]*s,a[1],a[2]])
    STICKS['arm'+e]=[(m([.335,1.36,.01]),m([.415,1.15,.02]),.09*K)]; STICKS['fore'+e]=[(m([.43,1.08,.03]),m([.515,.88,.10]),.07*K)]; STICKS['hand'+e]=[(m([.53,.83,.12]),m([.55,.77,.14]),.05*K)]; STICKS['fing'+e]=[(m([.56,.72,.15]),m([.54,.63,.14]),.04*K)]
EYES=[u([s*.042,1.548,.33]) for s in(1,-1)]; EYER=.05*K; MID=[0,2.0,.1]; WIDE=2.9
def after(c):
    x,y,z=(c.P/K).T; y=y+.02; F=c.F; ax=np.abs(x)
    _,q=np.unique(np.round(c.P,4),axis=0,return_inverse=True); q=q.ravel(); I=q[c.I]; n=q.max()+1; A=coo_matrix((np.ones(len(I)*2),(np.r_[I[:,0],I[:,1]],np.r_[I[:,1],I[:,2]])),(n,n)); lab=connected_components(A,False)[1][q]; big=np.bincount(lab).argmax()
    print('parts',np.bincount(lab)[:6])
    # the rack of bones on his back goes with the chest, whatever stick is nearest
    back=sm(-.045,-.09,z)*sm(1.0,1.1,y); give(c,back,'trunk')
    give(c,sm(1.36,1.47,y)*sm(.19,.15,ax)*sm(.0,.07,z),'head')
    give(c,sm(.075,.05,ax)*sm(.235,.27,z)*sm(1.345,1.375,y)*sm(1.462,1.450,y),'jaw')
    for e,s in(('L',1),('R',-1)): F[(lab!=big)&(x*s>0)]=0; F[(lab!=big)&(x*s>0),c.ix['plate'+e]]=1
    b=sm(.62,.16,y)*(ax<.75); i,j=c.ix['skirt'],c.ix['base']; m=(y<.56)|((y<.62)&(ax<.42)); F[m]=0; F[m,i]=(1-b)[m]; F[m,j]=b[m]
    # hands may hang as low as the skirt's top: they keep their own joints
    print({k:int((F[:,i]>.5).sum()) for k,i in c.ix.items()})
