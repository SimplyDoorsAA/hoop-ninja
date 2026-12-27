from folk import *
HEIGHT=1.70; MID=[0,.86,0]; WIDE=1.1; CUBE=.018; SMOOTH=8
PIV,STICKS=frame(dict(trunk=[0,.98,-.02],head=[0,1.40,-.02],skirt=[0,.95,-.02],armL=[.165,1.29,-.04],foreL=[.275,1.03,-.035],handL=[.305,.86,.0],fingL=[.328,.79,.0],tipL=[.325,.748,.0],thumbL=[.29,.82,.0]),(.075,.065),.15)
def after(c):
    x,y,z=c.P.T; a=c.vc.max(1)-c.vc.min(1); grey=(c.vc.min(1)>95)&(a<45)   # her hair: pale and without colour
    r=np.hypot(x,z+.01); hood=(z<-.02)&(y<1.45)&~grey; face=np.where((y>1.42)|((y>1.385)&(z>.055)&(np.abs(x)<.09)),1,sm(1.33,1.42,y)*sm(.13,.09,r))*~hood; low=sm(1.24,1.43,y)*(y>1.2)*(r<.19); hair=grey*low; head=np.maximum(face,hair)
    arms=c.F[:,[c.ix[k] for k in('armL','armR','foreL','foreR','handL','handR')]].sum(1)<.5; skirt=arms*(y<.92)*(y>.055)*sm(.92,.2,y)
    finish(c,PIV,head,[('skirt',skirt)],thumb=(.302,.83,.0))
    smooth(c,5)
