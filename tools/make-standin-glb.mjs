// Builds models/c172-standin.glb, a simple Cessna-shaped placeholder.
// Run with:  node tools/make-standin-glb.mjs
// Points are written as [forward, right, up] in metres from the centre of gravity.
import { writeFileSync } from 'node:fs';

const MATERIALS = {
  white: [0.82, 0.83, 0.85, 1],
  red: [0.55, 0.02, 0.02, 1],
  glass: [0.03, 0.07, 0.11, 1],
  dark: [0.03, 0.03, 0.03, 1],
};

const toGltf = ([f, r, u]) => [-r, u, f];
const sub = (a, b) => a.map((v, i) => v - b[i]);
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const dot = (a, b) => a.reduce((s, v, i) => s + v * b[i], 0);
const mean = (pts) => pts[0].map((_, i) => pts.reduce((s, p) => s + p[i], 0) / pts.length);

// Join a series of cross-section rings into a closed, flat-shaded solid.
function loft(rings) {
  const triangles = [];
  const add = (a, b, c, inside) => {
    const n = cross(sub(b, a), sub(c, a));
    const len = Math.hypot(...n);
    if (len < 1e-9) return;
    const out = dot(n, sub(mean([a, b, c]), inside)) >= 0;
    triangles.push({ points: out ? [a, b, c] : [a, c, b], normal: n.map((v) => (out ? v : -v) / len) });
  };
  for (let s = 0; s < rings.length - 1; s++) {
    const a = rings[s].map(toGltf), b = rings[s + 1].map(toGltf);
    const inside = mean([...a, ...b]);
    a.forEach((_, i) => {
      const j = (i + 1) % a.length;
      add(a[i], a[j], b[j], inside);
      add(a[i], b[j], b[i], inside);
    });
  }
  for (const [ring, next] of [[rings[0], rings[1]], [rings.at(-1), rings.at(-2)]]) {
    const pts = ring.map(toGltf);
    const inside = mean([...pts, ...next.map(toGltf)]);
    for (let i = 1; i < pts.length - 1; i++) add(pts[0], pts[i], pts[i + 1], inside);
  }
  return triangles;
}

const oval = (f, width, height, up, n = 14) => Array.from({ length: n }, (_, i) => {
  const a = (i / n) * 2 * Math.PI;
  const squarish = (v) => Math.sign(v) * Math.abs(v) ** 0.7;
  return [f, (width / 2) * squarish(Math.cos(a)), up + (height / 2) * squarish(Math.sin(a))];
});
const wingSection = (r, lead, chord, up, thick) => [
  [lead, r, up], [lead - chord * 0.25, r, up + thick * 0.65], [lead - chord, r, up],
  [lead - chord * 0.25, r, up - thick * 0.35],
];
const finSection = (up, lead, chord, thick) => [
  [lead, 0, up], [lead - chord * 0.3, thick / 2, up], [lead - chord, 0, up], [lead - chord * 0.3, -thick / 2, up],
];
const square = ([f, r, u], s) => [[f - s, r, u - s], [f + s, r, u - s], [f + s, r, u + s], [f - s, r, u + s]];
const rod = (from, to, s) => loft([square(from, s), square(to, s)]);
const wheel = (f, r, u, radius) => loft([-0.08, 0.08].map((d) => Array.from({ length: 12 }, (_, i) => {
  const a = (i / 12) * 2 * Math.PI;
  return [f + radius * Math.cos(a), r + d, u + radius * Math.sin(a)];
})));

const body = [
  ['white', loft([oval(2.5, 0.55, 0.55, -0.1), oval(1.6, 1.0, 0.95, -0.08), oval(0.85, 1.12, 1.15, 0.0),
    oval(-1.0, 1.05, 1.1, 0.02), oval(-3.0, 0.55, 0.6, 0.12), oval(-5.4, 0.12, 0.24, 0.22)])],
  ['red', loft([oval(2.82, 0.04, 0.04, -0.1), oval(2.5, 0.34, 0.34, -0.1)])],
  ['glass', loft([oval(1.15, 0.8, 0.3, 0.42), oval(0.55, 1.14, 0.55, 0.43), oval(-0.7, 1.12, 0.52, 0.42), oval(-1.35, 0.8, 0.3, 0.36)])],
  // High wing with coloured tips
  ['white', loft([wingSection(-4.9, 0.36, 1.27, 0.85, 0.15), wingSection(-2.4, 0.5, 1.63, 0.78, 0.2),
    wingSection(2.4, 0.5, 1.63, 0.78, 0.2), wingSection(4.9, 0.36, 1.27, 0.85, 0.15)])],
  ['red', loft([wingSection(-5.5, 0.3, 1.1, 0.87, 0.12), wingSection(-4.9, 0.36, 1.27, 0.85, 0.15)])],
  ['red', loft([wingSection(4.9, 0.36, 1.27, 0.85, 0.15), wingSection(5.5, 0.3, 1.1, 0.87, 0.12)])],
  ['white', rod([-0.05, -0.5, -0.42], [-0.05, -2.5, 0.74], 0.045)],
  ['white', rod([-0.05, 0.5, -0.42], [-0.05, 2.5, 0.74], 0.045)],
  // Tail
  ['white', loft([wingSection(-1.72, -4.65, 0.7, 0.25, 0.07), wingSection(0, -4.35, 1.1, 0.25, 0.11),
    wingSection(1.72, -4.65, 0.7, 0.25, 0.07)])],
  ['white', loft([finSection(0.3, -3.9, 1.55, 0.11), finSection(1.2, -4.75, 0.82, 0.08)])],
  ['red', loft([finSection(1.2, -4.75, 0.82, 0.08), finSection(1.47, -4.95, 0.66, 0.06)])],
  // Fixed tricycle gear
  ['white', rod([-0.5, -0.4, -0.45], [-0.5, -1.2, -1.03], 0.05)],
  ['white', rod([-0.5, 0.4, -0.45], [-0.5, 1.2, -1.03], 0.05)],
  ['white', rod([1.7, 0, -0.45], [1.75, 0, -1.05], 0.045)],
  ['dark', wheel(-0.5, -1.22, -1.03, 0.22)],
  ['dark', wheel(-0.5, 1.22, -1.03, 0.22)],
  ['dark', wheel(1.75, 0, -1.05, 0.2)],
];

// Propeller blades, centred on their own node so they can spin.
const propeller = [
  ['dark', loft([[[0, -0.07, 0], [0.04, 0, 0], [0, 0.07, 0], [-0.04, 0, 0]],
    [[0, -0.05, 0.965], [0.02, 0, 0.965], [0, 0.05, 0.965], [-0.02, 0, 0.965]]])],
  ['dark', loft([[[0, -0.07, 0], [0.04, 0, 0], [0, 0.07, 0], [-0.04, 0, 0]],
    [[0, -0.05, -0.965], [0.02, 0, -0.965], [0, 0.05, -0.965], [-0.02, 0, -0.965]]])],
];

const chunks = [], bufferViews = [], accessors = [];
let offset = 0;
function addData(array, target, accessor) {
  const bytes = Buffer.from(array.buffer);
  const padded = Buffer.concat([bytes, Buffer.alloc((4 - (bytes.length % 4)) % 4)]);
  bufferViews.push({ buffer: 0, byteOffset: offset, byteLength: bytes.length, target });
  chunks.push(padded);
  offset += padded.length;
  accessors.push({ bufferView: bufferViews.length - 1, ...accessor });
  return accessors.length - 1;
}

const names = Object.keys(MATERIALS);
function mesh(parts) {
  return {
    primitives: names.flatMap((name, material) => {
      const tris = parts.filter(([m]) => m === name).flatMap(([, t]) => t);
      if (!tris.length) return [];
      const positions = new Float32Array(tris.flatMap((t) => t.points.flat()));
      const normals = new Float32Array(tris.flatMap((t) => [t.normal, t.normal, t.normal].flat()));
      const count = positions.length / 3;
      const indices = new Uint16Array(Array.from({ length: count }, (_, i) => i));
      const axis = (i) => [...positions].filter((_, k) => k % 3 === i);
      const POSITION = addData(positions, 34962, { componentType: 5126, count, type: 'VEC3',
        min: [0, 1, 2].map((i) => Math.min(...axis(i))), max: [0, 1, 2].map((i) => Math.max(...axis(i))) });
      const NORMAL = addData(normals, 34962, { componentType: 5126, count, type: 'VEC3' });
      const index = addData(indices, 34963, { componentType: 5123, count, type: 'SCALAR' });
      return [{ attributes: { POSITION, NORMAL }, indices: index, material }];
    }),
  };
}

const meshes = [mesh(body), mesh(propeller)];
const bin = Buffer.concat(chunks);
const gltf = {
  asset: { version: '2.0', generator: 'flightsim stand-in' },
  scene: 0,
  scenes: [{ nodes: [0, 1] }],
  nodes: [{ name: 'airframe', mesh: 0 }, { name: 'propeller', mesh: 1, translation: toGltf([2.65, 0, -0.1]) }],
  meshes,
  materials: names.map((name) => ({
    name, pbrMetallicRoughness: { baseColorFactor: MATERIALS[name], metallicFactor: 0.1, roughnessFactor: 0.6 },
  })),
  accessors,
  bufferViews,
  buffers: [{ byteLength: bin.length }],
};

let json = Buffer.from(JSON.stringify(gltf));
json = Buffer.concat([json, Buffer.alloc((4 - (json.length % 4)) % 4, 0x20)]);
const header = (...words) => Buffer.from(new Uint32Array(words).buffer);
const total = 12 + 8 + json.length + 8 + bin.length;
const glb = Buffer.concat([
  header(0x46546c67, 2, total), header(json.length, 0x4e4f534a), json, header(bin.length, 0x004e4942), bin,
]);
writeFileSync(new URL('../models/c172-standin.glb', import.meta.url), glb);
writeFileSync(new URL('../js/aircraft/standinData.js', import.meta.url),
  '// Generated by tools/make-standin-glb.mjs: models/c172-standin.glb carried inside the code.\n' +
  `export const STANDIN_GLB = 'data:model/gltf-binary;base64,${glb.toString('base64')}';\n`);
console.log(`Wrote models/c172-standin.glb (${total} bytes)`);
