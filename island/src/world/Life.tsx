import { Html } from '@react-three/drei';
import { useFrame } from '@react-three/fiber';
import { useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { Boom } from './Boom';
import { calm, emit, live, on, useGame } from '../store';
import { BOTTLE, GOOSE_LOOP, GRASS_Y, PLACES, ROBOT_LOOP } from './layout';
import { HOODIES } from './hoodies';
import type { Models } from './models';
import { createBrain, type Thing, type Thought } from './robot';

const near = (x: number, z: number, d: number) => Math.hypot(live.player.x - x, live.player.z - z) < d;
const turnTo = (o: THREE.Object3D, angle: number, k: number) => { const d = angle - o.rotation.y; o.rotation.y += Math.atan2(Math.sin(d), Math.cos(d)) * Math.min(1, k); };
/** Walk one step along a loop. Returns the direction, or null on arrival. */
function follow(at: { x: number; z: number }, to: [number, number], step: number) {
  const dx = to[0] - at.x, dz = to[1] - at.z, d = Math.hypot(dx, dz);
  if (d <= step) { at.x = to[0]; at.z = to[1]; return null; }
  at.x += (dx / d) * step; at.z += (dz / d) * step; return [dx, dz] as const;
}

function Goose({ m }: { m: Models }) {
  const s = useRef({ i: 1, honk: 0, stride: 0 }).current, [honk, setHonk] = useState(false), timer = useRef(0);
  useEffect(() => { const off = on('honk', () => { setHonk(true); clearTimeout(timer.current); timer.current = window.setTimeout(() => setHonk(false), 1300); }); return () => { off(); clearTimeout(timer.current); }; }, []);
  useFrame((st, raw) => {
    const dt = Math.min(raw, 0.05), g = live.goose, scared = near(g.x, g.z, 5), busy = !!useGame.getState().card, speed = busy ? 0 : scared ? 6.4 : 1.9;
    const d = follow(g, GOOSE_LOOP[s.i], speed * dt); if (!d) s.i = (s.i + 1) % GOOSE_LOOP.length; else turnTo(m.goose, Math.atan2(-d[1], d[0]), dt * 9);
    s.honk -= dt; if (scared && s.honk < 0 && !busy) { s.honk = 3.2; emit('honk'); }
    s.stride += dt * speed * 2.6; m.goose.position.set(g.x, GRASS_Y + Math.abs(Math.sin(s.stride)) * 0.07, g.z); m.goose.rotation.x = Math.sin(s.stride) * 0.09;
    m.gooseParts.legL.rotation.z = Math.sin(s.stride) * 0.6; m.gooseParts.legR.rotation.z = -Math.sin(s.stride) * 0.6; m.gooseParts.page.rotation.x = Math.sin(st.clock.elapsedTime * 6) * 0.12;
  });
  return <primitive object={m.goose}>{honk && <Html position={[0.9, 3.1, 0]} center zIndexRange={[4, 0]}><div className="bubble">HONK!</div></Html>}</primitive>;
}

const CAPYBARA: [number, number, number] = [PLACES.spring.x + 0.2, GRASS_Y + 1.4, PLACES.spring.z];

function Robot({ m }: { m: Models }) {
  const s = useRef({ i: 1, head: 0 }).current, brain = useMemo(createBrain, []), things = useRef<Thing[]>([]);
  const frame = useRef<THREE.Group>(null!), box = useRef<HTMLDivElement>(null), shown = useRef<Thought | null>(null), [view, setView] = useState<Thought | null>(null);
  useEffect(() => on('retrain', () => brain.retrain()), [brain]);
  useFrame((st, raw) => {
    const dt = Math.min(raw, 0.05), r = live.robot, p = live.player, t = st.clock.elapsedTime, q = m.robotParts, playing = useGame.getState().phase === 'play';
    things.current = m.physics?.moved() ?? [];
    const thought = brain.tick(playing ? dt : 0, { player: playing ? Math.hypot(p.x - r.x, p.z - r.z) : 99, robot: r, things: things.current }), { mode, target } = thought;
    if (thought !== shown.current) { shown.current = thought; setView(thought); if (thought.learned) { useGame.getState().set({ trained: true }); emit('confetti'); } }

    const thing = typeof target === 'object' ? things.current.find((o) => o.id === target.thing) : undefined;
    const at: [number, number, number] = thing ? [thing.x, thing.y, thing.z] : target === 'player' ? [p.x, p.y + 1.6, p.z] : target === 'self' ? [r.x, GRASS_Y + 1.6, r.z] : CAPYBARA;
    // Rolls around while nobody needs it. Its head keeps watching the capybara.
    if (mode === 'idle' && !near(r.x, r.z, 4)) {
      const d = follow(r, ROBOT_LOOP[s.i], 1.7 * dt);
      if (d) { turnTo(m.robot, Math.atan2(d[0], d[1]), dt * 6); q.wheel.rotation.x += dt * 5.3; } else s.i = (s.i + 1) % ROBOT_LOOP.length;
    } else { const [x, , z] = target === 'self' ? [p.x, 0, p.z] : at; turnTo(m.robot, Math.atan2(x - r.x, z - r.z), dt * 7); }
    const look = Math.atan2(at[0] - r.x, at[2] - r.z) - m.robot.rotation.y;
    const goal = mode === 'train' ? Math.sin(t * 26) * 0.25 : mode === 'idle' ? Math.atan2(Math.sin(look), Math.cos(look)) : 0;
    s.head += (goal - s.head) * Math.min(1, dt * (mode === 'train' ? 40 : 7)); q.head.rotation.y = s.head;
    m.robot.position.set(r.x, GRASS_Y + Math.abs(Math.sin(t * 5)) * 0.03, r.z);

    frame.current.position.set(...at);
    if (box.current) { // keep the box the size of its target on screen
      const cam = st.camera as THREE.PerspectiveCamera, px = (thought.size * st.size.height) / (2 * Math.tan(THREE.MathUtils.degToRad(cam.fov / 2)) * cam.position.distanceTo(frame.current.position));
      box.current.style.width = box.current.style.height = `${px}px`;
    }
  });
  return (
    <>
      <primitive object={m.robot}>{view?.bubble && <Html position={[0, 3.5, 0]} center zIndexRange={[4, 0]}><div key={view.bubble} className="bubble">{view.bubble}</div></Html>}</primitive>
      <group ref={frame}>{view?.box && <Html center zIndexRange={[3, 0]}><div key={view.box} ref={box} className={`scan${view.learned ? ' good' : ''}`}><span>{view.box}</span></div></Html>}</group>
    </>
  );
}

const T = { ignite: 3, chute: 9.5, land: 17 };
function Rocket({ m }: { m: Models }) {
  const time = useRef(-1), [count, setCount] = useState<string | null>(null), shown = useRef<string | null>(null), p = m.parts;
  useEffect(() => on('launch', () => { if (time.current < 0) time.current = 0; }), []);
  useFrame((st, raw) => {
    const dt = Math.min(raw, 0.05), t = time.current, flick = 0.85 + Math.sin(st.clock.elapsedTime * 47) * 0.15;
    let y = 0, fire = 0, chute = 0, label: string | null = null;
    if (t >= 0) {
      time.current += dt;
      if (t < T.ignite) { label = String(3 - Math.floor(t)); fire = Math.max(0, t - 1.6) * 0.6; }
      else if (t < T.chute) { const a = t - T.ignite; y = Math.min(70, a * a * 2.4); fire = 1; if (a < 1.4) label = 'Lift-off!'; if (a < 3.2 && Math.hypot(live.player.x - PLACES.rocket.x, live.player.z - PLACES.rocket.z) < 30) live.shake = Math.max(live.shake, 0.32 - a * 0.08); }
      else if (t < T.land) { const k = (t - T.chute) / (T.land - T.chute); y = 34 * (1 - k); chute = Math.min(1, (T.land - t) * 1.4); if (k > 0.75) label = 'Reusable!'; }
      else time.current = -1;
    }
    live.rocketY = y; p.rocket.position.y = 0.75 + y; p.rocket.rotation.z = chute ? Math.sin(st.clock.elapsedTime * 1.6) * 0.07 * Math.min(1, y / 6) : 0;
    p.fire.visible = fire > 0.02; p.fire.scale.set(fire * flick, fire * flick * 1.25, fire * flick); p.chute.visible = chute > 0.02; p.chute.scale.setScalar(Math.max(0.001, chute));
    p.button.position.y = 1.08 - (t >= 0 && t < 0.4 ? 0.12 : 0);
    if (label !== shown.current) { shown.current = label; setCount(label); }
  });
  return <group position={[PLACES.rocket.x - 2.6, 9.4, PLACES.rocket.z]}>{count && <Html center zIndexRange={[4, 0]}><div className="bubble big">{count}</div></Html>}</group>;
}

/** Each try swaps the avatar's hoodie with the next one in the parcel, so all four colours keep going round. */
function Parcel({ m }: { m: Models }) {
  const s = useRef({ wearing: 0, box: [1, 2, 3], next: 0, t: 9, slot: 0 }).current, [line, setLine] = useState('');
  useEffect(() => {
    let timers: number[] = [];
    const off = on('dress', () => {
      if (s.t < 0.55) return;
      const slot = (s.slot = s.next), old = s.wearing; s.next = (slot + 1) % 3; s.t = 0; s.wearing = s.box[slot]; s.box[slot] = old;
      timers.forEach(clearTimeout); setLine('');
      timers = [window.setTimeout(() => { m.dye.player(HOODIES[s.wearing]); m.dye.box[slot](HOODIES[old]); setLine(HOODIES[s.wearing].line); }, 240), window.setTimeout(() => setLine(''), 2900)];
    });
    return () => { off(); timers.forEach(clearTimeout); };
  }, [m, s]);
  useFrame((_, dt) => { s.t += Math.min(dt, 0.05); for (let i = 0; i < 3; i++) m.parts[`hoodie${i}`].position.y = 0.75 + (i === s.slot && s.t < 0.55 ? Math.sin((s.t / 0.55) * Math.PI) * 1.5 : 0); });
  return <group position={[PLACES.delivery.x, GRASS_Y + 4.1, PLACES.delivery.z]}>{line && <Html center zIndexRange={[4, 0]}><div className="bubble">{line}</div></Html>}</group>;
}

/** The bull's losses add up: 10% down is called a correction, 20% a bear market. */
const LOSSES = [['-10%', 'Just a correction.'], ['-20%', 'Bear with me.'], ['-50%', 'Buy the dip?']];
/** The loss flies off with the player, and the bull comments on it. */
function BullTalk() {
  const [hit, setHit] = useState(0), [step, setStep] = useState<'' | 'loss' | 'both' | 'talk'>(''), loss = useRef<THREE.Group>(null!);
  useEffect(() => {
    let timers: number[] = [];
    const off = on('hit', () => {
      timers.forEach(clearTimeout); setHit((n) => n + 1); setStep('loss');
      timers = ([['both', 500], ['talk', 1500], ['', 3400]] as const).map(([next, ms]) => window.setTimeout(() => setStep(next), ms));
    });
    return () => { off(); timers.forEach(clearTimeout); };
  }, []);
  useFrame(() => { const p = live.player; loss.current.position.set(p.x, p.y + 4.5, p.z); });
  const [drop, line] = LOSSES[(hit + LOSSES.length - 1) % LOSSES.length];
  return (
    <>
      <group ref={loss}>{(step === 'loss' || step === 'both') && <Html center zIndexRange={[4, 0]}><div key={hit} className="loss">▼ {drop}</div></Html>}</group>
      <group position={[PLACES.bull.x + 0.6, GRASS_Y + 3.6, PLACES.bull.z]}>{(step === 'both' || step === 'talk') && <Html center zIndexRange={[4, 0]}><div className="bubble">{line}</div></Html>}</group>
    </>
  );
}

function drawScreen(c: CanvasRenderingContext2D, t: number) {
  const sprite = (rows: string[], x: number, y: number, s: number, col: string) => { c.fillStyle = col; rows.forEach((r, j) => [...r].forEach((q, i) => { if (q === '#') c.fillRect(x + i * s, y + j * s, s, s); })); };
  const bubble = ['..####..', '.#....#.', '#..#...#', '#......#', '#......#', '.#....#.', '..####..'], step = Math.floor(t * 2);
  c.fillStyle = '#1c1846'; c.fillRect(0, 0, 160, 120); c.fillStyle = '#3a2f86'; for (let i = 0; i < 40; i++) c.fillRect((i * 53) % 160, (i * 31 + step * (i % 3)) % 84, 2, 2);
  ['#ff6b8b', '#5be0d0', '#ffc94d'].forEach((col, i) => sprite(bubble, 20 + i * 44 + ((step + i) % 2) * 4, 14 + ((step + i * 2) % 4) * 4, 3, col));
  c.fillStyle = '#8df5a4'; c.fillRect(0, 108, 160, 4); c.fillRect(20, 84, 34, 4); c.fillRect(104, 76, 34, 4);
  sprite(['..##..', '.####.', '.#..#.', '######', '.####.', '.#..#.'], 66 + ((step % 12) - 6) * 4, step % 4 === 1 ? 76 : 86, 3.6, '#ffffff');
}

/** Everything that sways, spins or slides. */
function Moving({ m }: { m: Models }) {
  const s = useRef({ bell: 0, drives: 0, bull: 0, mail: 0, ring: 0, screen: -1, nap: 0 }).current, p = m.parts;
  const screen = useMemo(() => { const tex = ((p.screen as THREE.Mesh).material as THREE.MeshBasicMaterial).map as THREE.CanvasTexture; return { tex, c: (tex.image as HTMLCanvasElement).getContext('2d')! }; }, [p]);
  useEffect(() => { const off = [on('bell', () => (s.bell = 4)), on('drives', () => (s.drives = 5.5)), on('bull', () => (s.bull = 1.3)), on('mail', () => (s.ring = 0.8))]; return () => off.forEach((f) => f()); }, [s]);
  useFrame((st, raw) => {
    const dt = Math.min(raw, 0.05), t = st.clock.elapsedTime;
    s.bell = Math.max(0, s.bell - dt); p.bell.rotation.x = Math.sin(s.bell * 7) * 0.16 * s.bell;
    s.drives = Math.max(0, s.drives - dt); for (let i = 0; i < 4; i++) { const e = 5.5 - s.drives, on = s.drives > 0 ? THREE.MathUtils.smoothstep(e - i * 0.16, 0, 0.5) * THREE.MathUtils.smoothstep(s.drives - (3 - i) * 0.12, 0, 0.7) : 0; p[`drive${i}`].position.z = 1.1 + on * 1.9; }
    s.bull = Math.max(0, s.bull - dt); const b = 1.3 - s.bull; p.bull.rotation.z = s.bull ? (b < 0.55 ? -b * 0.5 : Math.sin(Math.min(1, (b - 0.55) / 0.7) * Math.PI) * 0.55) : 0; p.bull.position.x = s.bull && b < 0.5 ? Math.sin(t * 60) * 0.04 : 0;
    p.dome.rotation.y = Math.sin(t * 0.16) * 0.7; turnTo(p.labcam, Math.atan2(live.player.x - (PLACES.cmlab.x - 1.2), live.player.z - (PLACES.cmlab.z + 0.2)) - PLACES.cmlab.ry, dt * 5);
    for (let i = 0; i < 9; i++) p[`bar${i}`].scale.y = 0.35 + 0.65 * Math.abs(Math.sin(t * 2.4 + i * 0.75) * Math.cos(t * 1.1 + i * 0.4));
    p.note.position.y = 5.4 + Math.sin(t * 2) * 0.2; p.note.rotation.z = Math.sin(t * 2.4) * 0.12; p.curse.rotation.z = Math.sin(t * 9) * 0.05; p.curse.scale.setScalar(1 + Math.sin(t * 4.5) * 0.04);
    p.bubbles.position.y = 2 + ((t * 0.4) % 0.5); p.flag.rotation.y = Math.sin(t * 2.2) * 0.28; p.steam.position.y = 0.4 + ((t * 0.35) % 1.4); p.steam.scale.setScalar(Math.max(0.01, Math.sin((((t * 0.35) % 1.4) / 1.4) * Math.PI)));
    p.duck.position.x = -1.7 + Math.sin(t * 0.7) * 0.25; p.duck.rotation.z = Math.sin(t * 1.8) * 0.08; p.capybara.position.y = 0.05 + Math.sin(t * 1.1) * 0.03;
    p.shark.position.set(-41 + Math.sin(t * 0.25) * 2, Math.sin(t * 1.3) * 0.08, 25 + Math.cos(t * 0.25) * 2.4); p.shark.rotation.z = Math.sin(t * 1.1) * 0.06; p.boat.position.x = 21 + Math.sin(t * 0.12) * 5; p.boat.rotation.z = Math.sin(t * 0.9) * 0.05; p.stick.rotation.z = Math.sin(t * 3) * 0.25;
    for (let i = 0; i < 5; i++) p[`cloud${i}`].position.x += dt * 0.35 * (p[`cloud${i}`].position.x > 90 ? -520 : 1);
    // You have mail: the door drops open, the flag goes down and the letter jumps out. It goes back in when the card closes.
    s.ring = Math.max(0, s.ring - dt); const mail = s.ring > 0 || useGame.getState().card === 'contact';
    s.mail = calm ? +mail : THREE.MathUtils.clamp(s.mail + (mail ? dt / 0.8 : -dt / 0.6), 0, 1);
    const open = THREE.MathUtils.smoothstep(s.mail, 0, 0.35), out = THREE.MathUtils.smoothstep(s.mail, 0.2, 1), hop = Math.sin(out * Math.PI);
    p.maildoor.rotation.x = 0.28 + open * 1.72; p.mailflag.rotation.x = open * 1.45;
    p.mail.position.set(0, 0.74 + out * 1.15 + hop * 0.55 + out * Math.sin(t * 2.2) * 0.05, 0.8 + out * 0.29); p.mail.rotation.set(-0.12 - out * 0.3, out * Math.PI * 2, 0.16 * (1 - out) + out * Math.sin(t * 1.7) * 0.06); p.mail.scale.setScalar(1 + out * 0.55);
    const f = Math.floor(t * 4); if (f !== s.screen && near(PLACES.arcade.x, PLACES.arcade.z, 32)) { s.screen = f; drawScreen(screen.c, t); screen.tex.needsUpdate = true; }
  });
  return null;
}

/** A message in a bottle: it jumps out of the sea, the cork pops and the note comes out. After reading it drops back into the sea. */
const SEA = BOTTLE.sea, HAND = BOTTLE.held;
function Bottle({ m }: { m: Models }) {
  const s = useRef({ ring: 0, up: 0, held: false }).current, { bottle, cork, paper } = m.parts;
  useEffect(() => on('fish', () => (s.ring = 1.3)), [s]);
  useFrame((st, raw) => {
    const dt = Math.min(raw, 0.05), t = st.clock.elapsedTime, reading = useGame.getState().card === 'bottle';
    s.ring = Math.max(0, s.ring - dt); if (reading) s.held = true;
    if (s.held && !reading) { s.held = false; s.ring = 0; }
    const up = reading || s.ring > 0; s.up = calm ? +up : THREE.MathUtils.clamp(s.up + (up ? dt / 1.1 : -dt / 0.8), 0, 1);
    const fly = THREE.MathUtils.smoothstep(s.up, 0, 0.55), pop = THREE.MathUtils.smoothstep(s.up, 0.55, 0.85), out = THREE.MathUtils.smoothstep(s.up, 0.65, 1), sea = 1 - fly;
    bottle.position.set(THREE.MathUtils.lerp(SEA[0], HAND[0], fly), THREE.MathUtils.lerp(SEA[1], HAND[1], fly) + Math.sin(fly * Math.PI) * 1.4 + Math.sin(t * 1.4) * 0.07, SEA[2]);
    bottle.rotation.set(Math.sin(t * 0.8) * 0.1 * sea, 0.35 * sea, (1.05 + Math.sin(t * 1.1) * 0.12) * sea - fly * 0.12 + Math.sin(fly * Math.PI) * 2);
    cork.position.set(pop * 0.5, 0.62 + Math.sin(pop * Math.PI * 0.6) * 0.9, 0); cork.rotation.z = -pop * 5; cork.scale.setScalar(Math.max(0.001, 1 - pop ** 4));
    const thin = 1 - Math.sin(Math.min(1, out * 1.3) * Math.PI) * 0.45; paper.position.y = -0.2 + out * 1.42; paper.rotation.z = 0.14 + out * 0.5; paper.scale.set(thin, 1, thin);
  });
  return null;
}

const N = 160;
function Confetti() {
  const ref = useRef<THREE.InstancedMesh>(null!), s = useRef({ t: 9, v: [] as number[][] }).current, o = useMemo(() => new THREE.Object3D(), []);
  useEffect(() => {
    const colors = ['#ff6655', '#ffc94d', '#5bd0c6', '#7c65d6', '#ffffff'].map((c) => new THREE.Color(c)); for (let i = 0; i < N; i++) ref.current.setColorAt(i, colors[i % 5]); ref.current.instanceColor!.needsUpdate = true;
    return on('confetti', () => { if (calm) return; s.t = 0; const { x, y, z } = live.player; s.v = Array.from({ length: N }, () => { const a = Math.random() * 6.28, r = Math.random() * 5; return [x + Math.cos(a) * 1.5, y + 2, z + Math.sin(a) * 1.5, Math.cos(a) * r, 8 + Math.random() * 8, Math.sin(a) * r, Math.random() * 6]; }); });
  }, [s]);
  useFrame((_, raw) => {
    ref.current.visible = s.t < 4; if (s.t >= 4) return; const dt = Math.min(raw, 0.05); s.t += dt;
    s.v.forEach((v, i) => { v[4] = Math.max(-3, v[4] - 13 * dt); v[0] += v[3] * dt; v[1] = Math.max(1.3, v[1] + v[4] * dt); v[2] += v[5] * dt; o.position.set(v[0], v[1], v[2]); o.rotation.set(s.t * 5 + v[6], s.t * 3 + v[6], v[6]); o.scale.setScalar(Math.min(1, (4 - s.t) * 2)); o.updateMatrix(); ref.current.setMatrixAt(i, o.matrix); });
    ref.current.instanceMatrix.needsUpdate = true;
  });
  return <instancedMesh ref={ref} args={[undefined, undefined, N]} frustumCulled={false} visible={false}><planeGeometry args={[0.24, 0.34]} /><meshBasicMaterial side={THREE.DoubleSide} /></instancedMesh>;
}

export const Life = ({ m }: { m: Models }) => <><Goose m={m} /><Robot m={m} /><Rocket m={m} /><BullTalk /><Parcel m={m} /><Moving m={m} /><Bottle m={m} /><Boom m={m} /><Confetti /></>;
