"""folk.py: the three camp people. One plan for all: hips and legs stand still (base), trunk, head, arms, hands whose fingers close, and one or two hanging parts. Read by kit/cfg/{brannoch,odda,quill}.py. Places in metres."""
import numpy as np
sm=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
def side(d): return {**d,**{k[:-1]+'R':[-v[0],v[1],v[2]] for k,v in d.items() if k.endswith('L')}}
def frame(p,thick=(.075,.06),trunk=.15):
    p=side({'base':[0,0,0],**p}); a,f=thick; S=dict(base=[([-.1,.12,-.03],[-.1,p['trunk'][1]-.08,-.03],.1),([.1,.12,-.03],[.1,p['trunk'][1]-.08,-.03],.1)],trunk=[([0,p['trunk'][1]+.1,-.02],[0,p['armL'][1]-.03,-.03],trunk)])
    for e in 'LR':
        s=1 if e=='L' else -1; A,B,H,G,E=(p[k+e] for k in('arm','fore','hand','fing','tip')); S['arm'+e]=[(A,B,a)]; S['fore'+e]=[(B,H,f)]; S['hand'+e]=[(H,G,.045)]
    return p,S
def finish(c,p,head,hang=(),knuckle=.02,wrist=.03,thumb=None):
    """head: how much of each point goes with the head (0..1). hang: (name, share 0..1). Everything left of an arm's plane below the shoulder stays with the arm"""
    x,y,z=c.P.T; F,ix=c.F,c.ix
    for e,s in(('L',1),('R',-1)):
        X=x*s; H,G,E,B=(p[k+e] for k in('hand','fing','tip','fore')); arm=['arm'+e,'fore'+e,'hand'+e]; own=F[:,[ix[k] for k in arm]].sum(1); near=(own>.5)&(y<B[1])
        # wrist, knuckles and finger joints bend across the arm
        t=F[:,[ix[k] for k in('fore'+e,'hand'+e)]].sum(1); w=sm(H[1]+wrist,H[1]-wrist*.6,y); on=near&(y<H[1]+.08); F[on,ix['hand'+e]]=(t*w)[on]; F[on,ix['fore'+e]]=(t*(1-w))[on]
        th=(X<thumb[0]+(thumb[1]-y)*thumb[2])&(y<thumb[1]); q=on&~th; k1=sm(G[1]+knuckle,G[1]-knuckle,y); k2=sm(E[1]+knuckle*.7,E[1]-knuckle*.7,y); h=F[:,ix['hand'+e]].copy(); F[q,ix['tip'+e]]=(h*k2)[q]; F[q,ix['fing'+e]]=(h*k1*(1-k2))[q]; F[q,ix['hand'+e]]=(h*(1-k1))[q]; F[on&th&(y<thumb[1]-.02),ix['thumb'+e]]=0
        print(e,'hand points',int((h>.5).sum()),'thumb',int((on&th).sum()))
    F*=(1-head)[:,None]; F[:,ix['head']]+=head
    for n,k in hang: F*=(1-k)[:,None]; F[:,ix[n]]+=k
def smooth(c,rounds=6):
    """the shares are evened out along the skin, so nothing tears where one rule ends and the next begins"""
    from scipy.sparse import coo_matrix
    _,w=np.unique(np.round(c.P,5),axis=0,return_inverse=True); w=w.ravel(); m=w.max()+1; I=c.I; E=np.r_[I[:,[0,1]],I[:,[1,2]],I[:,[2,0]]]; S=coo_matrix((np.ones(len(E)),(w[E[:,0]],w[E[:,1]])),(m,m)).tocsr(); S=((S+S.T)>0).astype(float); d=np.asarray(S.sum(1)).ravel()+1e-9; n=np.bincount(w,minlength=m); U=np.stack([np.bincount(w,c.F[:,k],m)/n for k in range(c.F.shape[1])],1)
    for _ in range(rounds): U=.5*U+.5*(S@U)/d[:,None]
    c.F[:]=U[w]
