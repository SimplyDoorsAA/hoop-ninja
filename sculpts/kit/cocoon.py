"""Makes the Threadwright's wrapped body a plain cocoon: chest and seat drawn in to an even curve, their bright patches dulled. cocoon.py IN OUT"""
import sys, io, os, numpy as np; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); from glbio import *
from PIL import Image, ImageDraw, ImageFilter
J,B=load(sys.argv[1]); pr=J['meshes'][0]['primitives'][0]; A=pr['attributes']; P=view(J,B,A['POSITION']); N=view(J,B,A['NORMAL']); U=np.array(view(J,B,A['TEXCOORD_0'])); I=np.array(view(J,B,pr['indices'])).reshape(-1,3).astype(int)
st=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1)); x,y,z=[P[:,i].astype(float) for i in range(3)]; body=(abs(x)<.112)&(y<.27)&(z<.034); Q=P.astype(float).copy()
f=st(.07,.11,y)*st(.235,.195,y)*body; cap=.017-8.5*x*x; e=np.maximum(0,z-cap); Q[:,2]-=e*f*.88
b=st(-.17,-.12,y)*st(.05,.01,y)*body; cap=-.107+5.5*x*x; e=np.maximum(0,cap-z); Q[:,2]+=e*b*.9
# the light falls on the new curve
def nrm(V):
    _,w=np.unique(np.round(P,5),axis=0,return_inverse=True); w=w.ravel(); n=np.cross(V[I[:,1]]-V[I[:,0]],V[I[:,2]]-V[I[:,0]]); s=np.zeros((w.max()+1,3)); [np.add.at(s,w[I[:,k]],n) for k in range(3)]; s/=np.linalg.norm(s,axis=1,keepdims=True)+1e-12; return s[w]
d=nrm(Q)-nrm(P.astype(float)); n=N+d; N[:]=n/np.linalg.norm(n,axis=1,keepdims=True); m=np.abs(Q-P).max(); P[:]=Q; print('moved',int((np.abs(d).sum(1)>1e-3).sum()),'most',round(m,4))
k=J['images'][1]; v=J['bufferViews'][k['bufferView']]; o=v.get('byteOffset',0); im=Image.open(io.BytesIO(bytes(B[o:o+v['byteLength']]))).convert('RGB'); S=im.size[0]; M=Image.new('L',(S,S)); D=ImageDraw.Draw(M); t=body.astype(float)*st(.25,.21,y)*(abs(x)<.108)
for T in I[t[I].min(1)>.02]: D.polygon([tuple(U[i]*S) for i in T],fill=int(255*t[T].mean()),outline=int(255*t[T].mean()))
M=np.asarray(M.filter(ImageFilter.MaxFilter(5)).filter(ImageFilter.GaussianBlur(2)))[...,None]/255.; a=np.asarray(im)/255.; L=np.asarray(im.convert('L').filter(ImageFilter.GaussianBlur(9)))[...,None]/255.; goal=np.minimum(L,.24+.25*np.maximum(0,L-.24)); a=a*(1-M+M*goal/np.maximum(L,.02)); b_=io.BytesIO(); Image.fromarray((np.clip(a,0,1)*255).astype('uint8')).save(b_,'PNG'); q=b_.getvalue()
# leave the old picture out of the file
out=bytearray()
for v in J['bufferViews']:
    while len(out)%4: out.append(0)
    s=v.get('byteOffset',0); c=q if v is J['bufferViews'][k['bufferView']] else bytes(B[s:s+v['byteLength']]); v['byteOffset']=len(out); v['byteLength']=len(c); out.extend(c)
pa=J['accessors'][A['POSITION']]; pa['min']=np.array(P).min(0).tolist(); pa['max']=np.array(P).max(0).tolist(); J['buffers']=[{'byteLength':len(out)}]; save(sys.argv[2],J,out)
