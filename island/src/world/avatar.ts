/** The player's character. The shape comes from `assets/avatar.bin`, cut from an AI-generated model; colours are set here. */
import * as THREE from 'three';
import dataUrl from '../assets/avatar.bin?url';
import { HOODIES, type Hoodie } from './hoodies';
import { solidDouble } from './kit';

/** `main` and `dark` are the hoodie and change with it. */
const COLOURS: Record<string, string> = {
  hair: '#2f2c34', skin: '#ffd0a6', main: HOODIES[0].main, dark: HOODIES[0].dark, pants: '#2a2932', shoe: '#ffffff', sole: '#dfe2ea', string: '#fff6e6',
  eye: '#211d28', glint: '#ffffff', cheek: '#ff9d85', brow: '#2a2224', mouth: '#a8322c', tongue: '#f07a68',
};
interface Piece { name: string; parent: string | null; at: [number, number, number]; verts: number; tris: number }
export interface Avatar { root: THREE.Group; parts: Record<string, THREE.Object3D>; dye: (h: Hoodie) => void }

/** File: header length, JSON header, then positions, triangles, normals and [colour, shade] of all pieces, one kind after the other. */
export function readAvatar(data: ArrayBuffer): Avatar {
  const length = new DataView(data).getUint32(0, true), head = JSON.parse(new TextDecoder().decode(new Uint8Array(data, 4, length))) as { looks: string[]; unit: number; parts: Piece[] };
  const verts = head.parts.reduce((n, p) => n + p.verts, 0), tris = head.parts.reduce((n, p) => n + p.tris, 0);
  let pos = 4 + length, tri = pos + verts * 6, nor = tri + tris * 6, look = nor + verts * 3;
  const root = new THREE.Group(), parts: Record<string, THREE.Object3D> = {}, cloth: { color: THREE.BufferAttribute; main: [number, number][]; dark: [number, number][] }[] = [];
  const colours = head.looks.map((k) => new THREE.Color(COLOURS[k])), MAIN = head.looks.indexOf('main'), DARK = head.looks.indexOf('dark');
  for (const p of head.parts) {
    const g = new THREE.BufferGeometry(), raw = new Int16Array(data.slice(pos, pos + p.verts * 6)), looks = new Uint8Array(data, look, p.verts * 2), color = new THREE.BufferAttribute(new Float32Array(p.verts * 3), 3), dyed = { color, main: [] as [number, number][], dark: [] as [number, number][] };
    for (let i = 0; i < p.verts; i++) {
      const k = looks[i * 2], shade = looks[i * 2 + 1] / 255, c = colours[k]; color.setXYZ(i, c.r * shade, c.g * shade, c.b * shade);
      if (k === MAIN) dyed.main.push([i, shade]); else if (k === DARK) dyed.dark.push([i, shade]);
    }
    g.setAttribute('position', new THREE.BufferAttribute(Float32Array.from(raw, (n) => n * head.unit), 3)); g.setAttribute('normal', new THREE.BufferAttribute(Float32Array.from(new Int8Array(data, nor, p.verts * 3), (n) => n / 127), 3));
    g.setAttribute('color', color); g.setAttribute('glow', new THREE.BufferAttribute(new Float32Array(p.verts), 1)); g.setIndex(new THREE.BufferAttribute(new Uint16Array(data.slice(tri, tri + p.tris * 6)), 1));
    pos += p.verts * 6; tri += p.tris * 6; nor += p.verts * 3; look += p.verts * 2;
    if (dyed.main.length || dyed.dark.length) cloth.push(dyed);
    const joint = new THREE.Group(), m = new THREE.Mesh(g, solidDouble); m.castShadow = m.receiveShadow = true; joint.position.set(...p.at); joint.add(m); parts[p.name] = joint; (p.parent ? parts[p.parent] : root).add(joint);
  }
  const dye = (h: Hoodie) => {
    const main = new THREE.Color(h.main), dark = new THREE.Color(h.dark);
    for (const c of cloth) { for (const [i, s] of c.main) c.color.setXYZ(i, main.r * s, main.g * s, main.b * s); for (const [i, s] of c.dark) c.color.setXYZ(i, dark.r * s, dark.g * s, dark.b * s); c.color.needsUpdate = true; }
  };
  return { root, parts, dye };
}
export async function loadAvatar() {
  const res = await fetch(dataUrl); if (!res.ok) throw new Error(`Avatar failed to load: ${res.status}`);
  return readAvatar(await res.arrayBuffer());
}
