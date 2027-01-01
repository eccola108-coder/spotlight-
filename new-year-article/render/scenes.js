/* Runs inside live.html: takes the figures of "Happy New Year!" apart, puts them together again and photographs them.
   Added to them: only a bucket with foam, a broom and a television set. */
(() => {
  const L = world.lab(), { T, gl, all, cam } = L, made = {};
  const part = (key, k, keep) => {                       // a fresh copy of scene k; keep(x, y, z, colour, mesh) says which triangles stay
    if (made[key]) return made[key];
    const m = L.make(k), g = m.group;
    m.anim.forEach(f => f(1.5, false));
    g.rotation.set(0, 0, 0); g.updateMatrixWorld(true);
    if (keep) g.traverse(o => {
      if (!o.isMesh || o.isInstancedMesh && !(o.count > 0)) return;
      const c = o.material.color ? o.material.color.getHexString() : '', v = new T.Vector3();
      if (o.isInstancedMesh) {
        const M = new T.Matrix4(), z = new T.Matrix4().makeScale(0, 0, 0);
        for (let i = 0; i < o.count; i++) { o.getMatrixAt(i, M); v.setFromMatrixPosition(M).applyMatrix4(o.matrixWorld); if (!keep(v.x, v.y, v.z, c, o)) o.setMatrixAt(i, z); }
        o.instanceMatrix.needsUpdate = true; return;
      }
      const q = o.geometry.clone(), p = q.attributes.position, ix = q.index ? q.index.array : Uint32Array.from({ length: p.count }, (_, i) => i), out = [];
      for (let i = 0; i < ix.length; i += 3) {
        v.set(0, 0, 0);
        for (let j = 0; j < 3; j++) { v.x += p.getX(ix[i + j]) / 3; v.y += p.getY(ix[i + j]) / 3; v.z += p.getZ(ix[i + j]) / 3; }
        v.applyMatrix4(o.matrixWorld);
        if (keep(v.x, v.y, v.z, c, o)) out.push(ix[i], ix[i + 1], ix[i + 2]);
      }
      q.setIndex(out); o.geometry = q;
    });
    all.add(g); g.visible = false;
    return made[key] = m;
  };
  const std = (color, roughness = .5, metalness = 0, o = {}) => new T.MeshStandardMaterial({ color, roughness, metalness, ...o });
  const put = (g, geo, mat, x = 0, y = 0, z = 0) => { const m = new T.Mesh(geo, mat); m.position.set(x, y, z); g.add(m); return m; };
  const V2 = (x, y) => new T.Vector2(x, y), V3 = (x, y, z) => new T.Vector3(x, y, z);
  const own = {
    bucket() {
      const g = new T.Group(), teal = std(0x2f8f8a, .28, .15), cream = std(0xfff1d2, .4), gold = std(0xe0a03a, .28, .75), foam = std(0xffffff, .55);
      put(g, new T.LatheGeometry([V2(0, 0), V2(.6, 0), V2(.63, .03), V2(.84, 1.2), V2(.88, 1.24), V2(.84, 1.27), V2(.8, 1.22), V2(.62, .1), V2(0, .1)], 72), teal);
      for (const [y, r, t] of [[1.24, .865, .045], [.06, .63, .035]]) put(g, new T.TorusGeometry(r, t, 20, 90), gold, 0, y).rotation.x = Math.PI / 2;
      put(g, new T.LatheGeometry([V2(.708, .44), V2(.716, .445), V2(.772, .8), V2(.764, .805)], 72), cream);
      let s = 7; const R = (a, b) => { s = (s * 16807) % 2147483647; return a + (b - a) * s / 2147483647; };
      for (let i = 0; i < 90; i++) { const a = R(0, 6.28), d = Math.sqrt(R(0, 1)) * .72, r = R(.11, .24) * (1 - d * .25); put(g, new T.SphereGeometry(r, 28, 20), foam, Math.cos(a) * d, 1.2 + (1 - d * d) * .34 + R(-.03, .05), Math.sin(a) * d); }
      /* the foam hangs over the edge in round heaps, a few bubbles stand on it */
      for (const a of [.75, 1.15, 1.5, 1.95, 2.45]) { const s = R(.15, .22); put(g, new T.SphereGeometry(s, 28, 20), foam, Math.cos(a) * .86, 1.14, Math.sin(a) * .86); put(g, new T.SphereGeometry(s * .72, 28, 20), foam, Math.cos(a + .17) * .92, 1.14 - s * .75, Math.sin(a + .17) * .92); }
      return g;
    },
    broom() {
      const g = new T.Group(), wood = std(0xb9763c, .5), red = std(0xc4303a, .4), dark = std(0xc98a2c, .8);
      put(g, new T.CylinderGeometry(.06, .065, 3.3, 28), wood, 0, 2.55); put(g, new T.SphereGeometry(.075, 24, 18), red, 0, 4.22);
      let s = 11; const R = (a, b) => { s = (s * 16807) % 2147483647; return a + (b - a) * s / 2147483647; };
      const straw = [std(0xe9b959, .75), std(0xdda544, .75), std(0xf3cd7c, .75)];
      for (let i = 0; i < 210; i++) {
        const a = R(0, 6.28), d = Math.sqrt(R(0, 1)), x = Math.cos(a) * d, z = Math.sin(a) * d * .55, e = R(0, .07);
        put(g, new T.TubeGeometry(new T.CatmullRomCurve3([V3(x * .1, 1.32, z * .1), V3(x * .17, 1.02, z * .17), V3(x * .42, .5, z * .42), V3(x * .56, e, z * .56)]), 10, .021, 6), straw[i % 3]);
      }
      put(g, new T.SphereGeometry(.16, 32, 20), dark, 0, 1.22).scale.set(1, 1.3, .8);
      for (const y of [1.06, 1.18, 1.3]) { const t = put(g, new T.TorusGeometry(.165 - (y - 1.06) * .12, .034, 14, 48), red, 0, y); t.rotation.x = Math.PI / 2; t.scale.y = .8; }
      return g;
    },
    tv() {                                                // the screen is a hole: the tower is photographed for it separately
      const g = new T.Group(), rr = (w, h, r, P = T.Shape) => { const s = new P(); s.moveTo(-w + r, -h); s.lineTo(w - r, -h); s.quadraticCurveTo(w, -h, w, -h + r); s.lineTo(w, h - r); s.quadraticCurveTo(w, h, w - r, h); s.lineTo(-w + r, h); s.quadraticCurveTo(-w, h, -w, h - r); s.lineTo(-w, -h + r); s.quadraticCurveTo(-w, -h, -w + r, -h); return s; };
      const red = std(0xa82a35, .34, .05), gold = std(0xe0a03a, .28, .75), dark = std(0x232a44, .5), wood = std(0x8a4f2a, .5);
      const body = rr(2.75, 2.55, .5); body.holes.push(rr(2.3, 2.1, .42, T.Path));
      put(g, new T.ExtrudeGeometry(body, { depth: .9, bevelEnabled: true, bevelSize: .09, bevelThickness: .09, bevelSegments: 8, curveSegments: 24 }), red, 0, 0, -.9);
      const rim = rr(2.33, 2.13, .44); rim.holes.push(rr(2.22, 2.02, .4, T.Path));
      put(g, new T.ExtrudeGeometry(rim, { depth: .05, bevelEnabled: true, bevelSize: .03, bevelThickness: .03, bevelSegments: 5, curveSegments: 24 }), gold, 0, 0, .06);
      for (const x of [-1.9, 1.9]) { const q = put(g, new T.CylinderGeometry(.15, .07, .8, 28), wood, x, -2.95, -.4); q.rotation.z = x > 0 ? .16 : -.16; put(g, new T.SphereGeometry(.09, 20, 16), gold, x + (x > 0 ? .07 : -.07), -3.34, -.4); }
      put(g, new T.SphereGeometry(.34, 40, 24, 0, 6.3, 0, 1.6), dark, 0, 2.58, -.45);
      for (const d of [-1, 1]) { const q = put(g, new T.CylinderGeometry(.022, .034, 1.35, 16), gold, d * .42, 3.3, -.45); q.rotation.z = -d * .52; put(g, new T.SphereGeometry(.085, 24, 18), red, d * .76, 3.89, -.45); }
      return g;
    },
  };
  Object.values(own).forEach((f, i) => { const k = Object.keys(own)[i]; const g = f(); g.visible = false; all.add(g); made[k] = { group: g, anim: [] }; });

  /* which triangles stay: x, y, z = the middle of the triangle in its scene, c = its colour */
  const up = y => y > .235, near = (x, z, a, b, r) => Math.hypot(x - a, z - b) < r, SNOW = 'fbfafa', FIR = ['125046', '167064', '773b1f'];
  const ring = (y, r) => y < .19 && r;                                                            // the round stand
  const noTree6 = (x, y, z) => { const a = Math.abs(x); return !(near(x, z, 0, -1.46, 1.35) && z < -.5) && !(a < .62 && y > 1.3 && z < -.1) && !(a < .8 && y < 1.3 && z < .2); };
  const PARTS = {
    globe: [0], cal: [1], tree: [2], moroz: [3], meal: [4], tower: [5], kids: [6], city: [7], dolls: [9],
    clean: [6, (x, y, z, c) => c === SNOW ? y < .25 : FIR.includes(c) ? false : ring(y, 1) || y > .2 && noTree6(x, y, z) && !(y < .95 && (z > .95 || Math.abs(x) < .8) || y < 1.55 && Math.abs(x) < .62 || y < 1.4 && z > 1.35)],
    kids0: [6, (x, y, z, c) => up(y) && c !== SNOW && !FIR.includes(c) && noTree6(x, y, z)],
    firs0: [6, (x, y, z, c) => up(y) && (c === SNOW || FIR.includes(c))],
    moroz0: [3, (x, y, z, c) => up(y) && c !== SNOW && !FIR.includes(c)],
    snowman: [1, (x, y, z) => up(y) && near(x, z, 1.86, 1.2, 1.02) && y < 3.4],
    dolls0: [9, (x, y, z, c) => up(y) && c !== SNOW && !FIR.includes(c) && (c === 'ffffff' || !near(x, z, -1.42, 1.15, .72) && !near(x, z, -.66, 1.85, .34))],
    tree0: [2, (x, y, z) => up(y) && near(x, z, 0, -.68, 1.74) && !(Math.abs(x) > .95 && z > .35)],
    disc: [6, (x, y, z, c) => c === SNOW ? y < .25 : y < .19],
  };
  window.shot = q => {
    gl.setPixelRatio(1); gl.setSize(q.w, q.h, false);
    Object.values(made).forEach(m => { m.group.visible = false; });
    for (const p of q.parts) {
      const d = PARTS[p.n], m = d ? part(p.n, d[0], d[1]) : made[p.n], g = m.group, r0 = d && !p.raw ? L.table[d[0]][4] : 0;
      m.anim.forEach(f => f(p.t ?? 1.5, !!p.still));
      if (p.hide || p.only) g.children.forEach((o, i) => { if (o.v0 === undefined) o.v0 = o.visible; o.visible = o.v0 && !(p.hide || []).includes(i) && (!p.only || p.only.includes(i)); });
      if (!p.glow) g.traverse(o => { if (o.isSprite || o.isPoints) { if (o.v1 === undefined) o.v1 = o.visible; o.visible = !p.dull && o.v1 && !(p.halo === 0 && o.isSprite && o.scale.x > (p.big || 1.1)); if (p.list) (window.SPR ||= []).push([+o.scale.x.toFixed(2), +o.position.x.toFixed(1), +o.position.y.toFixed(1)]); } });
      g.visible = true; g.scale.setScalar(p.s || 1); g.position.set(p.x || 0, p.y ?? (p.s ? .23 * (1 - p.s) : 0), p.z || 0); g.rotation.set(0, r0 + (p.rot || 0), p.lean || 0);
      (p.paint || []).forEach(([i, c]) => { const o = g.children[i]; o.material = o.material.clone(); o.material.color.set(c); });
    }
    const d = PARTS[q.parts[0].n], [S, I, E, A] = d ? L.table[d[0]] : [7, 7, 0, .1], el = q.tilt === undefined ? A : q.tilt, asp = q.w / q.h, span = q.span || Math.max(S, I / asp), cy = q.cy ?? E, x = q.cx || 0;
    cam.position.set(0, 20 * Math.sin(el), 20 * Math.cos(el)); cam.lookAt(0, 0, 0);
    cam.top = cy + span / 2; cam.bottom = cy - span / 2; cam.left = x - span * asp / 2; cam.right = x + span * asp / 2; cam.updateProjectionMatrix();
    gl.setClearColor(0, q.black ? 1 : 0); gl.render(all, cam);
    return L.canvas.toDataURL('image/png');
  };
})();
