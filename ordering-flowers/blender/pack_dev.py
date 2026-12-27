"""pack_dev - quick container for development: pack_dev.py bloom.npz transfer.npz out.json"""
import sys, os, json, base64, numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import petalnet as pn, patches
z, t = np.load(sys.argv[1]), np.load(sys.argv[2]); b = lambda a: base64.b64encode(np.ascontiguousarray(a).tobytes()).decode()
S, P, NV, NU = z['net'].shape[:4]
res = {0: (35, 37), 1: (35, 37), 2: (35, 37), 3: (33, 33)}; pt = []
for k in range(4):
    s = patches.shell(pn.ROSE, k, *res[k]); pt.append({n: b(v) for n, v in s.items()})
json.dump(dict(S=S, P=P, NV=NV, NU=NU, half=.17e-3, net=b(z['net'].astype(np.float32)), variant=z['variant'].tolist(), tone=b(z['tone'].astype(np.float32)), patches=pt,
     LV=t['coef'].shape[3], LU=t['coef'].shape[4], K=t['coef'].shape[5], coef=b(t['coef']), vis=b(t['vis']), basis=b(t['basis']), mean=b(t['mean'])), open(sys.argv[3], 'w'))
print(os.path.getsize(sys.argv[3])/1e6, 'MB; triangles', sum(len(np.frombuffer(base64.b64decode(pt[v]['index']), np.uint32))//3 for v in z['variant']))
