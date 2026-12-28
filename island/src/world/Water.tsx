import { useFrame } from '@react-three/fiber';
import { useMemo } from 'react';
import * as THREE from 'three';
import { ISLET_SAND, LOST_ISLET, SAND, type Blob } from './layout';
import { live, useGame } from '../store';

const f = (n: number) => n.toFixed(3);
const island = (b: Blob) => `isl(vP - vec2(${f(b.x)}, ${f(b.z)}), ${f(b.a)}, ${f(b.b)}, ${f(b.n)}, ${f(b.am)}, ${f(b.ph)})`;

/** Painted sea: depth colours, foam that follows every shoreline, and drifting light lines. */
export function Water() {
  const low = useGame((s) => s.low);
  const { material, uniforms } = useMemo(() => {
    const uniforms = { uTime: { value: 0 }, uDay: { value: 0 } };
    const material = new THREE.MeshStandardMaterial({ roughness: 0.5 });
    material.defines = { ...material.defines, ...(low ? { LOW: 1 } : {}) };
    material.onBeforeCompile = (s) => {
      Object.assign(s.uniforms, uniforms);
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vP;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvP = (modelMatrix * vec4(position, 1.)).xz;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
        varying vec2 vP; uniform float uTime; uniform float uDay;
        vec2 h2(vec2 p) { p = mod(p, 289.); p = vec2(dot(p, vec2(127.1, 311.7)), dot(p, vec2(269.5, 183.3))); return fract(sin(p) * 43758.5453); }
        float vn(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h2(i).x, h2(i + vec2(1, 0)).x, f.x), mix(h2(i + vec2(0, 1)).x, h2(i + vec2(1, 1)).x, f.x), f.y); }
        float vor(vec2 p) { vec2 n = floor(p), f = fract(p); float a = 8., b = 8.; for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) { vec2 g = vec2(i, j); vec2 o = .45 + .4 * sin(uTime * .5 + 6.28 * h2(n + g)); float d = length(g + o - f); if (d < a) { b = a; a = d; } else if (d < b) b = d; } return b - a; }
        float isl(vec2 p, float a, float b, float n, float am, float ph) { float t = atan(p.y, p.x); float r = pow(pow(abs(cos(t)) / a, n) + pow(abs(sin(t)) / b, n), -1. / n) * (1. + am * (sin(3. * t + ph) * .5 + sin(5. * t + ph * 2.1) * .35 + sin(9. * t + ph * .7) * .18)); return (length(p) - r) * .93; }
        vec3 lin(vec3 c) { return pow(c, vec3(2.2)); }`)
        .replace('#include <color_fragment>', `
        float d = min(${island(SAND)}, min(${island(ISLET_SAND)}, ${island(LOST_ISLET)}));
        float w = vn(vP * .7 + uTime * .12) * .9 + vn(vP * 1.9 - uTime * .1) * .35, dd = d + w * .75 - .45 + sin(uTime * .7) * .14;
        vec3 c = mix(lin(vec3(.50, .93, .86)), lin(vec3(.20, .76, .79)), smoothstep(.3, 3.4, dd));
        c = mix(c, lin(vec3(.10, .60, .70)), smoothstep(3., 8.5, dd)); c = mix(c, lin(vec3(.07, .47, .62)), smoothstep(8., 19., dd));
        c = mix(c, c * vec3(1.05, .78, 1.02) + vec3(.07, .015, .06), uDay * .85);
        #ifndef LOW
          float v = vor(vP * vec2(.42, .62) + vec2(vn(vP * .35), vn(vP * .35 + 9.)) * 1.3);
          c = mix(c, c * 1.35 + .05, (1. - smoothstep(.02, .06, v)) * smoothstep(.42, .75, vn(vP * .17 + 3.)) * .75);
        #endif
        float foam = 1. - smoothstep(.62, .7, dd);
        foam = max(foam, (1. - smoothstep(.09, .15, abs(dd - 1.35))) * .75 * smoothstep(.3, .42, vn(vP * .6 + 5.)));
        foam = max(foam, (1. - smoothstep(.05, .1, abs(dd - 2.4))) * .45 * smoothstep(.45, .55, vn(vP * .5 + 15.)));
        diffuseColor.rgb = mix(c, vec3(.93, .98, .95), foam);`);
    };
    return { material, uniforms };
  }, [low]);
  useFrame((_, dt) => { uniforms.uTime.value += dt; uniforms.uDay.value = live.day; });
  return <mesh rotation-x={-Math.PI / 2} position={[10, 0, 0]} receiveShadow material={material}><planeGeometry args={[420, 340]} /></mesh>;
}
