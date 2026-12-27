"""judge_petals - test renders of the rose petal textures on curved petals (Cycles), with the light of the lesson.

    nice -n 10 /home/user/of-work/venv/bin/python textures/judge_petals.py portrait|petals|backlit|macro|macro_side|macro_back|rake|flat [out.png] [width] [samples]

Optics and two-sided shells are the ones of the browser (blender/render_rose.py: petal_material, petals_object).
"""
import sys, os
from petal_common import *
from petalnet import ROSE, eval_net
import bpy
from render_rose import petal_material, petals_object
from petalnet import fit_net
from mathutils import Vector, Matrix
REN = '/home/user/of-work/renders/petal_tex'

def curved(k, a0=78, a1=25, reflex=55, cup=62, roll=30, wave=.9, seed=0):
    """an open petal: rises from the claw (angle a0 to the ground, falling to a1), rim rolled back; mm-true lengths -> control net (metres)"""
    rng = np.random.default_rng(seed); da, db = np.linspace(0, 1, 61), np.linspace(0, 1, 71); A_, B_ = np.meshgrid(da, db); X, Y = [q.ravel() for q in ROSE.from_domain(A_, B_)]; G = np.c_[X, Y]; mm = .05
    yy = np.linspace(0, 1, 600); al = np.radians(a0+(a1-a0)*smooth(0, .75, yy)-reflex*smooth(.68, 1.02, yy)**1.5)
    cy = np.r_[0, np.cumsum(np.cos(al))[:-1]]*mm/600; cz = np.r_[0, np.cumsum(np.sin(al))[:-1]]*mm/600
    s = np.linspace(-1, 1, 801); wY = np.interp(Y, yy, ROSE.w(yy)); r = X/wY; amp = smooth(.05, .5, Y)
    th = lambda q: np.radians(cup)*q-np.radians(cup*.35+roll)*np.sign(q)*np.abs(q)**5*1.
    Cx = np.cumsum(np.cos(th(s)))*(s[1]-s[0]); Cx -= np.interp(0, s, Cx); Cn = np.cumsum(np.sin(th(s)))*(s[1]-s[0]); Cn -= np.interp(0, s, Cn)
    lx = (np.interp(r, s, Cx)*amp+r*(1-amp))*wY*mm; ln = np.interp(r, s, Cn)*wY*mm*amp
    P = ROSE.outline(k, 900); rim = cKDTree(P).query(G)[0]*50
    ph = rng.uniform(0, 6.28, 4); ang = np.arctan2(X, Y-.35)
    ln = ln+wave*1e-3*np.exp(-rim/6)*smooth(.3, .6, Y)*(np.sin(ang*5+ph[0])+.6*np.sin(ang*11+ph[1])+.35*np.sin(ang*19+ph[2]))
    A = np.interp(Y, yy, al); by, bz = np.interp(Y, yy, cy), np.interp(Y, yy, cz)
    return fit_net(np.c_[lx, by-np.sin(A)*ln, bz+np.cos(A)*ln].reshape(71, 61, 3), da, db, 20, 22)
def add_petals(items, mat, res=(150, 170)):
    """items: (variant, net, 4x4 matrix)"""
    z = dict(net=np.stack([np.stack([(n@np.array(M)[:3, :3].T)+np.array(M)[:3, 3] for _, n, M in items])]*2), variant=np.array([k for k, _, _ in items]))
    return petals_object(z, ROSE, 0., mat, res=res), z['net'][0]

def area(name, loc, to, size, power, col=(1, 1, 1)):
    l = bpy.data.lights.new(name, 'AREA'); l.shape = 'RECTANGLE'; l.size, l.size_y = size; l.energy = power; l.color = col; o = bpy.data.objects.new(name, l); o.location = loc
    o.rotation_euler = (Vector(to)-Vector(loc)).to_track_quat('-Z', 'Y').to_euler(); bpy.context.scene.collection.objects.link(o); return o
def sun(d, e, col=(1, .90, .78), ang=1.6):
    l = bpy.data.lights.new('sun', 'SUN'); l.energy = e; l.angle = np.radians(ang); l.color = col; o = bpy.data.objects.new('sun', l); o.rotation_euler = Vector(d).to_track_quat('-Z', 'Y').to_euler(); bpy.context.scene.collection.objects.link(o)
def camera(loc, to, lens=85, fstop=None, focus=None):
    c = bpy.data.cameras.new('c'); c.lens = lens; c.sensor_width = 36; o = bpy.data.objects.new('c', c); o.location = loc; o.rotation_euler = (Vector(to)-Vector(loc)).to_track_quat('-Z', 'Y').to_euler(); c.clip_start = .002
    if fstop: c.dof.use_dof = True; c.dof.aperture_fstop = fstop; c.dof.focus_distance = focus or (Vector(to)-Vector(loc)).length
    bpy.context.scene.collection.objects.link(o); bpy.context.scene.camera = o

def setup(w, h, spp):
    bpy.ops.wm.read_factory_settings(use_empty=True); s = bpy.context.scene; s.render.engine = 'CYCLES'; s.cycles.samples = spp; s.cycles.use_denoising = True; s.cycles.denoiser = 'OPENIMAGEDENOISE'
    s.render.threads_mode = 'FIXED'; s.render.threads = 2; s.render.resolution_x, s.render.resolution_y = w, h; s.view_settings.view_transform = 'Standard'; s.cycles.max_bounces = 10; s.cycles.diffuse_bounces = 7; s.cycles.transmission_bounces = 8
    s.cycles.sample_clamp_indirect = 8; wo = bpy.data.worlds.new('w'); wo.use_nodes = True; wo.node_tree.nodes['Background'].inputs[0].default_value = (.86, .87, .90, 1); wo.node_tree.nodes['Background'].inputs[1].default_value = .16; s.world = wo; return s
def wall(y=.62, col=(.86, .79, .67)):
    me = bpy.data.meshes.new('wall'); me.from_pydata([(-3, y, -1), (3, y, -1), (3, y, 3), (-3, y, 3)], [], [(0, 1, 2, 3)]); m = bpy.data.materials.new('wall'); m.use_nodes = True; m.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value = (*col, 1); m.node_tree.nodes['Principled BSDF'].inputs['Roughness'].default_value = .95
    me.materials.append(m); o = bpy.data.objects.new('wall', me); bpy.context.scene.collection.objects.link(o); o.visible_shadow = False; o.visible_diffuse = False

SUN = (.78, -.46, -.42)
def put(k, loc, rz, rx=0, **a): return k, curved(k, **a), Matrix.Translation(loc) @ Matrix.Rotation(np.radians(rz), 4, 'Z') @ Matrix.Rotation(np.radians(rx), 4, 'X')
def group():
    """four loose petals, all variants, front and back sides; rz = 180: the inner side looks at the camera (-y)"""
    return [put(0, (-.020, .014, .004), 200, 0, a0=88, a1=58, reflex=75, cup=52, seed=1), put(2, (.030, .018, .004), 164, 0, a0=88, a1=54, reflex=66, cup=58, seed=2),
            put(1, (.010, -.012, -.030), 12, -14, a0=96, a1=80, reflex=80, cup=52, seed=3), put(3, (-.036, -.014, -.032), 158, 8, a0=80, a1=62, reflex=52, cup=62, seed=4)]

def flat(out):
    """the painted petals, cut out on grey: front, back, normal, roughness / thickness"""
    M = np.zeros((2048, 2048), np.uint8)
    for k in range(4): O = ROSE.outline(k, 2000); cv2.fillPoly(M, [np.round(np.c_[(k % 2+O[:, 0]+.5)*1024-.5, (k//2+1-O[:, 1])*1024-.5]*16).astype(np.int32)], 255, cv2.LINE_AA, 4)
    a = M[..., None]/255.; o = load(OUT+'/rose_petal_orm.png'); I = [load(OUT+f'/rose_petal_{n}.png') for n in ('front', 'back', 'normal')]+[np.stack([o[..., 1]]*3, -1), np.stack([o[..., 2]]*3, -1), np.stack([o[..., 0]]*3, -1)]
    I = [cv2.resize((i*a+(1-a)*np.array([.33, .33, .34])).astype(np.float32), (900, 900), interpolation=cv2.INTER_AREA) for i in I]; save8(out, np.vstack([np.hstack(I[:3]), np.hstack([I[4], I[3], I[5]])])); print('saved', out)

def main(what, out=None, w=900, spp=48):
    out = out or f'{REN}/{"flat_atlas_preview" if what == "flat" else what}.png'; os.makedirs(os.path.dirname(out), exist_ok=True); w = int(w)
    if what == 'flat': return flat(out)
    s = setup(w, int(w*.75), int(spp)); wall(); m = petal_material(); c = (0, 0, .012)
    front = lambda e: area('front', (.1, -2.9, 1.0), (0, 0, 0), (2.5, 2.0), e, (1, .97, .93)); sky = lambda e: area('sky', (-1.2, .60, .75), (0, 0, 0), (1.15, 1.7), e, (.80, .89, 1.))
    if what == 'petals': add_petals(group(), m); sun(SUN, 5.); sky(20); front(75); camera((-.05, -.36, .05), c, 85, 11)
    elif what == 'backlit': add_petals(group(), m); sun((.35, -.80, -.38), 8); sky(18); front(22); camera((.01, -.36, .03), c, 85, 11)
    elif what in ('macro', 'macro_side', 'rake', 'macro_back'):
        net = curved(0, a0=60, a1=20, reflex=60, cup=40, seed=1); R = Matrix.Rotation(np.pi, 4, 'Z'); _, W = add_petals([(0, net, R)], m, (260, 300)); W = W[0]
        q = {'macro': (.20, .80), 'macro_side': (-.27, .74), 'rake': (0, .60), 'macro_back': (.25, .80)}[what]; ab = [np.atleast_1d(v) for v in ROSE.to_domain(*q)]
        P, n = eval_net(W, *ab, normals=True); P2 = eval_net(W, ab[0], ab[1]+.01); p = Vector(P[0]); n = Vector(n[0])*(-1 if what == 'macro_back' else 1); up = Vector((P2-P)[0]).normalized(); F = .020 if what != 'rake' else .050
        d = (n-.35*up*(what != 'rake')+n.cross(up)*.15).normalized(); rk = (up*.25+n.cross(up)).normalized(); sun(-(rk+n*.55), 2.0); area('sky', p+n*.6-rk*.5, p, (.7, .7), 1.6, (.82, .90, 1)); area('fr', p+n*.9+rk*.5, p, (1.2, 1.2), 3.4, (1, .97, .93)); camera(p+d*F*100/36, p, 100, 32 if what != 'rake' else 22); s.view_settings.exposure = .45
    elif what == 'portrait':
        f = [f for f in ('rose_bloom_1.npz', 'crude_bloom.npz') if os.path.exists('/home/user/of-work/build/'+f)][0]; z = np.load('/home/user/of-work/build/'+f); print(f, z['net'].shape)
        petals_object(z, ROSE, .85, m, res=(48, 60)); sun(SUN, 5.); sky(20); front(75); camera((-.05, -.27, .185), (0, 0, .026), 85, 11)
    elif what == 'bloom_back':
        z = np.load('/home/user/of-work/build/rose_bloom_1.npz'); petals_object(z, ROSE, .85, m, res=(48, 60)); sun((.30, -.80, -.45), 8); sky(18); front(20); camera((.03, -.27, .14), (0, 0, .026), 85, 11)
    s.render.filepath = out; bpy.ops.render.render(write_still=True); print('saved', out)
if __name__ == '__main__': main(*sys.argv[1:])
