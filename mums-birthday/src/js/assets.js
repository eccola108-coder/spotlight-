// Pictures lie in the page as base64 text in <script type="text/plain"> blocks. They are turned into blobs only when
// somebody asks for them, so the first page appears at once.
const urls = new Map();
let parsed = document.readyState !== 'loading';
const waiting = [];
if (!parsed) document.addEventListener('DOMContentLoaded', () => { parsed = true; waiting.splice(0).forEach((f) => f()); });
const whenParsed = () => (parsed ? Promise.resolve() : new Promise((r) => waiting.push(r)));

export async function assetURL(id) {
  if (!id) return null;
  if (urls.has(id)) return urls.get(id);
  let n = document.getElementById('a:' + id);
  if (!n || (!parsed && !n.nextElementSibling)) { await whenParsed(); n = document.getElementById('a:' + id); }
  if (urls.has(id)) return urls.get(id);
  if (!n) return null;
  const bin = atob(n.textContent.trim()), a = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) a[i] = bin.charCodeAt(i);
  const url = URL.createObjectURL(new Blob([a], { type: n.dataset.mime }));
  urls.set(id, url);
  n.textContent = '';
  return url;
}
export function hasAsset(id) { return urls.has(id) || !!document.getElementById('a:' + id); }

export async function picture(id) {
  const url = await assetURL(id);
  if (!url) return null;
  const im = new Image();
  im.decoding = 'async'; im.draggable = false; im.alt = '';
  im.src = url;
  try { await im.decode(); } catch (e) { if (!im.complete) await new Promise((r) => { im.onload = im.onerror = r; }); }
  return im.naturalWidth ? im : null;
}

// keep the pictures of the neighbour pages warm
const warm = new Map();
export function keepWarm(ids) {
  for (const k of [...warm.keys()]) if (!ids.includes(k)) warm.delete(k);
  for (const id of ids) if (id && !warm.has(id)) warm.set(id, picture(id));
}
