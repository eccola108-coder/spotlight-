/* gltf.js — the one place where files are read.
   loadGLB(url): normal GLB, or (when the page was packed for a host that refuses .glb) url.json = {"glb":"<base64>"}. Meshopt compression always understood. */
import * as T from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';

const ROOT = new URL('../../assets/', import.meta.url).href;
/** 'sets/hall/set.json' → full address next to this page; absolute addresses are left alone */
export const asset = p => (/^(https?:|blob:|data:|\/)/.test(p) ? p : new URL(p, ROOT).href);
const loader = new GLTFLoader(); loader.setMeshoptDecoder(MeshoptDecoder);

/** download with progress 0…1 */
async function bytes(url, onProgress) {
  const r = await fetch(url); if (!r.ok) throw new Error(`${r.status} ${url}`);
  const total = +r.headers.get('content-length') || 0; if (!onProgress || !total || !r.body) { const b = await r.arrayBuffer(); onProgress?.(1); return b; }
  const parts = [], reader = r.body.getReader(); let n = 0; for (;;) { const { done, value } = await reader.read(); if (done) break; parts.push(value); n += value.length; onProgress(Math.min(1, n / total)); }
  const o = new Uint8Array(n); let at = 0; for (const p of parts) { o.set(p, at); at += p.length; } return o.buffer;
}
export async function loadGLB(url, onProgress) {
  url = asset(url); let data;
  if (globalThis.__PACKED) { const s = JSON.parse(new TextDecoder().decode(await bytes(url + '.json', onProgress))).glb; if (Uint8Array.fromBase64) data = Uint8Array.fromBase64(s).buffer; else { const b = atob(s), o = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) o[i] = b.charCodeAt(i); data = o.buffer; } }
  else data = await bytes(url, onProgress);
  return loader.parseAsync(data, url.slice(0, url.lastIndexOf('/') + 1));
}
export async function loadJSON(url) { const r = await fetch(asset(url)); if (!r.ok) throw new Error(`${r.status} ${url}`); return r.json(); }
/** picture → texture, decoded off the main thread where possible. flipY false = glTF/lightmap convention, true = three's usual */
export async function loadTexture(url, { srgb = true, flipY = false, mip = false } = {}) {
  url = asset(url); let t;
  try {
    const r = await fetch(url); if (!r.ok) throw new Error(`${r.status} ${url}`); const blob = await r.blob();
    const bmp = await createImageBitmap(blob, { imageOrientation: flipY ? 'flipY' : 'from-image', premultiplyAlpha: 'none', colorSpaceConversion: 'none' }); t = new T.Texture(bmp); t.flipY = false; t.userData.bitmap = bmp;
  } catch (e) { if (/^\d{3} /.test(e.message)) throw e; t = await new T.TextureLoader().loadAsync(url); t.flipY = flipY; }
  t.colorSpace = srgb ? T.SRGBColorSpace : T.NoColorSpace; t.generateMipmaps = mip; t.minFilter = mip ? T.LinearMipmapLinearFilter : T.LinearFilter; t.magFilter = T.LinearFilter; t.wrapS = t.wrapT = T.ClampToEdgeWrapping; t.needsUpdate = true; t.name = url.split('/').pop(); return t;
}
export function disposeTexture(t) { t?.userData?.bitmap?.close?.(); t?.dispose(); }
