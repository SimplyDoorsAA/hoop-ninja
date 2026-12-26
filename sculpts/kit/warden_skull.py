"""The Warden's caged head came out blank (the bars hid it). This lays the Dimkeeper's skull over the front of it, burning, in the same material.
warden_skull.py WARDEN_IN DIMKEEPER DIMKEEPER_FRONT_PICTURE WARDEN_OUT"""
import sys, io, os, numpy as np; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); from glbio import *
from PIL import Image, ImageDraw, ImageFilter; from scipy.interpolate import griddata
def get(f):
    J,B=load(f); pr=J['meshes'][0]['primitives'][0]; A=pr['attributes']; V={k:np.array(view(J,B,A[k])) for k in A}; I=np.array(view(J,B,pr['indices'])).reshape(-1,3).astype(int); im=[]
    for i in J['images']: v=J['bufferViews'][i['bufferView']]; o=v.get('byteOffset',0); im.append(Image.open(io.BytesIO(bytes(B[o:o+v['byteLength']]))).convert('RGB'))
    return J,V,I,im
J,V,I,im=get(sys.argv[1]); _,D,DI,_=get(sys.argv[2]); pic=Image.open(sys.argv[3]).convert('RGB'); W=pic.size[0]
poly=np.array([(350,196),(270,215),(200,290),(145,360),(105,500),(125,560),(162,610),(162,740),(230,850),(290,903),(410,903),(470,850),(543,740),(543,610),(585,560),(597,500),(560,360),(500,290),(430,215)],float)
px=lambda P:np.c_[((P[:,0]/.970+.5)-.45)*7000,((.445-P[:,1])/.970+.05-.13)*7000]   # where a point of the Dimkeeper lies in the crop of his picture
c=D['POSITION'][DI].mean(1); q=px(c); pm=Image.new('L',(700,1050)); ImageDraw.Draw(pm).polygon([tuple(p) for p in poly],fill=1); pm=np.asarray(pm); qi=q.astype(int); ok=(qi>=0).all(1)&(qi[:,0]<700)&(qi[:,1]<1050); f=ok&(pm[np.clip(qi[:,1],0,1049),np.clip(qi[:,0],0,699)]>0)&(c[:,2]>.062)
u,inv=np.unique(DI[f],return_inverse=True); F=inv.reshape(-1,3); P=D['POSITION'][u].astype(float); N=D['NORMAL'][u].copy(); T=px(P); print('skull triangles',len(F),'depth',P[:,2].min().round(3),P[:,2].max().round(3))
ax=np.array([0,.279,.0456]); k=1.1; mid=np.array([0,(P[:,1].min()+P[:,1].max())/2,P[:,2].max()]); P=(P-mid)*k+[0,ax[1],ax[2]+.0475]
# the old head steps back behind it
Q=V['POSITION'].astype(float).copy(); r=np.hypot(Q[:,0]-ax[0],Q[:,2]-ax[2]); h=(r<.0515)&(Q[:,1]>.222)&(Q[:,1]<.342); Q[h]=(Q[h]-ax)*[.9,.94,.88]+ax-[0,0,.004]
z=griddata(P[:,:2],P[:,2],Q[h][:,:2],'linear'); zz=Q[h]; m=np.isfinite(z)&(zz[:,2]>ax[2]-.01); zz[m,2]=np.minimum(zz[m,2],z[m]-.007); Q[h]=zz; gone=np.zeros(len(Q),bool); gone[np.where(h)[0][m]]=1; far=Q[:,2]>ax[2]+.012; I=I[~((gone&far)[I].all(1))]; print('old head points',int(h.sum()),'moved behind',int(m.sum()))
# pictures: everything there shrinks to nine tenths, the skull gets the strip on the right
S=2048; s=.9; w=int(S*s); box=(w+6,8,S-4,8+300)
def sheet(i,mode): o=Image.new('RGB',(S,S),mode); o.paste(i.resize((w,w),Image.LANCZOS),(0,0)); return o
cr=pic.crop((int(.45*W),int(.13*W),int(.55*W),int(.28*W))).resize((700,1050),Image.LANCZOS); a=np.asarray(cr)/255.; L=a.mean(2,keepdims=True); eye=np.clip((a[...,:1]-a[...,1:2]-.10)*4,0,1)
bone=np.clip(L*1.25,0,1)**1.15*np.array([1.12,.90,.66]); fire=np.array([.55,.13,.02])*np.clip(1-L*5,0,1); o=np.clip((bone+fire)*(1-eye)+eye*np.array([1.,.72,.18]),0,1)
mk=Image.new('L',(700,1050)); ImageDraw.Draw(mk).polygon([tuple(p) for p in poly],fill=255); mk=np.asarray(mk.filter(ImageFilter.GaussianBlur(14)))[...,None]/255.; edge=np.array([.20,.09,.04]); o=o*mk+edge*(1-mk)
x0,y0,x1,y1=70,165,630,935; isl=Image.fromarray((o*255).astype('uint8')).crop((x0,y0,x1,y1)).resize((box[2]-box[0],box[3]-box[1]),Image.LANCZOS)
new=[sheet(im[0],(128,128,255)),sheet(im[1],(60,30,15)),sheet(im[2],(255,200,0))]; new[1].paste(isl,box[:2])
uv=np.c_[(box[0]+(T[:,0]-x0)/(x1-x0)*(box[2]-box[0]))/S,(box[1]+(T[:,1]-y0)/(y1-y0)*(box[3]-box[1]))/S]
n0=len(Q); tan=np.tile([1.,0,0,1.],(len(P),1)); out={'POSITION':np.r_[Q,P],'NORMAL':np.r_[V['NORMAL'],N],'TEXCOORD_0':np.r_[V['TEXCOORD_0']*s,uv],'TANGENT':np.r_[V['TANGENT'],tan]}; idx=np.r_[I,F+n0].astype(np.uint32)
B=bytearray(); bv=[]; acc=[]
def put(b,tg=None):
    while len(B)%4: B.append(0)
    bv.append({'buffer':0,'byteOffset':len(B),'byteLength':len(b),**({'target':tg} if tg else {})}); B.extend(b); return len(bv)-1
at={}
for key,v in out.items():
    v=v.astype(np.float32); at[key]=len(acc); acc.append({'bufferView':put(v.tobytes(),34962),'componentType':5126,'count':len(v),'type':'VEC%d'%v.shape[1],**({'min':v.min(0).tolist(),'max':v.max(0).tolist()} if key=='POSITION' else {})})
ii=len(acc); acc.append({'bufferView':put(idx.tobytes(),34963),'componentType':5125,'count':idx.size,'type':'SCALAR'})
for g,i in enumerate(J['images']):
    b=io.BytesIO(); fm=i['mimeType'].split('/')[1]; new[g].save(b,fm.upper(),**({} if fm=='png' else {'quality':93})); i['bufferView']=put(b.getvalue())
pr=J['meshes'][0]['primitives'][0]; pr['attributes']=at; pr['indices']=ii; J['accessors']=acc; J['bufferViews']=bv; J['buffers']=[{'byteLength':len(B)}]; save(sys.argv[4],J,B); print('points',n0+len(P),'triangles',len(idx))
