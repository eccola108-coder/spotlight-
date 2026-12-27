// Camera rig. A view, in metres and three.js axes (Y up; fromBlender() converts):
//   { pos, target, focalLengthMm, focusDistance?, fstop?, offsetX?, offsetY? }
// Sensor 36 x 27 mm. 4:3 shows exactly that; wider screens show more at the sides, narrower ones more above and below.
// focusDistance: along the view axis, default = distance to target. fstop 0 / missing = no depth of field.
// offsetX / offsetY: lens shift; the subject moves right / up by this part of the picture width / height, without distortion.
import { MathUtils, Vector3 } from 'three';

export const fromBlender = ([x, y, z]) => [x, z, -y];
/** {pos, target, lens, fstop, focus, shift: [x, y]} as in web/views.json. Blender's shift moves the frame, in parts of the
 *  long sensor side; ours moves the subject, in parts of width and height. */
export const viewFromBlender = v => ({ pos: fromBlender(v.pos), target: fromBlender(v.target), focalLengthMm: v.lens, fstop: v.fstop, focusDistance: v.focus,
  offsetX: -(v.shift?.[0] ?? 0), offsetY: -(v.shift?.[1] ?? 0) * 36 / 27 });
const SENSOR_W = 36, SENSOR_H = 27, OPEN = 1 / 64;       // f/64 stands for "everything sharp" while moving

// A pose is a flat vector, so that a move is one curve: the camera orbits, zooms and refocuses together.
const pose = v => {
  const d = v.pos.map((p, i) => p - v.target[i]), r = Math.hypot(...d);
  return [...v.target, Math.atan2(d[0], d[2]), Math.asin(MathUtils.clamp(d[1] / r, -.9998, .9998)), Math.log(r), Math.log(v.focalLengthMm),
    Math.log((v.focusDistance ?? r) / r), v.fstop ? 1 / v.fstop : 0, v.offsetX ?? 0, v.offsetY ?? 0];
};

export function createCameraRig(stage, { reducedMotion = false } = {}) {
  const { camera } = stage, target = new Vector3();
  let p = null, from, to, vel, t = 0, T = 0, done = null, aspect = 4 / 3, size = [4, 3];

  function apply() {
    if (!p) return;
    const r = Math.exp(p[5]), ce = Math.cos(p[4]), f = Math.exp(p[6]);
    target.set(p[0], p[1], p[2]);
    camera.position.set(p[0] + r * ce * Math.sin(p[3]), p[1] + r * Math.sin(p[4]), p[2] + r * ce * Math.cos(p[3]));
    camera.lookAt(target);
    const h = Math.max(SENSOR_H, SENSOR_W / aspect);
    camera.fov = MathUtils.radToDeg(2 * Math.atan(h / 2 / f)); camera.aspect = aspect;
    const [w, hh] = size;
    if (p[9] || p[10]) camera.setViewOffset(w, hh, -p[9] * w, p[10] * hh, w, hh); else { camera.clearViewOffset(); camera.updateProjectionMatrix(); }
    camera.updateMatrixWorld();
    stage.post.setLens({ focalLength: f / 1000, focus: r * Math.exp(p[7]), fstop: p[8] > OPEN * .5 ? 1 / p[8] : 0, sensorHeight: h / 1000 });
  }
  stage.onResize((w, h) => { size = [w, h]; aspect = w / h; apply(); });

  // quintic: starts with the present speed (so a move can be interrupted at any moment), ends at rest
  function sample(s) {
    for (let i = 0; i < p.length; i++) { const d = to[i] - from[i], v = vel[i] * T; p[i] = from[i] + v * s + ((10 * d - 6 * v) + ((8 * v - 15 * d) + (6 * d - 3 * v) * s) * s) * s ** 3; }
  }
  const speed = s => from.map((_, i) => { const d = to[i] - from[i], v = vel[i] * T; return (v + ((30 * d - 18 * v) + ((32 * v - 60 * d) + (30 * d - 15 * v) * s) * s) * s * s) / T; });
  const finish = ok => { T = 0; const f = done; done = null; f?.(ok); };

  stage.addUpdater(dt => {
    if (!T) return false;
    t = Math.min(t + dt, T); sample(t / T); apply();
    if (t < T) return true;
    p = [...to]; apply(); finish(true); return false;
  });

  return {
    get moving() { return T > 0; },
    get target() { return target; },
    set reducedMotion(v) { reducedMotion = v; }, get reducedMotion() { return reducedMotion; },
    /** at once */
    jump(view) { if (T) finish(false); p = pose(view); apply(); stage.invalidate(); },
    /** resolves true on arrival, false when another move took over. seconds: 1.2-2 by itself, from the length of the way */
    moveTo(view, { seconds } = {}) {
      if (!p) { this.jump(view); return Promise.resolve(true); }
      if (reducedMotion) { stage.crossfade(() => this.jump(view)); return Promise.resolve(true); }
      const v = T ? speed(t / T) : p.map(() => 0); if (T) finish(false);
      from = [...p]; to = pose(view); vel = v;
      to[3] = from[3] + MathUtils.euclideanModulo(to[3] - from[3] + Math.PI, 2 * Math.PI) - Math.PI;       // the short way round
      const r = Math.exp(Math.min(from[5], to[5])), way = Math.hypot(to[0] - from[0], to[1] - from[1], to[2] - from[2]) / r + Math.abs(to[3] - from[3]) + Math.abs(to[4] - from[4]) + Math.abs(to[5] - from[5]);
      t = 0; T = seconds ?? MathUtils.clamp(1.1 + way * .45, 1.2, 2);
      stage.invalidate();
      return new Promise(res => { done = res; });
    },
  };
}
