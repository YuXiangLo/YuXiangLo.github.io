/** The goose, robot, name letters and toys. */
import * as THREE from 'three';
import { GRASS_Y, LETTERS_Z, type Toy } from './layout';
import { ball, box, cone, cyl, glow, group, mesh, part, PI, ring, rod, slabBox, text } from './kit';

/** Faces +x. */
export function buildGoose() {
  const g = new THREE.Group(), w = '#fffdf6';
  ball(0.55, w, 0, 0.85, 0, g).scale.set(1.35, 0.9, 0.9); cone(0.28, 0.6, w, -0.85, 1.05, 0, g).rotation.z = 1; rod([0.5, 1.05, 0], [0.78, 1.85, 0], 0.17, w, g);
  ball(0.27, w, 0.85, 2, 0, g, 16).scale.x = 1.15; cone(0.15, 0.42, '#ff9a3c', 1.27, 1.95, 0, g).rotation.z = -PI / 2 - 0.1;
  for (const s of [-1, 1]) {
    ball(0.045, '#2b2538', 0.98, 2.08, s * 0.22, g, 8); const wing = ball(0.4, '#f1ead9', -0.12, 1.1, s * 0.52, g, 14); wing.scale.set(1.25, 0.35, 0.75); wing.rotation.x = -s * 0.7;
    const leg = part(group(0.05, 0.5, s * 0.17, 0, g), s < 0 ? 'legL' : 'legR'); rod([0, 0, 0], [0, -0.4, 0], 0.05, '#ff9a3c', leg); box(0.34, 0.06, 0.28, '#ff9a3c', 0.1, -0.45, 0, leg);
  }
  const p = part(group(1.95, 1.35, 0, 0, g), 'page'); p.rotation.set(0, 0, 0.1);
  box(1.15, 1.42, 0.05, '#ffffff', 0, 0, 0, p); text('RESUME', 0.19, 0.03, '#e9503f', 0, 0.42, 0.04, p); for (let i = 0; i < 4; i++) box(i === 3 ? 0.5 : 0.85, 0.065, 0.02, '#aeb6cc', i === 3 ? -0.17 : 0, 0.13 - i * 0.18, 0.035, p);
  return g;
}

/** A proud little robot with a camera for a head. Faces +z. */
export function buildRobot() {
  const g = new THREE.Group();
  const wheel = part(group(0, 0.32, 0, 0, g), 'wheel'); const t = cyl(0.32, 0.32, 0.5, '#34305c', 0, 0, 0, wheel, 16); t.rotation.z = PI / 2; t.position.set(0, 0, 0); for (let i = 0; i < 6; i++) { const a = (i / 6) * 2 * PI; box(0.54, 0.09, 0.09, '#5b5690', 0, 0.31 * Math.cos(a), 0.31 * Math.sin(a), wheel); }
  box(1, 0.95, 0.8, '#fff6e6', 0, 1, 0, g, 0.22); box(0.62, 0.4, 0.08, '#34305c', 0, 1.05, 0.4, g); for (let i = 0; i < 3; i++) box(0.12, 0.12 + i * 0.07, 0.05, glow(['#ff6b8b', '#ffc94d', '#6df08a'][i], 0.8), -0.18 + i * 0.18, 0.95 + i * 0.035, 0.45, g);
  for (const s of [-1, 1]) { rod([s * 0.52, 1.15, 0], [s * 0.78, 0.8, 0.15], 0.08, '#8a86a8', g); ball(0.13, '#ff6655', s * 0.8, 0.74, 0.17, g); }
  const h = part(group(0, 1.75, 0, 0, g), 'head'); cyl(0.1, 0.14, 0.24, '#8a86a8', 0, -0.25, 0, h, 10); box(1.2, 0.8, 0.8, '#5bd0c6', 0, 0.35, 0, h, 0.2);
  const lens = cyl(0.3, 0.34, 0.3, '#34305c', 0, 0, 0, h, 20); lens.rotation.x = PI / 2; lens.position.set(0, 0.35, 0.5); const eye = cyl(0.22, 0.22, 0.06, glow('#7fe0ff', 0.9), 0, 0, 0, h, 18); eye.rotation.x = PI / 2; eye.position.set(0, 0.35, 0.65); ball(0.06, glow('#ffffff', 1), 0.08, 0.43, 0.68, h, 8);
  rod([0.35, 0.75, 0], [0.42, 1.15, 0], 0.03, '#8a86a8', h); ball(0.1, glow('#ff5f52', 1.2), 0.43, 1.2, 0, h);
  return g;
}

export interface Letter { root: THREE.Group; x: number; z: number; ry: number; w: number; h: number; d: number }
export function buildLetters(): Letter[] {
  const words: [string, string][] = [['YU', '#ff5f52'], ['XIANG', '#ffb52e'], ['LUO', '#ff5f52']], size = 2.95, depth = 1.05, out: Letter[] = [];
  let x = -15.7;
  for (const [word, color] of words) {
    for (const ch of word) {
      const root = new THREE.Group(), l = text(ch, size, depth, [glow('#fff6e8', 0.2), color], 0, 0, 0, root, { base: true, bevel: 0.09 }), w = l.userData.w as number, h = l.userData.h as number;
      l.position.y = -h / 2; // the centre of the letter is the body's origin
      const X = x + w / 2;
      out.push({ root, x: X, z: LETTERS_Z + Math.pow(X / 14, 2) * 0.9, ry: -X * 0.012, w: w / 2, h: h / 2, d: depth / 2 + 0.09 });
      x += w + 0.24;
    }
    x += word === 'XIANG' ? 2.15 : 1;
  }
  return out;
}
export const LETTER_FLOOR = GRASS_Y;

/** A five-sided patch that follows a ball of the given radius, so no corner sticks out when it rolls. It faces up. */
function pentagon(size: number, radius: number, n = 4) {
  const at: number[] = [], normal: number[] = [], v = new THREE.Vector3(), corner = (i: number) => new THREE.Vector3(size * Math.sin((i * 2 * PI) / 5), 0, size * Math.cos((i * 2 * PI) / 5));
  for (let k = 0; k < 5; k++) {
    const a = corner(k), b = corner(k + 1), put = (i: number, j: number) => { v.set(0, 0, 0).addScaledVector(a, i / n).addScaledVector(b, j / n); v.y = Math.sqrt(radius ** 2 - v.x ** 2 - v.z ** 2); at.push(v.x, v.y, v.z); v.normalize(); normal.push(v.x, v.y, v.z); };
    for (let i = 0; i < n; i++) for (let j = 0; i + j < n; j++) { put(i, j); put(i + 1, j); put(i, j + 1); if (i + j < n - 1) { put(i + 1, j); put(i + 1, j + 1); put(i, j + 1); } }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(at, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(normal, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array((at.length / 3) * 2), 2));
  return g;
}
export function buildToy({ kind, size = 1 }: Toy) {
  const g = new THREE.Group();
  if (kind === 'football') {
    ball(0.55, '#fffdf6', 0, 0, 0, g, 24);
    const p = new THREE.IcosahedronGeometry(1, 0).attributes.position, seen = new Set<string>();
    for (let i = 0; i < p.count; i++) {
      const v = new THREE.Vector3().fromBufferAttribute(p, i).normalize(), k = v.toArray().map((q) => q.toFixed(2)).join();
      if (seen.has(k)) continue; seen.add(k);
      mesh(pentagon(0.19, 0.555), '#33304f', 0, 0, 0, g).quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), v);
    }
  } else if (kind === 'volleyball') { ball(0.45, '#fff6e6', 0, 0, 0, g); ring(0.44, 0.03, '#3f7fd0', 0, 0, 0, g); ring(0.44, 0.03, '#ffc94d', 0, 0, 0, g).rotation.x = PI / 2; ring(0.44, 0.03, '#3f7fd0', 0, 0, 0, g).rotation.y = PI / 2; }
  else if (kind === 'basketball') { ball(0.48, '#f0803a', 0, 0, 0, g); for (const [a, b] of [[0, 0], [PI / 2, 0], [0, PI / 2]]) ring(0.472, 0.02, '#4a2a1c', 0, 0, 0, g).rotation.set(a, b, 0); }
  else if (kind === 'beachball') for (let i = 0; i < 6; i++) mesh(new THREE.SphereGeometry(0.75, 5, 14, (i * PI) / 3, PI / 3), ['#ff6655', '#fffaf0', '#ffc94d', '#fffaf0', '#5bd0c6', '#fffaf0'][i], 0, 0, 0, g);
  else if (kind === 'bowling') {
    ball(0.45, '#5a43c9', 0, 0, 0, g, 24);
    const mid = new THREE.Vector3(0.05, 0.8, 0.6).normalize(), up = new THREE.Vector3(0, 1, 0), side = up.clone().cross(mid).normalize(), over = mid.clone().cross(side);
    for (const [x, y, r] of [[-0.068, 0.05, 0.045], [0.068, 0.05, 0.045], [0, -0.09, 0.055]]) { // three finger holes, flat on the surface
      const n = mid.clone().multiplyScalar(0.45).addScaledVector(side, x).addScaledVector(over, y).normalize();
      const o = cyl(r, r, 0.014, '#1c1846', 0, 0, 0, g, 16); o.position.copy(n).multiplyScalar(0.446); o.quaternion.setFromUnitVectors(up, n);
    }
  }
  else if (kind === 'cone') { slabBox(0.85, 0.1, 0.85, '#ff7a3d', 0, -0.54, 0, g); cyl(0.09, 0.32, 1, '#ff7a3d', 0, -0.46, 0, g, 16); cyl(0.17, 0.24, 0.27, '#fffaf0', 0, -0.12, 0, g, 16); }
  else if (kind === 'pin') { mesh(new THREE.LatheGeometry([[0, 0], [0.13, 0], [0.22, 0.32], [0.18, 0.6], [0.09, 0.8], [0.13, 0.98], [0.09, 1.1], [0, 1.13]].map((q) => new THREE.Vector2(q[0], q[1])), 16), '#fffdf6', 0, -0.565, 0, g); cyl(0.115, 0.13, 0.07, '#ff5f52', 0, 0.16, 0, g, 16); }
  else { box(size, size, size, '#d9a066', 0, 0, 0, g, 0.05); box(size + 0.02, size + 0.02, size * 0.18, '#f3d7a4', 0, 0, 0, g, 0.03); text('TAOBAO', size * 0.14, 0.02, '#e9503f', 0, -size * 0.22, size / 2 + 0.01, g); }
  return g;
}

/** Collider for each toy: a ball radius, or box half sizes. */
export const toyShape = ({ kind, size = 1 }: Toy): { r: number } | { half: [number, number, number] } =>
  kind === 'football' ? { r: 0.55 } : kind === 'volleyball' ? { r: 0.45 } : kind === 'basketball' ? { r: 0.48 } : kind === 'beachball' ? { r: 0.75 } : kind === 'bowling' ? { r: 0.45 }
    : kind === 'cone' ? { half: [0.36, 0.54, 0.36] } : kind === 'pin' ? { half: [0.17, 0.565, 0.17] } : { half: [size / 2, size / 2, size / 2] };
