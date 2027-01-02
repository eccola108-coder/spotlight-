// The magnifying glass: a brass ring with a wooden handle, and glass that really magnifies what lies under it:
// the scene is drawn a second time around the middle of the glass, and under it the picture and the colours of the page.
import * as THREE from 'three';
const ZOOM = 1.5, EDGE = 1.30;

export class Lens {
  constructor(r, pic) {
    this.r = r; const float = r.extensions.has('EXT_color_buffer_float') || r.extensions.has('EXT_color_buffer_half_float');
    this.rt = new THREE.WebGLRenderTarget(512, 512, { type: float ? THREE.HalfFloatType : THREE.UnsignedByteType, samples: 4 });
    const tex = this.photo = new THREE.CanvasTexture(pic); tex.generateMipmaps = false; tex.minFilter = THREE.LinearFilter; tex.colorSpace = THREE.NoColorSpace;
    const v3 = () => new THREE.Vector3();
    this.u = { scene: { value: this.rt.texture }, photo: { value: tex }, mid: { value: new THREE.Vector2() }, R: { value: 100 }, turn: { value: 0 }, rect: { value: new THREE.Vector4(0, 0, 1, 1) }, win: { value: new THREE.Vector4() }, K: { value: 1 }, c1: { value: v3() }, c2: { value: v3() }, c3: { value: v3() } };
    const glass = new THREE.ShaderMaterial({
      uniforms: this.u, defines: { ZOOM: ZOOM.toFixed(3), EDGE: EDGE.toFixed(3) },
      vertexShader: 'varying vec2 q; uniform float turn; void main(){ float c=cos(turn), s=sin(turn); q=mat2(c,s,-s,c)*position.xy; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
      fragmentShader: `varying vec2 q; uniform sampler2D scene, photo; uniform vec2 mid; uniform float R, K; uniform vec4 rect, win; uniform vec3 c1, c2, c3;
        vec3 srgb(vec3 c){ return mix(c*12.92, 1.055*pow(max(c,vec3(.0031308)),vec3(.41666))-.055, step(vec3(.0031308),c)); }
        void main(){
          float r=length(q), f=(1.+(EDGE-1.)*pow(min(r,1.),4.))/ZOOM; vec2 pt=mid+vec2(q.x,-q.y)*R*f;
          vec2 w=(pt*K+win.xy-.3*win.zw)/(win.zw*vec2(.95,1.)); float d=length(w);
          vec3 col=d<.58?mix(c1,c2,d/.58):mix(c2,c3,min(1.,(d-.58)/.42));
          vec2 h=rect.zw*.5, a=abs(pt-rect.xy-h)-h; float o=length(max(a,0.))+min(max(a.x,a.y),0.);
          if(o<16.) col=vec3(.965,.925,.847); if(o<5.) col=vec3(.212,.271,.498);
          if(o<0.) col=texture2D(photo,vec2((pt.x-rect.x)/rect.z,1.-(pt.y-rect.y)/rect.w)).rgb;
          vec4 s=texture2D(scene,.5+q*f*ZOOM/EDGE*.5); if(s.a>.002) col=mix(col,srgb(s.rgb/s.a),min(1.,s.a));
          col*=1.-.30*smoothstep(.80,1.,r); col=mix(col,vec3(1.),.05);
          float arc=smoothstep(.10,0.,abs(r-.80))*smoothstep(.55,.95,dot(normalize(q+1e-4),normalize(vec2(-.75,.66)))), low=smoothstep(.07,0.,abs(r-.86))*smoothstep(.80,1.,dot(normalize(q+1e-4),normalize(vec2(.7,-.7))));
          gl_FragColor=vec4(mix(col,vec3(1.),arc*.62+low*.28),1.);
        }`,
    });
    const brass = new THREE.MeshPhysicalMaterial({ color: '#e7b34c', roughness: .18, metalness: .45, clearcoat: 1, clearcoatRoughness: .1 }), wood = new THREE.MeshPhysicalMaterial({ color: '#8a4b2f', roughness: .3, clearcoat: 1, clearcoatRoughness: .12 });
    const g = this.g = new THREE.Group(), add = (geo, m, x = 0, y = 0, z = 0, cast = true) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.castShadow = cast; g.add(o); return o; };
    add(new THREE.CircleGeometry(1.01, 72), glass, 0, 0, 0, false);
    add(new THREE.TorusGeometry(1.075, .095, 20, 88), brass); add(new THREE.TorusGeometry(1.0, .030, 10, 80), brass, 0, 0, .055, false);
    const lathe = P => new THREE.LatheGeometry(P.map(p => new THREE.Vector2(...p)), 32);
    add(lathe([[0, -1.13], [.10, -1.13], [.10, -1.24], [.145, -1.26], [.145, -1.33], [.11, -1.35], [.11, -1.44], [0, -1.44]].reverse()), brass);
    const H = []; for (let i = 0; i <= 18; i++) { const u = i / 18; H.push([.115 + .060 * Math.sin(Math.PI * Math.pow(u, .8)) + .030 * u, -1.42 - 1.18 * u]); } add(lathe([[0, -1.42], ...H, [0, -2.60]].reverse()), wood);
    add(lathe([[0, -2.58], [.150, -2.58], [.160, -2.64], [.12, -2.73], [0, -2.75]].reverse()), brass);
    g.visible = false; this.eye = new THREE.PerspectiveCamera(); this.eye.matrixAutoUpdate = this.eye.matrixWorldAutoUpdate = false; this.cut = new THREE.Matrix4(); this.v = new THREE.Vector3();
  }
  // the picture has changed
  again(cv) { const t = this.photo; if (this.pw !== cv.width) { this.pw = cv.width; t.dispose(); } t.needsUpdate = true; }
  // what the glass needs to know of the page: pic = the frame on the stage, win = shift and size of the window, K = its scale, cols = the page's gradient
  page({ pic, win, K, cols }) {
    if (pic) this.u.rect.value.set(pic.x, pic.y, pic.w, pic.h); if (win) { this.u.win.value.set(...win); this.u.K.value = K; }
    cols?.forEach((c, i) => this.u['c' + (i + 1)].value.set(...[1, 3, 5].map(k => parseInt(c.slice(k, k + 2), 16) / 255)));
  }
  // draw what lies under the glass
  see(s, cam, W, H) {
    const g = this.g; if (!g.visible) return; g.updateMatrixWorld(true); const v = this.v.setFromMatrixPosition(g.matrixWorld), z = v.z; v.project(cam);
    const R = g.scale.x * cam.position.z / (cam.position.z - z), half = R * EDGE / ZOOM, kx = half / (W / 2), ky = half / (H / 2); this.u.mid.value.set((v.x + 1) / 2 * W, (1 - v.y) / 2 * H); this.u.R.value = R; this.u.turn.value = g.rotation.z;
    this.cut.set(1 / kx, 0, 0, -v.x / kx, 0, 1 / ky, 0, -v.y / ky, 0, 0, 1, 0, 0, 0, 0, 1);
    const e = this.eye, r = this.r; e.matrixWorld.copy(cam.matrixWorld); e.matrixWorldInverse.copy(cam.matrixWorldInverse); e.projectionMatrix.multiplyMatrices(this.cut, cam.projectionMatrix); e.projectionMatrixInverse.copy(e.projectionMatrix).invert();
    const a = r.shadowMap.autoUpdate; g.visible = false; r.shadowMap.autoUpdate = !this.warm; this.warm = true; r.setRenderTarget(this.rt); r.render(s, e); r.setRenderTarget(null); r.shadowMap.autoUpdate = a; g.visible = true;
  }
}
