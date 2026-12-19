# Pencil handwriting on the blank label of the blending ad: the name the couple gave their wine.
import numpy as np, cv2
from PIL import Image, ImageDraw, ImageFont
import sys; sys.path.insert(0,'../../tipo')
from kit import CAVEAT
src=Image.open('ensamble.jpg').convert('RGB').resize((1080,1350),Image.LANCZOS)
im=np.array(src).astype(np.float32)
# label as measured: x 700-852, y 686-947, tilted about -2 deg; bottle body x 690-870 (centre 780, radius 90)
LX0,LX1,LY0,LY1=700,852,686,947; CX,R=780,90
S=4                                                   # draw at 4x for clean pencil strokes
W,H=(LX1-LX0)*S,(LY1-LY0)*S
can=Image.new('L',(W,H),0); d=ImageDraw.Draw(can)
def cav(sz,w=500):
    f=ImageFont.truetype(CAVEAT,sz*S); f.set_variation_by_axes([w]); return f
lines=[('Tinto de',cav(30,450),0),('Pau y Toño',cav(36,600),2),('60 · 30 · 10',cav(25,450),-3),("enero '27",cav(24,450),4)]
y=48*S
for txt,f,dx in lines:
    w=d.textlength(txt,font=f); d.text(((W-w)/2+dx*S,y),txt,font=f,fill=255,anchor='ls'); y+=f.size*1.18
print('text block height (1x):', y/S)
a=np.array(can).astype(np.float32)/255
# graphite: broken, grainy strokes
rng=np.random.default_rng(4)
grain=cv2.GaussianBlur(rng.random((H,W)).astype(np.float32),(0,0),1.2)
a=a*np.clip(0.55+0.9*(grain-0.5)*2.2+0.35,0.35,1.0)
a=cv2.GaussianBlur(a,(0,0),0.9)
# cylinder: label x on the bottle maps by x = CX + R sin(arc/R)
xs=np.arange(LX0,LX1,1/S)[:W]
arc=R*np.arcsin(np.clip((xs-CX)/R,-0.999,0.999)); arc0=R*np.arcsin((LX0-CX)/R); arc1=R*np.arcsin((LX1-CX)/R)
u=(arc-arc0)/(arc1-arc0)*(W-1)
mapx=np.tile(u.astype(np.float32),(H,1)); mapy=np.tile(np.arange(H,dtype=np.float32)[:,None],(1,W))
a=cv2.remap(a,mapx,mapy,cv2.INTER_LINEAR)
# tilt to match the crooked label
M=cv2.getRotationMatrix2D((W/2,H/2),2.0,1.0); a=cv2.warpAffine(a,M,(W,H))
a=cv2.resize(a,(LX1-LX0,LY1-LY0),interpolation=cv2.INTER_AREA)
# graphite colour, multiplied onto the paper so the label's own light and shade stay
gra=np.array([62,60,60],np.float32)/255
reg=im[LY0:LY1,LX0:LX1]
reg=reg*(1-a[...,None]*0.82)+reg*gra[None,None,:]*(a[...,None]*0.82)
im[LY0:LY1,LX0:LX1]=reg
Image.fromarray(np.clip(im,0,255).astype(np.uint8)).save('ensamble-escrita.jpg',quality=95)
