"""python go.py OUT room:stop ... [--w 1920 --s 96]"""
import sys, time, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import lib
args = sys.argv[1:]
def opt(n, d):
    if n in args:
        i = args.index(n); v = args[i + 1]; del args[i:i + 2]; return type(d)(v)
    return d
w = opt('--w', 1920); s = opt('--s', 96); cut = opt('--cut', '')      # --cut x0,x1,y0,y1 : only a part (fractions, y from below)
out = args.pop(0)
import rooms
for a in args:
    r, k = a.split(':')
    t = time.time()
    lib.reset()
    b = k.endswith('b')          # 0b = the same moment with the blanket a little higher (breathing)
    rooms.ROOMS[r](int(k[0]), **({'breath': 1.0} if b else {}))
    lib.render(f'{out}/{r}-{k}.png', w, w * 2 // 3, s, border=tuple(map(float, cut.split(','))) if cut else None)
    print('DONE', a, round(time.time() - t), flush=True)
