#!/usr/bin/env python3
"""python3 tools/record.py <deck folder> <out dir> [id ...] : records in Vibi (Elliot, eleven_v4, normal speed) the given sentences of the deck's src/story.js,
or those that have no voice/<id>.mp3 yet, and copies the dialogue lines from the storybook. The key is not here: the proxy of the cloud session adds it to requests to api.vibi.pro."""
import sys, json, time, subprocess, os, shutil, urllib.request as u
from concurrent.futures import ThreadPoolExecutor
here = os.path.abspath(sys.argv[1]); out = sys.argv[2]; only = sys.argv[3:]; os.makedirs(out, exist_ok=True)
say, tale = json.loads(subprocess.check_output(['node', '-e', "{const {SAY,TALE}=new Function(require('fs').readFileSync(process.argv[1],'utf8')+';return {SAY,TALE:typeof TALE===`undefined`?{}:TALE}')();const o={};for(const k in SAY)if(!TALE[k])o[k]=(SAY[k][2]||SAY[k][0]).replace(/<[^>]+>/g,'');console.log(JSON.stringify([o,TALE]))}", here+'/src/story.js']))
for k, n in tale.items(): shutil.copy(f'{here}/../alice-looking-glass/voice/{n}.mp3', f'{here}/voice/{k}.mp3')
B, H, V = 'https://api.vibi.pro', {'Content-Type': 'application/json', 'User-Agent': 'curl/8.5.0'}, '8gNL8wXI7PQOc82yBLOg'
def call(p, b=None): return json.load(u.urlopen(u.Request(B+p, data=json.dumps(b).encode() if b else None, headers=H), timeout=30))
def rec(k):
    f = f'{out}/{k}.mp3'
    if os.path.exists(f) and k not in only: return
    text = say[k] if say[k][-1] in '.?!' else say[k]+'.'
    try:
        t = call(f'/v1/text-to-speech/{V}', {'text': text, 'model_id': 'eleven_v4', 'language_code': 'en', 'voice_settings': {'stability': .5, 'speed': 1.0}}); t0 = time.time()
        while time.time()-t0 < 80:
            d = call('/v1/history/'+t['id'])
            if d['status'] in ('completed', 'failed'): break
            time.sleep(2)
        if d['status'] != 'completed': return print(k, d['status'], d.get('error'), flush=True)
        open(f, 'wb').write(u.urlopen(u.Request(d['result']['audio_url'], headers=H), timeout=30).read()); print(k, 'ok', d.get('credits_deducted'), flush=True)
    except Exception as e: print(k, 'ERR', e, getattr(e, 'read', lambda: b'')()[:200], flush=True)
with ThreadPoolExecutor(4) as x: list(x.map(rec, only or [k for k in say if not os.path.exists(f'{here}/voice/{k}.mp3')]))
