import { useFrame, useThree } from '@react-three/fiber';
import { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { calm, live, useGame } from '../store';
import { GRASS_Y, groundAt, PLACES } from './layout';

const PITCH = 0.7;
/** What the camera frames while a card is open: x, y, z and distance. */
const FOCUS: Record<string, [number, number, number, number]> = {
  boom: [PLACES.yuanta.x + 0.6, 5.6, PLACES.yuanta.z + 2, 37], bottle: [9.4, 3.1, -32.6, 17], contact: [PLACES.mailbox.x, 2.6, PLACES.mailbox.z, 17], campus: [PLACES.campus.x, 5.4, PLACES.campus.z, 31], cmlab: [PLACES.cmlab.x, 3.6, PLACES.cmlab.z, 24],
  sinica: [PLACES.sinica.x, 5.4, PLACES.sinica.z, 25], ailabs: [PLACES.ailabs.x, 5.4, PLACES.ailabs.z, 25], toxictone: [PLACES.toxictone.x, 5.2, PLACES.toxictone.z, 19], scc: [PLACES.scc.x, 4.6, PLACES.scc.z, 15],
  yuanta: [PLACES.yuanta.x, 5.4, PLACES.yuanta.z, 30], uccapital: [PLACES.uccapital.x, 7.6, PLACES.uccapital.z, 40], synology: [PLACES.synology.x, 5, PLACES.synology.z, 31],
  nvidia: [PLACES.rocket.x, 5, PLACES.rocket.z, 33], arcade: [PLACES.arcade.x, 5, PLACES.arcade.z, 27],
};

export function CameraRig() {
  const camera = useThree((s) => s.camera) as THREE.PerspectiveCamera, size = useThree((s) => s.size), gl = useThree((s) => s.gl);
  const s = useRef({ look: new THREE.Vector3(0, 6, 4), dist: 118, t: 0, zoom: 1, want: new THREE.Vector3() }).current;
  useEffect(() => {
    const wheel = (e: WheelEvent) => { e.preventDefault(); s.zoom = Math.min(1.7, Math.max(0.65, s.zoom * Math.exp(e.deltaY * 0.0008))); };
    gl.domElement.addEventListener('wheel', wheel, { passive: false });
    return () => gl.domElement.removeEventListener('wheel', wheel);
  }, [gl, s]);
  useFrame((_, raw) => {
    const dt = Math.min(raw, 0.05), { phase, card, set } = useGame.getState(), p = live.player, aspect = size.width / size.height, tall = Math.max(1, 1.25 / aspect);
    const focus = card ? FOCUS[card] : live.boom ? FOCUS.boom : undefined;
    let dist = 33 * s.zoom * Math.min(1.75, tall);
    if (focus) {
      dist = focus[3] * Math.min(1.7, tall);
      const wide = size.width > 760, reach = dist * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
      // Leave room for the card: on the right on wide screens, at the bottom on phones.
      s.want.set(focus[0] + (card && wide ? reach * aspect * 0.36 : 0), focus[1], focus[2] + (wide || !card ? 0 : reach * 0.62));
      if (card === 'nvidia') s.want.y += Math.min(live.rocketY, 16) * 0.7;
    } else s.want.set(p.x, (groundAt(p.x, p.z) ?? GRASS_Y) + 1.6, p.z - 2.2);
    if (phase === 'loading') { s.dist = 118; s.look.set(4, 2, 0); }
    else if (phase === 'intro') {
      s.t += dt / (calm ? 0.01 : 3.4);
      const k = THREE.MathUtils.smootherstep(Math.min(1, s.t), 0, 1);
      s.look.set(4, 2, 0).lerp(s.want, k); s.dist = THREE.MathUtils.lerp(118, dist, k);
      if (s.t >= 1) set({ phase: 'play' });
    } else {
      if (s.look.distanceTo(s.want) > 45 && !focus) s.look.copy(s.want); // jumped on the map
      const k = 1 - Math.exp(-dt * (focus ? 3.2 : 5)); s.look.lerp(s.want, k); s.dist += (dist - s.dist) * (1 - Math.exp(-dt * 3));
    }
    const shake = calm ? 0 : live.shake, j = () => (Math.random() - 0.5) * shake;
    camera.position.set(s.look.x + j(), s.look.y + Math.sin(PITCH) * s.dist + j(), s.look.z + Math.cos(PITCH) * s.dist);
    camera.lookAt(s.look);
    live.shake = Math.max(0, live.shake - dt * 0.8);
  });
  return null;
}

const DAY = { sun: ['#ffedcf', '#ffc793'], sky: ['#dfeaff', '#ffdce6'], ground: ['#ffd9ae', '#e0a9b4'], fill: ['#c9dcff', '#b79be8'] } as Record<'sun' | 'sky' | 'ground' | 'fill', [string, string]>;

/** The sun follows the player, and the light drifts from morning in the west to sunset at the launch site. */
export function Sun() {
  const low = useGame((s) => s.low), sun = useRef<THREE.DirectionalLight>(null!), fill = useRef<THREE.DirectionalLight>(null!), hemi = useRef<THREE.HemisphereLight>(null!);
  const c = useMemo(() => Object.fromEntries(Object.entries(DAY).map(([k, v]) => [k, v.map((x) => new THREE.Color(x))])) as Record<keyof typeof DAY, THREE.Color[]>, []);
  const dir = useMemo(() => new THREE.Vector3(), []), camera = useThree((s) => s.camera);
  useFrame((_, dt) => {
    const goal = THREE.MathUtils.smoothstep(live.player.x, 14, 52);
    live.day += (goal - live.day) * (1 - Math.exp(-dt * 1.2));
    const d = live.day, wide = useGame.getState().phase !== 'play', ext = wide ? 62 : 34;
    dir.set(-0.62, 0.95 - d * 0.32, 0.72 - d * 0.12).normalize();
    const texel = (ext * 2) / sun.current.shadow.mapSize.x, tx = wide ? 6 : camera.position.x, tz = wide ? 0 : camera.position.z - 22;
    sun.current.target.position.set(Math.round(tx / texel) * texel, 0, Math.round(tz / texel) * texel); sun.current.target.updateMatrixWorld();
    sun.current.position.copy(sun.current.target.position).addScaledVector(dir, 80);
    const cam = sun.current.shadow.camera; if (cam.right !== ext) { cam.left = cam.bottom = -ext; cam.right = cam.top = ext; cam.updateProjectionMatrix(); }
    sun.current.color.lerpColors(c.sun[0], c.sun[1], d); hemi.current.color.lerpColors(c.sky[0], c.sky[1], d); hemi.current.groundColor.lerpColors(c.ground[0], c.ground[1], d); fill.current.color.lerpColors(c.fill[0], c.fill[1], d);
  });
  const map = low ? 1024 : 2048;
  return (
    <>
      <directionalLight key={map} ref={sun} castShadow intensity={3.1} shadow-mapSize={[map, map]} shadow-bias={-0.0006} shadow-normalBias={0.05} shadow-camera-near={1} shadow-camera-far={170} />
      <directionalLight ref={fill} position={[30, 40, 10]} intensity={0.55} />
      <hemisphereLight ref={hemi} intensity={1.65} />
    </>
  );
}
