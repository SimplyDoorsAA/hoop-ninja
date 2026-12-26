"""weights.py: which skin follows which joint, for any shape. Give it points, triangles and sticks (joint name -> [(from, to, thickness)...]).
The body is filled with small cubes; from every stick the distance is walked INSIDE the body, so an arm that hangs beside the belly never pulls on it."""
import numpy as np
from scipy import ndimage as nd
from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import dijkstra
from scipy.spatial import cKDTree
def solid(P,I,h):
    lo=P.min(0)-3*h; dims=np.ceil((P.max(0)-lo)/h).astype(int)+4; G=np.zeros(dims,bool); T=P[I]; e=np.linalg.norm(np.stack([T[:,1]-T[:,0],T[:,2]-T[:,1],T[:,0]-T[:,2]]),axis=2).max(0); n=np.maximum(1,np.ceil(e/h*1.5)).astype(int)
    for k in np.unique(n):
        t=T[n==k]; g=[(a/k,b/k) for a in range(k+1) for b in range(k+1-a)]
        for a,b in g: q=((t[:,0]*(1-a-b)+t[:,1]*a+t[:,2]*b-lo)/h).astype(int); G[tuple(q.T)]=True
    return nd.binary_fill_holes(nd.binary_closing(G,iterations=1))|G,lo
def weigh(P,I,sticks,h=.022,sharp=5.0,smooth=6,most=4):
    G,lo=solid(P,I,h); idx=-np.ones(G.shape,int); C=np.argwhere(G); idx[G]=np.arange(len(C)); n=len(C); rows=[];cols=[];val=[]
    for dx in(-1,0,1):
        for dy in(-1,0,1):
            for dz in(-1,0,1):
                if (dx,dy,dz)<=(0,0,0): continue
                q=C+[dx,dy,dz]; j=idx[tuple(q.T)]; k=j>=0; rows.append(np.where(k)[0]); cols.append(j[k]); val.append(np.full(k.sum(),h*np.sqrt(dx*dx+dy*dy+dz*dz)))
    A=coo_matrix((np.concatenate(val),(np.concatenate(rows),np.concatenate(cols))),(n,n)).tocsr(); X=lo+(C+.5)*h; tree=cKDTree(X); names=list(sticks); near=tree.query(P,k=4); D=np.zeros((len(P),len(names)))
    def one(i):
        k=names[i]; best=np.full(n,np.inf)
        for a,b,r in sticks[k]:
            a,b=np.array(a,float),np.array(b,float); L=np.linalg.norm(b-a); m=max(2,int(L/h*1.5)); pts=a+(b-a)*np.linspace(0,1,m)[:,None]; dd,s=tree.query(pts); s=np.unique(s[dd<h*4]); s=s if len(s) else np.unique(tree.query(pts)[1]); d=dijkstra(A,directed=False,indices=s,min_only=True)
            ab=b-a; t=np.clip((X-a)@ab/max(ab@ab,1e-12),0,1); straight=np.linalg.norm(X-(a+t[:,None]*ab),axis=1); best=np.minimum(best,np.maximum(np.maximum(d,straight)-r,h*.35))
        return best
    from concurrent.futures import ThreadPoolExecutor
    with ThreadPoolExecutor(6) as ex: V=np.stack(list(ex.map(one,range(len(names)))),1)
    V=np.where(np.isfinite(V),V,9.); D=(V[near[1]]*(1/(near[0]+1e-6))[...,None]).sum(1)/(1/(near[0]+1e-6)).sum(1,keepdims=True)
    F=(D.min(1,keepdims=True)/D)**sharp; F/=F.sum(1,keepdims=True)
    _,w=np.unique(np.round(P,5),axis=0,return_inverse=True); w=w.ravel(); m=w.max()+1; E=np.r_[I[:,[0,1]],I[:,[1,2]],I[:,[2,0]]]; S=coo_matrix((np.ones(len(E)),(w[E[:,0]],w[E[:,1]])),(m,m)).tocsr(); S=((S+S.T)>0).astype(float); deg=np.asarray(S.sum(1)).ravel()+1e-9; U=np.zeros((m,F.shape[1])); c=np.zeros(m); np.add.at(U,w,F); np.add.at(c,w,1); U/=c[:,None]
    for _ in range(smooth): U=.5*U+.5*(S@U)/deg[:,None]
    F=U[w]; o=np.argsort(-F,1)[:,most:]; np.put_along_axis(F,o,0,1); return names,F/F.sum(1,keepdims=True)
