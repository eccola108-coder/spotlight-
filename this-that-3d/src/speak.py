"""Generate offline English clips with Piper and an en_GB-alba-medium voice."""
from piper_tts import PiperVoice,SynthesisConfig
from pathlib import Path
import json,wave,io,sys,subprocess
root=Path(__file__).parent
out=root/'voices'
out.mkdir(exist_ok=True)
voice=PiperVoice.load(sys.argv[1])
config=SynthesisConfig(length_scale=1.19,noise_scale=.39,noise_w_scale=.27)
def say(f,s):
 dest=out/(str(f)+'.mp3')
 if dest.exists():return
 buf=io.BytesIO()
 with wave.open(buf,'wb') as w: voice.synthesize_wav(s.replace('TVs','tee vees').replace('TV','tee vee'),w,syn_config=config)
 subprocess.run(['ffmpeg','-loglevel','error','-i','pipe:0','-af','apad=pad_dur=0.2','-b:a','64k',str(dest)],input=buf.getvalue(),check=True)
 print(f,s,flush=True)
words=json.loads((root/'words.json').read_text())
for j,d in enumerate(['this','that','these','those']):
 say('d'+str(j),d.capitalize()+'.')
 say('q'+str(j),'What '+('is' if j<2 else 'are')+' '+d+'?')
 for i,(one,many,ru,rus,a) in enumerate(words):
  say(str(j)+'-'+str(i),d.capitalize()+(' is '+a+' '+one if j<2 else ' are '+many)+'.')
