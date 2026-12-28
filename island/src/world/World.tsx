import { Canvas, useFrame } from '@react-three/fiber';
import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { emit, live, on, useGame } from '../store';
import { STOPS } from './layout';
import { Life } from './Life';
import { loadModels, type Models } from './models';
import { Player } from './Player';
import { CameraRig, Sun } from './Rig';
import { Water } from './Water';

/** Drops resolution and shadow detail once if the frame rate stays low. */
function Quality() {
  const s = useRef({ t: 0, n: 0, warm: 0 }).current;
  useFrame((_, dt) => {
    const { low, phase, set } = useGame.getState(); if (low || phase !== 'play' || dt > 0.5) return;
    s.warm += dt; if (s.warm < 1.5) return;
    s.t += dt; s.n++; if (s.t > 3) { if (s.n / s.t < 42) set({ low: true }); s.t = s.n = 0; }
  });
  return null;
}

export default function World({ onProgress, onFail }: { onProgress: (n: number) => void; onFail: () => void }) {
  const [m, setM] = useState<Models | null>(null), game = useGame((s) => s.game), low = useGame((s) => s.low), [hidden, setHidden] = useState(document.hidden);
  useEffect(() => {
    let gone = false;
    loadModels((n) => { if (!gone) onProgress(n); }).then((models) => {
      if (gone) return;
      setM(models);
      // Give the graphics card a moment to prepare before the camera moves.
      setTimeout(() => {
        const go = new URLSearchParams(location.search).get('go');
        if (go && STOPS.some((s) => s.id === go)) { useGame.getState().set({ phase: 'play' }); emit('jump', go); } else useGame.getState().set({ phase: 'intro' });
      }, 700);
    }).catch((e) => { console.error(e); onFail(); });
    if (new URLSearchParams(location.search).has('test')) Object.assign(window, { island: { live, emit, on, game: useGame } });
    const v = () => setHidden(document.hidden); document.addEventListener('visibilitychange', v);
    return () => { gone = true; document.removeEventListener('visibilitychange', v); };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  // outputBufferType makes three.js smooth edges off screen. With the browser's own smoothing, Chrome on OpenGL sometimes showed a frame without the island.
  return (
    <Canvas shadows={{ type: THREE.PCFShadowMap }} dpr={low ? 1 : [1, 1.75]} frameloop={game || hidden ? 'never' : 'always'} camera={{ fov: 32, near: 2, far: 420, position: [4, 78, 92] }}
      gl={{ antialias: true, stencil: true, outputBufferType: THREE.HalfFloatType, powerPreference: 'high-performance', toneMapping: THREE.NeutralToneMapping, toneMappingExposure: 1.02 }}
      onCreated={({ gl }) => gl.domElement.addEventListener('webglcontextlost', () => onFail())} aria-hidden>
      <color attach="background" args={['#17808f']} />
      <Sun /><CameraRig /><Water /><Quality />
      {m && <><primitive object={m.scenery} /><primitive object={m.landmarks} /><Player m={m} /><Life m={m} /></>}
    </Canvas>
  );
}
