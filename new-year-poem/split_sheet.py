# python3 split_sheet.py sheet.png cols rows name1 name2 ...  finds the white gutters and saves clean panels into panels/ (then run prepare_art.py panels)
import os, sys, numpy as np
from PIL import Image
os.makedirs('panels',exist_ok=True); f,c,r=sys.argv[1],int(sys.argv[2]),int(sys.argv[3]); names=sys.argv[4:]
im=Image.open(f).convert('RGB'); a=np.asarray(im).astype(int).min(axis=2); H,W=a.shape
def cuts(line,n,L):
    out=[0]
    for i in range(1,n):
        m=L*i//n; w=L//(n*8); s=[j for j in range(m-w,m+w) if line[j]]
        assert s,('no gutter',i,n); out+= [min(s)-3,max(s)+4]
    return out+[L]
xs=cuts((a>225).mean(axis=0)>.9,c,W); ys=cuts((a>225).mean(axis=1)>.9,r,H); print(xs,ys)
for k,n in enumerate(names):
    i,j=k%c,k//c; p=im.crop((xs[2*i],ys[2*j],xs[2*i+1],ys[2*j+1])); p.save(f'panels/{n}.png'); print(n,p.size)
