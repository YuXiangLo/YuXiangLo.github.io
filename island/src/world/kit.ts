/** Shape helpers. Everything on the island is drawn with these, then merged by `bake`. */
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { TextGeometry } from 'three/addons/geometries/TextGeometry.js';
import { Font } from 'three/addons/loaders/FontLoader.js';
import { TTFLoader } from 'three/addons/loaders/TTFLoader.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import fontUrl from '../assets/lilita.ttf?url';
import { radius, type Blob } from './layout';

export const PI = Math.PI;
let seed = 7;
export const rnd = () => {
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
export const range = (a: number, b: number) => a + (b - a) * rnd();
export const pick = <T,>(list: T[]) => list[(rnd() * list.length) | 0];

let font: Font;
export async function loadFont() {
  if (font) return;
  const res = await fetch(fontUrl);
  if (!res.ok) throw new Error(`Font failed to load: ${res.status}`);
  font = new Font(new TTFLoader().parse(await res.arrayBuffer()) as any);
}

/** A paint is a cheap description of a colour. `bake` turns it into vertex data. */
class Paint extends THREE.MeshBasicMaterial { flat = false; glow = 0; double = false; }
const paints = new Map<string, Paint>();
export function paint(color: string, flat = false, glow = 0, double = false) {
  const key = `${color}|${flat}|${glow}|${double}`;
  let p = paints.get(key);
  if (!p) { p = new Paint({ color }); p.flat = flat; p.glow = glow; p.double = double; paints.set(key, p); }
  return p;
}
export const facet = (color: string, double = false) => paint(color, true, 0, double);
export const glow = (color: string, amount = 1) => paint(color, false, amount);
export type Look = string | THREE.Material;
const look = (m: Look) => (typeof m === 'string' ? paint(m) : m);

type Parent = THREE.Object3D;
export function mesh(g: THREE.BufferGeometry, m: Look | Look[], x: number, y: number, z: number, p: Parent) {
  const o = new THREE.Mesh(g, Array.isArray(m) ? m.map(look) : look(m));
  o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; p.add(o);
  return o;
}
/** Box centred on y. */
export function box(w: number, h: number, d: number, m: Look, x: number, y: number, z: number, p: Parent, r = 0.08) {
  const s = Math.min(w, h, d), rr = Math.min(r, s / 2.05);
  return mesh(s < 0.16 ? new THREE.BoxGeometry(w, h, d) : new RoundedBoxGeometry(w, h, d, rr > 0.12 ? 3 : 1, rr), m, x, y, z, p);
}
/** Box that sits on y. */
export const slabBox = (w: number, h: number, d: number, m: Look, x: number, y: number, z: number, p: Parent, r?: number) => box(w, h, d, m, x, y + h / 2, z, p, r);
export const cyl = (top: number, bottom: number, h: number, m: Look, x: number, y: number, z: number, p: Parent, seg = 18) =>
  mesh(new THREE.CylinderGeometry(top, bottom, h, seg), m, x, y + h / 2, z, p);
export const ball = (r: number, m: Look, x: number, y: number, z: number, p: Parent, seg = r > 0.3 ? 20 : 10) =>
  mesh(new THREE.SphereGeometry(r, seg, Math.max(5, (seg * 0.7) | 0)), m, x, y, z, p);
export const cone = (r: number, h: number, m: Look, x: number, y: number, z: number, p: Parent, seg = 10) => mesh(new THREE.ConeGeometry(r, h, seg), m, x, y, z, p);
export const ring = (r: number, t: number, m: Look, x: number, y: number, z: number, p: Parent, arc = 2 * PI) => mesh(new THREE.TorusGeometry(r, t, 8, 26, arc), m, x, y, z, p);
export function group(x: number, y: number, z: number, ry: number, p?: Parent, scale = 1) {
  const g = new THREE.Group();
  g.position.set(x, y, z); g.rotation.y = ry; g.scale.setScalar(scale); p?.add(g);
  return g;
}
type V3 = [number, number, number];
export function rod(a: V3, b: V3, r: number, m: Look, p: Parent) {
  const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), d = B.clone().sub(A);
  const o = mesh(new THREE.CapsuleGeometry(r, d.length(), 4, r > 0.1 ? 12 : 6), m, 0, 0, 0, p);
  o.position.copy(A).add(B).multiplyScalar(0.5);
  o.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize());
  return o;
}
export function text(s: string, size: number, depth: number, m: Look | Look[], x: number, y: number, z: number, p: Parent, o: { base?: boolean; bevel?: number } = {}) {
  const g = new TextGeometry(s, { font, size, depth, curveSegments: size > 1 ? 8 : 4, bevelEnabled: !!o.bevel, bevelSize: o.bevel ?? 0, bevelThickness: o.bevel ?? 0, bevelSegments: 2 });
  g.computeBoundingBox();
  const b = g.boundingBox!;
  g.translate(-(b.min.x + b.max.x) / 2, o.base ? -b.min.y : -(b.min.y + b.max.y) / 2, -depth / 2);
  const t = mesh(g, m, x, y, z, p);
  t.userData.w = b.max.x - b.min.x; t.userData.h = b.max.y - b.min.y;
  return t;
}
export function rock(r: number, color: string, x: number, y: number, z: number, p: Parent, squash = 0.7) {
  const g = new THREE.IcosahedronGeometry(r, 1), q = g.attributes.position, cache: Record<string, number> = {};
  for (let i = 0; i < q.count; i++) {
    const k = [q.getX(i), q.getY(i), q.getZ(i)].map((v) => v.toFixed(3)).join();
    const s = (cache[k] ??= range(0.82, 1.14));
    q.setXYZ(i, q.getX(i) * s, q.getY(i) * s * squash, q.getZ(i) * s);
  }
  const o = mesh(g, facet(color), x, y, z, p);
  o.rotation.y = rnd() * 6;
  return o;
}
export function outline(b: Omit<Blob, 'x' | 'z'>, n = 130) {
  const v: THREE.Vector2[] = [];
  for (let i = 0; i < n; i++) { const t = (i / n) * 2 * PI, r = radius(t, { ...b, x: 0, z: 0 }); v.push(new THREE.Vector2(r * Math.cos(t), -r * Math.sin(t))); }
  return new THREE.Shape(v);
}
/** A flat-topped piece of land from y0 to y1. */
export function slab(shape: THREE.Shape, y0: number, y1: number, top: string, side: string, x: number, z: number, p: Parent, bevel = 0.15) {
  const g = new THREE.ExtrudeGeometry(shape, { depth: Math.max(0.001, y1 - y0 - 2 * bevel), bevelEnabled: bevel > 0, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 2, curveSegments: 10 });
  g.rotateX(-PI / 2);
  return mesh(g, [top, side], x, y0 + bevel, z, p);
}
export function sign(label: string, size: number, bg: string, x: number, y: number, z: number, p: Parent, ink = '#fff6e6') {
  const g = group(x, y, z, 0, p), t = text(label, size, 0.08, glow(ink, 0.25), 0, size * 0.92, 0.17, g), w = (t.userData.w as number) + size * 1.1;
  slabBox(w, size * 1.84, 0.26, bg, 0, 0, 0, g, 0.12);
  g.userData.w = w;
  return g;
}

/** Mark a group as moving. `bake` keeps it separate and returns it by name. */
export function part(g: THREE.Group, name: string) { g.userData.part = name; return g; }

const makeMaterial = (side: THREE.Side) => {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.78, metalness: 0, side });
  m.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float glow;\nvarying float vGlow;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvGlow = glow;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vGlow;')
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += diffuseColor.rgb * vGlow;');
  };
  return m;
};
export const solid = makeMaterial(THREE.FrontSide);
export const solidDouble = makeMaterial(THREE.DoubleSide);

function painted(source: THREE.BufferGeometry, p: Paint, matrix: THREE.Matrix4, range?: { start: number; count: number }) {
  let g = new THREE.BufferGeometry();
  g.setAttribute('position', source.attributes.position.clone());
  if (source.attributes.normal) g.setAttribute('normal', source.attributes.normal.clone());
  const all = source.index ? Array.from(source.index.array) : Array.from({ length: source.attributes.position.count }, (_, i) => i);
  g.setIndex(range ? all.slice(range.start, range.start + range.count) : all);
  if (range || p.flat) g = g.toNonIndexed(); // also drops vertices that belong to other groups
  if (p.flat || !g.attributes.normal) g.computeVertexNormals();
  if (!g.index) g.setIndex(Array.from({ length: g.attributes.position.count }, (_, i) => i));
  g.applyMatrix4(matrix);
  const n = g.attributes.position.count, color = new Float32Array(n * 3), shine = new Float32Array(n).fill(p.glow);
  for (let i = 0; i < n; i++) p.color.toArray(color, i * 3);
  g.setAttribute('color', new THREE.BufferAttribute(color, 3));
  g.setAttribute('glow', new THREE.BufferAttribute(shine, 1));
  return g;
}

/** Merge a group's painted shapes into one or two meshes. Moving parts and textured meshes stay separate. */
export function bake(root: THREE.Object3D): Record<string, THREE.Object3D> {
  const parts: Record<string, THREE.Object3D> = {};
  root.updateMatrixWorld(true);
  const run = (node: THREE.Object3D) => {
    const toLocal = node.matrixWorld.clone().invert(), buckets: THREE.BufferGeometry[][] = [[], []], keep: [THREE.Object3D, THREE.Matrix4][] = [];
    const visit = (o: THREE.Object3D) => {
      const m = toLocal.clone().multiply(o.matrixWorld);
      if (o !== node && o.userData.part) { keep.push([o, toLocal.clone().multiply(o.parent!.matrixWorld)]); return; }
      if (o instanceof THREE.Mesh) {
        const mats: THREE.Material[] = Array.isArray(o.material) ? o.material : [o.material];
        if (!(mats[0] instanceof Paint)) { keep.push([o, m]); return; }
        const groups = mats.length > 1 ? (o.geometry as THREE.BufferGeometry).groups : [undefined];
        for (const g of groups) { const p = mats[g?.materialIndex ?? 0] as Paint; buckets[p.double ? 1 : 0].push(painted(o.geometry, p, m, g)); }
        o.geometry.dispose();
      }
      [...o.children].forEach(visit);
    };
    visit(node);
    node.clear();
    buckets.forEach((list, i) => {
      if (!list.length) return;
      const o = new THREE.Mesh(mergeGeometries(list), i ? solidDouble : solid);
      o.castShadow = o.receiveShadow = true;
      node.add(o); list.forEach((g) => g.dispose());
    });
    for (const [o, m] of keep) {
      if (!o.userData.part) { m.decompose(o.position, o.quaternion, o.scale); node.add(o); continue; }
      // A moving part keeps its own position, so code can animate it relative to its building.
      const holder = new THREE.Group();
      m.decompose(holder.position, holder.quaternion, holder.scale);
      holder.add(o); node.add(holder);
      { parts[o.userData.part] = o; if (!(o instanceof THREE.Mesh)) run(o); }
    }
  };
  run(root);
  return parts;
}
