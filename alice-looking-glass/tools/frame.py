# Gilded looking-glass frame, drawn as a height map and lit from the top left,
# then given ink lines and paper grain so that it sits with the watercolours.
import sys, numpy as np
from scipy.spatial import cKDTree
from scipy.ndimage import gaussian_filter as G, zoom
from PIL import Image
out = sys.argv[1]
S = 1.6                          # pixels per stage unit
OW, OH, R = 860, 690, 190        # opening
W = 92                           # width of the moulding
PAD = 60                         # room for shadow and crest
w, h = int((OW+2*W+2*PAD)*S), int((OH+2*W+2*PAD)*S)
yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
X = xx/S-(OW/2+W+PAD); Y = yy/S-(OH/2+W+PAD)
# signed distance to the opening (rounded rectangle)
qx, qy = np.abs(X)-(OW/2-R), np.abs(Y)-(OH/2-R)
d = np.hypot(np.maximum(qx,0),np.maximum(qy,0))+np.minimum(np.maximum(qx,qy),0)-R
# the middle line of the moulding, by arc length, starting at the bottom centre
def ring(off, n=24000):
    r=R+off; a=OW/2-R; b=OH/2-R
    segs=[]
    def line(p,q,m): t=np.linspace(0,1,m,endpoint=False)[:,None]; segs.append(np.array(p)*(1-t)+np.array(q)*t)
    def arc(c,a0,a1,m): t=np.linspace(a0,a1,m,endpoint=False); segs.append(np.stack([c[0]+r*np.cos(t),c[1]+r*np.sin(t)],1))
    H=np.pi/2; m=n//8
    line((0,b+r),(a,b+r),m); arc((a,b),H,0,m); line((a+r,b),(a+r,-b),m); arc((a,-b),0,-H,m)
    line((a,-b-r),(-a,-b-r),2*m); arc((-a,-b),-H,-2*H,m); line((-a-r,-b),(-a-r,b),m); arc((-a,b),2*H,H,m); line((-a,b+r),(0,b+r),m)
    p=np.concatenate(segs); L=np.r_[0,np.cumsum(np.hypot(*np.diff(np.r_[p,p[:1]],axis=0).T))]
    return p, L[:-1], L[-1]
def even(off, n):                # n points evenly along the ring, with tangents
    p,s,L=ring(off); t=(np.arange(n)+.5)/n*L
    i=np.searchsorted(s,t).clip(1,len(p)-1); q=p[i]; g=p[(i+3)%len(p)]-p[i-3]; g/=np.hypot(*g.T)[:,None]
    return q,g,t/L
u = d/W
Hh = np.full(d.shape,-1.,np.float32); inside=(u>0)&(u<1)
def bump(c, r): return np.sqrt(np.clip(1-((u-c)/r)**2,0,1))
base = 4*np.ones_like(d)
base = np.maximum(base, 13*bump(.055,.055)+4)                 # inner lip
base = np.maximum(base, 12*bump(.935,.065)+3)                 # outer lip
base = np.maximum(base, 19*np.clip(1-((u-.58)/.27)**2,0,1)**.7+4)  # big round moulding
Hh = np.where(inside, base, 0)
line = np.zeros_like(d)
def stamp(q, half, fn):          # draw a small shape around the point q
    cx=(q[0]+OW/2+W+PAD)*S; cy=(q[1]+OH/2+W+PAD)*S; m=int(half*S)+2
    x0,x1=max(int(cx)-m,0),min(int(cx)+m,w); y0,y1=max(int(cy)-m,0),min(int(cy)+m,h)
    s=np.s_[y0:y1,x0:x1]; fn(s, X[s]-q[0], Y[s]-q[1])
# pearls
for q,g,_ in zip(*even(.21*W, 158)):
    def f(s,x,y,r=7.6):
        z=np.sqrt(np.clip(r*r-x*x-y*y,0,None)); Hh[s]=np.where(x*x+y*y<r*r, np.maximum(Hh[s],5+z*1.25), Hh[s])
    stamp(q,9,f)
# laurel leaves climbing both sides from the bottom to the top
N=132
for side in (-1,1):
    for q,g,t in zip(*even((.58+.105*side)*W, N)):
        up = 1 if t<.5 else -1               # both garlands run upwards
        nrm=np.array([-g[1],g[0]]); c=q-(OW*0)
        outw=np.sign(np.dot(nrm,q))*side
        ang=np.deg2rad(27)
        ax=(g*up)*np.cos(ang)+nrm*outw*np.sin(ang); ay=np.array([-ax[1],ax[0]])
        def f(s,x,y,L=17.5,B=7.6):
            a=(x*ax[0]+y*ax[1])/L; b=(x*ay[0]+y*ay[1])/B
            wd=np.clip(1-np.abs(a)**1.7,0,1)**.8
            e=1-(b/np.maximum(wd,1e-3))**2
            m=(np.abs(a)<1)&(e>0)
            z=15.5+9*np.sqrt(np.clip(e,0,1))-3.6*np.exp(-(b/.16)**2)+4.5*a
            Hh[s]=np.where(m, np.maximum(Hh[s],z), Hh[s])
        stamp(q,20,f)
# rosettes: the middles of the four sides and the four corners
k=R/np.sqrt(2)
mid=.56*W
spots=[((0,-OH/2-mid),44,8),((0,OH/2+mid),40,8),((-OW/2-mid,0),36,8),((OW/2+mid,0),36,8)]
c=(R+mid)/np.sqrt(2)
for sx in(-1,1):
    for sy in(-1,1): spots.append(((sx*(OW/2-R+c),sy*(OH/2-R+c)),35,8))
gem=np.zeros(d.shape,bool)
for q,r,n in spots:
    def f(s,x,y):
        rr=np.hypot(x,y)/r; th=np.arctan2(y,x)
        for ring_,(ro,ph,hh) in enumerate([(1.,0,27),(.74,np.pi/n,33)]):
            pet=np.abs(np.cos((th+ph)*n/2)); edge=ro*(.72+.28*pet**.7)
            e=1-(rr/edge)**2
            z=hh+8*np.sqrt(np.clip(e,0,1))*(.45+.55*pet)-5*(1-pet)-3*(1-rr)
            Hh[s]=np.where(rr<edge, np.maximum(z,Hh[s]*0), Hh[s])
        e=1-(rr/.40)**2; Hh[s]=np.where(e>0,38+13*np.sqrt(np.clip(e,0,1)),Hh[s])
        e=1-(rr/.29)**2; gem[s]|=e>0; Hh[s]=np.where(e>0,44+15*np.sqrt(np.clip(e,0,1)),Hh[s])
    stamp(q,r+3,f)
body=(Hh>0.5)
Hs=G(Hh,.9)
gy,gx=np.gradient(Hs,1/S)
nz=1/np.sqrt(1+gx*gx+gy*gy); nx,ny=-gx*nz,-gy*nz
l=np.array([-.52,-.66,.54]); l/=np.hypot(np.hypot(l[0],l[1]),l[2])
dif=np.clip(nx*l[0]+ny*l[1]+nz*l[2],0,1)
hv=l+np.array([0,0,1]); hv/=np.sqrt((hv**2).sum()); spec=np.clip(nx*hv[0]+ny*hv[1]+nz*hv[2],0,1)**26
occ=np.clip((G(Hh,7)-Hh)/16,0,1)                    # dark in the hollows
v=.16+.80*dif-.42*occ+.10*np.clip(-ny,0,1)
rng=np.random.default_rng(5)
wash=G(rng.standard_normal((h,w)).astype(np.float32),26); wash/=wash.std()
grain=G(rng.standard_normal((h,w)).astype(np.float32),.9); grain/=grain.std()
v=np.clip(v+.030*wash+.022*grain,0,1)
stops=np.array([0,.2,.42,.62,.8,1.]); 
gold=np.array([[74,46,26],[128,84,38],[186,134,62],[218,174,96],[240,210,140],[252,238,196]],float)
blue=np.array([[34,46,84],[48,68,120],[74,100,160],[112,140,194],[164,186,222],[232,240,252]],float)
ramp=lambda t,c: np.stack([np.interp(t,stops,c[:,i]) for i in range(3)],-1)
col=np.where(gem[...,None],ramp(v,blue),ramp(v,gold))
col=col+(np.array([255,250,232])-col)*np.clip(spec*.75,0,1)[...,None]
# ink
step=np.hypot(*np.gradient(G(Hh,.7),1/S)); ink=np.clip((step-2.3)/3.2,0,1)
edge=G(body.astype(np.float32),1.1); ink=np.maximum(ink,np.clip(1-np.abs(edge-.62)/.34,0,1)*body)
ink*=np.clip(.78+.16*G(wash,2)+.08*grain,.35,1)
col=col*(1-.72*ink[...,None])+np.array([58,36,28])*.72*ink[...,None]
a=np.clip(G(body.astype(np.float32),.8)*1.9-.45,0,1)
# soft shadow on the wall, down and to the right
sh=np.roll(G(((d>0)&(d<W)|body).astype(np.float32),15*S/1.6),(int(13*S),int(8*S)),(0,1))*.50*(d>-2)
shin=np.roll(G((d>0).astype(np.float32),9),(int(9*S),int(5*S)),(0,1))*.55*(d<=1)     # on the glass
sh=np.maximum(sh,shin)
A=a+sh*(1-a); C=(col*a[...,None]+np.array([26,30,56])*(sh*(1-a))[...,None])/np.maximum(A,1e-4)[...,None]
im=Image.fromarray(np.dstack([C.clip(0,255),A*255]).astype(np.uint8),'RGBA')
im.save(f'{out}/mirror.webp',quality=88,method=6,alpha_quality=90)
print(im.size, 'stage size', w/S, h/S)
im2=Image.new('RGBA',im.size,(91,120,173,255)); im2.alpha_composite(im); im2.convert('RGB').save(sys.argv[2])
