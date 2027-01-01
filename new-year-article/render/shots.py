"""The list of photographs for snap.cjs: which figures, where they stand, from where they are seen."""
import json
B = dict(w=2300, h=2497); F = [12, 13, 14, 15, 16, 17]
J = {
 'globe': dict(B, parts=[dict(n='globe')]),
 'cal': dict(B, parts=[dict(n='cal')]),
 'dial': dict(w=2000, h=2277, span=3.5, cy=2.28, tilt=.02, parts=[dict(n='tower', rot=.05)]),
 'clean': dict(B, span=7.6, cy=2.35, parts=[dict(n='clean', hide=[0, 3, 4, 5, 6, 8, 9], dull=1, paint=[[13, '#d9a06a']]), dict(n='bucket', y=1.5, z=.5, s=.95), dict(n='broom', x=2.35, y=.2, z=-.95, s=.92, lean=-.13, rot=.3)]),
 'tree': dict(B, parts=[dict(n='tree', halo=0)]),
 'moroz': dict(B, parts=[dict(n='moroz', halo=0)]),
 'meal': dict(B, parts=[dict(n='meal')]),
 'dolls0': dict(B, parts=[dict(n='dolls0', hide=[0, 1, 8, 9, 17, 18, 19], dull=1)]),
 'tv': dict(w=2300, h=2600, span=8.2, cy=.3, tilt=.06, parts=[dict(n='tv')]),
 'tower': dict(B, parts=[dict(n='tower', t=.4)]),
 'kids': dict(B, parts=[dict(n='kids', halo=0)]),
 'city': dict(B, parts=[dict(n='city', hide=F)]),
 'fw': dict(B, black=1, parts=[dict(n='city', only=F, t=0)]),
 'tree2': dict(B, parts=[dict(n='tree', rot=.42)]),
 'firs': dict(B, parts=[dict(n='firs0', only=[13, 36, 37, 38], dull=1)]),
 'all': dict(B, span=8.9, cy=2.75, tilt=.2, parts=[dict(n='disc', only=[10, 11, 12, 13], s=1.28), dict(n='moroz0', hide=[1, 2], halo=0, x=-1.3, z=-.9, s=.97), dict(n='tree0', hide=[1, 2, 3, 4], halo=0, x=2.0, z=-1.5, s=.8), dict(n='kids0', hide=[0, 8, 9], dull=1, x=1.5, z=1.35, s=.6), dict(n='snowman', dull=1, x=-3.95, z=1.0, s=.74)]),
}
print(json.dumps(J))
