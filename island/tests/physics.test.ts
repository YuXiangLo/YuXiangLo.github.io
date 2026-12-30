import * as THREE from 'three';
import { describe, expect, it, vi } from 'vitest';
import { buildToy, toyShape } from '../src/world/characters';
import { COLLIDERS, GRASS, HILL, inBlob, ISLET, TOYS } from '../src/world/layout';
import { pushOut } from '../src/world/motion';
import { createPhysics } from '../src/world/physics';

// The real loader fetches a library from the web, and no letters are drawn here.
vi.mock('three/examples/jsm/loaders/TTFLoader.js', () => ({ TTFLoader: class {} }));
vi.mock('three/addons/loaders/TTFLoader.js', () => ({ TTFLoader: class {} }));

const away = { x: 0, y: 1, z: 30 };
const setup = async () => { const views = TOYS.map(() => new THREE.Object3D()); const physics = await createPhysics([], views); return { physics, views, home: views.map((v) => v.position.clone()) }; };

describe('toys', () => {
  it('stand with their whole base on the grass, clear of buildings', () => {
    for (const t of TOYS) for (let k = 0; k < 16; k++) {
      const x = t.x + 0.45 * Math.cos((k * Math.PI) / 8), z = t.z + 0.45 * Math.sin((k * Math.PI) / 8);
      expect([GRASS, ISLET, HILL].some((b) => inBlob(x, z, b)), `${t.kind} at ${t.x}, ${t.z}`).toBe(true);
      for (const c of COLLIDERS) { const [a, b] = pushOut(x, z, c, 0); expect(Math.hypot(a - x, b - z), `${t.kind} at ${t.x}, ${t.z}`).toBeLessThan(1e-3); }
    }
  });
  it.each([30, 60, 144])('stay put for a minute at %i frames a second, also after a reset', async (fps) => {
    const { physics, views, home } = await setup(), run = (s: number) => { for (let i = 0; i < s * fps; i++) physics.step(1 / fps, away); };
    const still = () => views.forEach((v, i) => expect(v.position.distanceTo(home[i]), TOYS[i].kind).toBeLessThan(0.1));
    run(60); still(); expect(physics.moved()).toEqual([]);
    TOYS.forEach((t) => physics.kick(t.x, t.z + 1.5, Math.PI)); run(3); // inland, because what falls into the sea is put back
    expect(physics.moved().length).toBeGreaterThan(8);
    physics.tidy(); run(30); still(); expect(physics.moved()).toEqual([]);
  }, 30000);
});

it('nothing on a ball floats above it, because that shows when the ball rolls', () => {
  for (const t of TOYS) {
    const shape = toyShape(t); if (!('r' in shape)) continue;
    const toy = buildToy(t), v = new THREE.Vector3(); let far = 0; toy.updateMatrixWorld(true);
    toy.traverse((o) => { if (!(o instanceof THREE.Mesh)) return; const p = o.geometry.attributes.position; for (let i = 0; i < p.count; i++) far = Math.max(far, v.fromBufferAttribute(p, i).applyMatrix4(o.matrixWorld).length()); });
    expect(far - shape.r, t.kind).toBeLessThan(0.025);
  }
});
