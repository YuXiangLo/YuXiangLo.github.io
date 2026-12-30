import { describe, expect, it } from 'vitest';
import { CANDLE_W, CANDLES, COLLIDERS, GOOSE_LOOP, GRASS_Y, groundAt, HILL_Y, LETTERS_Z, PIER, ROBOT_LOOP, SPAWN, SPOTS, STOPS, TOYS } from '../src/world/layout';
import { PLAYER_RADIUS, pushOut, walk } from '../src/world/motion';
import * as content from '../src/content';
import { resumeHtml } from '../src/resume';

const inside = (x: number, z: number, r = PLAYER_RADIUS - 0.02) =>
  COLLIDERS.some((c) => { const [a, b] = pushOut(x, z, c, r); return Math.hypot(a - x, b - z) > 1e-3; });

/** Every grid cell the player can reach by really walking from the spawn point. */
function flood() {
  const seen = new Map<string, [number, number]>(), key = (x: number, z: number) => `${Math.round(x)},${Math.round(z)}`;
  const queue: [number, number][] = [SPAWN];
  seen.set(key(...SPAWN), SPAWN);
  while (queue.length) {
    const [x, z] = queue.pop()!;
    for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const p = walk(x, z, dx, dz), k = key(...p);
      if (!seen.has(k)) { seen.set(k, p); queue.push(p); }
    }
  }
  return [...seen.values()];
}
const reached = flood();

describe('getting around', () => {
  it.each(SPOTS.map((s) => [s.id, s] as const))('can walk to %s', (_, s) => {
    expect(reached.some(([x, z]) => Math.hypot(x - s.x, z - s.z) < s.r)).toBe(true);
  });
  it.each(STOPS.map((s) => [s.id, s] as const))('the map lands safely at %s', (_, s) => {
    expect(groundAt(...s.at)).not.toBeNull();
    expect(inside(...s.at)).toBe(false);
    expect(reached.some(([x, z]) => Math.hypot(x - s.at[0], z - s.at[1]) < 1.5)).toBe(true);
  });
  it.each(SPOTS.filter((s) => s.stand).map((s) => [s.id, s] as const))('can step aside at %s', (_, s) => {
    let p: [number, number] = [s.x, s.z];
    for (let i = 0; i < 80; i++) { const dx = s.stand![0] - p[0], dz = s.stand![1] - p[1], d = Math.hypot(dx, dz); if (d < 0.3) break; p = walk(...p, (dx / d) * 0.15, (dz / d) * 0.15); }
    expect(Math.hypot(p[0] - s.stand![0], p[1] - s.stand![1])).toBeLessThan(0.3);
  });
  it('never leaves land or enters a building', () => {
    for (const [x, z] of reached) { expect(groundAt(x, z)).not.toBeNull(); expect(inside(x, z)).toBe(false); }
  });
  it('nobody walks through a candlestick on the pier, and walking along them is smooth', () => {
    const gap = (x: number, z: number) => Math.min(...CANDLES.map((c) => Math.hypot(Math.max(0, Math.abs(x - c.x) - CANDLE_W / 2), Math.max(0, Math.abs(z - c.z) - CANDLE_W / 2))));
    for (const side of [-1, 1]) {
      let p: [number, number] = [10.5, -26];
      for (let i = 0; i < 200; i++) { p = walk(...p, side * 0.1, -0.1); expect(gap(...p), `at ${p}`).toBeGreaterThan(PLAYER_RADIUS - 0.01); }
      expect(p[1]).toBeLessThan(PIER.z0 + 0.3);
    }
    for (const c of CANDLES) for (const from of [10.5, c.x < 10.5 ? 7 : 14]) if (groundAt(from, c.z) !== null) expect(Math.sign(walk(from, c.z, (c.x - from) * 2, 0)[0] - c.x)).toBe(Math.sign(from - c.x));
  });
  it('needs the stairs to climb the hill', () => {
    expect(groundAt(-19, -13)).toBe(HILL_Y);
    const [x, z] = walk(-14, -2, 0, -6);
    expect(groundAt(x, z)).toBe(GRASS_Y);
    expect(groundAt(...walk(-8.5, -1, 0, -8))).toBe(HILL_Y);
  });
  it('keeps fast movement out of walls', () => {
    const [, z] = walk(29.4, -5, 0, -40);
    expect(z).toBeGreaterThan(-12);
  });
  it('sends the goose through the gap between XIANG and LUO, not through letters', () => {
    const crossings = GOOSE_LOOP.flatMap((a, i) => { const b = GOOSE_LOOP[(i + 1) % GOOSE_LOOP.length], t = (LETTERS_Z - a[1]) / (b[1] - a[1]); return t >= 0 && t <= 1 ? [a[0] + (b[0] - a[0]) * t] : []; });
    expect(crossings).toHaveLength(2);
    for (const x of crossings) expect((x > 5.2 && x < 5.8) || x > 15.5, `crosses at ${x}`).toBe(true);
  });
  it('keeps toys and animals on clear ground', () => {
    for (const t of TOYS) { expect(groundAt(t.x, t.z)).not.toBeNull(); expect(inside(t.x, t.z, 0.4)).toBe(false); }
    for (const loop of [GOOSE_LOOP, ROBOT_LOOP]) loop.forEach((a, i) => {
      const b = loop[(i + 1) % loop.length];
      for (let k = 0; k <= 10; k++) {
        const x = a[0] + (b[0] - a[0]) * k / 10, z = a[1] + (b[1] - a[1]) * k / 10;
        expect(groundAt(x, z)).toBe(GRASS_Y); expect(inside(x, z, 0.5), `${x},${z}`).toBe(false);
      }
    });
  });
});

describe('content', () => {
  const all = JSON.stringify(content) + resumeHtml();
  it('has a card for every spot that opens one', () => {
    for (const s of SPOTS) if (s.card) expect(content.cards[s.card], s.card).toBeDefined();
  });
  it('contains no phone number', () => { expect(all).not.toMatch(/\+?886|0?908[- ]?780|tel:/); });
  it('puts every job, paper and project on the resume page', () => {
    const html = resumeHtml();
    for (const e of [...content.education, ...content.jobs, ...content.papers, ...content.projects]) expect(html).toContain(e.org.replace(/'/g, '&#39;'));
    expect(html).not.toContain('<script');
  });
});
