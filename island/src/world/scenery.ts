/** Land, paths, plants, sea life and small signs. */
import * as THREE from 'three';
import { BOTTLE, BRIDGE, COLLIDERS, DOCK, DOCK_Y, GRASS, GRASS_Y, groundAt, HILL, HILL_Y, inBlob, ISLET, ISLET_SAND, LAMPS, LOST_ISLET, PALMS, PATHS, PIER, radius, SAND, SAND_Y, STAIRS, TREES, type Blob } from './layout';
import { ball, box, cone, cyl, facet, glow, group, mesh, outline, paint, part, PI, pick, range, ring, rnd, rock, rod, slab, slabBox, text } from './kit';

const shrink = (b: Blob, k: number) => outline({ ...b, a: b.a - k, b: b.b - k });
const pathPoints: [number, number][] = [];

function land(p: THREE.Group) {
  slab(outline(SAND), -1.4, SAND_Y, '#ffe2a8', '#f8cf8c', 0, 0, p, 0.4);
  slab(shrink(GRASS, 0.25), 0.2, 0.95, '#c78353', '#c9875a', 0, 0, p, 0.05);
  slab(outline(GRASS), 0.78, GRASS_Y, '#93d76a', '#74c257', 0, 0, p, 0.17);
  slab(shrink(HILL, 0.25), 1, 2.75, '#c78353', '#cf8f60', HILL.x, HILL.z, p, 0.05);
  slab(outline(HILL), 2.6, HILL_Y, '#a2df72', '#7cc95c', HILL.x, HILL.z, p, 0.17);
  slab(outline(ISLET_SAND), -1.4, SAND_Y, '#ffe2a8', '#f8cf8c', ISLET_SAND.x, ISLET_SAND.z, p, 0.4);
  slab(shrink(ISLET, 0.2), 0.2, 0.95, '#c78353', '#c9875a', ISLET.x, ISLET.z, p, 0.05);
  slab(outline(ISLET), 0.78, GRASS_Y, '#93d76a', '#74c257', ISLET.x, ISLET.z, p, 0.17);
  for (let i = 0; i < 44; i++) {
    const t = range(0.1, PI - 0.1), r = radius(t, HILL) - 0.15, x = HILL.x + r * Math.cos(t);
    if (x > STAIRS.x0 - 0.8 && x < STAIRS.x1 + 0.8) continue;
    const o = box(range(0.5, 1.4), range(0.22, 0.42), 0.3, rnd() < 0.5 ? '#b87548' : '#dda274', x, range(1.6, 2.4), HILL.z + r * Math.sin(t), p, 0.1);
    o.rotation.y = Math.abs(Math.cos(t)) > 0.9 ? PI / 2 : 0;
  }
  for (const [x, z, a, b, h] of [[-9, 14, 5, 2.4, GRASS_Y], [12, 5, 6, 2, GRASS_Y], [24, 21, 4.5, 2, GRASS_Y], [-30, 9, 4, 2.4, GRASS_Y], [-20, -7.6, 5, 1, HILL_Y], [22, -7, 5, 1.4, GRASS_Y], [-4, 2, 4, 1.8, GRASS_Y], [1, -13, 4, 1.6, GRASS_Y]])
    slab(outline({ a, b, n: 2, am: 0.12, ph: x }), h - 0.1, h + 0.015, h > 2 ? '#b2e880' : '#a2e078', '#a2e078', x, z, p, 0);
}

/** Flat things that overlap each get their own height. At equal heights they would flicker. */
function path(pts: [number, number][], base: number, w: number, order: number, p: THREE.Group) {
  const y = base + order * 0.006;
  const c = new THREE.CatmullRomCurve3(pts.map(([x, z]) => new THREE.Vector3(x, 0, z))), n = 70, left: THREE.Vector2[] = [], right: THREE.Vector2[] = [];
  for (let i = 0; i <= n; i++) {
    const q = c.getPoint(i / n), t = c.getTangent(i / n), e = Math.min(1, (Math.min(i, n - i) * c.getLength()) / n / w);
    const ww = w * (1 + 0.07 * Math.sin(i * 0.9)) * Math.max(0.05, Math.sqrt(1 - (1 - e) * (1 - e)));
    left.push(new THREE.Vector2(q.x - t.z * ww, -(q.z + t.x * ww))); right.unshift(new THREE.Vector2(q.x + t.z * ww, -(q.z - t.x * ww)));
    pathPoints.push([q.x, q.z]);
  }
  const s = [...left, ...right];
  if (THREE.ShapeUtils.area(s) < 0) s.reverse();
  slab(new THREE.Shape(s), base - 0.15, y + 0.03, '#fbdca2', '#e9bd7c', 0, 0, p, 0.04);
  for (let i = 0; i < n; i += 2) {
    const q = c.getPoint(i / n);
    cyl(range(0.16, 0.34), range(0.2, 0.36), 0.06 + ((i / 2) % 6) * 0.007 - order * 0.001, rnd() < 0.5 ? '#f0c98a' : '#ffe9c0', q.x + range(-0.6, 0.6) * w, y, q.z + range(-0.6, 0.6) * w, p, 7).rotation.y = rnd() * 3;
  }
}

function planks(p: THREE.Group) {
  const wood = ['#c98b57', '#d99c66'];
  const posts = (xs: number[], zs: number[], top: number) => { for (const x of xs) for (const z of zs) { cyl(0.16, 0.18, top + 1.6, '#a86f43', x, -1, z, p, 10); ball(0.2, '#fff0d2', x, top + 0.66, z, p); } };
  for (let z = DOCK.z0 + 0.3, i = 0; z < DOCK.z1; z += 0.56, i++) slabBox(2.8 + range(-0.12, 0.12), 0.16, 0.5, wood[i % 2], 0, DOCK_Y - 0.16, z, p).rotation.y = range(-0.03, 0.03);
  posts([DOCK.x0, DOCK.x1], [30.5, 33, 35.7], DOCK_Y);
  for (let z = PIER.z0 + 0.3, i = 0; z < PIER.z1; z += 0.56, i++) slabBox(3.2 + range(-0.1, 0.1), 0.18, 0.5, wood[i % 2], 10.5, GRASS_Y - 0.03, z, p).rotation.y = range(-0.02, 0.02);
  for (let x = BRIDGE.x0 + 0.3, i = 0; x < BRIDGE.x1; x += 0.56, i++) slabBox(0.5, 0.18, 3.1 + range(-0.1, 0.1), wood[i % 2], x, GRASS_Y - 0.03, -3.5, p).rotation.y = range(-0.02, 0.02);
  posts([41, 43.4, 45.8], [BRIDGE.z0, BRIDGE.z1], GRASS_Y + 0.2);
  for (const z of [BRIDGE.z0, BRIDGE.z1]) rod([41, 1.95, z], [45.8, 1.95, z], 0.06, '#fff0d2', p);
  const steps = 7, dz = (STAIRS.z1 - STAIRS.z0) / steps;
  for (let i = 0; i < steps; i++) {
    const h = ((HILL_Y - GRASS_Y) * (i + 0.5)) / steps + 0.08;
    slabBox(STAIRS.x1 - STAIRS.x0, h, dz + 0.04, i % 2 ? '#fff0d2' : '#f7dfb4', (STAIRS.x0 + STAIRS.x1) / 2, GRASS_Y, STAIRS.z1 - dz * (i + 0.5), p, 0.05);
  }
}

function tree(x: number, z: number, s: number, kind: number, p: THREE.Group) {
  const g = group(x, groundAt(x, z)! - 0.05, z, rnd() * 6, p, s);
  cyl(0.16, 0.26, 1.3, '#a36b45', 0, 0, 0, g, 8);
  const c = [['#58ab4d', '#6cbf55', '#86d263'], ['#3f9e6b', '#52b377', '#6fca86'], ['#ff9f5a', '#ffb45f', '#ffc974'], ['#f58fa8', '#ffa6ba', '#ffc0cc']][kind];
  if (kind === 1) [[1.25, 1.7, 1.6], [1, 1.5, 2.5], [0.7, 1.3, 3.35]].forEach(([r, h, y], i) => cone(r, h, facet(c[i]), 0, y, 0, g, 9));
  else { rock(1.1, c[0], 0, 2.05, 0, g, 0.95); rock(0.82, c[1], 0.45, 2.7, 0.25, g, 0.95); rock(0.62, c[2], -0.35, 3.05, 0.1, g, 0.95); }
}
function palm(x: number, z: number, s: number, lean: number, p: THREE.Group, y = groundAt(x, z) ?? SAND_Y) {
  const g = group(x, y - 0.1, z, lean, p, s);
  let px = 0, py = 0;
  for (let i = 0; i < 7; i++) { const nx = 0.045 * i * i, ny = (i + 1) * 0.52; rod([px, py, 0], [nx, ny, 0], 0.19 - 0.012 * i, i % 2 ? '#b98253' : '#a87246', g); px = nx; py = ny; }
  for (let i = 0; i < 7; i++) {
    const v: number[] = [], id: number[] = [];
    for (let j = 0; j <= 6; j++) {
      const t = j / 6, X = t * 2.1, Y = 0.5 * Math.sin(t * 2.2) - 1.1 * t * t, w = 0.42 * Math.sin(PI * Math.min(1, 0.12 + t * 0.9));
      v.push(X, Y - 0.13, -w, X, Y + 0.05, 0, X, Y - 0.13, w);
      if (j < 6) { const b = j * 3; id.push(b, b + 1, b + 3, b + 1, b + 4, b + 3, b + 1, b + 2, b + 4, b + 2, b + 5, b + 4); }
    }
    const leaf = new THREE.BufferGeometry();
    leaf.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); leaf.setIndex(id);
    mesh(leaf, facet(i % 2 ? '#4fb05a' : '#6cc464', true), 0, 0, 0, group(px, py, 0, (i / 7) * 2 * PI + 0.2, g));
  }
  for (const a of [0, 2, 4]) ball(0.17, '#7a4a30', px + 0.2 * Math.cos(a), py - 0.15, 0.2 * Math.sin(a), g);
}

const clear = (x: number, z: number, r: number) =>
  COLLIDERS.every((c) => Math.hypot(x - c.x, z - c.z) > (c.r ?? Math.hypot(c.hw!, c.hd!)) + r) && pathPoints.every(([a, b]) => Math.hypot(x - a, z - b) > 1.4 + r) &&
  !(Math.abs(z - 15) < 1.3 && Math.abs(x) < 17) && !(x > STAIRS.x0 - 0.5 && x < STAIRS.x1 + 0.5 && z > STAIRS.z0 && z < STAIRS.z1 + 1);

function meadow(p: THREE.Group) {
  const petals = ['#ff6b8b', '#ffffff', '#ffc94d', '#b79bff'];
  for (let i = 0, n = 0; i < 6000 && n < 330; i++) {
    const x = range(-38, 64), z = range(-26, 26), y = groundAt(x, z);
    if (y === null || y < GRASS_Y || !(inBlob(x, z, GRASS, 0.96) || inBlob(x, z, ISLET, 0.92)) || (inBlob(x, z, HILL, 1.04) && !inBlob(x, z, HILL, 0.95)) || !clear(x, z, 0.3)) continue;
    n++;
    if (n % 3 === 0) {
      const c = pick(petals);
      for (let j = 0; j < 3; j++) {
        const a = x + range(-0.35, 0.35), b = z + range(-0.3, 0.3), h = range(0.22, 0.4);
        cyl(0.025, 0.03, h, '#5da645', a, y, b, p, 4); ball(0.12, c, a, y + h, b, p, 6).scale.y = 0.6; ball(0.055, c === '#ffc94d' ? '#ffffff' : '#ffc94d', a, y + h + 0.05, b, p, 5);
      }
    } else for (let j = 0; j < 4; j++) cone(0.07, range(0.3, 0.55), j % 2 ? '#6cb846' : '#7ccb50', x + range(-0.16, 0.16), y + 0.18, z + range(-0.12, 0.12), p, 4).rotation.set(range(-0.3, 0.3), 0, range(-0.4, 0.4));
  }
  for (const [blob, count] of [[SAND, 40], [ISLET_SAND, 12]] as [Blob, number][]) for (let i = 0; i < count; i++) {
    const t = rnd() * 2 * PI, r = radius(t, blob) * range(0.98, 1.03), x = blob.x + r * Math.cos(t), z = blob.z + r * Math.sin(t);
    if ((Math.abs(x) < 3 && z > 0) || (Math.abs(z + 3.5) < 3.2 && x > 35 && x < 51) || (Math.abs(x - 10.5) < 3 && z < 0)) continue;
    rock(range(0.25, 0.8), pick(['#c9bfd0', '#aea5bd', '#ded5dd']), x, 0.2, z, p);
  }
}

export function plank(x: number, z: number, ry: number, lines: string[], w: number, p: THREE.Object3D, y = groundAt(x, z) ?? 0) {
  const g = group(x, y, z, ry, p), h = 0.42 * lines.length + 0.5;
  slabBox(0.2, 1.1 + h * 0.5, 0.18, '#a86f43', 0, 0, -0.08, g);
  const b = group(0, 1 + h / 2, 0.06, 0, g); b.rotation.z = range(-0.04, 0.04);
  box(w, h, 0.18, '#d99c66', 0, 0, 0, b, 0.08);
  lines.forEach((l, i) => text(l, 0.33, 0.05, '#4a2a1c', 0, (lines.length - 1) * 0.26 - i * 0.52, 0.11, b));
}

function sea(p: THREE.Group) {
  const L = LOST_ISLET;
  slab(outline(L), -0.9, 0.4, '#ffe2a8', '#f8cf8c', L.x, L.z, p, 0.3); palm(L.x + 1.8, L.z - 0.5, 0.6, 2.6, p, 0.4);
  const s = group(L.x - 0.8, 0.4, L.z + 0.35, 0.06, p); slabBox(0.18, 1, 0.16, '#a86f43', 0, 0, -0.05, s);
  const b = group(0, 1.5, 0.05, 0, s); b.rotation.z = 0.06; box(3.3, 1.6, 0.18, '#fff6e6', 0, 0, 0, b, 0.1);
  text('404', 0.72, 0.06, '#e9503f', 0, 0.27, 0.11, b); text('ISLAND NOT FOUND', 0.275, 0.04, '#4a2a1c', 0, -0.48, 0.11, b);

  const shark = part(group(-41, 0, 25, 0.4, p), 'shark'), f = new THREE.Shape();
  f.moveTo(0.8, 0); f.quadraticCurveTo(0.1, 1, -0.75, 1.7); f.quadraticCurveTo(-0.5, 0.7, -0.85, 0);
  mesh(new THREE.ExtrudeGeometry(f, { depth: 0.16, bevelEnabled: true, bevelSize: 0.07, bevelThickness: 0.07, bevelSegments: 2 }), '#6f86a8', 0, -0.1, -0.08, shark);
  for (let i = 0; i < 12; i++) mesh(new THREE.TorusGeometry(1.15, 0.3, 10, 4, PI / 6), i % 2 ? '#fffaf0' : '#ff7fa0', 0, 0.08, 0, shark).rotation.set(PI / 2, 0, (i * PI) / 6);

  const boat = part(group(21, 0, -34, -0.5, p, 1.2), 'boat'), h = new THREE.Shape();
  h.moveTo(-1.5, 0.7); h.lineTo(1.8, 0.8); h.quadraticCurveTo(1.2, -0.2, 0.7, -0.3); h.lineTo(-1.1, -0.3);
  mesh(new THREE.ExtrudeGeometry(h, { depth: 1, bevelEnabled: true, bevelSize: 0.15, bevelThickness: 0.2, bevelSegments: 2 }), '#ff6655', 0, 0.1, -0.5, boat);
  cyl(0.06, 0.08, 4.2, '#a86f43', 0.1, 0.6, 0, boat, 8);
  const sail = (pts: [number, number][], c: string) => mesh(new THREE.ExtrudeGeometry(new THREE.Shape(pts.map((q) => new THREE.Vector2(...q))), { depth: 0.06, bevelEnabled: false }), c, 0, 0, 0, boat);
  sail([[0, 1.3], [0, 4.6], [-1.6, 1.4]], '#fff6e6'); sail([[0.25, 1.3], [1.6, 1.3], [0.25, 4.1]], '#ffc94d');

  // A message in a bottle, floating next to the pier.
  const bottle = part(group(...BOTTLE.sea, 0.35, p, 1.7), 'bottle'), glass = new THREE.MeshStandardMaterial({ color: '#1f9d63', transparent: true, opacity: 0.5, roughness: 0.15, depthWrite: false });
  mesh(new THREE.LatheGeometry([[0, -0.6], [0.24, -0.6], [0.28, -0.54], [0.28, 0.16], [0.24, 0.3], [0.11, 0.42], [0.1, 0.66], [0.13, 0.67], [0.13, 0.73], [0.1, 0.74]].map((q) => new THREE.Vector2(q[0], q[1])), 16), glass, 0, 0, 0, bottle);
  cyl(0.095, 0.085, 0.24, '#b98253', 0, 0, 0, part(group(0, 0.62, 0, 0, bottle), 'cork'), 10); const note = part(group(0, -0.2, 0, 0, bottle), 'paper');
  cyl(0.14, 0.14, 0.7, '#fff3d6', 0, -0.35, 0, note, 12); cyl(0.155, 0.155, 0.1, '#e9503f', 0, -0.05, 0, note, 12);
}

function clouds(p: THREE.Group) {
  ([[-44, 9, -26, 1.7], [-8, 11, -40, 1.8], [44, 10, -30, 1.6], [70, 9, -18, 1.4], [-60, 8, 8, 1.5]] as const).forEach(([x, y, z, s], i) => {
    const g = part(group(x, y, z, 0, p, s), `cloud${i}`);
    for (const [a, b, c, r] of [[0, 0, 0, 1.2], [1.35, -0.15, 0.1, 0.9], [-1.35, -0.2, 0, 0.85], [0.6, 0.55, -0.2, 0.85], [2.2, -0.35, 0, 0.55], [-2.1, -0.4, 0.1, 0.5]]) ball(r, glow('#ffffff', 0.16), a, b, c, g, 16).scale.y = 0.8;
  });
}

function beach(p: THREE.Group) {
  const g = group(17, SAND_Y, 26.6, 0.3, p);
  slabBox(1.4, 0.08, 2.1, '#5bd0c6', 0, 0, 0, g); slabBox(1.42, 0.1, 0.3, '#fff6e6', 0, 0, 0.4, g); cyl(0.05, 0.05, 2.4, '#fffaf0', 1.1, 0, 0, g, 8);
  for (let i = 0; i < 8; i++) mesh(new THREE.ConeGeometry(1.45, 0.75, 4, 1, false, (i * PI) / 4, PI / 4), paint(i % 2 ? '#fffaf0' : '#ff6655', false, 0, true), 1.1, 2.5, 0, g);
  ball(0.1, '#ffc94d', 1.1, 2.92, 0, g);
  for (const [x, z] of LAMPS) {
    const y = groundAt(x, z)!;
    cyl(0.18, 0.24, 0.2, '#33406e', x, y, z, p, 10); cyl(0.07, 0.09, 2.3, '#33406e', x, y, z, p, 8); ball(0.3, glow('#ffe3a0', 1), x, y + 2.5, z, p); cyl(0.05, 0.3, 0.18, '#33406e', x, y + 2.72, z, p, 10);
  }
  // Volleyball net and basketball hoop.
  const n = group(-23.5, GRASS_Y, 17, 0.1, p);
  for (const x of [-3.5, 3.5]) cyl(0.09, 0.11, 2.6, '#ff6655', x, 0, 0, n, 8);
  for (let i = 0; i <= 14; i++) rod([-3.5 + i * 0.5, 1.35, 0], [-3.5 + i * 0.5, 2.4, 0], 0.018, '#fffaf0', n);
  for (let i = 0; i < 4; i++) rod([-3.5, 1.35 + i * 0.35, 0], [3.5, 1.35 + i * 0.35, 0], i === 3 ? 0.05 : 0.018, '#fffaf0', n);
  const k = group(-33, GRASS_Y, 11.5, 0.5, p);
  cyl(0.12, 0.16, 4, '#33406e', 0, 0, 0, k, 10); box(2.2, 1.5, 0.12, '#fffaf0', 0, 4, 0.25, k); box(0.9, 0.6, 0.04, '#ff6655', 0, 3.85, 0.33, k); box(0.74, 0.44, 0.06, '#fffaf0', 0, 3.85, 0.335, k);
  ring(0.55, 0.05, '#ff6655', 0, 3.4, 0.92, k).rotation.x = PI / 2;
  for (let i = 0; i < 10; i++) { const a = (i / 10) * 2 * PI; rod([0.55 * Math.cos(a), 3.4, 0.92 + 0.55 * Math.sin(a)], [0.34 * Math.cos(a + 0.3), 2.75, 0.92 + 0.34 * Math.sin(a + 0.3)], 0.018, '#fffaf0', k); }
}

export function buildScenery() {
  const root = new THREE.Group();
  land(root); planks(root);
  PATHS.forEach(({ pts, y, w }, i) => path(pts, y, w, i, root));
  for (const [x, z, s, k] of TREES) tree(x, z, s, k, root);
  for (const [x, z, s, l] of PALMS) palm(x, z, s, l, root);
  meadow(root); sea(root); clouds(root); beach(root);
  plank(-5.6, 5, 0.05, ['WORKS ON', 'MY ISLAND'], 2.5, root);
  plank(13.9, 21.6, -0.15, ['TAOBAO', 'DELIVERY'], 2.4, root);
  plank(36.4, -0.6, -0.1, ['THE FUTURE', 'THIS WAY'], 2.5, root);
  return root;
}
