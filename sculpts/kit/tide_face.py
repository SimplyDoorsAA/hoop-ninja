"""The Tide's face came out shallow: brings it forward in a soft dome, with a nose. tide_face.py IN OUT"""
import sys, os, numpy as np; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); from glbio import *
J,B=load(sys.argv[1]); pr=J['meshes'][0]['primitives'][0]; A=pr['attributes']; P=view(J,B,A['POSITION']); N=view(J,B,A['NORMAL']); I=np.array(view(J,B,pr['indices'])).reshape(-1,3).astype(int); O=P.astype(float).copy(); x,y,z=O.T
g=lambda v,s:np.exp(-(v/s)**2); t=np.clip((z-.085)/.045,0,1)*(y>.10)*(y<.36); nose=.013*g(x,.0075)*np.where(y>.231,g(y-.231,.018),g(y-.231,.008)); dome=.016*g(x,.034)*g(y-.225,.055); Q=O.copy(); Q[:,2]+=t*(nose+dome)
_,w=np.unique(np.round(O,5),axis=0,return_inverse=True); w=w.ravel()
def nrm(V): n=np.cross(V[I[:,1]]-V[I[:,0]],V[I[:,2]]-V[I[:,0]]); s=np.zeros((w.max()+1,3)); [np.add.at(s,w[I[:,k]],n) for k in range(3)]; return (s/(np.linalg.norm(s,axis=1,keepdims=True)+1e-12))[w]
n=N+nrm(Q)-nrm(O); N[:]=n/np.linalg.norm(n,axis=1,keepdims=True); P[:]=Q; a=J['accessors'][A['POSITION']]; a['min']=np.array(P).min(0).tolist(); a['max']=np.array(P).max(0).tolist(); print('moved',int((Q[:,2]-O[:,2]>1e-4).sum())); save(sys.argv[2],J,B)
