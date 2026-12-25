"""The voice-over. Vibi text_to_speech, voice "Gigi - Children's Book Narration", eleven_v4, recorded slowly from the start (never stretched afterwards).
Every recording holds several phrases with pauses between them; this script cuts them, makes them equally loud and puts them one after another.
  python voice.py <folder with t1 t2 toys t4 t5 clock t3 t3a t6 t7 t8 t9 t10a t10b t10c .mp3> <assets> <src>      writes assets/voice.mp3 and src/voice.js (needs ffmpeg, numpy)"""
import subprocess, sys, json, numpy as np
SR = 44100
N = dict(t1=['open', 'star', 'lights', 'bauble', 'snowman', 'stocking', 'snowflake', 'sleigh', 'fireworks'], t2=['close', 'missing', 'm-train', 'm-doll', 'm-horse', 'm-bear'],
         toys=['bear', 'doll', 'train', 'horse', 'ball', 'plane', 'soldier', 'jack'], t4=['where', 'c-tree', 'c-chair', 'c-box', 'c-next', 'c-behind', 'c-front'],
         t5=['doing', 'p-ski', 'p-skate', 'p-man', 'p-gift', 'p-sing'], clock=['time']+[f'h{n}' for n in range(1, 11)],
         t3=['order', 'month']+[f'q{n}' for n in range(1, 7)], t3a=[f'a{n}' for n in range(1, 7)], t6=['often', 'milk', 'biscuits', 'guitar', 'tv', 'happy'], t7=['howmany'] + ['n-'+k for k in 'tangerines sugar lemons butter pineapples milk tomatoes flour'.split()], t8=['bobtim', 'taller', 'bigger', 'happier', 'smaller', 'funnier'], t9=['rules', 'r-lights', 'r-hat', 'r-gifts', 'r-choc', 'r-thanks'],
         t10a=['mine']+[f'y0{i}' for i in range(12)], t10b=[f'y{r}{i}' for r in (1, 2, 3) for i in range(3)], t10c=[f'y{r}{i}' for r in (4, 5, 6) for i in range(3)]+['midnight'])

def load(f): return np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', f, '-ac', '1', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True, check=True).stdout, 'f4').copy()
def phrases(x, gap=.55, th=.012):
    """begin and end of every phrase: the pauses between them are longer than gap"""
    w = int(.02*SR); on = np.where(np.sqrt(np.convolve(x*x, np.ones(w)/w, 'same')) > th)[0]; cut = np.where(np.diff(on) > gap*SR)[0]
    return [(a/SR, b/SR) for a, b in zip(on[np.r_[0, cut+1]], on[np.r_[cut, len(on)-1]]) if b-a > .12*SR]

if __name__ == '__main__':
    src, assets, js = sys.argv[1:4]; out, at, pos, gap = [], {}, 0, np.zeros(int(.12*SR), 'f4')
    for f, names in N.items():
        x = load(f'{src}/{f}.mp3'); s = phrases(x); s = s if f != 't10c' or len(s) == len(names) else s[:len(names)-1]+[(s[len(names)-1][0], s[-1][1])]; assert len(s) == len(names), (f, len(s), len(names))
        for (a, b), n in zip(s, names):
            q = x[max(0, int((a-.05)*SR)):min(len(x), int((b+.22)*SR))].copy(); k = int(.012*SR); q[:k] *= np.linspace(0, 1, k); k = int(.16*SR); q[-k:] *= np.linspace(1, 0, k)**1.5
            q *= min(.13/np.sqrt(np.mean(q[np.abs(q) > .02]**2)), .93/np.abs(q).max()); at[n] = [round(pos/SR, 3), round(len(q)/SR, 3)]; out += [q, gap]; pos += len(q)+len(gap)
    y = np.concatenate(out).astype('f4'); subprocess.run(['ffmpeg', '-y', '-v', 'error', '-f', 'f32le', '-ar', str(SR), '-ac', '1', '-i', '-', '-ar', '24000', '-codec:a', 'libmp3lame', '-b:a', '40k', f'{assets}/voice.mp3'], input=y.tobytes(), check=True)
    open(f'{js}/voice.js', 'w').write('/* Where each phrase stands in assets/voice.mp3: [start, length] in seconds. Written by models/voice.py. */\nexport const CLIPS = '+json.dumps(at, separators=(', ', ': '))+';\n'); print(len(at), 'phrases', round(len(y)/SR, 1), 's')
