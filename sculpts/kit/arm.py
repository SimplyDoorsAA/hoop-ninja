"""arm.py NAME...: a finished weapon (glb/NAME.glb) into the small files the game reads (wickdelve/arms/NAME/). Every weapon is brought to the size of the one it replaces, with its grip at the middle.
 aM per point: 0, whether it is the crystal, how much a charge lights it, 0. How sharp it is stands in the red of rough.webp. aV: knot (x y z) and how freely a hanging thing hangs"""
import sys,os,io,json; sys.path[:0]=[os.path.dirname(os.path.abspath(__file__))]; from glbio import *; from PIL import Image
sm=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1)); OUT='/home/user/w-h/wickdelve/arms/'
def outline(P,UV,I,f,size,k=1200000):   # f (0..1 for a place on the weapon) painted into a picture laid out like the others
    r=np.random.default_rng(3); T=P[I]; a=np.linalg.norm(np.cross(T[:,1]-T[:,0],T[:,2]-T[:,0]),axis=1); i=r.choice(len(I),k,p=a/a.sum()); b=r.dirichlet([1,1,1],k)[:,:,None]; p=(P[I[i]]*b).sum(1); u=(UV[I[i]]*b).sum(1); v=f(p); x=(np.clip(u*size,0,size-1)).astype(int); S=np.zeros((size,size)); C=np.zeros((size,size)); np.add.at(S,(x[:,1],x[:,0]),v); np.add.at(C,(x[:,1],x[:,0]),1); from scipy import ndimage as nd; h=C>0; S[h]/=C[h]; j=nd.distance_transform_edt(~h,return_distances=False,return_indices=True); return nd.gaussian_filter(S[tuple(j)],.6)
def rim(u,y,both,lo,hi,w=.014,n=160):   # how near each point is to the outline of a blade: u across it, y along it
    b=np.clip(((y-lo)/(hi-lo)*n).astype(int),0,n-1); mx=np.full(n,-9.); mn=np.full(n,9.); on=(y>lo)&(y<=hi); np.maximum.at(mx,b[on],u[on]); np.minimum.at(mn,b[on],u[on]); k=sm(w,w*.25,mx[b]-u); k=np.maximum(k,sm(w,w*.25,u-mn[b])) if both else k; return k*on
def even(P,I,v,rounds):   # evened out along the skin
    from scipy.sparse import coo_matrix; _,w=np.unique(np.round(P,5),axis=0,return_inverse=True); w=w.ravel(); m=w.max()+1; E=np.r_[I[:,[0,1]],I[:,[1,2]],I[:,[2,0]]]; S=coo_matrix((np.ones(len(E)),(w[E[:,0]],w[E[:,1]])),(m,m)).tocsr(); S=((S+S.T)>0).astype(float); d=np.asarray(S.sum(1)).ravel()+1e-9; u=np.bincount(w,v,m)/np.bincount(w,minlength=m)
    for _ in range(rounds): u=.5*u+.5*(S@u)/d
    return u[w]
def cloth(P,near,knot,free,reach):   # loose cloth: from its knot outwards it hangs more and more freely
    d=np.linalg.norm(P-knot,axis=1); return np.where(near(P),sm(.02,reach,d)*free,0)
def bands(top,cuts,w):   # cuts, from the top down: (raw height where the band ends, how much it is stretched). w: how much it is widened. Only bare wood is stretched far
    def f(P,N):
        y=P[:,1]; ys=[y.max()]; out=[top]; [(ys.append(a),out.append(out[-1]-(ys[-2]-a)*k)) for a,k in cuts]; ys[-1]=min(ys[-1],y.min()); k=np.array([c[1] for c in cuts])[np.clip(np.searchsorted(-np.array(ys),-y)-1,0,len(cuts)-1)]; return np.c_[P[:,0]*w,np.interp(y,ys[::-1],out[::-1]),P[:,2]*w],np.c_[N[:,0]/w,N[:,1]/k,N[:,2]/w]
    return f
W=dict(
 **{'wren-bow':dict(s=1.225,flat=.76,tip=.549,turn=-1,off=[0,-.002],glow=lambda P,m:P[:,1]*0+.35,edge=lambda P:P[:,1]*0)},
 **{'sorrel-bow':dict(s=1.175,tip=.533,turn=-1,off=[0,-.008],glow=lambda P,m:P[:,1]*0+.45,edge=lambda P:rim(P[:,2],P[:,1],False,-.45,.45,.007)*.6)},
 **{'sorrel-rod':dict(fit=bands(.971,[(.22,1.5),(.07,3.6),(-.135,1.4),(-.37,1.86),(-.4526,1.4)],1.35),glow=lambda P,m:P[:,1]*0+.1,gem=lambda P,c:(P[:,1]>.30)&(c[:,0]>c[:,2]*1.45)&(c[:,0]>55)&(c[:,0]>c[:,1]*1.4))},
 **{'wren-rod':dict(fit=bands(.987,[(.19,1.35),(-.01,1.4),(-.22,2.0),(-.39,3.7),(-.4385,1.3)],1.3),glow=lambda P,m:P[:,1]*0+.1,hang=(lambda P:(P[:,1]<.59)&(P[:,1]>.08)&(np.hypot(P[:,0],P[:,2])>np.where(P[:,1]<.37,.062,.038))&(P[:,0]>-.02),[.03,.565,.0],.4,.25),gem=lambda P,c:(np.hypot(P[:,0],P[:,2])<.052)&(P[:,1]>.262)&(P[:,1]<.375)&(c[:,0]>c[:,2]*1.25)&(c[:,0]>90))},
 **{'wren-sword':dict(s=1.2,tip=.90,glow=lambda P,m:np.where(P[:,1]>.12,1,.1),edge=lambda P:rim(P[:,0],P[:,1],True,.19,.9),hang=(lambda P:(P[:,0]>.03)&(P[:,1]<.045)&(P[:,1]>-.1),[.03,.03,.02],.85,.08)),
    'sorrel-sword':dict(s=1.17,tip=.90,glow=lambda P,m:np.where(P[:,1]>.11,1,.1),edge=lambda P:rim(-P[:,0],P[:,1],False,.16,.9,.012)),
    'wren-axe':dict(s=.82,tip=.563,turn=True,off=[0,.06],glow=lambda P,m:np.where((P[:,1]>.2)&(m>.45),1,.1),edge=lambda P:rim(P[:,2],P[:,1],False,.2,.56,.016)*(P[:,2]>.12),hang=(lambda P:(P[:,2]<-.047)&(P[:,1]<.085)&(P[:,1]>-.06),[0,.085,-.042],.8,.1)),
    'sorrel-axe':dict(s=.82,tip=.619,turn=-1,off=[0,.054],glow=lambda P,m:np.where((P[:,1]>.25)&(m>.45),1,.1),edge=lambda P:rim(P[:,2],P[:,1],False,.25,.62,.014)*(P[:,2]>.104))})
def bake(name):
    q=W[name]; J,B=load(f"glb/{name}.glb"); pr=J["meshes"][0]["primitives"][0]; A=pr["attributes"]; g=lambda n:view(J,B,A[n]).astype(np.float64); P,N,UV=g("POSITION"),g("NORMAL"),g("TEXCOORD_0"); I=view(J,B,pr["indices"]).reshape(-1,3).astype(int)
    def tex(i,s): t=J["textures"][i]; im=J["images"][t.get("source",t.get("extensions",{}).get("EXT_texture_webp",{}).get("source"))]; v=J["bufferViews"][im["bufferView"]]; o=v.get("byteOffset",0); return Image.open(io.BytesIO(bytes(B[o:o+v["byteLength"]]))).convert("RGB").resize((s,s),Image.LANCZOS)
    m=J["materials"][0]; col=tex(m["pbrMetallicRoughness"]["baseColorTexture"]["index"],1024); nor=tex(m["normalTexture"]["index"],1024 if q.get('fine') else 512); mr=tex(m["pbrMetallicRoughness"]["metallicRoughnessTexture"]["index"],512)
    gem=np.zeros(len(P))
    if 'gem' in q: cc=np.asarray(col).astype(float); o=cc[(np.clip(UV[:,1],0,1)*1023).astype(int),(np.clip(UV[:,0],0,1)*1023).astype(int)]; gem=even(P,I,q['gem'](P,o).astype(float),2); print('crystal points',int((gem>.5).sum()))
    if q.get('turn'): k=q['turn']; r=lambda V:np.c_[-V[:,2]*k,V[:,1],V[:,0]*k]; P,N=r(P),r(N)
    if 'fit' in q: P,N=q['fit'](P,N)
    else: k=np.array([1,1,q.get('flat',1)]); P=P*q['s']*k; N=N/k; P[:,1]+=q['tip']-P[:,1].max(); P[:,[0,2]]+=np.array(q.get('off',[0,0]))
    at=lambda im:(lambda a:a[(np.clip(UV[:,1],0,1)*(len(a)-1)).astype(int),(np.clip(UV[:,0],0,1)*(len(a)-1)).astype(int)])(np.asarray(im).astype(float)); c,mt=at(col),at(mr)[:,2]/255
    M=np.zeros((len(P),4)); M[:,1]=gem; M[:,2]=q['glow'](P,mt); e=np.asarray(mr).copy(); e[...,0]=np.round(outline(P,UV,I,q['edge'],512)*255) if 'edge' in q else 0; mr=Image.fromarray(e); V=np.zeros((len(P),4))
    if 'hang' in q: nr,k,free,reach=q['hang']; V[:,:3]=k; V[:,3]=even(P,I,cloth(P,nr,np.array(k),free,reach),6); V[:,3]*=V[:,3]>.004
    Q=np.abs(P).max()*1.001; n=len(P); N/=np.linalg.norm(N,axis=1,keepdims=True)+1e-9; i16=lambda a:np.round(np.clip(a,-1,1)*32767).astype(np.int16); parts=[i16(np.c_[P/Q,np.zeros(n)]),np.round(np.c_[N,np.zeros(n)]*127).astype(np.int8),np.round(np.clip(UV,0,1)*65535).astype(np.uint16),np.round(M*255).astype(np.uint8),i16(np.c_[V[:,:3]/Q,V[:,3]]),I.astype(np.uint16)]
    h=json.dumps(dict(n=n,tri=len(I),scale=round(float(Q),6))).encode(); h+=b' '*(-len(h)%4); d=OUT+name+'/'; os.makedirs(d,exist_ok=True); open(d+'shape.bin','wb').write(len(h).to_bytes(4,'little')+h+b''.join(np.ascontiguousarray(a).tobytes() for a in parts))
    for a,b,q2 in((col,'colour',82),(nor,'normal',82),(mr,'rough',74)): a.save(d+b+'.webp',quality=q2,method=6)
    print(name,n,len(I),np.round(P.min(0),3),np.round(P.max(0),3),'glow',round(M[:,2].mean(),2),'edge',round(e[...,0].mean()/255,3),'hang',int((V[:,3]>0).sum()),'metal',round(mt.mean(),2),{f:os.path.getsize(d+f)//1024 for f in os.listdir(d)})
for n in sys.argv[1:]: bake(n)
