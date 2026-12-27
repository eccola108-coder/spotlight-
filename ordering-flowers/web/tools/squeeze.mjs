// squeeze.mjs in.glb out.glb - quantise and Meshopt-compress a flower GLB. Petal nets become plain point sets with morph targets.
import { createRequire } from 'module'; import path from 'path'; import fs from 'fs';
const root = process.env.OF_NODE || '/home/user/of-work/js', imp = async n => import(createRequire(root + '/x.js').resolve(n));
const { NodeIO } = await imp('@gltf-transform/core'), { ALL_EXTENSIONS, KHRMeshQuantization, EXTMeshoptCompression } = await imp('@gltf-transform/extensions');
const { quantize, reorder, prune, dedup } = await imp('@gltf-transform/functions'), { MeshoptEncoder, MeshoptDecoder } = await imp('meshoptimizer');
await MeshoptEncoder.ready; await MeshoptDecoder.ready;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.encoder': MeshoptEncoder, 'meshopt.decoder': MeshoptDecoder });
const [, , src, dst] = process.argv, d = await io.read(src), R = d.getRoot();
for (const m of R.listMeshes()) for (const p of m.listPrimitives()) {
  const id = p.getAttribute('_ID'); if (!id) continue;
  // restore the grid order petal by petal, drop the cage
  const A = [p.getAttribute('POSITION'), ...p.listTargets().map(t => t.getAttribute('POSITION'))], I = id.getArray(), n = I.length;
  for (const a of A) { const s = a.getArray(), o = new Float32Array(s.length); for (let i = 0; i < n; i++) { const k = Math.round(I[i]) * 3; o[k] = s[i * 3]; o[k + 1] = s[i * 3 + 1]; o[k + 2] = s[i * 3 + 2]; } a.setArray(o); }
  p.setAttribute('_ID', null); p.setIndices(null); p.setMode(0);
}
await d.transform(dedup(), prune({ keepAttributes: true, keepLeaves: true, keepExtras: true }), quantize({ quantizePosition: 16, quantizeTexcoord: 14, quantizeGeneric: 16, quantizeNormal: 10, quantizeColor: 8, quantizationVolume: 'mesh' }));
for (const m of R.listMeshes()) { if (m.listPrimitives().some(p => p.getMode() === 0)) continue; }
await d.transform(reorder({ encoder: MeshoptEncoder, target: 'size' }));
d.createExtension(KHRMeshQuantization).setRequired(true); d.createExtension(EXTMeshoptCompression).setRequired(true).setEncoderOptions({ method: EXTMeshoptCompression.EncoderMethod.FILTER ?? 'filter' });
await io.write(dst, d); console.log(src, fs.statSync(src).size, '->', fs.statSync(dst).size);
