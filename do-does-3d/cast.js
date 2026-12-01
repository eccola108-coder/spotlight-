/* The cast of the Do / Does deck — configs for rig.js */
import * as THREE from 'three';

function stripes(a, b, n = 8, vertical = false) {
  const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d');
  x.fillStyle = a; x.fillRect(0, 0, 256, 256); x.fillStyle = b;
  for (let i = 0; i < n; i++) vertical ? x.fillRect(i * 256 / n, 0, 256 / n / 2, 256) : x.fillRect(0, i * 256 / n, 256, 256 / n / 2);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
}
function dots(a, b) {
  const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d');
  x.fillStyle = a; x.fillRect(0, 0, 256, 256); x.fillStyle = b;
  for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) { x.beginPath(); x.arc(i * 32 + (j % 2) * 16 + 8, j * 32 + 8, 6, 0, 7); x.fill(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
}

export const CAST = {
  mia:  () => ({ name: 'mia', girl: true, skin: '#f5cfb2', hair: '#4a2c1d', hairStyle: 'long', eyes: '#3f6d3a', top: '#8b5cf6', outfit: 'hoodie', bottom: '#1e293b', shoes: '#f472b6' }),
  leo:  () => ({ name: 'leo', skin: '#f1c7a4', hair: '#e3b04b', hairStyle: 'short', eyes: '#2f6db5', top: '#16a34a', bottom: '#3b4b6b', legs: 'shorts', shoes: '#f97316', acc: ['cap', 'backpack'], capColor: '#2563eb', packColor: '#f59e0b' }),
  tom:  () => ({ name: 'tom', skin: '#f6d0b5', hair: '#c2562b', hairStyle: 'short', eyes: '#4b7a3a', top: '#ffffff', topMap: stripes('#93c5fd', '#e0f2fe'), outfit: 'pajamas', shoes: '#64748b' }),
  sam:  () => ({ name: 'sam', skin: '#8d5a3b', hair: '#1c1310', hairStyle: 'curly', eyes: '#3b2416', top: '#facc15', bottom: '#1e3a8a', shoes: '#ffffff' }),
  zoe:  () => ({ name: 'zoe', girl: true, skin: '#f3c9a8', hair: '#d9a441', hairStyle: 'ponytail', eyes: '#2f6db5', top: '#ef4444', bottom: '#334155', legs: 'shorts', shoes: '#22c55e', tie: '#22d3ee' }),
  anna: () => ({ name: 'anna', girl: true, skin: '#eebd98', hair: '#2a1a14', hairStyle: 'buns', eyes: '#4a2c1d', top: '#2563eb', outfit: 'dress', shoes: '#1f2937', tie: '#fde047' }),
  max:  () => ({ name: 'max', skin: '#e9b48f', hair: '#1f1712', hairStyle: 'short', eyes: '#3b2416', top: '#f97316', outfit: 'hoodie', bottom: '#475569', shoes: '#0ea5e9', acc: ['glasses'] }),
  kate: () => ({ name: 'kate', girl: true, skin: '#f7d6bf', hair: '#e8c27a', hairStyle: 'long', eyes: '#2f6db5', top: '#ffffff', topMap: dots('#fbcfe8', '#ffffff'), outfit: 'pajamas', shoes: '#f9a8d4' }),
  masha: () => ({ name: 'masha', girl: true, skin: '#f4cfb4', hair: '#120906', hairStyle: 'curlylong', eyes: '#3f6d3a', top: '#ec4899', outfit: 'dress', shoes: '#fbbf24', scale: 1.04 }),
  mum:  () => ({ name: 'mum', girl: true, skin: '#f1c9a8', hair: '#7a3b1e', hairStyle: 'bob', eyes: '#2f6db5', top: '#0ea5e9', outfit: 'dress', shoes: '#7c3aed', scale: 1.32 }),
  shopkeeper: () => ({ name: 'shopkeeper', skin: '#e8b48f', hair: '#2a1a12', hairStyle: 'short', eyes: '#3b2416', top: '#16a34a', outfit: 'tee', bottom: '#334155', shoes: '#1f2937', scale: 1.32, acc: ['glasses'] }),
  saleswoman: () => ({ name: 'saleswoman', girl: true, skin: '#f6c9a3', hair: '#f43f5e', hairStyle: 'buns', eyes: '#16a34a', top: '#facc15', outfit: 'dress', shoes: '#7c3aed', tie: '#22d3ee', scale: 1.3, acc: ['glasses'] }),
  teacher: () => ({ name: 'teacher', girl: true, skin: '#f3cdb0', hair: '#6b7280', hairStyle: 'bob', eyes: '#1d4ed8', top: '#7c3aed', outfit: 'dress', shoes: '#1f2937', scale: 1.32, acc: ['glasses'] }),
  baker: () => ({ name: 'baker', skin: '#f0c29a', hair: '#3b2416', hairStyle: 'short', eyes: '#3b2416', top: '#ffffff', outfit: 'tee', bottom: '#475569', shoes: '#1f2937', scale: 1.3 }),
  grocer: () => ({ name: 'grocer', skin: '#e9b48f', hair: '#6b4226', hairStyle: 'short', eyes: '#2f6db5', top: '#f8fafc', outfit: 'tee', bottom: '#3f3f46', shoes: '#78350f', scale: 1.3 }),
  chris: () => ({ name: 'chris', skin: '#f3c9a5', hair: '#3b2416', hairStyle: 'curly', eyes: '#2f6db5', top: '#0ea5e9', outfit: 'hoodie', bottom: '#1e293b', shoes: '#f43f5e' }),
  granny: () => ({ name: 'granny', girl: true, skin: '#f1c9a8', hair: '#d6d3d1', hairStyle: 'bob', eyes: '#2f6db5', top: '#a855f7', outfit: 'dress', shoes: '#7c2d12', scale: 1.22, acc: ['glasses'] }),
  billy: () => ({ name: 'billy', skin: '#f3c9a8', hair: '#8b5a2b', hairStyle: 'short', eyes: '#2f6db5', top: '#22c55e', outfit: 'hoodie', bottom: '#1e3a8a', shoes: '#f97316' }),
  tanya: () => ({ name: 'tanya', girl: true, skin: '#f5d0b5', hair: '#7c2d12', hairStyle: 'ponytail', eyes: '#3f6d3a', top: '#f472b6', outfit: 'dress', shoes: '#a855f7', tie: '#a855f7' }),
  dad:  () => ({ name: 'dad', skin: '#eab38f', hair: '#3b2416', hairStyle: 'short', eyes: '#3b2416', top: '#0ea5e9', outfit: 'tee', bottom: '#1e293b', shoes: '#1f2937', scale: 1.38, acc: ['glasses'] }),
  ema:  () => ({ name: 'ema', girl: true, skin: '#f1c6a1', hair: '#6b3a1f', hairStyle: 'ponytail', eyes: '#5b3a1e', top: '#ffffff', bottom: '#0f766e', outfit: 'dress', shoes: '#ffffff', acc: ['headband'], bandColor: '#14b8a6', tie: '#14b8a6' })
};
