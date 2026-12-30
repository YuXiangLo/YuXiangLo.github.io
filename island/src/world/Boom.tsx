/** A hidden joke: kick Yuanta five times in a row and the towers blow up. A few seconds later they put themselves back together. */
import { Html } from '@react-three/drei';
import { useFrame } from '@react-three/fiber';
import { useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { calm, emit, live, on } from '../store';
import { GRASS_Y, groundAt, PLACES } from './layout';
import type { Models } from './models';

const HOME = PLACES.yuanta, KICKS = 5, FUSE = 1.5, REBUILD = 7.2, DONE = 9.8;
const LINES = ['', '', 'Volatility is rising.', 'Margin call!', 'STOP LOSS!!!'];
const FIRE = 44, SMOKE = 128, SLIPS = 90;
const { lerp, smoothstep, clamp } = THREE.MathUtils, any = (a: number, b: number) => a + Math.random() * (b - a);

interface Bit { o: THREE.Object3D; p: THREE.Vector3; q: THREE.Quaternion; v: THREE.Vector3; w: THREE.Vector3; rest: THREE.Vector3; turn: THREE.Quaternion; sign: boolean; wait: number }
/** One ball of fire or smoke: born at `b`, lives for `life`, and slows down on its way from `from` to `to`. */
interface Puff { b: number; life: number; from: THREE.Vector3; to: THREE.Vector3; size: number; drag: number; dust?: boolean }

const fireColors = ['#fffbe0', '#ffd84d', '#ff9a2e', '#f2503f', '#7a2f35'].map((c) => new THREE.Color(c)), hot = new THREE.Color('#ff8f45'), grey = new THREE.Color('#5d5870'), pale = new THREE.Color('#d9d2da'), sand = new THREE.Color('#ead9b4');
const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

function makePuffs() {
  const fire: Puff[] = Array.from({ length: FIRE }, () => { const a = any(0, 6.283), up = any(-0.25, 1), r = any(2.2, 5.6), flat = Math.sqrt(1 - Math.min(1, up * up)); return { b: any(0, 0.14), life: any(0.75, 1.35), from: V(any(-1.4, 1.4), any(2.5, 5.5), any(-0.8, 0.8)), to: V(Math.cos(a) * flat * r, 4.4 + up * r, Math.sin(a) * flat * r), size: any(1, 2.3), drag: 5 }; });
  const smoke: Puff[] = Array.from({ length: SMOKE }, (_, i) => {
    const a = any(0, 6.283);
    if (i < 34) { const r = any(1.6, 4.4); return { b: any(0.12, 0.45), life: any(4, 5.6), from: V(Math.cos(a) * 0.8, any(4, 6), Math.sin(a) * 0.8), to: V(Math.cos(a) * r, any(10.2, 12.4) - r * 0.35, Math.sin(a) * r), size: any(1.3, 2.3), drag: 1.5 }; } // the cap
    if (i < 52) { const y = any(2.5, 9.4); return { b: 0.15 + y * 0.05, life: any(3, 4.4), from: V(any(-0.6, 0.6), 2.5, any(-0.6, 0.6)), to: V(any(-0.8, 0.8), y, any(-0.8, 0.8)), size: any(0.8, 1.4), drag: 2.2 }; } // the stem
    if (i < 108) { const k = a, r = any(4.2, 9.5); return { b: any(0.02, 0.22), life: any(0.8, 2.1), from: V(Math.cos(k) * 2.5, 0.5, Math.sin(k) * 2.2), to: V(Math.cos(k) * r, any(0.1, 1.5), Math.sin(k) * r), size: any(0.35, 1.45), drag: 3, dust: true }; } // dust along the ground
    return { b: 1.6 + (i - 108) * 0.2, life: any(1.8, 2.6), from: V(any(-1.8, 1.8), 1.9, any(-0.9, 0.9)), to: V(any(-0.6, 2.4), any(6, 9), any(-0.8, 0.8)), size: any(0.4, 0.85), drag: 0.8 }; // what still smokes afterwards
  });
  return { fire, smoke };
}

export function Boom({ m }: { m: Models }) {
  const s = useRef({ t: -1, kicks: 0, last: -9, rattle: 0, blown: false, left: false, puffs: makePuffs(), slips: [] as number[][] }).current, [line, setLine] = useState('');
  const fire = useRef<THREE.InstancedMesh>(null!), smoke = useRef<THREE.InstancedMesh>(null!), slips = useRef<THREE.InstancedMesh>(null!), flash = useRef<THREE.Mesh>(null!), wave = useRef<THREE.Mesh>(null!), scene = useRef<THREE.Group>(null!);
  const o = useMemo(() => new THREE.Object3D(), []), c = useMemo(() => new THREE.Color(), []), { yuanta, ruin } = m.parts;
  const bits = useMemo<Bit[]>(() => Object.keys(m.parts).filter((k) => /^bit\d+$|^bitsign$/.test(k)).map((k) => { const b = m.parts[k]; return { o: b, p: b.position.clone(), q: b.quaternion.clone(), v: V(0, 0, 0), w: V(0, 0, 0), rest: V(0, 0, 0), turn: new THREE.Quaternion(), sign: k === 'bitsign', wait: 0 }; }), [m]);
  useEffect(() => {
    ruin.visible = false; let hush = 0;
    const say = (text: string, ms: number) => { clearTimeout(hush); setLine(text); if (ms) hush = window.setTimeout(() => setLine(''), ms); };
    const off = [
      on('kick', () => {
        const p = live.player; if (s.t >= 0 || Math.abs(p.x - HOME.x) > 4.4 || p.z < HOME.z - 1 || p.z > HOME.z + 5) return;
        const now = performance.now() / 1000; s.kicks = now - s.last < 3 ? s.kicks + 1 : 1; s.last = now; s.rattle = 1; emit('rattle', s.kicks);
        if (LINES[s.kicks - 1]) say(LINES[s.kicks - 1], 1900);
        if (s.kicks >= KICKS) { s.kicks = 0; s.t = 0; s.left = false; live.boom = true; }
      }),
      on('boom', () => { clearTimeout(hush); setLine(''); hush = window.setTimeout(() => say('Limit down.', 2600), 1500); }),
      on('rebuilt', () => say('Bought the dip.', 2400)),
    ];
    return () => { clearTimeout(hush); live.boom = false; off.forEach((f) => f()); };
  }, [ruin, s]);

  function blow() {
    s.blown = true; s.puffs = makePuffs(); yuanta.visible = false; ruin.visible = true; if (!calm) live.shake = 1.1; emit('boom');
    for (const b of bits) {
      b.o.position.copy(b.p); b.o.quaternion.copy(b.q); const a = Math.atan2(b.p.z + any(-1.6, 2.2), b.p.x + any(-1, 1)), out = any(2.6, 6.2);
      b.v.set(Math.cos(a) * out, any(5, 9) + b.p.y * 0.9, Math.sin(a) * out); b.w.set(any(-6, 6), any(-4, 4), any(-6, 6)); b.wait = (b.p.y / 9) * 1.1 + any(0, 0.15);
    }
    s.slips = Array.from({ length: SLIPS }, () => { const a = any(0, 6.283), r = any(1.5, 7); return [any(-1.5, 1.5), any(4, 7), any(-1, 1), Math.cos(a) * r, any(7, 15), Math.sin(a) * r, any(0, 6.283), any(2, 5)]; });
    const p = live.player, dx = p.x - HOME.x, dz = p.z - HOME.z, d = Math.hypot(dx, dz) || 1; if (d < 9) emit('blast', [(dx / d) * 24, (dz / d) * 24]);
  }

  useFrame((st, raw) => {
    const dt = Math.min(raw, 0.05), now = st.clock.elapsedTime; s.rattle = Math.max(0, s.rattle - dt * 2.4);
    const lit = s.t >= 0; scene.current.visible = lit && s.t >= FUSE;
    const fuse = lit ? clamp(s.t / FUSE, 0, 1) : 0, wobble = calm ? 0 : s.rattle * 0.035 + fuse * fuse * 0.05;
    if (!s.blown) { yuanta.rotation.z = Math.sin(now * 52) * wobble * 0.5; yuanta.position.x = Math.sin(now * 61) * wobble; yuanta.scale.set(1 + fuse ** 3 * 0.14, 1 - Math.sin(fuse * Math.PI) * 0.07 + fuse ** 4 * 0.12, 1 + fuse ** 3 * 0.14); }
    if (!lit) return;
    s.t += dt; if (s.t >= FUSE && !s.blown) blow(); if (s.t > FUSE + 1.6 && live.player.speed > 3) s.left = true; live.boom = !s.left; if (!s.blown) return; // walking away takes the camera back
    const a = s.t - FUSE;

    // The pieces: thrown, bouncing, resting, and then flying home from the bottom up.
    const back = s.t - REBUILD;
    for (const b of bits) {
      if (back < 0) {
        if (b.sign) { // it flies towards the camera and gets stuck in the lawn
          const k = Math.min(1, a / 1.9); b.o.position.set(lerp(b.p.x, -0.6, k), lerp(b.p.y, 0.15, k) + Math.sin(k * Math.PI) * 9, lerp(b.p.z, 5.8, k)); b.o.rotation.set((1 - k) * 12.566 - 0.18 * k, 0.12 * k, (1 - k) * 3 - 0.24 * k + (k === 1 && !calm ? Math.sin(a * 30) * Math.max(0, 2.6 - a) * 0.12 : 0));
        } else if (b.v.lengthSq() > 0) {
          b.v.y -= 20 * dt; b.o.position.addScaledVector(b.v, dt); b.o.rotateX(b.w.x * dt); b.o.rotateY(b.w.y * dt); b.o.rotateZ(b.w.z * dt);
          const land = groundAt(HOME.x + b.o.position.x, HOME.z + b.o.position.z), floor = (land ?? 0) - GRASS_Y + 0.42;
          if (b.o.position.y < floor && b.v.y < 0) { b.o.position.y = floor; if (b.v.y > -4 || land === null) b.v.set(0, 0, 0); else { b.v.set(b.v.x * 0.5, -b.v.y * 0.32, b.v.z * 0.5); b.w.multiplyScalar(0.5); if (!calm) live.shake = Math.max(live.shake, 0.12); } }
        }
        b.rest.copy(b.o.position); b.turn.copy(b.o.quaternion);
      } else {
        const k = smoothstep((back - b.wait) / 0.85, 0, 1); b.o.position.lerpVectors(b.rest, b.p, k); b.o.position.y += Math.sin(k * Math.PI) * 3.2; b.o.quaternion.slerpQuaternions(b.turn, b.q, k);
      }
    }
    if (s.t >= DONE) { s.t = -1; s.blown = false; s.rattle = 0.7; yuanta.visible = true; ruin.visible = false; scene.current.visible = false; emit('rebuilt'); setTimeout(() => { if (s.t < 0) live.boom = false; }, 1500); return; }

    // Flash and shock wave.
    const f = clamp(a / 0.28, 0, 1); flash.current.visible = f < 1 && !calm; flash.current.scale.setScalar(2.5 + f * 6.5); (flash.current.material as THREE.MeshBasicMaterial).opacity = 1 - f * f;
    const w = clamp(a / 0.75, 0, 1); wave.current.visible = w < 1; wave.current.scale.setScalar(2 + (1 - (1 - w) ** 2.4) * 15); (wave.current.material as THREE.MeshBasicMaterial).opacity = (1 - w) * 0.85;

    const put = (mesh: THREE.InstancedMesh, list: Puff[], paint: (k: number, p: Puff, age: number) => void) => {
      list.forEach((p, i) => {
        const age = a - p.b, k = age / p.life; if (age < 0 || k >= 1) o.scale.setScalar(0);
        else { o.position.lerpVectors(p.from, p.to, 1 - Math.exp(-p.drag * age)); o.rotation.set(i, i * 2 + age * 0.4, i); o.scale.setScalar(p.size * Math.min(1, age * 7) * (k < 0.45 ? 0.75 + k * 0.6 : 1.02 * Math.sqrt((1 - k) / 0.55))); paint(k, p, age); mesh.setColorAt(i, c); }
        o.updateMatrix(); mesh.setMatrixAt(i, o.matrix);
      });
      mesh.instanceMatrix.needsUpdate = true; if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    };
    put(fire.current, s.puffs.fire, (k) => { const q = Math.min(3.999, k * 4.4), i = Math.floor(q); c.copy(fireColors[i]).lerp(fireColors[i + 1], q - i); });
    put(smoke.current, s.puffs.smoke, (k, p, age) => { if (p.dust) c.copy(sand); else { c.copy(grey).lerp(pale, k); if (p.b < 1) c.lerp(hot, Math.max(0, 1 - age * 1.1)); } });

    // Order slips, fluttering down.
    s.slips.forEach((v, i) => {
      v[3] *= 1 - dt * 1.3; v[5] *= 1 - dt * 1.3; v[4] = Math.max(-1.9, v[4] - 15 * dt); const y = Math.max(0.06, v[1] + v[4] * dt), flying = y > 0.06; v[1] = y;
      if (flying) { v[0] += (v[3] + Math.sin(a * 2.4 + v[6]) * 0.9) * dt; v[2] += v[5] * dt; o.rotation.set(Math.sin(a * v[7] + v[6]) * 0.9, a * v[7] * 0.5 + v[6], Math.cos(a * v[7] * 0.8 + v[6]) * 0.9); } else o.rotation.set(0, v[6], 0);
      o.position.set(v[0], y, v[2]); o.scale.setScalar(clamp((REBUILD + 0.6 - s.t) * 2, 0, 1)); o.updateMatrix(); slips.current.setMatrixAt(i, o.matrix);
    });
    slips.current.instanceMatrix.needsUpdate = true;
  });

  useEffect(() => { ['#fffdf6', '#ffd9d2', '#c9f0d6'].map((q) => new THREE.Color(q)).forEach((q, k, all) => { for (let i = k; i < SLIPS; i += all.length) slips.current.setColorAt(i, q); }); slips.current.instanceColor!.needsUpdate = true; }, []);
  return (
    <group position={[HOME.x, GRASS_Y, HOME.z]} rotation-y={HOME.ry}>
      {line && <Html position={[0, line === 'Limit down.' ? 4.6 : 6.4, 3]} center zIndexRange={[4, 0]}><div key={line} className={line === 'Limit down.' ? 'loss' : 'bubble'}>{line === 'Limit down.' ? '▼ Limit down' : line}</div></Html>}
      <group ref={scene} visible={false}>
        <mesh ref={flash} position-y={4.5}><sphereGeometry args={[1, 24, 16]} /><meshBasicMaterial color="#fffbe6" transparent depthWrite={false} /></mesh>
        <mesh ref={wave} position-y={0.12} rotation-x={-Math.PI / 2}><ringGeometry args={[0.86, 1, 56]} /><meshBasicMaterial color="#ffffff" transparent depthWrite={false} side={THREE.DoubleSide} /></mesh>
        <instancedMesh ref={fire} args={[undefined, undefined, FIRE]} frustumCulled={false}><icosahedronGeometry args={[1, 2]} /><meshBasicMaterial /></instancedMesh>
        <instancedMesh ref={smoke} args={[undefined, undefined, SMOKE]} frustumCulled={false} castShadow><icosahedronGeometry args={[1, 2]} /><meshLambertMaterial /></instancedMesh>
        <instancedMesh ref={slips} args={[undefined, undefined, SLIPS]} frustumCulled={false}><planeGeometry args={[0.34, 0.48]} /><meshLambertMaterial side={THREE.DoubleSide} /></instancedMesh>
      </group>
    </group>
  );
}
