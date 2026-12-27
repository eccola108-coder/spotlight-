// Small KTX2 / meshopt test files -> /home/user/of-work/build/viewer_test/. Run once: node web/test/make_fixtures.mjs
import { createRequire } from 'node:module'; import { execFileSync } from 'node:child_process'; import fs from 'node:fs';
const M = '/home/user/of-work/js/node_modules/', req = createRequire(M + 'x.js'), sharp = req('sharp'), { Document, NodeIO } = req('@gltf-transform/core'), { ALL_EXTENSIONS, KHRTextureBasisu, EXTMeshoptCompression } = req('@gltf-transform/extensions'), { MeshoptEncoder } = req('meshoptimizer');
const out = '/home/user/of-work/build/viewer_test/', K = '/home/user/of-work/ktx/KTX-Software-4.4.2-Linux-x86_64/'; fs.mkdirSync(out, { recursive: true });
const px = Buffer.alloc(64 * 64 * 3); for (let i = 0; i < 4096; i++) { px[i * 3] = i % 64 * 4; px[i * 3 + 1] = (i >> 6) * 4; px[i * 3 + 2] = 128; }
await sharp(px, { raw: { width: 64, height: 64, channels: 3 } }).png().toFile(out + 't.png');
const env = { ...process.env, LD_LIBRARY_PATH: K + 'lib' };
execFileSync(K + 'bin/toktx', ['--t2', '--genmipmap', '--encode', 'etc1s', '--assign_oetf', 'srgb', out + 'etc1s.ktx2', out + 't.png'], { env });
execFileSync(K + 'bin/toktx', ['--t2', '--genmipmap', '--encode', 'uastc', '--zcmp', '10', '--assign_oetf', 'srgb', out + 'uastc.ktx2', out + 't.png'], { env });
await MeshoptEncoder.ready;
const d = new Document(), b = d.createBuffer(), n = 33, pos = [], uv = [], idx = [];
for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { pos.push(x / 32, y / 32, Math.sin(x / 5) * .1); uv.push(x / 32, y / 32); if (x < 32 && y < 32) { const i = y * n + x; idx.push(i, i + 1, i + n, i + 1, i + n + 1, i + n); } }
const acc = (t, a) => d.createAccessor().setType(t).setArray(a).setBuffer(b);
const tex = d.createTexture('t').setMimeType('image/ktx2').setImage(fs.readFileSync(out + 'uastc.ktx2')), mat = d.createMaterial().setBaseColorTexture(tex);
d.createExtension(KHRTextureBasisu).setRequired(true); d.createExtension(EXTMeshoptCompression).setRequired(true).setEncoderOptions({ method: 'quantize' });
d.createScene().addChild(d.createNode().setMesh(d.createMesh().addPrimitive(d.createPrimitive().setAttribute('POSITION', acc('VEC3', new Float32Array(pos))).setAttribute('TEXCOORD_0', acc('VEC2', new Float32Array(uv))).setIndices(acc('SCALAR', new Uint16Array(idx))).setMaterial(mat))));
await new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.encoder': MeshoptEncoder }).write(out + 'test.glb', d);
console.log(fs.readdirSync(out));
