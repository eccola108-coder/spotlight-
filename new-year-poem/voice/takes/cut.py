"""Cuts the recorded verses into lines L01…L20 and words W01…W12: the pace as recorded, never stretched (stretching makes a voice echo), even loudness, word timings. Needs ffmpeg."""
import subprocess,numpy as np,json,os,sys
from takes import T
SR=44100; os.chdir(os.path.dirname(os.path.abspath(__file__))); OUT='..'; tm={}
dec=lambda f:np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i',f,'-ac','1','-ar',str(SR),'-f','f32le','-'],capture_output=True).stdout,np.float32)
for k,t in T.items():
    x=dec(k+'.mp3'); h=SR//200; n=len(x)//h; e=np.sqrt((x[:n*h].reshape(n,h)**2).mean(1)); e=np.convolve(e,np.ones(3)/3,'same'); th=max(np.percentile(e,95)*.02,1e-4); L=t['lines']
    for i,(id,ws) in enumerate(zip(t['ids'],L)):
        lo=L[i-1][-1][1] if i else 0; hi=L[i+1][0][0] if i+1<len(L) else n/200
        a=int(ws[0][0]*200); 
        while a>max(int(lo*200)+2,int(ws[0][0]*200)-60,1) and e[a-1]>th: a-=1
        b=min(int(ws[-1][1]*200),n-1)
        end=min(int(hi*200)-4,int(ws[-1][1]*200)+110,n-1)
        while b<end and e[b:min(b+30,end)].max(initial=0)>th: b+=1  # a final k, t or d comes after a tiny silence: keep it
        a=max(0,a-8); b=min(n,b+8); y=x[a*h:b*h].copy(); f=int(.012*SR); y[:f]*=np.linspace(0,1,f); g=int(.03*SR); y[-g:]*=np.linspace(1,0,g)
        open('t.raw','wb').write(y.astype(np.float32).tobytes())
        r=np.sqrt((y[np.abs(y)>.01]**2).mean()); gain=min(.12/r,.85*1/np.abs(y).max())
        subprocess.run(['ffmpeg','-v','error','-y','-f','f32le','-ar',str(SR),'-ac','1','-i','t.raw','-af',f'volume={gain},adelay=40,apad=pad_dur=0.12','-ar',str(SR),'-b:a','80k',f'{OUT}/{id}.mp3'],check=True)
        t0=a/200; q=[[round(max(0,p-t0+.04),2),round(z-t0+.04,2)] for p,z in ws]
        if id[0]=='L': tm[id]=q
        print(id,'cut %.2f-%.2f'%(a/200,b/200),'edge',round(e[a]/th,1),round(e[min(b,n-1)]/th,1),'w/s %.2f'%(len(ws)/(q[-1][1]-q[0][0])),'len %.2f'%((b-a)/200+.16))
json.dump(tm,open(OUT+'/timings.json','w')); os.remove('t.raw')
