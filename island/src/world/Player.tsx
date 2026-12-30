import { useFrame } from '@react-three/fiber';
import type * as THREE from 'three';
import { useEffect, useRef } from 'react';
import { footsteps } from '../audio';
import { direction } from '../input';
import { calm, emit, live, on, useGame } from '../store';
import { groundAt, PLACES, SPAWN, SPOTS, STOPS, type Spot } from './layout';
import type { Models } from './models';
import { walk } from './motion';

const SPEED = 9;

export function Player({ m }: { m: Models }) {
  const s = useRef({ vx: 0, vz: 0, vy: 0, push: [0, 0] as [number, number], phase: 0, kick: 0, idle: 0, counted: 0, spin: 0, wave: 0, cheer: 0, show: 0, hop: 0, dir: 1, posing: false, aside: null as [number, number] | null, asideFor: 0, post: 0 }).current;
  useEffect(() => {
    Object.assign(live.player, { x: SPAWN[0], z: SPAWN[1], y: groundAt(...SPAWN)! });
    const jumpTo = (id: string) => {
      const stop = STOPS.find((q) => q.id === id); if (!stop) return;
      Object.assign(live.player, { x: stop.at[0], z: stop.at[1], y: groundAt(...stop.at)! + 5, ry: Math.PI }); s.vx = s.vz = 0; s.vy = 0;
    };
    const off = [
      on('jump', jumpTo),
      on('kick', () => {
        s.kick = 1; const p = live.player; if (p.y - (groundAt(p.x, p.z) ?? 0) < 0.05) s.vy = 4.2;
        m.physics?.kick(p.x, p.z, p.ry);
        if (Math.hypot(p.x - PLACES.bull.x, p.z - PLACES.bull.z) < 2.7) emit('bull');
      }),
      on('bull', () => setTimeout(() => {
        const p = live.player, dx = p.x - PLACES.bull.x, dz = p.z - PLACES.bull.z, d = Math.hypot(dx, dz) || 1; if (d > 6) return;
        s.push = [(dx / d) * 17, (dz / d) * 17]; s.vy = 9; live.shake = 0.35; emit('hit');
      }, 620)),
      on('near', () => {
        const near = useGame.getState().near; if (!near || s.post) return;
        const spot = SPOTS.find((q) => q.id === near.id), { set } = useGame.getState();
        const events = { campus: 'bell', mailbox: 'mail', bottle: 'fish', delivery: 'dress', synology: 'drives', nvidia: 'launch', arcade: 'coin', bull: 'bull', robot: 'retrain', goose: 'honk' } as const;
        const event = events[near.id as keyof typeof events]; if (event) emit(event);
        const card = near.id === 'goose' ? 'goose' : spot?.card; if (spot?.stand) s.dir = Math.sign(spot.x - spot.stand[0]) || 1;
        s.posing = event === 'dress'; if (s.posing) { s.aside = spot?.stand ?? null; s.asideFor = 0; }
        const show = () => { set({ card }); s.aside = spot?.stand ?? null; s.asideFor = 0; };
        const delay = calm ? 0 : event === 'mail' ? 550 : event === 'fish' ? 950 : 0; // the letter comes out first, then the card opens
        if (card && delay) s.post = window.setTimeout(() => { s.post = 0; const g = useGame.getState(); if (g.near?.id === near.id && !g.card && !g.map) show(); }, delay);
        else if (card) show();
      }),
      on('dress', () => { s.spin = 1; if (s.vy <= 0) s.vy = 7.5; }),
      on('tidy', () => m.physics?.tidy()),
      on('blast', (push: [number, number]) => { s.push = push; s.vy = 11; s.spin = 1; }),
    ];
    return () => { clearTimeout(s.post); s.post = 0; off.forEach((f) => f()); };
  }, [m, s]);

  useFrame((state, raw) => {
    const dt = Math.min(raw, 0.05), p = live.player, game = useGame.getState();
    let [ix, iz] = direction();
    if (s.posing && (ix || iz || s.asideFor > 3.2 || (s.aside && Math.hypot(s.aside[0] - p.x, s.aside[1] - p.z) > 6))) { s.posing = false; s.aside = null; } // walking away or jumping on the map ends the pose
    if (s.aside && (game.card || s.posing)) { // step aside so the landmark can be seen
      const dx = s.aside[0] - p.x, dz = s.aside[1] - p.z, d = Math.hypot(dx, dz); s.asideFor += dt;
      if (d > 0.3 && s.asideFor < 1.4) { ix = (dx / d) * Math.min(1, d); iz = (dz / d) * Math.min(1, d); }
      else { let turn = -p.ry; turn = Math.atan2(Math.sin(turn), Math.cos(turn)); p.ry += turn * (1 - Math.exp(-dt * 8)); }
    } else s.aside = null;
    const ease = 1 - Math.exp(-dt * 11); s.vx += (ix * SPEED - s.vx) * ease; s.vz += (iz * SPEED - s.vz) * ease;
    const fade = Math.exp(-dt * 3.2); s.push[0] *= fade; s.push[1] *= fade;
    const mx = (s.vx + s.push[0]) * dt, mz = (s.vz + s.push[1]) * dt, x0 = p.x, z0 = p.z;
    [p.x, p.z] = walk(p.x, p.z, mx, mz, [{ x: live.robot.x, z: live.robot.z, r: 0.7, h: 2 }]);
    p.speed = Math.hypot(p.x - x0, p.z - z0) / Math.max(dt, 1e-4);
    const ground = groundAt(p.x, p.z) ?? 0;
    s.vy -= 24 * dt; p.y += s.vy * dt;
    if (p.y <= ground || (s.vy <= 0 && p.y - ground < 0.35)) { p.y += (ground - p.y) * Math.min(1, dt * 22); if (p.y < ground - 0.3) p.y = ground - 0.3; s.vy = 0; }
    if (Math.hypot(ix, iz) > 0.1) {
      let turn = Math.atan2(ix, iz) - p.ry; turn = Math.atan2(Math.sin(turn), Math.cos(turn)); p.ry += turn * (1 - Math.exp(-dt * 13)); s.idle = 0;
      if (!game.moved) game.set({ moved: true });
    } else s.idle += dt;
    if (game.phase === 'play') { m.physics?.step(dt, p); footsteps(dt); }

    // Pose.
    const go = Math.min(1, p.speed / SPEED), q = m.playerParts, t = state.clock.elapsedTime;
    s.phase += dt * p.speed * 1.35; s.kick = Math.max(0, s.kick - dt * 3.4);
    const swing = Math.sin(s.phase) * 0.85 * go, air = p.y - ground > 0.25;
    m.player.position.set(p.x, p.y + Math.abs(Math.sin(s.phase)) * 0.1 * go, p.z); s.spin = Math.max(0, s.spin - dt * 1.8); m.player.rotation.set(go * 0.09, p.ry + s.spin * s.spin * 2 * Math.PI, 0);
    q.legL.rotation.x = air ? 0.5 : swing; q.legR.rotation.x = air ? -0.6 : -swing; if (s.kick) q.legR.rotation.x = -Math.sin(s.kick * Math.PI) * 1.7;
    q.armL.rotation.x = -swing * 0.9; q.armR.rotation.x = swing * 0.9; q.armL.rotation.z = air ? -1.3 : -0.08; q.armR.rotation.z = air ? 1.3 : 0.08;
    // Three gestures, blended in and out: cheer (arriving, new hoodie), show (next to a landmark) and wave (standing around).
    const settled = !!s.aside && s.asideFor > 0.75 && go < 0.3, cheer = game.phase === 'intro' || (s.posing && settled && s.asideFor < 2.5), show = settled && !s.posing;
    const wave = !cheer && !show && !s.aside && s.idle > 6 && Math.sin(t * 0.5) > 0.4 && !air, ease3 = 1 - Math.exp(-dt * 10);
    s.cheer += ((cheer ? 1 : 0) - s.cheer) * ease3; s.show += ((show ? 1 : 0) - s.show) * ease3; s.wave += ((wave ? 1 : 0) - s.wave) * ease3;
    s.hop -= dt; if (cheer && !calm && !air && s.hop <= 0) { s.vy = 6; s.hop = 0.62; }
    const side = Math.sin(t * 8.5), bob = Math.sin(t * 2.6) * 0.05, right = s.dir > 0, bend = (o: THREE.Object3D, k: number, x: number, z: number) => { o.rotation.x += (x - o.rotation.x) * k; o.rotation.z += (z - o.rotation.z) * k; };
    q.foreL.rotation.set(0, 0, 0); q.foreR.rotation.set(0, 0, 0); q.legL.rotation.z = q.legR.rotation.z = 0;
    bend(q.armR, s.wave, 0.3, 1.5 + side * 0.06); bend(q.foreR, s.wave, 0, 0.7 + side * 0.45);
    bend(right ? q.armR : q.armL, s.show, 0.2, (1.15 + bob) * s.dir); bend(right ? q.foreR : q.foreL, s.show, 0, 0.12 * s.dir); bend(right ? q.armL : q.armR, s.show, -0.05, -0.1 * s.dir);
    bend(q.armR, s.cheer, 0.35, 2.05 + side * 0.12); bend(q.armL, s.cheer, 0.35, -2.05 - side * 0.12);
    if (air) { bend(q.legR, s.cheer, 0.45, 0.25); bend(q.legL, s.cheer, 0.45, -0.25); }
    if (game.phase !== 'play') p.ry = 0;
    q.head.rotation.set(-go * 0.06 + Math.sin(t * 1.7) * 0.02 - 0.12 * s.cheer, Math.sin(t * 0.6) * 0.12 * (1 - go) * (1 - s.show) + 0.38 * s.dir * s.show, -0.07 * s.wave - 0.06 * s.dir * s.show);

    // What is close enough to use?
    let best: Pick<Spot, 'id' | 'prompt'> | null = null, score = 1;
    const consider = (id: string, prompt: string, x: number, z: number, r: number) => { const d = Math.hypot(p.x - x, p.z - z) / r; if (d < score) { score = d; best = { id, prompt }; } };
    if (game.phase === 'play') {
      for (const spot of SPOTS) consider(spot.id, spot.prompt, spot.x, spot.z, spot.r);
      consider('robot', game.trained ? 'Quiz the robot' : 'Retrain the robot', live.robot.x, live.robot.z, 2.9); consider('goose', 'Take the resume back', live.goose.x, live.goose.z, 2.4);
      for (const stop of STOPS) if (Math.hypot(p.x - stop.at[0], p.z - stop.at[1]) < 6) game.see(stop.id);
    }
    if ((best as Spot | null)?.prompt !== game.near?.prompt) game.set({ near: best });
    s.counted += dt;
    if (s.counted > 0.4 && m.physics) {
      s.counted = 0; const letters = m.physics.fallen(), messy = letters > 0 || m.physics.moved().length > 0;
      if (messy !== game.messy) game.set({ messy });
      if (letters !== game.letters) { game.set({ letters }); if (letters === 10) { emit('confetti'); game.say('All 10 letters down. I will need a new name.'); } }
    }
  });
  return <><primitive object={m.player} />{m.letters.map((l, i) => <primitive key={i} object={l.root} />)}{m.toys.map((t, i) => <primitive key={i} object={t} />)}</>;
}
