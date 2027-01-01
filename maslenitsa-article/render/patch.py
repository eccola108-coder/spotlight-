"""Opens the camera of the teacher's own deck "Happy Maslenitsa!": python patch.py Happy_Maslenitsa.html -> live.html for snap.cjs."""
import sys
c=open(sys.argv[1],errors='surrogateescape').read()
a='return n.setAnimationLoop(y),{go(w){'
assert c.count(a)==1
shot='''return n.setAnimationLoop(y),{table:()=>_x,shot(k,q){n.setAnimationLoop(null);for(const j in g)g[j].group.visible=!1;g[k]||(g[k]=hA(k),a.add(g[k].group));g[k].group.visible=!0;c=k;
let x=g[k],[S,I,E,L,F]=_x[k];n.setPixelRatio(1);n.setSize(q.w,q.h,!1);let asp=q.w/q.h;L=L+(q.tilt||0);x.group.rotation.y=F+(q.rot||0);if(q.pre)q.pre(x.group);x.group.children.forEach((o,i)=>{if(o.vis0===undefined)o.vis0=o.visible;o.visible=o.vis0&&!(q.hide||[]).includes(i)});{const A=x.group.rotation.y,V=x.group.position.constructor;n.clippingPlanes=(q.clip||[]).map(([X,Y,Z,C])=>({normal:new V(X*Math.cos(A)+Z*Math.sin(A),Y,-X*Math.sin(A)+Z*Math.cos(A)),constant:C}))}x.anim.forEach(Q=>Q(q.t||1.5));
l.position.set(0,20*nt(L),20*_t(L));l.lookAt(0,0,0);let span=q.span||Math.max(S,I/asp),cy=(q.cy===undefined?E:q.cy),cx=q.cx||0;
l.top=cy+span/2;l.bottom=cy-span/2;l.left=cx-span*asp/2;l.right=cx+span*asp/2;l.updateProjectionMatrix();n.render(a,l);return s.toDataURL("image/png")},go(w){'''
c=c.replace(a,shot)
b='world.go(scene);\n }catch'
assert c.count(b)==1
c=c.replace(b,'world.go(scene);window.world=world;\n }catch')
open('live.html','w',errors='surrogateescape').write(c)
