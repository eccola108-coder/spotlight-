import sys
from PIL import Image
import numpy as np,oidn as od
d=od.NewDevice()
od.CommitDevice(d)
def clean(src,dst):
 a=np.ascontiguousarray(np.array(Image.open(src).convert('RGB')).astype('float32')/255)
 h,w,_=a.shape
 f=od.NewFilter(d,'RT')
 b=np.empty_like(a)
 for k,t in [('color',a),('output',b)]:od.SetSharedFilterImage(f,k,t,od.FORMAT_FLOAT3,w,h)
 od.CommitFilter(f);od.ExecuteFilter(f);print(od.GetDeviceError(d));od.ReleaseFilter(f)
 Image.fromarray(np.uint8(np.clip(b,0,1)*255)).save(dst)
from pathlib import Path
root=Path(__file__).resolve().parents[1]
folder=root/'frames'
if 'poster' in sys.argv:
 clean(folder/'poster.png',root/'media'/'Portrait.png')
else:
 for i in range(60):
  src=folder/('%03d.png'%(1+i*2))
  if not src.exists():raise FileNotFoundError(src)
  clean(src,folder/('c%03d.png'%i))
