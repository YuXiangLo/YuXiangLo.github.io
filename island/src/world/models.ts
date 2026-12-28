import * as THREE from 'three';
import { bake, loadFont } from './kit';
import { buildLandmarks } from './landmarks';
import { buildScenery } from './scenery';
import { loadAvatar } from './avatar';
import { buildGoose, buildLetters, buildRobot, buildToy, type Letter } from './characters';
import { dyer, HOODIES, type Hoodie } from './hoodies';
import { GRASS_Y, groundAt, TOYS } from './layout';
import { createPhysics, type Physics } from './physics';

type Parts = Record<string, THREE.Object3D>;
export interface Models {
  scenery: THREE.Group; landmarks: THREE.Group; parts: Parts; player: THREE.Group; playerParts: Parts; goose: THREE.Group; gooseParts: Parts; robot: THREE.Group; robotParts: Parts;
  /** Repaint the avatar, and the three hoodies in the parcel. */ dye: { player: (h: Hoodie) => void; box: ((h: Hoodie) => void)[] };
  letters: Letter[]; toys: THREE.Group[]; physics: Physics | null;
}

const rest = () => new Promise((r) => setTimeout(r, 0));

/** The player is drawn a second time in a flat colour wherever something hides them. */
const ghost = new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.45, depthFunc: THREE.GreaterDepth, depthWrite: false,
  // Draw once per pixel, and never over parts of the player that are already visible.
  stencilWrite: true, stencilRef: 1, stencilFunc: THREE.NotEqualStencilFunc, stencilZPass: THREE.ReplaceStencilOp });
function addGhost(root: THREE.Object3D) {
  const list: THREE.Mesh[] = [];
  root.traverse((o) => { if (o instanceof THREE.Mesh) list.push(o); });
  const marked = new Map<THREE.Material, THREE.Material>();
  const mark = (m: THREE.Material) => {
    if (!marked.has(m)) { const c = m.clone(); c.onBeforeCompile = m.onBeforeCompile; Object.assign(c, { stencilWrite: true, stencilRef: 1, stencilZPass: THREE.ReplaceStencilOp }); marked.set(m, c); }
    return marked.get(m)!;
  };
  for (const m of list) { m.material = mark(m.material as THREE.Material); const g = new THREE.Mesh(m.geometry, ghost); g.renderOrder = 1; m.renderOrder = 2; m.add(g); }
}

export async function loadModels(progress: (n: number) => void): Promise<Models> {
  const [avatar] = await Promise.all([loadAvatar(), loadFont()]); progress(0.2); await rest();
  const scenery = buildScenery(); progress(0.4); await rest();
  const sea = bake(scenery); progress(0.5); await rest();
  const landmarks = buildLandmarks(); progress(0.65); await rest();
  const parts = { ...sea, ...bake(landmarks) }; progress(0.75); await rest();
  const { root: player, parts: playerParts } = avatar, goose = buildGoose(), gooseParts = bake(goose), robot = buildRobot(), robotParts = bake(robot);
  addGhost(player);
  const dye = { player: avatar.dye, box: [0, 1, 2].map((i) => dyer(parts[`hoodie${i}`], HOODIES[i + 1])) };
  const letters = buildLetters(); letters.forEach((l) => { bake(l.root); l.root.position.set(l.x, GRASS_Y + l.h, l.z); l.root.rotation.y = l.ry; });
  const toys = TOYS.map((t) => { const g = buildToy(t); bake(g); g.position.set(t.x, groundAt(t.x, t.z)! + t.y, t.z); g.rotation.y = t.ry ?? 0; return g; });
  progress(0.85); await rest();
  const physics = await createPhysics(letters, toys).catch((e) => { console.warn('Physics is off:', e); return null; });
  progress(1);
  return { scenery, landmarks, parts, player, playerParts, goose, gooseParts, robot, robotParts, dye, letters, toys, physics };
}
