"""Optional Blender 4.3 sidebar. Run once in the file's Text Editor.
No timers, file access or automatic registration on open.
"""
import bpy
from bpy.props import StringProperty

def actor():
    return next((o for o in bpy.context.scene.objects if o.type == 'ARMATURE'
                 and o.data.name.startswith('Pip  •')), None)

def paths():
    return ['Blink.L','Blink.R','Squint.L','Squint.R','Pupil.L','Pupil.R','Open','Grin']

# left lid, right lid, left squint, right squint, dilation, jaw, smile
recipes = {
    'Soft': (0,0,0,0,.5,0,.38),
    'Wink': (1,0,0,.1,.56,.27,.87),
    'Joy': (1,1,0,0,.5,.92,1),
    'Wonder': (0,0,0,0,.88,.79,.07),
    'Sleepy': (.48,.48,.29,.29,.34,.06,.22),
    'Curious': (0,0,.1,.24,.68,0,.45)
}

class PIP_OT_action(bpy.types.Operator):
    bl_idname='pip.action'
    bl_label='Select motion or copy active take'
    bl_options={'REGISTER','UNDO'}
    choice: StringProperty()

    def execute(self, context):
        rig=actor()
        scene=context.scene
        if self.choice=='copy':
            original=rig.animation_data.action
            if original is None:
                return {'CANCELLED'}
            action=original.copy()
            if action.asset_data: action.asset_clear()
            action.name='My take'
            action.use_fake_user=True
            rig.animation_data.action=action
        else:
            action=bpy.data.actions.get(self.choice)
            if action is None: return {'CANCELLED'}
            rig.animation_data.action=action
            scene.frame_start=1
            scene.frame_end=int(action.frame_range[1])-1
            for side in ['.L','.R']:
                rig.pose.bones['Grip'+side]['IK']=0.
                rig.pose.bones['Head']['Squint'+side]=0.
                rig.pose.bones['Head']['Pupil'+side]=.5
            scene.frame_set(1)
        return {'FINISHED'}

class PIP_OT_face(bpy.types.Operator):
    bl_idname='pip.face'
    bl_label='Apply expression or insert face keys'
    bl_options={'REGISTER','UNDO'}
    choice: StringProperty()
    def execute(self,context):
        rig=actor()
        p=rig.pose.bones['Head']
        if self.choice=='key':
            for key in paths():
                p.keyframe_insert(data_path='["'+key+'"]',group='Expressions')
            for n in ('Look','Lip.L','Lip.R','Brow.L','Brow.R'):
                for path in ('location','rotation_euler'):
                    rig.pose.bones[n].keyframe_insert(data_path=path,group=n)
        else:
            a,b,c,d,e,g,h=recipes[self.choice]
            for k,v in zip(paths(),(a,b,c,d,e,e,g,h)):
                p[k]=float(v)
            rig.update_tag()
            context.view_layer.update()
        return {'FINISHED'}

class PIP_OT_grip(bpy.types.Operator):
    bl_idname='pip.grip'
    bl_label='Move IK target to current wrist'
    bl_options={'REGISTER','UNDO'}
    side: StringProperty()
    def execute(self,context):
        rig=actor()
        pb=rig.pose.bones
        handle=pb['Grip'+self.side]
        handle.matrix=pb['Mitten'+self.side].matrix.copy()
        context.view_layer.update()
        return {'FINISHED'}

class PIP_PT_board(bpy.types.Panel):
    bl_label='Pip & Peep'
    bl_space_type='VIEW_3D'
    bl_region_type='UI'
    bl_category='Pip'
    @classmethod
    def poll(cls,context):
        return actor() is not None
    def draw(self,context):
        ui=self.layout
        rig=actor()
        pb=rig.pose.bones
        box=ui.box()
        box.label(text='Motion library',icon='ACTION')
        for action in bpy.data.actions:
            if action.name.startswith(('01   •','02   •','03   •','My take')):
                box.operator('pip.action',text=action.name,depress=action==rig.animation_data.action).choice=action.name
        box.operator('pip.action',text='Duplicate take',icon='DUPLICATE').choice='copy'
        box=ui.box()
        box.label(text='Expressions',icon='SHAPEKEY_DATA')
        grid=box.grid_flow(columns=2,align=True)
        for label in recipes:
            grid.operator('pip.face',text=label).choice=label
        for key in paths():
            box.prop(pb['Head'],'["'+key+'"]',text=key,slider=True)
        box.prop(pb['Look'],'location',index=0,text='Gaze X')
        box.prop(pb['Look'],'location',index=1,text='Gaze Y')
        box.operator('pip.face',text='Key face',icon='KEY_HLT').choice='key'
        box=ui.box()
        box.label(text='Paws  /  FK → IK',icon='CON_KINEMATIC')
        for side in ('.L','.R'):
            box.operator('pip.grip',text='Match grip '+side[1]).side=side
            box.prop(pb['Grip'+side],'["IK"]',text='Reach '+side[1],slider=True)
        box=ui.box()
        box.label(text='Visible controls')
        for col in rig.data.collections:
            box.prop(col,'is_visible',text=col.name)
        box.prop(context.space_data.overlay,'show_overlays',text='Viewport overlays')

for cls in (PIP_OT_action,PIP_OT_face,PIP_OT_grip,PIP_PT_board):
    existing=getattr(bpy.types,cls.__name__,None)
    if existing is not None: bpy.utils.unregister_class(existing)
    bpy.utils.register_class(cls)
