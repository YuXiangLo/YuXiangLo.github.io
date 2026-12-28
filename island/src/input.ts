import { emit, useGame } from './store';

const held = new Set<string>();
/** Set by the touch joystick, each axis from -1 to 1. */
export const stick = { x: 0, y: 0 };
const typing = () => { const s = useGame.getState(); return s.phase !== 'play' || !!s.card || s.game || s.map; };

export function direction(): [number, number] {
  if (typing()) return [0, 0];
  const k = (a: string, b: string) => (held.has(a) || held.has(b) ? 1 : 0);
  const x = k('KeyD', 'ArrowRight') - k('KeyA', 'ArrowLeft') + stick.x, y = k('KeyS', 'ArrowDown') - k('KeyW', 'ArrowUp') + stick.y, n = Math.hypot(x, y);
  return n > 1 ? [x / n, y / n] : [x, y];
}
export const act = () => { if (!typing()) emit('near'); };
export const kick = () => { if (!typing()) emit('kick'); };

export function listenToKeys() {
  /** True while the visitor moves between buttons with Tab. Only then do Space and Enter press the focused button. */
  let tabbing = false;
  const down = (e: KeyboardEvent) => {
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    if (e.code === 'Escape') { useGame.getState().set({ card: null, game: false, map: false }); return; }
    if (e.code === 'Tab') tabbing = true;
    if (typing() || e.code === 'Tab') return;
    const focused = e.target instanceof HTMLElement ? e.target.closest<HTMLElement>('button, a') : null, press = e.code === 'Space' || e.code === 'Enter';
    if (focused && press && tabbing) return;
    // A button keeps focus after a click. Give the keys back to the game, or Space would press it again.
    focused?.blur(); tabbing = false;
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) e.preventDefault();
    held.add(e.code);
    if (e.repeat) return;
    if (e.code === 'KeyE' || e.code === 'Enter') act();
    if (e.code === 'Space') kick();
  };
  const up = (e: KeyboardEvent) => held.delete(e.code), clear = () => { held.clear(); stick.x = stick.y = 0; }, point = () => { tabbing = false; };
  // No browser menu over the game. Links and card text keep theirs, for copying.
  const menu = (e: Event) => { if (!(e.target instanceof Element && e.target.closest('a, .card'))) e.preventDefault(); };
  addEventListener('keydown', down); addEventListener('keyup', up); addEventListener('blur', clear); addEventListener('pointerdown', point, true); addEventListener('contextmenu', menu);
  return () => { removeEventListener('keydown', down); removeEventListener('keyup', up); removeEventListener('blur', clear); removeEventListener('pointerdown', point, true); removeEventListener('contextmenu', menu); };
}
