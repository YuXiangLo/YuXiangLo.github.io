import { COLLIDERS, groundAt, type Collider } from './layout';

export const PLAYER_RADIUS = 0.5;
/** Highest edge the player can walk up. Sand to grass works, grass to hill needs the stairs. */
export const MAX_STEP = 0.9;

/** Push a circle out of one solid shape. Returns the new position. */
export function pushOut(x: number, z: number, c: Collider, r = PLAYER_RADIUS): [number, number] {
  if (c.r !== undefined) {
    const dx = x - c.x, dz = z - c.z, min = c.r + r, d = Math.hypot(dx, dz);
    if (d >= min) return [x, z];
    return d < 1e-6 ? [c.x, c.z + min] : [c.x + (dx / d) * min, c.z + (dz / d) * min];
  }
  const cos = Math.cos(c.ry ?? 0), sin = Math.sin(c.ry ?? 0), dx = x - c.x, dz = z - c.z;
  // Same turn direction as three.js rotation.y.
  let lx = dx * cos - dz * sin, lz = dx * sin + dz * cos;
  const nx = Math.max(-c.hw!, Math.min(c.hw!, lx)), nz = Math.max(-c.hd!, Math.min(c.hd!, lz));
  const ex = lx - nx, ez = lz - nz, d = Math.hypot(ex, ez);
  if (d >= r) return [x, z];
  if (d > 1e-6) { lx = nx + (ex / d) * r; lz = nz + (ez / d) * r; }
  else if (c.hw! - Math.abs(lx) < c.hd! - Math.abs(lz)) lx = Math.sign(lx || 1) * (c.hw! + r);
  else lz = Math.sign(lz || 1) * (c.hd! + r);
  return [c.x + lx * cos + lz * sin, c.z - lx * sin + lz * cos];
}

const canStand = (x: number, z: number, from: number) => {
  const g = groundAt(x, z);
  return g !== null && g - from <= MAX_STEP;
};

/** Move on foot, sliding along walls and shorelines. */
export function walk(x: number, z: number, dx: number, dz: number, extra: Collider[] = [], feet?: number): [number, number] {
  const steps = Math.max(1, Math.ceil(Math.hypot(dx, dz) / 0.2));
  for (let i = 0; i < steps; i++) {
    const from = Math.max(groundAt(x, z) ?? 0, feet ?? -1);
    const options: [number, number][] = [[dx, dz], [dx, 0], [0, dz]];
    for (const [ox, oz] of options) {
      let nx = x + ox / steps, nz = z + oz / steps;
      for (let pass = 0; pass < 2; pass++) for (const c of COLLIDERS) [nx, nz] = pushOut(nx, nz, c);
      for (const c of extra) [nx, nz] = pushOut(nx, nz, c);
      if (canStand(nx, nz, from)) { x = nx; z = nz; break; }
    }
  }
  return [x, z];
}
