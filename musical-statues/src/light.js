import * as THREE from 'three';
/* a soft photo studio seen only in reflections: big warm window left, cool strip right, creamy ceiling */
export function studio(r) {
  const s = new THREE.Scene(), add = (c, i, w, h, p, l = [0, 1, 0]) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(i), side: 2 })); m.position.set(...p); m.lookAt(...l); s.add(m); };
  s.add(new THREE.Mesh(new THREE.SphereGeometry(20, 24, 16), new THREE.ShaderMaterial({ side: 1, vertexShader: 'varying vec3 p; void main(){ p = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', fragmentShader: 'varying vec3 p; void main(){ vec3 c = mix(vec3(.46,.40,.38), vec3(.74,.62,.64), smoothstep(-.5,.25,p.y)); c = mix(c, vec3(.86,.78,.76), smoothstep(.2,1.,p.y)); gl_FragColor = vec4(c * .82, 1.); }' })));
  add('#fff0dc', 6.5, 5, 5, [-7, 6.5, 6]); add('#dfe6ff', 3.4, 2.2, 6, [9, 4, -1.5]); add('#fff6ec', 3.2, 6, 2.4, [1, 9.5, 0]); add('#ffd9c8', 1.7, 3, 4, [5, 2.6, 9]);
  const g = new THREE.PMREMGenerator(r), t = g.fromScene(s, .035).texture; g.dispose(); return t;
}
export function lights(s) {
  const key = new THREE.DirectionalLight('#ffe9cf', 2.5); key.position.set(-3.6, 5.6, 4.2); key.target.position.set(0, .7, 0); key.castShadow = true; key.shadow.mapSize.set(2048, 2048); Object.assign(key.shadow.camera, { left: -3.6, right: 3.6, top: 3.4, bottom: -3.2, near: 1, far: 16 }); key.shadow.radius = 5; key.shadow.bias = -.0004; key.shadow.normalBias = .012; s.add(key, key.target);
  const rim = new THREE.DirectionalLight('#cfdcff', 1.5); rim.position.set(4.2, 3.6, -4.6); s.add(rim); const fill = new THREE.DirectionalLight('#ffe6da', .62); s.add(fill, fill.target); return { key, rim, fill };
}
