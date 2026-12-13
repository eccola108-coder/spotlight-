"""Preserve a little fine luminance detail, then encode the 12 fps preview."""
from pathlib import Path
import subprocess
from PIL import Image,ImageFilter
import numpy as np
root=Path(__file__).resolve().parents[1]
folder=root/'frames'
media=root/'media'
media.mkdir(exist_ok=True)
for i in range(60):
    src=Image.open(folder/('%03d.png'%(1+i*2))).convert('L')
    clean=Image.open(folder/('c%03d.png'%i)).convert('RGB')
    diff=np.asarray(src,dtype=float)-np.asarray(clean.convert('L'),dtype=float)
    # Retain low-contrast detail but suppress bright fireflies and chromatic noise.
    sharp=clean.filter(ImageFilter.UnsharpMask(radius=1.5,percent=64,threshold=2))
    arr=np.asarray(sharp,dtype=float)+(.072*np.clip(diff,-86,86))[:,:,None]
    Image.fromarray(np.uint8(np.clip(arr,0,255))).save(folder/('p%03d.png'%i))
subprocess.run(['ffmpeg','-loglevel','error','-y','-framerate','12','-i',str(folder/'p%03d.png'),
                '-c:v','libx264','-pix_fmt','yuv420p','-crf','15','-movflags','+faststart',
                str(media/'A-little-hello.mp4')],check=True)
subprocess.run(['ffmpeg','-loglevel','error','-y','-framerate','12','-i',str(folder/'p%03d.png'),
                '-c:v','libwebp_anim','-quality','82','-loop','0',str(media/'Hello.webp')],check=True)
