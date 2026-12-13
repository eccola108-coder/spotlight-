"""Pip & Peep | build with Blender 4.3.2, factory scene, no add-ons."""
import bpy as b, math, os, random, sys
from math import sin,cos,pi,radians,sqrt,exp
from mathutils import Vector as V, Euler, Quaternion, Matrix
from pathlib import Path
out=Path(__file__).resolve().parents[1]
argv=sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else []
mobile='glb' in argv
R=random.Random(243)
b.ops.wm.read_factory_settings(use_empty=True)
S=b.context.scene
S.render.engine='CYCLES'
S.cycles.samples=8
S.cycles.use_denoising=False
S.cycles.max_bounces=5
S.cycles.diffuse_bounces=1
S.cycles.glossy_bounces=4
S.render.resolution_x=720
S.render.resolution_y=800
S.render.resolution_percentage=100
S.view_settings.view_transform='AgX'
S.view_settings.look='AgX - Medium High Contrast'
S.render.fps=24
S.frame_end=120
S.world=b.data.worlds.new('Honey haze')
S.world.use_nodes=True
S.world.node_tree.nodes['Background'].inputs[0].default_value=(.85,.68,.62,1)
S.world.node_tree.nodes['Background'].inputs[1].default_value=.32
def col(name):
 c=b.data.collections.new(name);S.collection.children.link(c);return c
ctrl=col('00   •   Animation')
pip=col('01   •   Pip   /   cotton')
face=col('02   •   Expression')
kit=col('03   •   Field kit')
pea=col('04   •   Peep')
setc=col('05   •   The buttercup clearing')
studio=col('06   •   Light & camera')
guides=col('07   •   Control shapes')
C=pip
def obj(name,data,c=None):
 o=b.data.objects.new(name,data);(c or C).objects.link(o);return o
def rgb(h):
 return tuple(((int(h[i:i+2],16)/255+.055)/1.055)**2.4 for i in (0,2,4))
def mat(name,h,rough=.72,cloth=0,emit=0,metal=0,color=False):
 m=b.data.materials.new(name);m.use_nodes=True
 m.diffuse_color=(*rgb(h),1)
 t=m.node_tree;p=t.nodes.get('Principled BSDF');i=p.inputs
 i['Base Color'].default_value=m.diffuse_color;i['Roughness'].default_value=rough;i['Metallic'].default_value=metal
 if emit:
  i['Emission Color'].default_value=m.diffuse_color;i['Emission Strength'].default_value=emit
 if cloth and not mobile:
  i['Sheen Weight'].default_value=.19;i['Sheen Roughness'].default_value=.65
  n=t.nodes.new('ShaderNodeTexNoise');n.inputs['Scale'].default_value=cloth;n.inputs['Detail'].default_value=3;n.location=(-580,-160)
  u=t.nodes.new('ShaderNodeBump');u.inputs['Strength'].default_value=.49;u.inputs['Distance'].default_value=.042;u.location=(-240,-220)
  t.links.new(n.outputs['Fac'],u.inputs['Height']);t.links.new(u.outputs['Normal'],i['Normal'])
 if color:
  a=t.nodes.new('ShaderNodeVertexColor');a.layer_name='Tint';a.location=(-340,120);t.links.new(a.outputs[0],i['Base Color'])
 return m
milk=mat('Vanilla  /  bouclé','ffe8c9',cloth=65)
skin=mat('Apricot  /  painted pile','ffffff',cloth=97,color=True)
felt=mat('Basil  /  felt','70a766',cloth=56)
light=mat('Pear  /  thread','bedb80',cloth=45)
pine=mat('Fir  /  canvas','315e4d',cloth=88)
sage=mat('Juniper  /  wool','578567',cloth=72)
fern=mat('Willow  /  rib knit','88ad6d',cloth=95)
stitch=mat('Flax  /  embroidery','ffe5a0',cloth=15)
seam=mat('Cinnamon','c59068')
tea=mat('Brow  /  mocha','79432c',cloth=21)
ink=mat('Cacao  /  lashes','341923',.46)
iris=mat('Eye  /  maple','341810',.31)
dark=mat('Eye  /  espresso','210f19',.17)
shine=mat('Softbox  /  glints','fff8eb',.15,emit=1.35)
white=mat('Porcelain','fff6e8',.36)
rose=mat('Watermelon','ff7970')
gold=mat('Marigold','ffb52e',cloth=32)
brass=mat('Old gold','f6b745',.32,metal=.55)
lemon=mat('Buttercup  /  down','ffcc42',cloth=65)
flame=mat('Clementine','f47527',.53)
# Controls use local Y up, local Z toward camera, except IK leg chains.
arm=b.data.armatures.new('Pip  •  motion system')
rig=obj('Pip & Peep   |   Animator',arm,ctrl)
rig.show_in_front=True;arm.display_type='STICK'
b.context.view_layer.objects.active=rig;rig.select_set(True);b.ops.object.mode_set(mode='EDIT')
def bone(name,p,parent=None,end=None):
 e=arm.edit_bones.new(name);e.head=p;e.tail=end or V(p)+V((0,0,.26))
 if parent:e.parent=arm.edit_bones[parent]
 return name
bone('Stage',(0,0,0))
bone('Pivot',(0,0,0),'Stage')
bone('Hip',(0,0,.82),'Pivot')
bone('Spine',(0,0,1.1),'Hip')
bone('Head',(0,0,2.38),'Spine')
bone('Satchel',(-.48,-.77,1.45),'Spine')
bone('Scarf',(-.8,0,2.15),'Spine')
bone('Look',(0,-1.47,3.35),'Head')
bone('Mouth',(0,-1.15,3.03),'Head')
bone('Jaw',(0,-1.15,3.03),'Mouth')
sides=[(-1,'.R'),(1,'.L')]
for d,s in sides:
 bone('Thigh'+s,(d*.425,0,1.16),'Hip',(d*.425,-.115,.72))
 bone('Shin'+s,(d*.425,-.115,.72),'Thigh'+s,(d*.425,0,.29))
 bone('Foot'+s,(d*.425,0,.29),'Pivot')
 bone('Arm'+s,(d*.755,0,1.975),'Spine')
 bone('Elbow'+s,(d*.96,-.13,1.61),'Arm'+s)
 bone('Mitten'+s,(d*1.07,-.24,1.38),'Elbow'+s)
 bone('Thumb'+s,(d*.93,-.35,1.43),'Mitten'+s)
 bone('Grip'+s,(d*1.07,-.24,1.38),'Pivot')
 bone('Pole'+s,(d*1.65,.71,1.46),'Pivot')
 a=(d*.755,0,1.975);e=(d*.96,-.13,1.61);w=(d*1.07,-.24,1.38)
 bone('Reach'+s,a,'Spine',e)
 arm.edit_bones['Reach'+s].inherit_scale='NONE'
 bone('ReachEnd'+s,e,'Reach'+s,w)
 bone('UpperOffset'+s,a,'Reach'+s)
 bone('LowerOffset'+s,e,'ReachEnd'+s)
 bone('WristOffset'+s,w,'ReachEnd'+s)
 bone('Leaf'+s,(d*.02,0,4.59),'Head')
 bone('Tip'+s,(d*.52,0,5.08),'Leaf'+s)
 bone('Brow'+s,(d*.56,-1,3.91),'Head')
 bone('Eye'+s,(d*.545,-1.07,3.37),'Head')
 bone('Iris'+s,(d*.545,-1.07,3.37),'Eye'+s)
 bone('Lid'+s,(d*.545,-1.07,3.37),'Head')
 bone('Smile'+s,(d*.16,-1.15,3.06),'Mouth')
 bone('Lip'+s,(d*.16,-1.15,3.06),'Smile'+s)
 bone('UpperLid'+s,(d*.545,-1.106,3.37),'Eye'+s)
D=V((2.091,-.54,0))
bone('Duck',D,'Stage');bone('Peep',D+V((-.17,0,.65)),'Duck')
bone('Beak',D+V((-.43,-.22,.92)),'Peep')
for d,s in sides:
 bone('Wing'+s,D+V((0,d*.28,.56)),'Duck')
 bone('Web'+s,D+V((d*.15,0,.09)),'Stage')
bone('Spark',(2.072,-.55,1.68),'Stage')
b.ops.object.mode_set(mode='OBJECT')
P=rig.pose.bones
for d,s in sides:
 k=P['ReachEnd'+s].constraints.new('IK');k.target=rig;k.subtarget='Grip'+s;k.chain_count=2;k.use_stretch=False
 k.pole_target=rig;k.pole_subtarget='Pole'+s;k.pole_angle=d*1.57
 handle=P['Grip'+s];handle['IK']=0.;handle.id_properties_ui('IK').update(min=0.,max=1.,description='0 • FK animation, 1 • follow grip and elbow pole')
 k=P['WristOffset'+s].constraints.new('COPY_ROTATION');k.target=rig;k.subtarget='Grip'+s
 for source,dest in [('UpperOffset','Arm'),('LowerOffset','Elbow'),('WristOffset','Mitten')]:
  k=P[dest+s].constraints.new('COPY_TRANSFORMS');k.target=rig;k.subtarget=source+s
  k.name='Reach / FK blend'
  drv=k.driver_add('influence').driver;v=drv.variables.new();v.name='blend';v.type='SINGLE_PROP'
  v.targets[0].id=rig;v.targets[0].data_path=handle.path_from_id()+'["IK"]';drv.expression='blend'
 k=P['Shin'+s].constraints.new('IK');k.target=rig;k.subtarget='Foot'+s;k.chain_count=2;k.use_stretch=False
 k=P['Iris'+s].constraints.new('COPY_LOCATION');k.target=rig;k.subtarget='Look';k.owner_space='LOCAL';k.target_space='LOCAL';k.use_offset=True
def smooth(x):
 x=min(1,max(0,x));return x*x*(3-2*x)
def mix(a,c,v):return {a:1-v,c:v}
def bind(o,part,points):
 if not part:return
 if isinstance(part,str):
  o.vertex_groups.new(name=part).add(list(range(len(points))),1,'REPLACE')
 else:
  g={}
  for j,pt in enumerate(points):
   for name,w in part(*pt).items():
    if w>.00001:
     if name not in g:g[name]=o.vertex_groups.new(name=name)
     g[name].add([j],w,'REPLACE')
 m=o.modifiers.new('Bind • Pip','ARMATURE');m.object=rig;m.use_deform_preserve_volume=not mobile
 o.parent=rig
def mesh(name,verts,faces,m,part=None,paint=None):
 data=b.data.meshes.new(name);data.from_pydata(verts,[],faces);data.update()
 o=obj(name,data);data.materials.append(m)
 data.polygons.foreach_set('use_smooth',[True]*len(faces))
 if paint:
  t=data.color_attributes.new('Tint','FLOAT_COLOR','POINT')
  t.data.foreach_set('color',[q for v in verts for q in (*paint(*v),1)])
 bind(o,part,verts)
 return o
def rings(name,fn,n,l,m,part,paint=None):
 v=[fn(i/n*2*pi,j/l) for j in range(l+1) for i in range(n)]
 f=[(j*n+i,j*n+(i+1)%n,(j+1)*n+(i+1)%n,(j+1)*n+i) for j in range(l) for i in range(n)]
 return mesh(name,v,f,m,part,paint)
def sp(x,k):return math.copysign(abs(x)**k,x)
def fiber(name,h):
 m=mat(name,h,.7)
 nt=m.node_tree
 a=nt.nodes.new('ShaderNodeBsdfHairPrincipled');a.parametrization='COLOR'
 a.inputs['Color'].default_value=(*rgb(h),1);a.inputs['Roughness'].default_value=.59
 nt.links.new(a.outputs[0],nt.nodes['Material Output'].inputs['Surface'])
 return m
furm={milk:fiber('Alpaca','fff1db'),felt:fiber('Leaf fuzz','94be78'),lemon:fiber('Chick down','ffd46b')}
furm[skin]=furm[milk];furm[gold]=furm[lemon]
def ball(name,p,r,m,part=None,rot=(0,0,0),power=1,n=32,fur=0,paint=None,taper=0):
 if mobile:n=max(12,2*int(n*.346))
 if type(r) in (float,int):r=(r,r,r)
 M=Euler(rot).to_matrix();a,b1,c=r;center=V(p)
 def fn(u,t):
  h=pi*(t-.5);k=sp(sin(h),power);w=sp(cos(h),power)*(1-taper*k)
  return center+M@V((a*sp(cos(u),power)*w,b1*sp(sin(u),power)*w,c*k))
 o=rings(name,fn,n,n//2,m,part,paint)
 if fur:
  def mask(x,y,z):
   if part=='Head' and y<-.48:
    # Clip the pile under the embroidery. Feather the border into the cheeks.
    eye=((abs(x)-.54)/.45)**2+((z-3.4)/.53)**2
    brow=((abs(x)-.56)/.32)**2+((z-3.98)/.154)**2
    smile=(x/.32)**2+((z-3.04)/.21)**2
    return .012+.988*smooth((min(eye,brow,smile)-.6)/1.52)*(.24+.76*smooth((z-3.55)/.99+max(0,abs(x)-.85)*2.65))
   if name.startswith('Bootie'):return .12+.88*smooth(z/.13)
   return 1
  L=.112 if m==skin else .124 if m==milk else .042 if m==felt else .045
  if not mobile:
   b.context.view_layer.objects.active=o
   b.ops.object.particle_system_add()
   ps=o.particle_systems[-1];ps.name='Pile • '+name;ps.seed=R.randrange(999)
   h=ps.settings;h.name='Velour  /  '+name;h.type='HAIR';h.use_advanced_hair=True
   h.count=max(85,int(fur/17));h.hair_length=L;h.hair_step=3
   h.use_hair_bspline=True;h.render_step=2;h.display_step=2
   h.child_type='INTERPOLATED';h.rendered_child_count=16;h.child_percent=4
   h.clump_factor=.76;h.clump_shape=.1;h.length_random=.46
   h.roughness_1=.01;h.roughness_1_size=.38;h.roughness_2=.008;h.roughness_2_size=.19
   h.roughness_endpoint=.011;h.roughness_end_shape=.83
   h.kink='CURL';h.kink_amplitude=.011;h.kink_frequency=1.36;h.kink_axis_random=.8
   o.data.materials.append(furm[m]);h.material=2
   h.radius_scale=.0068;h.root_radius=1;h.tip_radius=.16
   vg=o.vertex_groups.new(name='Trim • embroidery')
   for v in o.data.vertices:vg.add([v.index],mask(*v.co),'REPLACE')
   ps.vertex_group_length=vg.name
  if mobile or m in (skin,milk):
   vs=[];fs=[]
   for j in range(int(fur*(.242 if mobile else .385))):
    u=R.random()*2*pi;t=math.acos(1-2*R.random())/pi
    A=fn(u,t);U=(fn(u+.001,t)-A).normalized();N=U.cross(fn(u,t+.0001)-A).normalized();W=N.cross(U)
    length=L*R.uniform(.48,1.09)*mask(*A)
    if length<.008:continue
    ang=R.random()*6.28;F=(U*cos(ang)+W*sin(ang));T=F.cross(N)
    tail=A+(N+F*R.uniform(-.6,.6)-V((0,0,.24)))*length
    width=R.uniform(.005,.014);base=A-N*.004
    k=len(vs);vs.extend((base-T*width,base+T*width,tail));fs.append((k,k+1,k+2))
   nap=mesh(name+' • fleece',vs,fs,m,part,paint);nap.visible_shadow=False
 return o
def thread(name,pts,r,m,part=None,n=9):
 pts=list(map(V,pts));L=len(pts)-1
 def fn(u,t):
  j=round(t*L);v=(pts[min(j+1,L)]-pts[max(0,j-1)]).normalized()
  a=v.cross(V((0,1,0)) if abs(v.y)<.94 else V((1,0,0))).normalized();k=v.cross(a)
  return pts[j]+(a*cos(u)+k*sin(u))*(r(t) if callable(r) else r)
 return rings(name,fn,n,L,m,part)
def path(name,fn,r,m,part=None,n=30):
 return thread(name,[fn(j/n) for j in range(n+1)],r,m,part)
def soft(t):return max(.001,sin(t*pi)**.36)
def loop(name,p,rx,ry,r,m,part=None,tilt=0):
 return path(name,lambda t:(p[0]-rx*sin(t*2*pi),p[1]+ry*cos(t*2*pi),p[2]-tilt*sin(t*2*pi)+.047*(1+cos(t*2*pi))),r,m,part,72)
def blush(x,y,z):
 f=exp(-(((abs(x)-.91)/.267)**2+((z-3.08)/.192)**2)**1.35)*.86 if y<0 else 0
 return [a*(1-f)+b*f for a,b in zip(rgb('ffe9cf'),rgb('ff8066'))]
ball('Dumpling',(0,0,3.43),(1.485,1.165,1.255),skin,'Head',power=.91,n=144,fur=82000,paint=blush,taper=.079)
def chest(x,y,z):return mix('Hip','Spine',smooth((z-1.05)/.84))
ball('Tummy',(0,0,1.48),(.865,.735,.91),milk,chest,power=.91,n=64,fur=25000,taper=.13)
for d,s in sides:
 def leg(x,y,z):return mix('Shin'+s,'Thigh'+s,smooth((z-.53)/.39))
 def hand(x,y,z):
  return mix('Mitten'+s,'Elbow'+s,smooth((z-1.22)/.29)) if z<1.53 else mix('Elbow'+s,'Arm'+s,smooth((z-1.53)/.28))
 ball('Hock'+s,(d*.424,0,.68),(.405,.445,.562),milk,leg,power=.84,n=48,fur=9700)
 ball('Bootie'+s,(d*.435,-.084,.306),(.42,.552,.31),milk,'Foot'+s,power=.79,n=52,fur=9700)
 ball('Sleeve'+s,(d*.955,-.152,1.61),(.344,.348,.61),milk,hand,(.31,-d*.415,0),.88,n=52,fur=9900)
 ball('Paw'+s,(d*1.095,-.286,1.291),(.333,.344,.324),milk,'Mitten'+s,power=.89,n=48,fur=5500)
 ball('Thumb'+s,(d*.876,-.426,1.342),(.162,.185,.205),milk,'Thumb'+s,(.4,-d*.45,0),n=32,fur=1750)
 for j in (-1,1):
  path('Paw crease',lambda t:(d*1.095+j*(.086+t*.024),-.286-.341*cos(.39+t*.85),1.29-.316*sin(.39+t*.85)),lambda t:.009*soft(t),seam,'Mitten'+s)
C=face
for d,s in sides:
 e='Eye'+s;g='Iris'+s
 M=Euler((0,0,.282*d)).to_matrix();o=V((d*.545,-1.106,3.37))
 def eye(x,y,z):return o+M@V((x,y,z))
 rot=(0,0,d*.282)
 ball('Sclera'+s,o,(.316,.119,.341),white,e,rot,n=64)
 ball('Honey'+s,eye(-d*.02,-.084,-.016),(.236,.089,.273),iris,g,rot,n=64)
 ball('Pupil'+s,eye(-d*.02,-.098,.003),(.224,.088,.241),dark,g,rot,n=64)
 for j,(x,z,a) in enumerate([(-.094,.12,.033),(.109,.091,.022)]):
  ball('Catchlight',eye(x,-.18 if j!=2 else -.155,z),(a,a*.47,a),shine,g,rot,n=24)
 path('Lash'+s,lambda t:eye(.321*cos(-.21+3.56*t),-.026,.34*sin(-.21+3.56*t)),lambda t:.026*soft(t),ink,'UpperLid'+s)
 path('Happy lid'+s,lambda t:eye((t-.5)*.51,-.04,.066*sin(pi*t)-.027),lambda t:.028*soft(t),ink,'Lid'+s)
 path('Brow'+s,lambda t:(d*(.425+t*.268),-1.056+.099*t,4.00-.092*t-.031*sin(pi*t)),lambda t:.044*soft(t),tea,'Brow'+s)
 for i in range(3):
  x=.822+i*.077
  ball('Blush stitch',(d*x,-1.19*(1-(x/1.52)**2.2-.28**2.2)**.455-.023,3.08+.024*(i%2)),(.011,.021,.036),rose,'Head',rot=(0,.32,.49*d),n=16)
def corners(x,y,z):return mix('Mouth','Lip.L' if x>0 else 'Lip.R',smooth(abs(x)/.18))
path('Smile',lambda t:((t-.5)*.363,-1.153+.006*cos(2*pi*t),3.055-.066*sin(pi*t)),lambda t:.033*(.45+.55*soft(t)),ink,corners)
ball('Ah',(0,-1.142,3.026),(.142,.034,.108),ink,'Jaw',n=48)
ball('Tongue',(0,-1.184,2.979),(.087,.009,.041),rose,'Jaw')
C=kit
for d,s in sides:
 def grow(x,y,z):return mix('Leaf'+s,'Tip'+s,smooth((abs(x)-.29)/.48))
 a=.77 if d<0 else 1.0;M=Euler((-.08,d*a,0)).to_matrix();base=V((0,0,4.59));L=.738 if d<0 else .693
 mid=base+M@V((0,0,L))
 ball('Cotyledon'+s,mid,(.377,.188,L),felt,grow,(-.08,d*a,0),n=64,fur=4700,taper=-.24)
 def vein(t,f=0):
  w=sqrt(max(0,1-t*t))
  return mid+M@V((f*.377*w*(1+.24*t),-.188*w*sqrt(1-f*f),t*L))
 path('Midrib',lambda t:vein(-.96+1.85*t),lambda t:.018*soft(t),light,grow)
 for j in range(3):
  for q in (-1,1):
   path('Vein',lambda t:vein(-.48+j*.345+.38*t,q*.77*t),lambda t:.009*soft(t),light,grow)
 for i in range(15):
  t=-.77+i*.112
  for q in (-1,1):
   path('Leaf hem',lambda k:vein(t+k*.058,q*.93),.006,light,grow,n=4)
loop('Scarf  /  low',(0,0,2.035),.805,.695,.151,sage,'Spine',-.074)
loop('Scarf  /  fold',(0,0,2.149),.854,.706,.149,fern,'Spine',.055)
loop('Scarf  /  piping',(0,0,2.166),.997,.854,.013,light,'Spine',.055)
for j in range(-16,17):
 path('Scarf stitch',lambda t:(.944*sin((j+t*.49)*.089),-.837*cos((j+t*.49)*.089),2.021-.074*sin((j+t*.49)*.089)+.045*(1-cos((j+t*.49)*.089))),.012,light,'Spine',4)
for i in range(2):
 ball('Kerchief tail',(-1.04-i*.077,.25,1.816+i*.19),(.17,.115,.437),sage if i else fern,'Scarf',(0,.55+i*.42,0),.81,taper=-.24)
def strap(t):
 x=-.625+1.215*t;z=1.145+t*1.03
 return V((x,-.755*sqrt(max(.28,1-(x/.884)**2-((z-1.48)/1.02)**2))-.04,z))
path('Leather strap',strap,.076,pine,'Spine')
for j in range(16):
 path('Running stitch',lambda t:strap((j+.57*t)/16)+V((0,-.076,0)),.007,stitch,'Spine',4)
bag='Satchel'
B=Euler((0,.169,-.297)).to_matrix()
def pocket(x,y,z):return V((-.604,-.708,1.151))+B@V((x,y,z))
for name,y,z,r,m in [('Gusset',0,0,(.449,.191,.39),pine),('Pouch',-.063,0,(.419,.172,.371),sage),('Flap',-.162,.139,(.443,.104,.235),fern)]:
 ball(name,pocket(0,y,z),r,m,bag,(0,.169,-.297),.43,n=52)
for j in range(-6,7):
 path('Flap stitch',lambda t:pocket(.056*(j+t*.57),-.263,-.037+.031*((j+t*.57)/6)**4),.007,stitch,bag,4)
def star(name,center,r,m,part=None,rot=0):
 def fn(u,t):
  h=pi*(t-.5);w=(.823+.193*cos(5*u))*r*cos(h)
  return V(center)+V((w*sin(u+rot),-.29*r*sin(h),w*cos(u+rot)))
 return rings(name,fn,70,20,m,part)
star('Star button',pocket(0,-.286,.006),.182,gold,bag,-.16)
for j in (-1,1):
 ball('Buttonhole',pocket(0,-.348,.006)+V((j*.031,0,0)),.013,tea,bag,n=16)
C=pea
def duck(p,r,m,part='Duck',rot=(0,0,0),fur=0,power=1):
 return ball('Peep  /  '+part,D+V(p),r,m,part,rot,power,n=40,fur=fur)
duck((.052,0,.49),(.55,.401,.413),lemon,fur=9800)
duck((.449,.06,.648),(.257,.171,.143),lemon,rot=(0,-.66,0),fur=1900)
duck((-.173,0,.961),(.426,.412,.426),lemon,'Peep',fur=11700)
for d,s in sides:
 duck((d*.162,-.063,.073),(.145,.186,.078),flame,'Web'+s,power=.78)
 duck((.138,d*.342,.536),(.281,.104,.177),gold,'Wing'+s,(0,.31,0),fur=1650)
 duck((-.175+d*.23*.665-.286*.746,-.286*.665-d*.23*.746,1.013),.079,dark,'Peep')
 duck((-.175+d*.23*.665-.286*.746-.032,-.286*.665-d*.23*.746-.062,1.046),.018,shine,'Peep')
for z,m,part in [(.917,flame,'Peep'),(.856,flame,'Beak')]:
 duck((-.494,-.284,z),(.173,.15,.057),m,part,(0,0,.727))
for j in (-1,1):duck((-.105+.054*j,0,1.362),(.053,.053,.106),gold,'Peep',(0,.69+j*.31,0))
for i,(x,z,r) in enumerate([(2.07,1.73,.11),(2.33,1.95,.067),(2.43,1.69,.041)]):
 star('Chirp', (x,-.55,z),r,stitch,'Spark',.18*i)
# Botanical soundstage
C=setc
wood=mat('Biscuit','d89158',.46);rim=mat('Caramel','9f502c');floor=mat('Papaya','ffbd7d')
petal=mat('Wild cream','fff3cf')
moss=mat('Meadow','74a46b')
def disc(name,p,r,h,m,bevel):
 b.ops.mesh.primitive_cylinder_add(vertices=128,radius=r,depth=h,location=p)
 o=b.context.object;o.name=name;o.data.materials.append(m);C.objects.link(o);S.collection.objects.unlink(o)
 mod=o.modifiers.new('Roundover','BEVEL');mod.width=bevel;mod.segments=5
 o.modifiers.new('Normals','WEIGHTED_NORMAL')
disc('Linden  /  base',(.41,0,-.232),3.198,.319,rim,.11)
disc('Linden  /  honey inlay',(.41,0,-.112),3.24,.218,wood,.081)
disc('Linden  /  cap',(.41,0,-.037),3.083,.073,stitch,.032)
for r in (2.869,2.923):loop_verts=[(.41+r*cos(i*pi/90),r*sin(i*pi/90),.001) for i in range(181)];thread('Inlaid border',loop_verts,.009,wood)
ball('Cyclorama',(0,0,-.592),(100,100,.21),floor,n=96)
# Backdrop gradient
back=mat('Sky  /  nectar','f6b575')
t=back.node_tree;n=t.nodes
tex=n.new('ShaderNodeTexCoord');sep=n.new('ShaderNodeSeparateXYZ');ramp=n.new('ShaderNodeValToRGB')
t.links.new(tex.outputs['Generated'],sep.inputs[0]);t.links.new(sep.outputs['Z'],ramp.inputs[0])
ramp.color_ramp.elements[0].color=(*rgb('ffbd72'),1);ramp.color_ramp.elements[1].color=(*rgb('c56052'),1)
t.links.new(ramp.outputs[0],n['Principled BSDF'].inputs['Base Color'])
mesh('Sunset',[(-25,7,-4),(25,7,-4),(25,7,10),(-25,7,10)],[(0,1,2,3)],back)
def daisy(x,y,z,r):
 path('Stem',lambda t:(x+.12*sin(pi*t),y+.1*(1-t),-.39+(z+.39)*t),.024,sage)
 for i in range(7):
  a=i*2*pi/7
  ball('Ray',(x+sin(a)*r*.58,y,z+cos(a)*r*.58),(r*.237,.083,r*.426),petal,rot=(0,a,0),n=22)
 ball('Disc',(x,y-.087,z),(r*.36,.117,r*.36),gold,n=24)
garden=random.Random(23)
for d in (-1,1):
 for j in range(18):
  x=.37+d*garden.uniform(1.38,4.5);z=garden.uniform(.34,1.46)
  ball('Frond',(x,garden.uniform(3.2,5.8),z-.37),(.468,.287,z*1.24),garden.choice([fern,moss,light,sage]),rot=(0,garden.uniform(-.91,.91),0),taper=-.29)
for a in [(-2.41,3,2.061,.554),(-1.82,3.8,1.48,.33),(2.823,3.316,2.38,.576),(2.3,3.05,1.89,.36),(3.3,2.91,1.37,.437)]:daisy(*a)
for j in range(40):
 x=garden.uniform(-4,4);z=garden.uniform(.7,6.6)
 ball('Pollen',(x,garden.uniform(3.2,6.4),z),garden.uniform(.015,.063),shine,n=10)
C=studio
def point(o,at):o.rotation_euler=(V(at)-o.location).to_track_quat('-Z','Y').to_euler()
def lamp(name,p,power,size,h,target=(0,0,2.45)):
 l=b.data.lights.new(name,'AREA');l.energy=power;l.shape='DISK';l.size=size;l.color=rgb(h)
 o=obj(name,l);o.location=p;point(o,target)
lamp('Window',(-4,-4.7,7.5),516,4.5,'ffead6')
lamp('Bounce',(4,-4,4.6),232,4,'fff1ea')
lamp('Late sun',(2,2.4,6.66),1575,2.3,'ffdc8d')
lamp('Hair light',(-3,1,4.1),595,1.8,'ffce8b')
cam=obj('Pip  /  Portrait',b.data.cameras.new('Portrait lens'));S.camera=cam
cam.location=(1.03,-13.6,4.64);point(cam,(.375,0,2.76));cam.data.lens=64
cam.data.dof.use_dof=not mobile;cam.data.dof.focus_distance=12.96;cam.data.dof.aperture_fstop=.4
def pose(name,rot=(0,0,0),pos=(0,0,0),scale=(1,1,1)):
 p=P[name];p.rotation_mode='XYZ';p.rotation_euler=tuple(map(radians,rot));p.location=pos;p.scale=scale
 for k in ('rotation_euler','location','scale'):p.keyframe_insert(k,frame=f,group=name)
# Animator-facing controls. The lid substitutes for the eye at full closure.
def channel(name,default=0):
 p=P['Head'];p[name]=float(default);p.id_properties_ui(name).update(min=0.,max=1.,description='Expression • '+name)
def drive(bn,prop,idx,key,expr):
 d=P[bn].driver_add(prop,idx).driver;d.type='SCRIPTED'
 v=d.variables.new();v.name='v';v.type='SINGLE_PROP';v.targets[0].id=rig;v.targets[0].data_path='pose.bones["Head"]["'+key+'"]';d.expression=expr
for d,s in sides:
 channel('Blink'+s)
 for i in range(3):
  drive('Eye'+s,'scale',i,'Blink'+s,'max(0.001, 1-v)' if i==1 else '0.001 if v>0.94 else 1')
  drive('Lid'+s,'scale',i,'Blink'+s,'1 if v>0.94 else 0.001')
 channel('Squint'+s)
 drive('UpperLid'+s,'scale',1,'Squint'+s,'1-.62*v')
 drive('UpperLid'+s,'location',2,'Squint'+s,'.142*v')
 channel('Pupil'+s,.5)
 for j in (0,1):drive('Iris'+s,'scale',j,'Pupil'+s,'.82+.36*v')
channel('Open')
for i in range(3):drive('Jaw','scale',i,'Open','max(0.001,v)' if i==1 else 'min(1,max(0.001,3*v))')
channel('Grin',.4)
for d,s in sides:
 drive('Smile'+s,'location',1,'Grin','0.087*(v-0.4)')
 drive('Smile'+s,'location',0,'Grin',str(d*.049)+'*(v-0.4)')
def shape(name,n,shift=0):
 v=[(cos(2*pi*j/n+shift),sin(2*pi*j/n+shift),0) for j in range(n)]
 m=b.data.meshes.new(name);m.from_pydata(v,[(i,(i+1)%n) for i in range(n)],[])
 return obj(name,m,guides)
disc_ctrl=shape('Circle',48);box_ctrl=shape('Square',4,pi/4);diamond=shape('Diamond',4)
groups={n:arm.collections.new(n) for n in ('Body','Face','Props','Duckling','Mechanism')}
for p in P:
 n=p.name.split('.')[0]
 group='Mechanism' if n in ('Eye','Lid','Iris','Jaw','Smile','Shin','Thigh','Reach','ReachEnd','UpperOffset','LowerOffset','WristOffset','UpperLid') else 'Face' if n in ('Look','Brow','Mouth','Lip') else 'Props' if n in ('Satchel','Scarf','Leaf','Tip') else 'Duckling' if n in ('Duck','Peep','Web','Wing','Beak','Spark') else 'Body'
 groups[group].assign(p.bone)
 p.bone.color.palette={'Body':'THEME04','Face':'THEME03','Duckling':'THEME09','Props':'THEME02','Mechanism':'THEME01'}[group]
 p.custom_shape=box_ctrl if n in ('Grip','Look','Foot','Satchel','Hip','Duck') else diamond if group=='Props' else disc_ctrl
 p.use_custom_shape_bone_size=False
 size={'Lip':.054,'Grip':.447,'Thumb':.093,'Head':1.68,'Stage':2.8,'Pivot':1.39,'Look':.18,'Spine':.66,'Hip':.49,'Foot':.52,'Brow':.101,'Peep':.5,'Duck':.87,'Arm':.25,'Leaf':.156,'Mitten':.225}.get(n,.118)
 p.custom_shape_scale_xyz=(size,)*3
 if n in ('Stage','Pivot','Foot','Hip','Duck','Spine'):p.custom_shape_rotation_euler.x=pi/2
 if n=='Head':p.custom_shape_translation.y=1.03
 if n=='Leaf':p.custom_shape_translation.x=.21 if p.name.endswith('.L') else -.21
 if n=='Peep':p.custom_shape_translation.y=.29
 if n=='Look':p.custom_shape_scale_xyz=(.41,.2,.2)
groups['Mechanism'].is_visible=False;guides.hide_render=True;guides.hide_viewport=True
# Phase tracks, in frames. The sample after the last playback frame closes the loop.
def track(*points):
 def at(f):
  f=(f-1)%120+1
  for (a,x),(b,y) in zip(points,points[1:]):
   if f<=b:return x+(y-x)*smooth((f-a)/(b-a))
  return points[-1][1]
 return at
curious=track((1,0),(10,0),(22,1),(39,.89),(52,0),(121,0))
nod=track((1,0),(21,0),(30,1),(37,-.3),(48,0),(90,0),(97,.65),(106,0),(121,0))
wave=track((1,0),(39,0),(45,-.08),(56,1),(81,1),(95,0),(121,0))
swing=track((1,0),(48,0),(57,1),(63,-1),(70,.86),(76,-.85),(82,.55),(94,0),(121,0))
bounce=track((1,0),(39,0),(46,-.085),(55,.085),(63,-.028),(70,.033),(76,-.012),(83,.02),(95,-.064),(104,.021),(114,0),(121,0))
joy=track((1,0),(17,0),(28,.23),(43,.14),(53,1),(78,.89),(98,0),(121,0))
chirp=track((1,0),(4,0),(8,1),(13,0),(17,.87),(21,0),(87,0),(92,1),(98,0),(121,0))
hop=track((1,0),(5,0),(9,-.08),(16,.24),(23,-.063),(29,0),(82,0),(87,-.077),(94,.33),(101,-.06),(107,0),(121,0))
blink=track((1,0),(11,0),(13,1),(14,1),(16,0),(43,0),(46,1),(48,1),(51,0),(67,0),(69,1),(75,1),(78,0),(97,0),(99,1),(100,1),(102,0),(121,0))
gaze=track((1,0),(6,0),(9,1),(33,.95),(43,0),(121,0))
for f in range(1,122):
 t=(f-1)*pi/60;h=sin(t*3);c=curious(f);w=wave(f);a=swing(f);j=joy(f);q=chirp(f);u=hop(f)
 z=bounce(f);dx=.024*sin(2*t)-.102*w+.041*c
 pose('Pivot');pose('Hip',(0,0,1.5*sin(2*t)),(dx,.016*h+z,0))
 pose('Spine',(2*c,4*c,-3*w+3*c),(0,0,0),(1-.32*z,1+.019*h+.53*z,1-.23*z))
 pose('Head',(2+9*c+5*nod(f)-4*j,17*c-3*w+1.6*sin(2*t),2-16*c+6*w+1.7*a+1.3*h))
 pose('Look',pos=(.037*gaze(f)-.009*w,-.023*gaze(f)+.017*j,.004))
 pose('Mouth',scale=(1+.122*j,1,1))
 for name,val in [('Open',.83*j+.12*nod(f)),('Grin',.42+.52*j-.16*c),('Blink.R',blink(f)),('Blink.L',blink(f))]:
  P['Head'][name]=max(0,min(val,1));P['Head'].keyframe_insert('["'+name+'"]',frame=f,group='Expressions')
 for d,s in sides:
  pose('Thumb'+s,(10*j,0,d*(6*j-15*a)))
  pose('Lip'+s,pos=(0,d*.017*c,0))
  pose('Brow'+s,(0,0,-d*(6*c+6*j)),(0,.028*j+.042*c*d-.037*blink(f),-.003*j-.013*d*c))
  pose('Foot'+s)
  pose('Arm'+s,(-6-25*c-12*w,0,4*d+1.9*h+(53*w+11*a+9*c if d>0 else -13*w-10*c)),(d*.092*w,0,0))
  pose('Elbow'+s,(-5-8*j-11*c,0,10*w+14*a if d>0 else -4*c))
  pose('Mitten'+s,(6*a,0,8*a if d>0 else -4*c))
  tilt=sin(t*4+d*.63)
  pose('Leaf'+s,(3*tilt-54*bounce(f-3),0,d*(3*tilt+74*bounce(f-3))-4*curious(f-4)+3*swing(f-3)))
  pose('Tip'+s,(3*tilt,0,d*(3*sin(t*4-.67)+62*bounce(f-6))+4*swing(f-4)))
  pose('Wing'+s,(d*(8+26*q+11*sin(t*10)*max(0,u*3)),0,-22*q))
  pose('Web'+s,(0,0,d*u*46),(0,max(0,u),0))
 pose('Satchel',(4*wave(f-3),-3*h-28*bounce(f-3),3*sin(2*t-.6)-6*wave(f-3)+22*bounce(f-4)))
 pose('Scarf',(0,0,8*sin(3*t-.8)+76*bounce(f-5)))
 pose('Duck',(0,0,-4*q),(0,u,0),(1-.55*min(0,u),1+min(0,u)*.24,1))
 pose('Peep',(-6*q,-4+6*h,5+9*q+6*c))
 pose('Beak',(12*q,0,-8*q),(0,-.045*q,0))
 pose('Spark',(0,0,q*11),(0,.14*q,0),(.001+.999*q,)*3)
rig.animation_data.action.name='01   •   A little hello'
for frame,label in [(1,'Listen'),(9,'Chirp'),(25,'A new friend'),(46,'Down'),(57,'Hello!'),(72,'Laugh'),(94,'Encore'),(109,'Settle')]:S.timeline_markers.new(label,frame=frame)
def render(dest):
 S.render.filepath=str(dest);b.ops.render.render(write_still=True)
if 'test' in argv:
 S.render.resolution_percentage=105
 for f in [25]:
  S.frame_set(f);render('/tmp/shot%d.png'%f)
if 'movie' in argv:
 S.render.resolution_percentage=70;S.cycles.samples=3
 for hair in b.data.particles:hair.rendered_child_count=10
 S.render.use_persistent_data=True
 for f in range(1,121,2):
  S.frame_set(f);dst=out/'frames'/('%03d.png'%f)
  if not dst.exists():render(dst)
if 'poster' in argv:
 S.frame_set(25);S.cycles.samples=16;S.render.resolution_percentage=175
 render(out/'frames'/'poster.png')
hello=rig.animation_data.action;hello.use_fake_user=True
def action(title):
 a=b.data.actions.new(title);a.use_fake_user=True;rig.animation_data.action=a;return a
def expression(bl,op,gr):
 for name,val in [('Open',op),('Grin',gr),('Blink.R',bl),('Blink.L',bl)]:
  P['Head'][name]=max(0,min(val,1));P['Head'].keyframe_insert('["'+name+'"]',frame=f,group='Expressions')
def companion(phase,lift,flap):
 pose('Duck',(0,0,4*sin(phase)),(0,lift,0))
 pose('Peep',(0,-8+6*cos(phase),6+6*sin(phase)))
 pose('Beak',pos=(0,-flap*.038,0))
 pose('Spark',scale=(.001,)*3)
 for d,s in sides:
  pose('Wing'+s,(d*(11+24*flap),0,11*sin(phase)))
  pose('Web'+s,(d*11*sin(phase),0,0),(0,max(0,lift+d*.066*sin(phase)),.1*d*cos(phase)))
walk=action('02   •   Pocket parade')
for f in range(1,34):
 t=(f-1)*pi/16;bob=-cos(t*2-.81)
 pose('Pivot')
 pose('Hip',(0,6*cos(t),-3*sin(t)),(.078*sin(t),-.054+.049*bob,0))
 pose('Spine',(4,-11*cos(t),1.6*sin(t)),scale=(1-.012*bob,1+.023*bob,1))
 pose('Head',(-3+2.55*sin(t*2),3*cos(t),4*sin(t-.7)))
 pose('Satchel',(-5*sin(t*2),5*cos(t),5*sin(t)))
 pose('Scarf',(5,0,6*sin(t*2)))
 pose('Look',pos=(.017*sin(t),.012,0))
 pose('Mouth');expression(0,0,.67)
 for d,s in sides:
  phase=((f-1)/32+(.5 if d<0 else 0))%1
  # Constant-velocity stance, easing forward on the pass.
  stride=.26-1.04*phase if phase<.5 else -.26+.52*smooth((phase-.5)*2)
  lift=0 if phase<.5 else sin((phase-.5)*2*pi)**1.4
  pose('Foot'+s,(-19*lift*cos(phase*2*pi),0,0),(d*.05*lift,.193*lift,stride))
  pose('Arm'+s,(-9+d*27*cos(t-.26),0,d*(7+3*bob)))
  pose('Elbow'+s,(-12+d*10*cos(t-.74),0,0))
  pose('Lip'+s);pose('Thumb'+s);pose('Mitten'+s,(d*7*sin(t),0,0));pose('Brow'+s,pos=(0,.021*sin(t*2),0))
  pose('Leaf'+s,(7*sin(2*t-.62),0,d*6*sin(t*2)+4*sin(t)))
  pose('Tip'+s,(9*sin(2*t-1.47),0,d*7*sin(t*2-.84)))
 companion(t,.054*abs(sin(t)),.5-.5*cos(2*t))
spin=action('03   •   Dandelion jump')
squat=track((1,0),(8,0),(17,1),(23,0),(41,0),(47,1),(55,-.19),(65,0),(121,0))
turn=track((1,0),(7,0),(18,-13),(23,0),(42,360),(48,373),(60,360),(121,360))
for f in range(1,74):
 t=(f-1)*pi/36;air=max(0,1-((f-32.5)/9.5)**2);squash=squat(f)
 up=.713*air;lift=math.sqrt(air);wind=sin(t*3)
 pose('Pivot',(0,turn(f),0),(0,up,0))
 pose('Hip',(0,0,0),(0,-.157*squash,0))
 pose('Spine',(6*squash,-13*squash,0),scale=(1+.09*squash,1-.108*squash+.031*lift,1+.06*squash))
 pose('Head',(7*squash-7*lift,8*squash+12*air,-5*lift+2*sin(t)))
 pose('Satchel',(8*squash,-24*air,17*air+7*squat(f-3)))
 pose('Scarf',(16*air,0,24*air+9*wind))
 pose('Look');pose('Mouth');expression(squash**4,.88*air,.51+.42*air)
 for d,s in sides:
  pose('Arm'+s,(-9-9*air,0,d*(56*lift+8)+d*4*wind))
  pose('Elbow'+s,(-7,0,d*14*air));pose('Mitten'+s,(0,0,d*9*wind))
  pose('Lip'+s);pose('Thumb'+s);pose('Brow'+s,pos=(0,.027*lift,0))
  pose('Foot'+s,(d*21*air,0,d*12*air),(d*.12*lift,(.122+d*.069)*lift,d*.21*lift))
  pose('Leaf'+s,(d*12*air,0,d*(4*wind+12*squat(f-3)-9*lift)))
  pose('Tip'+s,(d*22*air,0,d*(5*sin(t*3-.86)+11*squat(f-6))))
 companion(t*2,.128*abs(sin(2*t))*lift,abs(sin(t*4)))
rig.animation_data.action=hello;S.frame_set(25)
b.ops.object.select_all(action='DESELECT')
rig.select_set(True);b.context.view_layer.objects.active=rig
if mobile:
 for group in (pip,face,kit,pea):
  b.ops.object.select_all(action='DESELECT')
  for o in group.objects:o.select_set(True)
  b.context.view_layer.objects.active=group.objects[0];b.ops.object.join()
 b.ops.object.select_all(action='DESELECT')
 for o in [rig,*rig.children]:o.select_set(True)
 b.context.view_layer.objects.active=rig
 S.frame_end=121
 b.ops.export_scene.gltf(filepath=str(out/'Pip-and-Peep.glb'),export_format='GLB',use_selection=True,export_animations=True,export_animation_mode='ACTIONS',export_force_sampling=True,export_frame_range=True,export_anim_slide_to_zero=True,export_optimize_animation_size=False)
if 'save' in argv:
 tools=b.data.texts.load(str(out/'blender'/'Pip_Controls.py'),internal=True)
 tools.use_module=False
 for screen in b.data.screens:
  for area in screen.areas:
   if area.type=='TEXT_EDITOR':area.spaces.active.text=tools
 poster=out/'media'/'Portrait.png'
 if poster.exists():
  preview=b.data.images.load(str(poster));preview.name='Pip  •  Cycles portrait';preview.pack()
  for screen in b.data.screens:
   if screen.name.startswith('Rendering'):
    for area in screen.areas:
     if area.type=='IMAGE_EDITOR':area.spaces.active.image=preview
 S.cycles.samples=48;S.cycles.use_denoising=b.app.build_options.cycles and getattr(b.app.build_options,'openimagedenoise',False)
 S.render.resolution_percentage=200
 S.render.filepath='//frames/hello-'
 for screen in b.data.screens:
  for area in screen.areas:
   if area.type=='VIEW_3D':
    v=area.spaces.active;v.region_3d.view_perspective='CAMERA';v.region_3d.view_camera_zoom=10
    v.overlay.show_overlays=False;v.overlay.show_relationship_lines=False;v.shading.color_type='MATERIAL';v.shading.show_cavity=True;v.shading.cavity_type='WORLD'
    v.shading.show_specular_highlight=True;v.shading.show_object_outline=False
 for c in (studio,setc):c.hide_select=True
 rig['Start here']='Select Animator in the Outliner • Pose Mode • Shift Alt Z or use the overlays button for overlays. Head has expression sliders.'
 for a in (hello,walk,spin):a.asset_mark()
 b.context.preferences.filepaths.save_version=0
 b.ops.wm.save_as_mainfile(filepath=str(out/'Pip-and-Peep.blend'),compress=True)
