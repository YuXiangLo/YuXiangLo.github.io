import { create } from 'zustand';
import { STOPS } from './world/layout';

export type Phase = 'loading' | 'intro' | 'play';
interface State {
  phase: Phase; near: { id: string; prompt: string } | null; card: string | null; game: boolean; map: boolean;
  sound: boolean; letters: number; /** Something is not where it started. */ messy: boolean; /** The robot has finished its lessons. */ trained: boolean; seen: string[]; toast: string | null; low: boolean; touch: boolean; moved: boolean;
  set: (s: Partial<State>) => void; see: (stop: string) => void; say: (text: string) => void;
}
/** Sound is on unless the visitor switched it off before. */
const remembered = () => { try { return localStorage.getItem('sound') !== 'off'; } catch { return true; } };
let toastTimer = 0;
export const useGame = create<State>((set, get) => ({
  phase: 'loading', near: null, card: null, game: false, map: false, sound: remembered(), letters: 0, messy: false, trained: false, seen: [], toast: null, low: false, moved: false,
  touch: typeof matchMedia !== 'undefined' && matchMedia('(pointer: coarse)').matches,
  set,
  see: (stop) => {
    const { seen, say } = get();
    if (seen.includes(stop)) return;
    const next = [...seen, stop];
    set({ seen: next });
    if (next.length === STOPS.length) say('You found every stop. The capybara is impressed.');
  },
  say: (toast) => { clearTimeout(toastTimer); set({ toast }); toastTimer = window.setTimeout(() => set({ toast: null }), 3600); },
}));

export const calm = typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches;

/** Values that change every frame. Kept out of React on purpose. */
export const live = {
  player: { x: 0, y: 0, z: 30, ry: Math.PI, speed: 0 },
  goose: { x: 9, z: 12.6 }, robot: { x: 5.4, z: -3.2 },
  /** 0 is morning, 1 is sunset. */
  day: 0, shake: 0, rocketY: 0, /** The camera watches Yuanta. */ boom: false,
};

/** Moments that several parts of the world react to. */
type Name = 'bell' | 'mail' | 'fish' | 'drives' | 'launch' | 'retrain' | 'bull' | 'hit' | 'dress' | 'kick' | 'honk' | 'jump' | 'tidy' | 'confetti' | 'coin' | 'near' | 'rattle' | 'boom' | 'blast' | 'rebuilt';
const handlers = new Map<Name, Set<(data?: unknown) => void>>();
export const on = (name: Name, fn: (data?: any) => void) => {
  if (!handlers.has(name)) handlers.set(name, new Set());
  handlers.get(name)!.add(fn);
  return () => { handlers.get(name)!.delete(fn); };
};
export const emit = (name: Name, data?: unknown) => handlers.get(name)?.forEach((fn) => fn(data));
