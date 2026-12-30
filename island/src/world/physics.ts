/** Rapier world for things that can be knocked over. Walking does not depend on it. */
import type * as THREE from 'three';
import RAPIER from '@dimforge/rapier3d-compat';
import { BRIDGE, COLLIDERS, GRASS, GRASS_Y, groundAt, HILL, HILL_Y, ISLET, ISLET_SAND, PIER, radius, SAND, SAND_Y, STAIRS, TOYS, type Blob } from './layout';
import { toyShape, type Letter } from './characters';
import type { Thing as Seen } from './robot';

interface Thing { body: RAPIER.RigidBody; view: THREE.Object3D; home: { x: number; y: number; z: number; ry: number }; letter: boolean; lost: number }

export interface Physics {
  step(dt: number, player: { x: number; y: number; z: number }): void;
  kick(x: number, z: number, ry: number): number;
  tidy(): void;
  fallen(): number;
  /** Everything that is no longer where it started. */
  moved(): Seen[];
}

export async function createPhysics(letters: Letter[], toyViews: THREE.Object3D[]): Promise<Physics> {
  await RAPIER.init();
  const world = new RAPIER.World({ x: 0, y: -22, z: 0 }), fixed = world.createRigidBody(RAPIER.RigidBodyDesc.fixed());
  const add = (d: RAPIER.ColliderDesc, friction = 0.9) => world.createCollider(d.setFriction(friction), fixed);
  const land = (b: Blob, top: number) => {
    // Triangles, not a convex hull: on a hull with this many sides the bowling pins never came to rest and slowly drifted away.
    const n = 48, v = [b.x, top, b.z, b.x, top - 3, b.z], f: number[] = [];
    for (let i = 0; i < n; i++) {
      const t = (i / n) * 2 * Math.PI, r = radius(t, b); for (const y of [top, top - 3]) v.push(b.x + r * Math.cos(t), y, b.z + r * Math.sin(t));
      const a = 2 + i * 2, c = 2 + ((i + 1) % n) * 2; f.push(0, c, a, 1, a + 1, c + 1, a, c, c + 1, a, c + 1, a + 1);
    }
    add(RAPIER.ColliderDesc.trimesh(new Float32Array(v), new Uint32Array(f), RAPIER.TriMeshFlags.FIX_INTERNAL_EDGES));
  };
  land(SAND, SAND_Y); land(GRASS, GRASS_Y); land(HILL, HILL_Y); land(ISLET_SAND, SAND_Y); land(ISLET, GRASS_Y);
  for (const r of [PIER, BRIDGE]) add(RAPIER.ColliderDesc.cuboid((r.x1 - r.x0) / 2, 0.2, (r.z1 - r.z0) / 2).setTranslation((r.x0 + r.x1) / 2, GRASS_Y - 0.05, (r.z0 + r.z1) / 2));
  const run = STAIRS.z1 - STAIRS.z0, rise = HILL_Y - GRASS_Y, tilt = Math.atan2(rise, run);
  add(RAPIER.ColliderDesc.cuboid((STAIRS.x1 - STAIRS.x0) / 2, 0.1, Math.hypot(run, rise) / 2).setTranslation((STAIRS.x0 + STAIRS.x1) / 2, (GRASS_Y + HILL_Y) / 2 - 0.1, (STAIRS.z0 + STAIRS.z1) / 2).setRotation({ x: Math.sin(tilt / 2), y: 0, z: 0, w: Math.cos(tilt / 2) }));
  for (const c of COLLIDERS) {
    const y = (groundAt(c.x, c.z) ?? 0) + c.h / 2, ry = c.ry ?? 0;
    add((c.r !== undefined ? RAPIER.ColliderDesc.cylinder(c.h / 2, c.r) : RAPIER.ColliderDesc.cuboid(c.hw!, c.h / 2, c.hd!)).setTranslation(c.x, y, c.z).setRotation({ x: 0, y: Math.sin(ry / 2), z: 0, w: Math.cos(ry / 2) }), 0.4);
  }

  const things: Thing[] = [];
  const thing = (view: THREE.Object3D, home: Thing['home'], shape: RAPIER.ColliderDesc, density: number, damping: number, letter: boolean) => {
    const body = world.createRigidBody(RAPIER.RigidBodyDesc.dynamic().setTranslation(home.x, home.y, home.z).setRotation({ x: 0, y: Math.sin(home.ry / 2), z: 0, w: Math.cos(home.ry / 2) }).setAngularDamping(damping).setLinearDamping(0.15).setCcdEnabled(!letter).setSleeping(true));
    world.createCollider(shape.setDensity(density).setFriction(letter ? 1 : 0.7), body);
    things.push({ body, view, home, letter, lost: 0 });
  };
  for (const l of letters) thing(l.root, { x: l.x, y: GRASS_Y + l.h + 0.01, z: l.z, ry: l.ry }, RAPIER.ColliderDesc.cuboid(l.w, l.h, l.d), 0.5, 0.6, true);
  TOYS.forEach((t, i) => {
    const s = toyShape(t), isBall = 'r' in s, d = isBall ? RAPIER.ColliderDesc.ball(s.r) : RAPIER.ColliderDesc.cuboid(...s.half);
    if (isBall) d.setRestitution(t.kind === 'bowling' ? 0.1 : 0.65);
    thing(toyViews[i], { x: t.x, y: groundAt(t.x, t.z)! + t.y + 0.01, z: t.z, ry: t.ry ?? 0 }, d, t.kind === 'bowling' ? 3 : t.kind === 'beachball' ? 0.15 : 0.4, isBall ? 0.9 : 0.4, false);
  });

  const me = world.createRigidBody(RAPIER.RigidBodyDesc.kinematicPositionBased().setTranslation(0, 3, 30));
  world.createCollider(RAPIER.ColliderDesc.capsule(1, 0.5), me);
  world.createCollider(RAPIER.ColliderDesc.ball(0.8).setTranslation(0, 0.8, 0), me); // the head, so tall things tip over instead of sliding
  const last = { x: 0, z: 30 };
  const reset = (t: Thing) => {
    t.lost = 0; t.body.setTranslation(t.home, false); t.body.setRotation({ x: 0, y: Math.sin(t.home.ry / 2), z: 0, w: Math.cos(t.home.ry / 2) }, false);
    t.body.setLinvel({ x: 0, y: 0, z: 0 }, false); t.body.setAngvel({ x: 0, y: 0, z: 0 }, false); t.body.sleep();
  };
  const sync = (t: Thing) => { t.view.position.copy(t.body.translation() as THREE.Vector3); t.view.quaternion.copy(t.body.rotation() as THREE.Quaternion); };
  things.forEach(sync);

  return {
    step(dt, p) {
      const at = { x: p.x, y: p.y + 1.56, z: p.z };
      // A jump on the map must not sweep the player through everything in between.
      if (Math.hypot(p.x - last.x, p.z - last.z) > 2) me.setTranslation(at, true); else me.setNextKinematicTranslation(at);
      last.x = p.x; last.z = p.z;
      world.timestep = Math.min(1 / 30, Math.max(1 / 144, dt)); world.step();
      for (const t of things) {
        if (t.body.isSleeping()) continue;
        if (t.body.translation().y < -1.2) { t.lost += dt; if (t.lost > 1.5) reset(t); }
        sync(t);
      }
    },
    kick(x, z, ry) {
      const dx = Math.sin(ry), dz = Math.cos(ry); let hits = 0;
      for (const t of things) {
        const p = t.body.translation(), ox = p.x - x, oz = p.z - z, d = Math.hypot(ox, oz);
        if (d > 2.9 || (d > 0.8 && (ox * dx + oz * dz) / d < 0.35)) continue;
        const m = t.body.mass(), power = t.letter ? 7 : 12;
        t.body.applyImpulseAtPoint({ x: dx * m * power, y: m * (t.letter ? 1.5 : 5), z: dz * m * power }, { x: p.x, y: p.y + (t.letter ? 0.9 : 0.15), z: p.z }, true); hits++;
      }
      return hits;
    },
    tidy() { things.forEach((t) => { reset(t); sync(t); }); },
    moved: () => things.flatMap((t, id) => { const { x, y, z } = t.body.translation(); return y > 0 && Math.hypot(x - t.home.x, z - t.home.z) > 0.8 ? [{ id, kind: t.letter ? 'letter' : TOYS[id - letters.length].kind, x, y, z }] : []; }),
    fallen: () => things.filter((t) => { if (!t.letter) return false; const { x, z } = t.body.rotation(); return 1 - 2 * (x * x + z * z) < 0.6; }).length,
  };
}
