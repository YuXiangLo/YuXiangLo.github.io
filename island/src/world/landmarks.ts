/** Buildings and monuments, one function per landmark. */
import * as THREE from 'three';
import { CANDLE_W, CANDLES, GRASS_Y, HILL_Y, PLACES, type Place } from './layout';
import { HOODIES } from './hoodies';
import { ball, box, cone, cyl, facet, glow, group, mesh, outline, paint, part, PI, pick, range, ring, rnd, rock, rod, sign, slab, slabBox, text } from './kit';

type G = THREE.Group;
const at = (p: Place, y: number, root: G, scale = 1) => group(p.x, y, p.z, p.ry, root, scale);
const lit = () => (rnd() < 0.4 ? glow('#ffd98a', 0.55) : paint(rnd() < 0.5 ? '#79cfe6' : '#9be0ee'));
const glass = () => new THREE.MeshStandardMaterial({ color: '#d8fbff', transparent: true, opacity: 0.35, roughness: 0.1, depthWrite: false });

function standing(label: string, size: number, bg: string, x: number, z: number, g: G) {
  const s = sign(label, size, bg, x, 0.5, z, g), w = s.userData.w as number;
  for (const q of [-0.36, 0.36]) slabBox(0.18, 0.7, 0.16, '#a86f43', x + q * w, 0, z - 0.04, g);
  return s;
}
function gable(w: number, d: number, h: number, c: string, x: number, y: number, z: number, g: G, ry = 0) {
  const s = new THREE.Shape([new THREE.Vector2(-d / 2, 0), new THREE.Vector2(d / 2, 0), new THREE.Vector2(0, h)]);
  const e = new THREE.ExtrudeGeometry(s, { depth: w, bevelEnabled: true, bevelSize: 0.08, bevelThickness: 0.08, bevelSegments: 2 });
  e.translate(0, 0, -w / 2); mesh(e, c, x, y, z, g).rotation.y = ry;
}
const cap = (x: number, y: number, z: number, g: G) => {
  box(1.05, 0.09, 1.05, '#34305c', x, y, z, g, 0.03).rotation.y = 0.6;
  rod([x, y + 0.05, z], [x + 0.5, y, z + 0.25], 0.025, '#ff5f52', g); rod([x + 0.5, y, z + 0.25], [x + 0.5, y - 0.35, z + 0.27], 0.04, '#ff5f52', g);
};

function campus(root: G) {
  const g = at(PLACES.campus, GRASS_Y, root);
  slabBox(9.4, 0.35, 5, '#f3e3c6', 0, 0, 0, g); slabBox(8.6, 3.1, 3.8, '#e8785a', 0, 0.3, -0.2, g); slabBox(9, 0.28, 4.2, '#fff1d8', 0, 3.35, -0.2, g);
  gable(8.7, 4, 1.5, '#3f6f8f', 0, 3.65, -0.2, g, PI / 2);
  slabBox(3.6, 0.3, 1.5, '#fff1d8', 0, 0.3, 2.2, g);
  for (const x of [-1.4, -0.5, 0.5, 1.4]) cyl(0.17, 0.2, 2.4, '#fffaf0', x, 0.6, 2.6, g, 12);
  slabBox(3.7, 0.3, 1.5, '#fff1d8', 0, 3, 2.2, g); gable(1.3, 3.7, 1.05, '#fff1d8', 0, 3.3, 2.2, g);
  for (let i = 0; i < 3; i++) slabBox(3.4 - 0.1 * i, 0.14 * (i + 1), 0.4, '#fff6e6', 0, 0, 3.6 - i * 0.3, g, 0.03);
  slabBox(1.1, 1.8, 0.15, '#6b4a5e', 0, 0.6, 1.72, g);
  for (const x of [-3.5, -2.45, 2.45, 3.5]) for (const y of [0.85, 2.15]) { slabBox(0.68, 0.92, 0.14, '#fff1d8', x, y - 0.06, 1.7, g); slabBox(0.5, 0.76, 0.14, lit(), x, y + 0.02, 1.75, g); }
  // Clock tower with an open belfry.
  slabBox(2, 6.2, 2, '#ee8765', 0, 0.3, -1, g); slabBox(2.3, 0.25, 2.3, '#fff1d8', 0, 4.95, -1, g); slabBox(2.4, 0.28, 2.4, '#fff1d8', 0, 6.45, -1, g);
  for (const x of [-0.95, 0.95]) for (const z of [-1.95, -0.05]) slabBox(0.24, 1.7, 0.24, '#fff1d8', x, 6.7, z, g);
  slabBox(2.4, 0.2, 2.4, '#fff1d8', 0, 8.35, -1, g);
  cone(1.75, 1.9, facet('#3f6f8f'), 0, 9.45, -1, g, 4).rotation.y = PI / 4; ball(0.16, '#ffc94d', 0, 10.5, -1, g);
  const bell = part(group(0, 8.3, -1, 0, g), 'bell');
  mesh(new THREE.LatheGeometry([[0, 0], [0.2, -0.05], [0.3, -0.35], [0.38, -0.8], [0.56, -1.05], [0.5, -1.08], [0, -0.9]].map((p) => new THREE.Vector2(p[0], p[1])).reverse(), 18), '#ffc94d', 0, -0.05, 0, bell);
  ball(0.13, '#8a5a2a', 0, -1.15, 0, bell);
  const clock = cyl(0.66, 0.66, 0.12, '#fffaf0', 0, 0, 0, g, 28); clock.rotation.x = PI / 2; clock.position.set(0, 5.82, 0.05);
  ring(0.67, 0.07, '#ffc94d', 0, 5.82, 0.1, g); rod([0, 5.82, 0.16], [0, 6.24, 0.16], 0.035, '#2d2a4a', g); rod([0, 5.82, 0.16], [0.26, 5.7, 0.16], 0.045, '#2d2a4a', g);
  standing('NTU', 0.62, '#2f5f7e', -3.2, 3.5, g);
  const st = group(3.6, 0, 3.4, -0.2, g); slabBox(1.05, 0.7, 1.05, '#e7dccb', 0, 0, 0, st); ball(0.42, '#ffd45e', 0, 1.05, 0, st); cap(0, 1.5, 0, st);
}

function cmlab(root: G) {
  const g = at(PLACES.cmlab, GRASS_Y, root);
  slabBox(6.4, 0.3, 4.4, '#e6e4f2', 0, 0, 0, g); slabBox(5.8, 2.9, 3.6, '#f7f8ff', 0, 0.25, 0, g, 0.25); slabBox(6, 0.3, 3.8, '#2fa7a0', 0, 2.95, 0, g, 0.12);
  slabBox(3.6, 1.5, 0.12, '#1d3b4f', -0.9, 0.95, 1.8, g);
  // Little screens in the window: a photo, a detection box, a chart.
  const px = (x: number, y: number, w: number, h: number, c: string) => box(w, h, 0.05, glow(c, 0.7), x, y, 1.89, g);
  px(-2, 1.75, 0.9, 0.7, '#7fe0ff'); px(-2, 1.58, 0.7, 0.24, '#6fca86'); px(-0.9, 1.75, 0.9, 0.7, '#ffd98a'); px(-0.9, 1.75, 0.45, 0.45, '#ff8a6b'); [0.25, 0.4, 0.3, 0.6].forEach((h, i) => px(-0.1 + i * 0.22, 1.42 + h / 2, 0.15, h, '#8df5a4'));
  slabBox(1.1, 1.8, 0.14, '#2fa7a0', 1.9, 0.25, 1.8, g); ball(0.07, '#ffc94d', 1.55, 1.1, 1.92, g);
  // The camera on the roof watches you.
  const cam = part(group(-1.2, 3.3, 0.2, 0, g), 'labcam');
  cyl(0.12, 0.2, 0.7, '#6d6787', 0, 0, 0, cam, 10); box(1.7, 1.15, 1.2, '#34305c', 0, 1.2, 0, cam, 0.2);
  const lens = cyl(0.42, 0.5, 0.5, '#5b5690', 0, 0, 0, cam, 20); lens.rotation.x = PI / 2; lens.position.set(0, 1.2, 0.8);
  const eye = cyl(0.33, 0.33, 0.08, glow('#7fe0ff', 0.6), 0, 0, 0, cam, 20); eye.rotation.x = PI / 2; eye.position.set(0, 1.2, 1.06);
  ball(0.09, glow('#ff5f52', 1.4), 0.6, 1.62, 0.6, cam); slabBox(0.5, 0.2, 0.4, '#ffc94d', -0.4, 1.76, 0, cam);
  sign('CMLAB', 0.62, '#1f7f7a', 1.6, 3.25, 1.2, g); standing('GROUP AIMM', 0.36, '#34305c', -1.4, 2.7, g);
}

function sinica(root: G) {
  const g = at(PLACES.sinica, HILL_Y, root);
  slabBox(6.4, 0.3, 4.6, '#e3dcef', 0, 0, 0, g); slabBox(5.8, 2.7, 3.7, '#f7f2ff', 0, 0.25, 0, g, 0.25); slabBox(6, 0.3, 3.9, '#8a72e0', 0, 2.75, 0, g, 0.12);
  const dome = part(group(0.9, 3, -0.2, 0, g), 'dome');
  mesh(new THREE.SphereGeometry(1.7, 20, 10, 0, 2 * PI, 0, PI / 2), facet('#a48df2'), 0, 0.05, 0, dome); cyl(1.78, 1.78, 0.3, '#ffffff', 0, 0, 0, dome, 28);
  box(0.6, 0.2, 1.4, '#3d3566', 0, 1.3, 0.75, dome).rotation.x = 0.75; rod([0, 1.2, 0.7], [0, 2.2, 1.6], 0.25, '#fff6e6', dome); rod([0, 2.15, 1.55], [0, 2.25, 1.65], 0.32, '#ff8a5c', dome);
  slabBox(1, 1.7, 0.15, '#5bd0c6', 0, 0.3, 1.85, g); ball(0.07, '#ffc94d', 0.33, 1.1, 1.97, g);
  for (const x of [-2.1, -1.2, 1.2, 2.1]) slabBox(0.6, 0.9, 0.12, lit(), x, 0.9, 1.85, g);
  const f = group(-1.7, 3.05, 0.1, 0, g), gl = glass();
  mesh(new THREE.ConeGeometry(1.05, 1.6, 20, 1, true), gl, 0, 0.85, 0, f).castShadow = false; cyl(0.62, 1.02, 0.72, glow('#6df08a', 0.35), 0, 0.03, 0, f, 20); ring(0.28, 0.07, '#f4ffff', 0, 1.75, 0, f).rotation.x = PI / 2;
  const bubbles = part(group(0, 2, 0, 0, f), 'bubbles'); for (const [x, y, r] of [[0.05, 0.3, 0.2], [-0.3, 0.8, 0.28], [0.2, 1.25, 0.17], [-0.1, 1.7, 0.24]]) ball(r, glow('#8df5a4', 0.3), x, y, 0, bubbles);
  standing('ACADEMIA SINICA', 0.44, '#6a54bd', 0, 2.75, g);
}

function ailabs(root: G) {
  const g = at(PLACES.ailabs, HILL_Y, root);
  slabBox(6.8, 0.3, 4.4, '#dfe7f5', 0, 0, 0, g); slabBox(6.2, 2.7, 3.5, '#5f7fe8', 0, 0.25, 0, g, 0.25); slabBox(6.4, 0.3, 3.7, '#ffcf5a', 0, 2.8, 0, g, 0.12);
  slabBox(1.1, 1.8, 0.15, '#fff6e6', 0, 0.25, 1.75, g);
  // Round windows, like a mixing desk.
  for (const x of [-2.3, -1.25, 1.25, 2.3]) { const o = cyl(0.42, 0.42, 0.12, '#fff6e6', 0, 0, 0, g, 18); o.rotation.x = PI / 2; o.position.set(x, 1.6, 1.74); const i = cyl(0.31, 0.31, 0.12, lit(), 0, 0, 0, g, 18); i.rotation.x = PI / 2; i.position.set(x, 1.6, 1.79); }
  // Voice bars that dance on the roof.
  for (let i = 0; i < 9; i++) { const b = part(group(-2.4 + i * 0.6, 3.15, -0.1, 0, g), `bar${i}`); slabBox(0.38, 1.4, 0.5, glow(['#ff6b8b', '#ffc94d', '#5be0d0'][i % 3], 0.35), 0, 0, 0, b, 0.12); }
  const note = part(group(2.3, 5.4, 0.4, 0, g), 'note'); ball(0.27, '#34305c', -0.3, 0, 0, note).scale.y = 0.8; ball(0.27, '#34305c', 0.45, 0.12, 0, note).scale.y = 0.8;
  rod([-0.08, 0, 0], [-0.08, 1.1, 0], 0.05, '#34305c', note); rod([0.67, 0.12, 0], [0.67, 1.22, 0], 0.05, '#34305c', note); rod([-0.08, 1.1, 0], [0.67, 1.22, 0], 0.1, '#34305c', note);
  standing('TAIWAN AI LABS', 0.44, '#3551b5', 0, 2.65, g);
}

function toxictone(root: G) {
  const g = at(PLACES.toxictone, HILL_Y, root);
  slabBox(3.6, 0.4, 2, '#e7dccb', 0, 0, 0, g); slabBox(2.9, 0.9, 1.5, '#fff6e6', 0, 0.38, 0, g);
  text('TOXICTONE', 0.36, 0.06, '#c5303a', 0, 1, 0.78, g); text('INTERSPEECH 2025', 0.2, 0.05, '#4a2a1c', 0, 0.62, 0.78, g);
  // Golden microphone.
  rod([-0.55, 1.6, 0], [-0.25, 3, 0], 0.26, '#34305c', g); ball(0.78, facet('#ffc94d'), -0.12, 3.75, 0, g, 14); const r = ring(0.72, 0.1, '#e8a33c', -0.18, 3.4, 0, g); r.rotation.set(PI / 2, 0.2, 0);
  const b = part(group(1.15, 3.6, 0.2, 0, g), 'curse'); box(1.7, 1, 0.3, '#ffffff', 0, 0, 0, b, 0.14); const tail = cone(0.22, 0.5, '#ffffff', -0.6, -0.6, 0, b, 4); tail.rotation.z = PI - 0.5; text('#@!?', 0.46, 0.06, '#e9503f', 0, 0, 0.18, b);
}

function scroll(root: G) {
  const g = at(PLACES.scc, HILL_Y, root);
  slabBox(2, 0.25, 0.8, '#b9b1c6', 0, 0, 0, g);
  const p = group(0, 1.55, 0, 0, g); p.rotation.x = -0.12; box(1.6, 2, 0.1, '#fff3d0', 0, 0, 0, p, 0.03);
  for (const y of [-1.05, 1.05]) { rod([-0.95, y, 0], [0.95, y, 0], 0.17, '#fbe2a6', p); for (const x of [-1.12, 1.12]) ball(0.17, '#a86f43', x, y, 0, p); }
  text('SCC', 0.36, 0.04, '#6a54bd', 0, 0.55, 0.07, p); text('2024', 0.28, 0.04, '#6a54bd', 0, 0.12, 0.07, p);
  for (let i = 0; i < 3; i++) box(i === 2 ? 0.7 : 1.15, 0.07, 0.03, '#c9b48a', i === 2 ? -0.22 : 0, -0.25 - i * 0.2, 0.06, p);
}

function spring(root: G) {
  const g = at(PLACES.spring, GRASS_Y, root), shape = { a: 3, b: 2.6, n: 2.2, am: 0.05, ph: 2 };
  slab(outline(shape), -0.2, 0.12, '#5fd3d3', '#5fd3d3', 0, 0, g, 0.05);
  for (let i = 0; i < 26; i++) { const t = (i / 26) * 2 * PI; rock(range(0.32, 0.52), pick(['#cfc7d9', '#b9b1c6', '#e0d9e6']), 3.05 * Math.cos(t), 0.14, 2.65 * Math.sin(t), g); }
  for (const r of [1.4, 1.85]) { const o = ring(r, 0.03, '#d5fbf5', 0, 0.13, 0.2, g); o.rotation.x = PI / 2; o.scale.y = 0.72; }
  const c = part(group(0, 0.05, 0.1, -0.45, g, 1.45), 'capybara'), fur = '#b67a4b', dark = '#8c5836';
  const body = ball(0.98, fur, -0.35, 0.38, 0, c, 22); body.scale.set(1.12, 0.78, 0.8);
  box(1.05, 0.86, 0.84, '#c08656', 0.75, 0.95, 0, c, 0.34); box(0.5, 0.56, 0.72, dark, 1.2, 0.84, 0, c, 0.22);
  for (const s of [-1, 1]) {
    ball(0.12, dark, 0.38, 1.4, s * 0.3, c); ball(0.04, '#3b2418', 1.45, 0.95, s * 0.14, c); ball(0.085, '#2b1a12', 0.86, 1.1, s * 0.41, c); ball(0.028, glow('#ffffff', 0.6), 0.9, 1.14, s * 0.48, c);
  }
  ball(0.25, '#ff9630', 0.68, 1.62, 0, c, 16); box(0.22, 0.04, 0.1, '#4fa84a', 0.76, 1.88, 0, c).rotation.z = 0.4;
  const d = part(group(-1.7, 0.14, 0.95, 0.6, g, 0.95), 'duck'); const db = ball(0.3, '#ffd23f', 0, 0.15, 0, d, 14); db.scale.set(1.25, 0.8, 1); ball(0.2, '#ffd23f', 0.24, 0.5, 0, d); cone(0.08, 0.18, '#ff8a3c', 0.48, 0.48, 0, d, 8).rotation.z = -PI / 2; for (const s of [-1, 1]) ball(0.03, '#2b2538', 0.36, 0.57, s * 0.13, d);
  const steam = part(group(0, 0.4, 0, 0, g), 'steam'); for (const [x, z, r] of [[-1.7, -0.9, 0.22], [1.6, -0.8, 0.26], [1.5, 1, 0.18]]) ball(r, glow('#ffffff', 0.3), x, 0.6 + r, z, steam);
}

type V3 = [number, number, number];
const NIGHT = ['#1c2c52', '#25396a', '#2f4d84', '#4574a6', '#86bad8'], EMBER = '#e5532f', COPPER = '#f28a52', FRAME = '#141d3a';
/** A repeatable random number for a pane, so the windows do not change how other buildings look. */
const speck = (a: number, b: number, c: number) => { const v = Math.sin(a * 127.1 + b * 311.7 + c * 74.7) * 43758.5; return v - Math.floor(v); };
const mix = (a: V3, b: V3, t: number): V3 => [0, 1, 2].map((i) => a[i] + (b[i] - a[i]) * t) as V3;
function sheet(points: V3[], m: string | THREE.Material, g: G) { const e = new THREE.BufferGeometry(); e.setAttribute('position', new THREE.Float32BufferAttribute(points.flat(), 3)); e.computeVertexNormals(); return mesh(e, m, 0, 0, 0, g); }
/** One wall of dark glass between four corners (from the left bottom, anticlockwise). It gets lighter upwards, with a streak of sky across it. */
function curtain([a, b, c, d]: V3[], rows: number, id: number, g: G) {
  const [A, B, C, D] = [a, b, c, d].map((p) => new THREE.Vector3(...p)), out = B.clone().sub(A).cross(D.clone().sub(A)).normalize();
  sheet([a, b, c, a, c, d], FRAME, g);
  if (out.z < -0.1) return; // the camera never sees the back
  const w = Math.max(A.distanceTo(B), D.distanceTo(C)), cols = Math.max(1, Math.round(w / 0.78)), gx = 0.045 / (w / cols), gy = 0.045 / (A.distanceTo(D) / rows), lots = new Map<THREE.Material, V3[]>();
  const spot = (u: number, v: number): V3 => { const p = mix(mix(a, b, u), mix(d, c, u), v); return [p[0] + out.x * 0.04, p[1] + out.y * 0.04, p[2] + out.z * 0.04]; };
  for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
    const u = (i + 0.5) / cols, v = (j + 0.5) / rows, r = speck(i, j, id), sky = Math.abs(((u * 0.55 + 1.5 - v + id * 0.37) % 1) - 0.5) < 0.11 ? 1.7 : 0;
    const m = speck(j, i, id + 9) < 0.13 ? glow('#ffc56e', 0.5) : paint(NIGHT[Math.min(4, Math.floor(v * 1.5 + r * 1.4 + sky))]);
    const [p, q, s, t] = [spot((i + gx) / cols, (j + gy) / rows), spot((i + 1 - gx) / cols, (j + gy) / rows), spot((i + 1 - gx) / cols, (j + 1 - gy) / rows), spot((i + gx) / cols, (j + 1 - gy) / rows)];
    if (!lots.has(m)) lots.set(m, []); lots.get(m)!.push(p, q, s, p, s, t);
  }
  lots.forEach((l, m) => { sheet(l, m, g); });
}
/** Glass walls between two outlines with the same number of corners, and a flat lid. */
function shaft(low: V3[], high: V3[], rows: number, id: number, g: G) {
  low.forEach((p, i) => { const k = (i + 1) % low.length; curtain([p, low[k], high[k], high[i]], rows, id + i, g); });
  sheet(high.slice(2).flatMap((p, i) => [high[0], high[i + 1], p]), FRAME, g);
}
const square = (w: number, d: number, y: number, x = 0, z = 0): V3[] => [[x - w / 2, y, z + d / 2], [x + w / 2, y, z + d / 2], [x + w / 2, y, z - d / 2], [x - w / 2, y, z - d / 2]];
const candle = (x: number, y: number, z: number, h: number, up: boolean, g: G, w = 0.42) => { const c = up ? '#ff5f52' : '#3fbf7a'; rod([x, y, z], [x, y + h + 0.9, z], 0.05, '#fff6e6', g); slabBox(w, h, w, glow(c, 0.25), x, y + 0.45, z, g); };

/** The way in: a lit lobby and a canopy. */
function lobby(g: G) {
  slabBox(5, 0.3, 4.3, '#efe6da', 0, 0, 0, g); slabBox(4.5, 1.5, 3.8, '#1a2440', 0, 0.2, 0, g, 0.12);
  for (const x of [-1.62, 1.62]) slabBox(0.95, 0.78, 0.1, glow('#ffc56e', 0.5), x, 0.42, 1.9, g);
  for (const x of [-0.42, 0.42]) slabBox(0.76, 0.98, 0.1, glow('#ffe2a8', 0.45), x, 0.3, 1.9, g);
  slabBox(2.1, 0.16, 0.7, EMBER, 0, 1.36, 2.1, g); slabBox(4.65, 0.16, 3.95, COPPER, 0, 1.66, 0, g);
}

/** Yuanta: four dark glass towers that rise like a candlestick chart. */
function yuanta(root: G) {
  const base = at(PLACES.yuanta, GRASS_Y, root); lobby(base);
  const g = part(group(0, 0, 0, 0, base), 'yuanta'), towers = [[3.3, 0.45], [5, 0], [4.1, 0.3], [6.5, -0.15]];
  const roof = (up: boolean, x: number, y: number, z: number, p: G) => { slabBox(1.06, 0.5, 2.68, glow(up ? '#f2503f' : '#35b571', 0.2), x, y, z, p, 0.1); slabBox(0.72, 0.06, 2.3, '#25396a', x, y + 0.48, z, p); cyl(0.07, 0.07, 1.1, '#fff6e6', x, y + 0.5, z, p, 8); };
  slabBox(3.6, 3.4, 1.6, FRAME, 0, 1.8, 0, g);
  towers.forEach(([h, z], i) => { const x = -1.62 + i * 1.08, y = 1.8 + h; shaft(square(0.98, 2.6, 1.8, x, z), square(0.98, 2.6, y, x, z), Math.round(h / 0.7), i * 7 + 6, g); roof(i !== 2, x, y, z, g); });
  sign('YUANTA', 0.86, '#dd5a3e', 0, 1.8, 1.95, g);
  // The same towers in pieces, for Boom.tsx. They are hidden until then.
  const ruin = part(group(0, 0, 0, 0, base), 'ruin'); let n = 0; const bit = (x: number, y: number, z: number) => part(group(x, y, z, 0, ruin), `bit${n++}`);
  towers.forEach(([h, z], i) => {
    const x = -1.62 + i * 1.08, count = Math.round(h / 1.4), t = h / count;
    for (let k = 0; k < count; k++) { const b = bit(x, 1.8 + (k + 0.5) * t, z); slabBox(0.96, t, 2.58, FRAME, 0, -t / 2, 0, b, 0.04); shaft(square(0.98, 2.6, -t / 2), square(0.98, 2.6, t / 2), 2, i * 7 + 6 + k * 3, b); }
    roof(i !== 2, 0, -0.25, 0, bit(x, 2.05 + h, z));
  });
  sign('YUANTA', 0.86, '#dd5a3e', 0, 0, 0, part(group(0, 1.8, 1.95, 0, ruin), 'bitsign'));
}

/** UC Capital, shaped like Taipei 101: a tapering base, eight flared sections, and a spire. */
function taipei101(root: G) {
  const g = at(PLACES.uccapital, GRASS_Y, root), glass = '#3fa79b', pale = '#9fe3d6', dark = '#1f6f6b', gold = '#ffc94d', sky = '#5fc4b8';
  /** A square block with its own width at the bottom and at the top. */
  const block = (w0: number, w1: number, h: number, c: string, y: number) => mesh(new THREE.CylinderGeometry(w1 / Math.SQRT2, w0 / Math.SQRT2, h, 4).rotateY(PI / 4), facet(c), 0, y + h / 2, 0, g);
  slabBox(5.5, 0.3, 4.3, '#efe6da', 0, 0, 0, g); slabBox(5, 1.35, 3.8, dark, 0, 0.2, 0, g, 0.16); slabBox(5.15, 0.18, 3.95, pale, 0, 1.5, 0, g);
  slabBox(1.5, 1, 0.12, '#bff0f5', 0, 0.25, 1.9, g); for (const x of [-1.7, 1.7]) slabBox(1, 0.7, 0.1, glow('#ffd98a', 0.55), x, 0.5, 1.9, g);
  // Base, in bands of glass, with the round coin that the real tower wears.
  const y0 = 1.65, bands = 5, bh = 0.52, width = (k: number) => 3.55 - k * 0.17;
  for (let k = 0; k < bands; k++) { block(width(k), width(k + 0.75), bh * 0.75, glass, y0 + k * bh); block(width(k + 0.75) + 0.03, width(k + 1) + 0.03, bh * 0.25, pale, y0 + (k + 0.75) * bh); }
  const top = y0 + bands * bh;
  for (let k = 0; k < 4; k++) { const a = group(0, top - 0.25, 0, (k * PI) / 2, g); const c = cyl(0.46, 0.46, 0.16, gold, 0, 0, 0, a, 22); c.rotation.x = PI / 2; c.position.set(0, 0, 1.45); box(0.3, 0.3, 0.1, dark, 0, 0, 1.52, a, 0.02); }
  // Eight sections that open upwards, like bamboo.
  const n = 8, sh = 0.92;
  for (let k = 0; k < n; k++) {
    const y = top + 0.12 + k * sh;
    block(2.1, 2.26, 0.24, sky, y); block(2.28, 2.34, 0.08, glass, y + 0.24); block(2.32, 2.5, 0.26, sky, y + 0.32); block(2.52, 2.58, 0.08, glass, y + 0.58); block(2.68, 2.68, 0.09, pale, y + 0.66); block(2.36, 2.1, 0.17, glass, y + 0.75);
    for (let q = 0; q < 4; q++) { const a = group(0, y + 0.6, 0, (q * PI) / 2, g); ball(0.13, gold, 0, 0.04, 1.34, a, 10); for (const x of [-0.72, 0.72]) if (rnd() < 0.5) box(0.46, 0.2, 0.06, glow('#ffd98a', 0.55), x, -0.15, 1.21, a, 0.02); }
  }
  const crown = top + 0.12 + n * sh;
  block(1.8, 1.7, 0.55, glass, crown); block(1.95, 1.95, 0.12, pale, crown + 0.55); block(1.25, 1.1, 0.6, glass, crown + 0.67); block(1.3, 1.3, 0.1, pale, crown + 1.27);
  cyl(0.26, 0.38, 0.6, dark, 0, crown + 1.37, 0, g, 12); cyl(0.05, 0.17, 2, '#d8e6ea', 0, crown + 1.97, 0, g, 10); ball(0.12, glow('#ff5f52', 1.2), 0, crown + 4, 0, g);
  const s = sign('UC CAPITAL', 0.66, '#123f55', 0, 1.62, 1.95, g); for (const q of [-0.36, 0.36]) slabBox(0.16, 0.3, 0.16, '#6d6787', q * (s.userData.w as number), 1.4, 1.9, g);
  cyl(0.06, 0.08, 4.6, '#fff6e6', 2.3, 1.5, 0.9, g, 8);
  const flag = part(group(2.35, 5.5, 0.9, 0, g), 'flag'); box(1.9, 1, 0.08, '#ffc94d', 0.98, 0, 0, flag); text('NOW', 0.5, 0.05, '#123f55', 1, 0, 0.07, flag);
}

function harbor(root: G) {
  yuanta(root);
  taipei101(root);
  for (const c of CANDLES) candle(c.x, GRASS_Y, c.z, c.h, c.up, root, CANDLE_W);
  // The bull. It holds grudges.
  const b = at(PLACES.bull, GRASS_Y, root); slabBox(2.6, 0.35, 1.7, '#e7dccb', 0, 0, 0, b); const q = part(group(0, 0.35, 0, 0, b), 'bull'), gold = '#ffbe3d', deep = '#e89a28';
  const body = ball(0.85, gold, 0, 1.15, 0, q, 18); body.scale.set(1.25, 0.88, 0.85); ball(0.6, gold, 0.6, 1.45, 0, q); box(0.72, 0.68, 0.7, gold, 1.15, 1.35, 0, q, 0.24); box(0.3, 0.4, 0.55, deep, 1.5, 1.2, 0, q, 0.12);
  for (const s of [-1, 1]) { rod([1.05, 1.7, s * 0.25], [1.15, 1.85, s * 0.62], 0.09, '#fffaf0', q); rod([1.15, 1.85, s * 0.62], [1.35, 2.15, s * 0.66], 0.07, '#fffaf0', q); ball(0.07, '#2b2538', 1.42, 1.5, s * 0.24, q); rod([1.32, 1.68, s * 0.12], [1.48, 1.6, s * 0.34], 0.035, '#7a4a1c', q); for (const x of [-0.6, 0.55]) rod([x, 0.7, s * 0.38], [x + 0.04, 0.15, s * 0.38], 0.17, deep, q); }
  ring(0.13, 0.035, '#fffaf0', 1.66, 1.06, 0, q).rotation.y = PI / 2; rod([-1, 1.4, 0], [-1.4, 1.8, 0], 0.06, deep, q); ball(0.14, '#a5651d', -1.45, 1.85, 0, q);
}

function synology(root: G) {
  const g = at(PLACES.synology, GRASS_Y, root), w = 7.6, h = 6.4, d = 4.6;
  slabBox(w + 0.8, 0.3, d + 0.6, '#d5dbe8', 0, 0, 0, g); slabBox(w, h, d, '#33415f', 0, 0.3, 0, g, 0.3); slabBox(w - 0.5, h - 0.9, 0.1, '#1b2338', 0, 0.75, d / 2 - 0.02, g);
  for (let i = 0; i < 4; i++) {
    const x = -2.62 + i * 1.5, s = part(group(x, 1, d / 2 - 1.2, 0, g), `drive${i}`);
    slabBox(1.34, 4.9, 2.5, '#4c5e86', 0, 0, 0, s, 0.1); slabBox(0.7, 0.24, 0.12, '#1b2338', 0, 4.2, 1.27, s); for (let k = 0; k < 7; k++) slabBox(0.9, 0.1, 0.06, '#33415f', 0, 0.5 + k * 0.42, 1.25, s);
    ball(0.1, glow(i === 2 ? '#ffc94d' : '#6df08a', 1.3), 0, 3.75, 1.27, s);
  }
  for (let i = 0; i < 4; i++) ball(0.1, glow(['#6df08a', '#7fe0ff', '#6df08a', '#ffc94d'][i], 1.2), 3.32, 5.4 - i * 0.5, d / 2 + 0.03, g);
  ring(0.2, 0.05, glow('#7fe0ff', 1), 3.32, 1.4, d / 2 + 0.04, g);
  const s = sign('SYNOLOGY', 0.92, '#20365f', 0, h + 0.75, d / 2 - 0.4, g); for (const q of [-0.36, 0.36]) slabBox(0.18, 0.5, 0.18, '#6d6787', q * (s.userData.w as number), h + 0.4, d / 2 - 0.4, g);
}

function launchSite(root: G) {
  const g = at(PLACES.rocket, GRASS_Y, root), green = '#76b900';
  cyl(3.6, 3.8, 0.28, '#cfd3dd', 0, 0, 0, g, 36); ring(3, 0.09, '#ffc94d', 0, 0.28, 0, g).rotation.x = PI / 2; cyl(1.5, 1.8, 0.5, '#6d6787', 0, 0.25, 0, g, 24);
  // Gantry.
  for (const x of [2.1, 3]) for (const z of [-0.5, 0.5]) cyl(0.08, 0.08, 8.6, '#ff6655', x, 0.2, z, g, 6);
  for (let i = 0; i < 8; i++) { rod([2.1, 0.6 + i * 1.05, 0.5], [3, 1.6 + i * 1.05, 0.5], 0.045, '#fffaf0', g); box(1.05, 0.08, 1.1, '#ff6655', 2.55, 0.6 + i * 1.05, 0, g); }
  box(1.2, 0.14, 0.5, '#fffaf0', 1.6, 6.4, 0, g);
  const r = part(group(0, 0.75, 0, 0, g), 'rocket');
  mesh(new THREE.LatheGeometry([[0, 0.5], [0.8, 0.5], [1.05, 1.6], [1.12, 3.2], [1, 4.8], [0.72, 6]].map((p) => new THREE.Vector2(p[0], p[1])), 26), paint('#fffdf6', false, 0, true), 0, 0, 0, r);
  mesh(new THREE.LatheGeometry([[0.72, 6], [0.4, 6.9], [0, 7.6]].map((p) => new THREE.Vector2(p[0], p[1])), 26), paint(green, false, 0.1, true), 0, 0, 0, r);
  cyl(1.075, 1.02, 0.35, green, 0, 1.3, 0, r, 26); cyl(0.55, 0.8, 0.5, '#4a4666', 0, 0.05, 0, r, 18);
  const port = cyl(0.42, 0.42, 0.14, green, 0, 0, 0, r, 20); port.rotation.x = PI / 2; port.position.set(0, 4.5, 1); const pane = cyl(0.3, 0.3, 0.16, glow('#7fe0ff', 0.4), 0, 0, 0, r, 20); pane.rotation.x = PI / 2; pane.position.set(0, 4.5, 1.03);
  const word = group(0, 2.9, 1.08, 0, r); text('NVIDIA', 0.42, 0.05, '#3f6b00', 0, 0, 0.04, word);
  for (let i = 0; i < 4; i++) { const f = group(0, 0, 0, (i * PI) / 2 + PI / 4, r), s = new THREE.Shape([[0.85, 2], [1.9, 0.6], [1.9, -0.2], [0.8, 0.7]].map((p) => new THREE.Vector2(p[0], p[1])).reverse()); mesh(new THREE.ExtrudeGeometry(s, { depth: 0.14, bevelEnabled: true, bevelSize: 0.05, bevelThickness: 0.05, bevelSegments: 2 }), green, 0, 0, -0.07, f); }
  const fire = part(group(0, 0.1, 0, 0, r), 'fire'); for (const [c, s, h] of [['#ff7a3d', 0.6, 2.6], ['#ffd05a', 0.4, 1.9], ['#fffbe0', 0.22, 1.2]] as const) cone(s, h, glow(c, 1.5), 0, -h / 2, 0, fire, 12).rotation.x = PI;
  const chute = part(group(0, 7.6, 0, 0, r), 'chute'); mesh(new THREE.SphereGeometry(2.6, 16, 7, 0, 2 * PI, 0, PI / 2.4), paint('#ff6655', false, 0, true), 0, 1.4, 0, chute); for (let i = 0; i < 8; i++) { const a = (i / 8) * 2 * PI; rod([0, 0, 0], [2.4 * Math.cos(a), 2.1, 2.4 * Math.sin(a)], 0.025, '#fffaf0', chute); }
  const b = at(PLACES.button, GRASS_Y, root); slabBox(1.1, 1, 0.9, '#ffc94d', 0, 0, 0, b, 0.12); for (let i = 0; i < 4; i++) box(0.16, 0.3, 0.03, '#34305c', -0.36 + i * 0.24, 0.3, 0.46, b).rotation.z = -0.5; cyl(0.42, 0.42, 0.1, '#34305c', 0, 1, 0, b, 20); const red = part(group(0, 1.08, 0, 0, b), 'button'); cyl(0.3, 0.34, 0.24, glow('#ff4b3e', 0.4), 0, 0, 0, red, 20);
  const s = group(61, GRASS_Y, 0.2, -0.25, root); const n = sign('NEXT MISSION', 0.46, '#34305c', 0, 1.1, 0, s); for (const q of [-0.36, 0.36]) slabBox(0.18, 1.2, 0.16, '#a86f43', q * (n.userData.w as number), 0, -0.04, s);
}

function arcade(root: G) {
  const g = at(PLACES.arcade, GRASS_Y, root, 1.12), w = 3.5;
  const prof = new THREE.Shape([[-1.5, 0], [1.35, 0], [1.35, 1.9], [1.75, 2.25], [1.65, 2.6], [0.75, 3], [0.35, 5.15], [1.25, 5.55], [1.25, 6.75], [-1.5, 6.75]].map((p) => new THREE.Vector2(p[0], p[1])));
  for (const s of [-1, 1]) { const e = new THREE.ExtrudeGeometry(prof, { depth: 0.22, bevelEnabled: true, bevelSize: 0.06, bevelThickness: 0.05, bevelSegments: 2 }); e.rotateY(-PI / 2); mesh(e, ['#5a43c9', '#ffc94d'], s * (w / 2) + 0.11, 0, 0, g); }
  slabBox(w, 2.1, 2.6, '#4a35ad', 0, 0, -0.1, g); slabBox(w, 6.6, 1.4, '#4a35ad', 0, 0, -0.75, g); box(w, 0.2, 1.15, '#ff6655', 0, 2.72, 1.15, g).rotation.x = 0.42;
  const stick = part(group(-0.9, 2.8, 1.15, 0, g), 'stick'); rod([0, 0, 0], [0, 0.55, 0.15], 0.07, '#33304f', stick); ball(0.24, '#ffc94d', 0, 0.65, 0.18, stick);
  ([['#5be0d0', 0.2], ['#fff6e6', 0.7], ['#ffc94d', 1.2]] as const).forEach(([c, x], i) => { cyl(0.18, 0.18, 0.16, glow(c, 0.3), x, 2.8, 1.2 + (i % 2) * 0.12, g).rotation.x = 0.42; });
  const sc = group(0, 4.05, 0.62, 0, g); sc.rotation.x = -0.19; box(3.2, 2.25, 0.1, '#211d3d', 0, 0, -0.06, sc);
  const cv = document.createElement('canvas'); cv.width = 160; cv.height = 120;
  const tx = new THREE.CanvasTexture(cv); tx.magFilter = THREE.NearestFilter; tx.colorSpace = THREE.SRGBColorSpace; tx.generateMipmaps = false; tx.minFilter = THREE.LinearFilter;
  const screen = mesh(new THREE.PlaneGeometry(2.75, 1.9), new THREE.MeshBasicMaterial({ map: tx, toneMapped: false }), 0, 0, 0.02, sc); screen.castShadow = false; screen.userData.part = 'screen';
  slabBox(5.3, 1.45, 0.5, '#ff6655', 0, 5.55, 1.15, g, 0.2); slabBox(4.95, 1.1, 0.5, glow('#ffe08a', 0.35), 0, 5.72, 1.22, g, 0.14); text('PLAY MY GAME', 0.5, 0.1, '#c5303a', 0, 6.27, 1.53, g);
  for (let i = 0; i < 9; i++) for (const y of [5.63, 6.92]) ball(0.075, glow('#fff4c4', 1.2), -2.4 + i * 0.6, y, 1.42, g, 8);
  slabBox(1.1, 0.75, 0.1, '#2d2a4a', 0, 0.75, 1.22, g); for (const x of [-0.25, 0.25]) slabBox(0.09, 0.34, 0.06, glow('#ff6655', 0.9), x, 0.97, 1.29, g);
  for (const [x, z] of [[-1.5, 2.3], [-2.1, 2], [1.4, 2.4]]) cyl(0.24, 0.24, 0.08, '#ffc94d', x, 0.06, z, g);
}

/** A round-topped mailbox. The door is ajar with a letter in it; Life.tsx opens it. */
function mailbox(root: G) {
  const g = at(PLACES.mailbox, GRASS_Y, root); slabBox(0.24, 1.3, 0.24, '#a86f43', 0, 0, 0, g); const b = group(0, 1.25, 0, 0, g);
  const arch = (r: number, h: number, depth: number, c: string, z: number, p: G) => {
    const s = new THREE.Shape(); s.moveTo(-r, 0); s.lineTo(r, 0); s.lineTo(r, h); s.absarc(0, h, r, 0, PI, false); s.lineTo(-r, 0);
    return mesh(new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: false, curveSegments: 10 }), c, 0, 0, z, p);
  };
  arch(0.475, 0.5, 1.35, '#ff6655', -0.675, b); arch(0.4, 0.47, 0.02, '#7c2a2c', 0.67, b).position.y = 0.06;
  const door = part(group(0, 0.02, 0.7, 0, b), 'maildoor'); arch(0.475, 0.48, 0.07, '#e94f40', 0, door); text('HELLO', 0.17, 0.03, '#fff6e6', 0, 0.5, 0.08, door);
  const f = part(group(0.5, 0.4, 0.1, 0, b), 'mailflag'); slabBox(0.06, 0.75, 0.1, '#ffc94d', 0.03, 0, 0, f); slabBox(0.06, 0.28, 0.4, '#ffc94d', 0.03, 0.48, 0.18, f);
  const e = part(group(0, 0, 0, 0, b), 'mail'), w = 0.78, h = 0.52, line = '#d3b48c'; box(w, h, 0.05, '#fffdf6', 0, 0, 0, e);
  for (const s of [-1, 1]) { // the folds of the flap and of the pocket below it
    const fold = (x0: number, y0: number, x1: number, y1: number) => { box(Math.hypot(x1 - x0, y1 - y0), 0.022, 0.012, line, ((x0 + x1) / 2) * s, (y0 + y1) / 2, 0.028, e).rotation.z = Math.atan2(y1 - y0, x1 - x0) * s; };
    fold(0, -0.03, w / 2, h / 2); fold(0.12, 0.05, w / 2, -h / 2);
  }
  const seal = cyl(0.085, 0.085, 0.03, '#e0453a', 0, 0, 0, e, 16); seal.rotation.x = PI / 2; seal.position.set(0, -0.02, 0.04);
}

/** A big open parcel with three more hoodies in it. */
function delivery(root: G) {
  const g = at(PLACES.delivery, GRASS_Y, root), w = 3.3, d = 2.2, h = 1.5, card = '#d9a066', inside = '#a8733f', tape = '#f3d7a4';
  slabBox(w, 0.12, d, inside, 0, 0, 0, g); for (const s of [-1, 1]) { slabBox(w, h, 0.12, card, 0, 0, s * (d / 2), g, 0.04); slabBox(0.12, h, d, card, s * (w / 2), 0, 0, g, 0.04); }
  for (const s of [-1, 1]) {
    const a = group(0, h, s * (d / 2), 0, g); a.rotation.x = s * 0.95; box(w - 0.1, 0.07, 0.8, card, 0, 0, s * 0.42, a, 0.03);
    const b = group(s * (w / 2), h, 0, 0, g); b.rotation.z = -s * 0.75; box(0.8, 0.07, d - 0.1, card, s * 0.42, 0, 0, b, 0.03);
  }
  slabBox(0.5, h * 0.55, 0.02, tape, 0, 0, d / 2 + 0.065, g); text('TAOBAO', 0.4, 0.03, '#e9503f', 0, 1.1, d / 2 + 0.08, g);
  [1, 2, 3].forEach((n, i) => {
    const p = part(group((i - 1) * 1.02, 0.75, 0, (i - 1) * -0.1, g), `hoodie${i}`), { main, dark } = HOODIES[n];
    const body = mesh(new THREE.CapsuleGeometry(0.42, 0.55, 6, 16), main, 0, 0.45, 0, p); body.scale.z = 0.62;
    for (const s of [-1, 1]) rod([s * 0.38, 0.85, 0], [s * 0.46, 0.25, 0.08], 0.13, main, p);
    const hood = ball(0.36, dark, 0, 1.1, -0.1, p, 16); hood.scale.set(1.05, 0.8, 0.75); const collar = ring(0.27, 0.1, dark, 0, 1.02, 0.04, p); collar.rotation.x = 1.2;
    for (const s of [-1, 1]) rod([s * 0.09, 0.95, 0.27], [s * 0.1, 0.7, 0.29], 0.02, '#fff6e6', p);
  });
}

export function buildLandmarks() {
  const root = new THREE.Group();
  for (const f of [campus, cmlab, sinica, ailabs, toxictone, scroll, spring, harbor, synology, launchSite, arcade, mailbox, delivery]) f(root);
  return root;
}
