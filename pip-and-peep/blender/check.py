"""Non-saving validation for the .blend file. Run from Blender in background mode."""
import bpy
import math
from mathutils import Vector
scene=bpy.context.scene
rig=next(o for o in scene.objects if o.type=='ARMATURE')
p=rig.pose.bones
print('Rig:',len(p),'bones,',len(rig.animation_data.drivers),'drivers,',len(bpy.data.particles),'grooms')
assert len(p)==64
assert len(bpy.data.particles)>10
assert all(d.is_valid for d in rig.animation_data.drivers)
assert len(bpy.data.actions)==3
assert bpy.data.images.get('Pip  •  Cycles portrait').packed_file
assert not bpy.data.texts['Pip_Controls.py'].use_module
exec(bpy.data.texts['Pip_Controls.py'].as_string(),{'__name__':'__main__'})
def update():
    rig.update_tag()
    bpy.context.view_layer.update()
for a,n in zip(list(bpy.data.actions),[120,32,72]):
    bpy.ops.pip.action(choice=a.name)
    assert scene.frame_end==n
    scene.frame_set(1)
    first={q.name:q.matrix.copy() for q in p}
    for t in (n//3,n//2,n,n+1):
        scene.frame_set(t)
        assert all(math.isfinite(x) for q in p for row in q.matrix for x in row)
    delta=max(max(abs(x) for row in (first[q.name]-q.matrix) for x in row) for q in p)
    print(a.name, 'seam delta',round(delta,5))
    assert delta<.001
bpy.ops.pip.action(choice=bpy.data.actions[0].name)
scene.frame_set(25)
bpy.ops.pip.action(choice='copy')
assert rig.animation_data.action.name.startswith('My take')
for key in ('Joy','Wonder','Wink','Soft','Curious','Sleepy'):
    bpy.ops.pip.face(choice=key)
    update()
    print('Expression',key,p['Eye.L'].scale.y,p['Eye.R'].scale.y,p['Jaw'].scale.y)
    if key=='Wink':assert p['Eye.L'].scale.x<.01 and p['Eye.R'].scale.x>.99
bpy.ops.pip.face(choice='key')
for side in ('.L','.R'):
    bpy.ops.pip.grip(side=side)
    grip=p['Grip'+side]
    assert (grip.head-p['Mitten'+side].head).length<1e-4
    grip['IK']=1.
    shoulder=p['Arm'+side].head.copy()
    aim=grip.matrix.copy()
    aim.translation=shoulder+Vector((.35 if side=='.L' else -.35,-.32,-.21))
    grip.matrix=aim
    update()
    err=(grip.head-p['Mitten'+side].head).length
    print(side,'IK target error',err)
    assert err<.001
    grip.location.x+=3
    update()
    reach=(p['Mitten'+side].head-p['Arm'+side].head).length
    print(side,'maximum extension',reach)
    assert reach<.8
print('Rig checks passed')
