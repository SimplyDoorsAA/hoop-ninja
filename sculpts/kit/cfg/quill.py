from folk import *
HEIGHT=1.81; MID=[0,.92,0]; WIDE=1.15; CUBE=.018; SMOOTH=8
PIV,STICKS=frame(dict(trunk=[0,.98,-.02],head=[0,1.475,-.02],skirt=[0,.95,-.02],armL=[.185,1.38,-.03],foreL=[.295,1.13,-.03],handL=[.322,.89,-.005],fingL=[.345,.81,.0],tipL=[.34,.768,.0],thumbL=[.30,.84,.0]),(.075,.06),.15)
def after(c):
    x,y,z=c.P.T; r=np.hypot(x,z+.01); collar=(y<1.535)&(np.hypot(x,z+.03)>.085)&(z<.06); head=np.where((y>1.535)|((y>1.505)&(z>.055)),1,sm(1.45,1.53,y)*~collar)
    arms=c.F[:,[c.ix[k] for k in('armL','armR','foreL','foreR','handL','handR')]].sum(1)<.5; coat=(np.abs(x)>.115)|(z<-.085)|(z>.10); skirt=arms*coat*(y<.93)*(y>.30)*sm(.93,.4,y)
    finish(c,PIV,head,[('skirt',skirt)],thumb=(.315,.86,.0))
    smooth(c,5)
