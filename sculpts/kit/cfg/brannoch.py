from folk import *
HEIGHT=1.82; MID=[0,.92,0]; WIDE=1.15; CUBE=.018; SMOOTH=8
PIV,STICKS=frame(dict(trunk=[0,.98,-.02],head=[0,1.52,-.03],plait=[0,1.44,.13],skirt=[0,.93,.06],armL=[.235,1.42,-.045],foreL=[.35,1.12,-.035],handL=[.355,.89,.015],fingL=[.393,.80,.02],tipL=[.385,.757,.02],thumbL=[.31,.84,.02]),(.085,.06),.19)
def after(c):
    x,y,z=c.P.T; r=np.hypot(x,z+.03); beard=(z>.055)&(np.abs(x)<.105)&(y>1.36)
    head=np.where(beard,sm(1.36,1.42,y),sm(1.475,1.57,y+.3*np.clip(z,-.05,.12))*np.where(y>1.56,1,sm(.15,.11,r))); pl=(np.abs(x)<.04)&(z>.135)&(y>1.2)&(y<1.47)
    skirt=(c.F[:,[c.ix[k] for k in('armL','armR','foreL','foreR','handL','handR')]].sum(1)<.5)*(y<.93)*(y>.40)*(z>.085-.25*np.maximum(np.abs(x)-.19,0)/.08)*sm(.93,.45,y)
    finish(c,PIV,head,[('plait',pl*sm(1.47,1.42,y)),('skirt',skirt)],thumb=(.335,.85,.0))
    smooth(c,5)
