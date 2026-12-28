/** The hoodie colours, and a way to dye a finished model. */
import * as THREE from 'three';

export interface Hoodie { main: string; dark: string; line: string }
/** The first one is what the avatar arrives in. `line` is shown when it is put on. */
export const HOODIES: Hoodie[] = [
  { main: '#f2463c', dark: '#d5352d', line: 'The original. No refunds.' },
  { main: '#3f7fe0', dark: '#2f63b8', line: 'Size XL. Fits like an S.' },
  { main: '#f7b733', dark: '#dc9a1e', line: 'It looked darker online.' },
  { main: '#3fae6a', dark: '#2f8a52', line: 'Buy 3, pay for 4!' },
];

/** Finds the parts of a baked model painted like `from`, and returns a function that repaints them. */
export function dyer(root: THREE.Object3D, from: Hoodie) {
  const parts: { color: THREE.BufferAttribute; main: number[]; dark: number[] }[] = [], done = new Set<THREE.BufferGeometry>();
  root.traverse((o) => {
    if (!(o instanceof THREE.Mesh) || done.has(o.geometry)) return; done.add(o.geometry);
    const color = o.geometry.attributes.color as THREE.BufferAttribute | undefined; if (!color) return;
    const find = (hex: string) => { const c = new THREE.Color(hex), out: number[] = []; for (let i = 0; i < color.count; i++) if (Math.abs(color.getX(i) - c.r) + Math.abs(color.getY(i) - c.g) + Math.abs(color.getZ(i) - c.b) < 1e-4) out.push(i); return out; };
    const main = find(from.main), dark = find(from.dark); if (main.length || dark.length) parts.push({ color, main, dark });
  });
  return (to: Hoodie) => {
    const m = new THREE.Color(to.main), d = new THREE.Color(to.dark);
    for (const p of parts) { p.main.forEach((i) => p.color.setXYZ(i, m.r, m.g, m.b)); p.dark.forEach((i) => p.color.setXYZ(i, d.r, d.g, d.b)); p.color.needsUpdate = true; }
  };
}
