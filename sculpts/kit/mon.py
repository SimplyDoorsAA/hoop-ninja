"""mon.py NAME: any finished monster (glb/NAME.glb) into the small files the game reads. All that is special about one monster is in kit/cfg/NAME.py:
 HEIGHT metres it stands, FLOOR where its lowest point goes (0), PIV joints in metres, STICKS joint -> [(from, to, thickness)], EYES, after(c) may change c.F (points x joints), c.P"""
import sys,json,io,os; sys.path[:0]=[os.path.dirname(os.path.abspath(__file__))]; from glbio import *; from PIL import Image; from weights import weigh; from types import SimpleNamespace as NS
name=sys.argv[1]; J,B=load(f"glb/{name}.glb"); pr=J["meshes"][0]["primitives"][0]; A=pr["attributes"]; g=lambda n:view(J,B,A[n]).astype(np.float64); P,N,UV=g("POSITION"),g("NORMAL"),g("TEXCOORD_0"); I=view(J,B,pr["indices"]).reshape(-1,3).astype(int)
def tex(i): t=J["textures"][i]; im=J["images"][t.get("source",t.get("extensions",{}).get("EXT_texture_webp",{}).get("source"))]; v=J["bufferViews"][im["bufferView"]]; s=v.get("byteOffset",0); return Image.open(io.BytesIO(bytes(B[s:s+v["byteLength"]]))).convert("RGB")
m=J["materials"][0]; col=tex(m["pbrMetallicRoughness"]["baseColorTexture"]["index"]); nor=tex(m["normalTexture"]["index"]).resize((1024,1024),Image.LANCZOS); mr=tex(m["pbrMetallicRoughness"]["metallicRoughnessTexture"]["index"]).resize((512,512),Image.LANCZOS)
cfg={"np":np,"sm":lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))}; exec(open(f"kit/cfg/{name}.py").read(),cfg)
S=cfg["HEIGHT"]/np.ptp(P[:,1]); P=(P-[0,P[:,1].min(),0])*S+[0,cfg.get("FLOOR",0),cfg.get("AHEAD",0)]
a=np.asarray(col).astype(float); vc=a[(np.clip(UV[:,1],0,1)*(len(a)-1)).astype(int),(np.clip(UV[:,0],0,1)*(len(a)-1)).astype(int)]
names,F=weigh(P,I,cfg["STICKS"],h=cfg.get("CUBE",.022),sharp=cfg.get("SHARP",5.),smooth=cfg.get("SMOOTH",6)); extra=[k for k in cfg["PIV"] if k not in names]; names=names+extra; F=np.c_[F,np.zeros((len(P),len(extra)))]
c=NS(P=P,N=N,UV=UV,I=I,F=F,ix={n:i for i,n in enumerate(names)},vc=vc,col=a,names=names,nor=nor,mr=mr)
if "after" in cfg: cfg["after"](c)
if "BIG" in cfg:   # everything was measured at HEIGHT; BIG brings it to the size in the game
    K=cfg["BIG"]; c.P=c.P*K; up=lambda v:[t*K for t in v]; cfg["PIV"]={a:up(b) for a,b in cfg["PIV"].items()}
    if "EYES" in cfg: cfg["EYES"]=[up(v) for v in cfg["EYES"]]; cfg["EYER"]*=K
P,N,UV,I,F,names=c.P,c.N,c.UV,c.I,np.maximum(c.F,0),c.names; F/=F.sum(1,keepdims=True); o=np.argsort(-F,1)[:,:4]; w=np.take_along_axis(F,o,1); w/=w.sum(1,keepdims=True); wq=np.round(w*255).astype(int); wq[:,0]+=255-wq.sum(1)
n=len(P); assert n<65536; Q=np.abs(P).max(); N=N/(np.linalg.norm(N,axis=1,keepdims=True)+1e-9); k=lambda a,t:np.ascontiguousarray(a.astype(t)); d=f"out/{name}/"; os.makedirs(d,exist_ok=True)
for f,b in dict(pos=k(np.c_[np.round(P/Q*32767),np.zeros(n)],np.int16),nor=k(np.c_[np.round(N*127),np.zeros(n)],np.int8),uv=k(np.round(np.clip(UV,0,1)*65535),np.uint16),ji=k(o,np.uint8),jw=k(wq,np.uint8),idx=k(I,np.uint16),few=np.zeros(0,np.uint16)).items(): open(d+f+".raw","wb").write(b.tobytes())
r=lambda v:[round(float(t),4) for t in v]; H=dict(names=names,piv={a:r(b) for a,b in cfg["PIV"].items()},scale=float(Q),n=n,hairs=0,**{k:cfg[k.upper()] for k in("eyes","eyeR","mid","wide") if k.upper() in cfg},**cfg.get("EXTRA",{}))
json.dump(H,open(d+"head.json","w")); Image.fromarray(np.clip(c.col,0,255).astype(np.uint8)).save(d+"colour.png"); c.nor.save(d+"normal.png"); c.mr.save(d+"rough.png"); print(name,"points",n,"triangles",len(I),"size",np.round(P.min(0),2),np.round(P.max(0),2),"UV out of picture",int(((UV<0)|(UV>1)).any(1).sum()))
