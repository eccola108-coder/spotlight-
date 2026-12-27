// Assets by name. In the built file they sit base64-coded in <script type="application/octet-stream" data-asset="name">;
// in --dev mode window.__ASSET_URLS__ = {name: url}. Nothing else is ever requested.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { KTX2Loader } from 'three/addons/loaders/KTX2Loader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';

const MIME = { png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', webp: 'image/webp', avif: 'image/avif', mp3: 'audio/mpeg', m4a: 'audio/mp4', wav: 'audio/wav', woff2: 'font/woff2' };

function fromBase64(s) {
  if (Uint8Array.fromBase64) return Uint8Array.fromBase64(s);
  const pad = s.endsWith('==') ? 2 : s.endsWith('=') ? 1 : 0, out = new Uint8Array(s.length / 4 * 3 - pad), step = 1 << 18;
  for (let i = 0, o = 0; i < s.length; i += step) { const b = atob(s.slice(i, i + step)); for (let j = 0; j < b.length; j++) out[o++] = b.charCodeAt(j); }
  return out;
}

// KTX2Loader fetches its transcoder; this one takes it from memory, so it works from a file:// page.
class EmbeddedKTX2Loader extends KTX2Loader {
  constructor(js, wasm) { super(); this.js = js; this.wasm = wasm; }
  init() {
    return this.transcoderPending ??= Promise.all([this.js(), this.wasm()]).then(([js, wasm]) => {
      const fn = KTX2Loader.BasisWorker.toString(), K = KTX2Loader;
      this.workerSourceURL = URL.createObjectURL(new Blob([
        `let _EngineFormat=${JSON.stringify(K.EngineFormat)},_EngineType=${JSON.stringify(K.EngineType)},_TranscoderFormat=${JSON.stringify(K.TranscoderFormat)},_BasisFormat=${JSON.stringify(K.BasisFormat)};\n`,
        js, '\n', fn.slice(fn.indexOf('{') + 1, fn.lastIndexOf('}'))], { type: 'text/javascript' }));
      this.workerPool.setWorkerCreator(() => {
        const w = new Worker(this.workerSourceURL), transcoderBinary = wasm.slice(0);
        w.postMessage({ type: 'init', config: this.workerConfig, transcoderBinary }, [transcoderBinary]); return w;
      });
    });
  }
}

export function createAssets() {
  const dev = globalThis.__ASSET_URLS__, el = new Map(), kinds = new Map(), cache = new Map(), urls = new Map();
  if (dev) for (const [n, u] of Object.entries(dev)) kinds.set(n, u.split('.').pop());
  else for (const s of document.querySelectorAll('script[data-asset]')) { el.set(s.dataset.asset, s); kinds.set(s.dataset.asset, s.dataset.ext); }
  const need = n => { if (!kinds.has(n)) throw new Error(`asset "${n}" is not listed in assets.json (or its file was missing at build time)`); };
  let gltfLoader, ktx2;

  const assets = {
    names: [...kinds.keys()], has: n => kinds.has(n),
    /** ArrayBuffer; decoded once, the base64 text is dropped from the page */
    buffer(n) {
      need(n);
      if (!cache.has(n)) cache.set(n, dev ? fetch(dev[n]).then(r => { if (!r.ok) throw new Error(`${n}: ${r.status}`); return r.arrayBuffer(); })
        : new Promise(res => setTimeout(() => { const s = el.get(n), b = fromBase64(s.textContent.trim()).buffer; s.remove(); el.delete(n); res(b); })));
      return cache.get(n);
    },
    text: n => assets.buffer(n).then(b => new TextDecoder().decode(b)),
    json: n => assets.text(n).then(JSON.parse),
    async url(n) { if (!urls.has(n)) urls.set(n, URL.createObjectURL(new Blob([await assets.buffer(n)], { type: MIME[kinds.get(n)] ?? '' }))); return urls.get(n); },
    /** forget the bytes of an asset that is already on the GPU */
    release(n) { cache.delete(n); if (urls.has(n)) { URL.revokeObjectURL(urls.get(n)); urls.delete(n); } },
    init(renderer) {
      ktx2 = new EmbeddedKTX2Loader(() => assets.text('basis.js'), () => assets.buffer('basis.wasm')).detectSupport(renderer);
      gltfLoader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).setKTX2Loader(ktx2);
    },
    /** {scene, animations, ...}; meshopt and KTX2 inside are fine */
    async gltf(n) { return gltfLoader.parseAsync(await assets.buffer(n), ''); },
    /** png / jpg / webp / ktx2. Orientation as in glTF: v runs down (flipY = false). */
    async texture(n, { srgb = false, anisotropy = 8, wrap = THREE.ClampToEdgeWrapping } = {}) {
      const b = await assets.buffer(n); let t;
      if (kinds.get(n) === 'ktx2') t = await new Promise((ok, no) => ktx2.parse(b.slice(0), ok, no));
      else {
        t = new THREE.Texture(await createImageBitmap(new Blob([b], { type: MIME[kinds.get(n)] }), { colorSpaceConversion: 'none', premultiplyAlpha: 'none' }));
        t.flipY = false; t.generateMipmaps = true; t.needsUpdate = true;
      }
      t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; t.anisotropy = anisotropy; t.wrapS = t.wrapT = wrap; t.name = n;
      return t;
    },
    dispose() { ktx2?.dispose(); urls.forEach(u => URL.revokeObjectURL(u)); cache.clear(); },
  };
  return assets;
}
