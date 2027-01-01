"""Opens the scenes of the teacher's own deck "Happy New Year!": python patch.py Happy_New_Year.html -> live.html for snap.cjs."""
import sys
c = open(sys.argv[1], errors='surrogateescape').read()
a = 'return n.setAnimationLoop(y),{go(w){'
assert c.count(a) == 1
# world.lab: the renderer, the scene, the camera, the library, the camera table and the builder of the ten scenes; scenes.js does the rest
c = c.replace(a, 'return n.setAnimationLoop(y),{lab:()=>{n.setAnimationLoop(null);for(const j in g)g[j].group.visible=!1;return{gl:n,all:a,cam:l,T:se,table:cx,make:JT,canvas:s}},go(w){')
b = 'world.go(scene);\n }catch'
assert c.count(b) == 1
c = c.replace(b, 'world.go(scene);window.world=world;\n }catch')
open('live.html', 'w', errors='surrogateescape').write(c)
