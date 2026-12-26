"""robe.py: joints for a robed guardian without legs, shared by several. Places are read off a drawing 2 m tall; K brings them to the game's size; ZS moves the body so that it stands over its own middle."""
import numpy as np
sm=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
def side(d): return {**d,**{k[:-1]+'R':[-v[0],v[1],v[2]] for k,v in d.items() if k.endswith('L')}}
def frame(K,p,tip,thick=(.13,.09,.07,.06),trunk=.17,skirt=.2):
    p=side(p); t=side(dict(tipL=tip)); u=lambda v:[x*K for x in v]
    s=dict(skirt=[([0,.12,0],[0,p['skirt'][1]-.08,0],skirt)],trunk=[([0,p['trunk'][1]+.06,0],[0,p['armL'][1]-.03,0],trunk)],head=[(p['head'],[0,p['head'][1]+.2,p['head'][2]],.1)])
    for e in 'LR': s.update({'arm'+e:[(p['arm'+e],p['fore'+e],thick[1])],'fore'+e:[(p['fore'+e],p['hand'+e],thick[2]),(p['hand'+e],t['tip'+e],thick[3])]})
    return {k:u(v) for k,v in p.items()},{k:[(u(a),u(b),r*K) for a,b,r in l] for k,l in s.items()}
def hem(c,y,top,low=.05,part=.92):   # the robe follows the hem joint more the lower it is
    g=sm(top,low,y)**1.3*part; i,j=c.ix['skirt'],c.ix['hem']; c.F[:,j]+=c.F[:,i]*g; c.F[:,i]*=1-g
def give(c,m,k,w=1.):   # the points where m is above 0 go over to joint k, by that share
    m=np.asarray(m,float)*w; c.F[:]*=(1-m)[:,None]; c.F[:,c.ix[k]]+=m
def split(c,g):   # g: which part each point is in. A triangle goes with the part most of its points are in; points on the border are doubled, so that a part can come off cleanly. Returns the part of each point
    I=c.I; t=np.sort(g[I],1)[:,1]; key=I*16+t[:,None]; u,inv=np.unique(key.ravel(),return_inverse=True); v=u//16; c.P,c.N,c.UV,c.F,c.vc=c.P[v],c.N[v],c.UV[v],c.F[v],c.vc[v]; c.I=inv.reshape(-1,3); print('doubled',len(v)-len(g)); return u%16
