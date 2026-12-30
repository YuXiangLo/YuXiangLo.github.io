import { lazy, Suspense, useEffect, useRef, useState, type PointerEvent as Touch } from 'react';
import { connectSounds, setSound } from '../audio';
import { cards } from '../content';
import { act, kick, listenToKeys, stick } from '../input';
import { emit, live, useGame } from '../store';
import { BRIDGE, DOCK, GRASS, HILL, ISLET, ISLET_SAND, PATHS, PIER, radius, SAND, STOPS, type Blob } from '../world/layout';

const World = lazy(() => import('../world/World'));
const RESUME = 'resume/';
const hasWebGL = () => { try { return !!document.createElement('canvas').getContext('webgl2'); } catch { return false; } };

/** Moves focus into a panel, keeps Tab inside it, and gives focus back afterwards. */
function usePanel<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  useEffect(() => {
    const before = document.activeElement as HTMLElement | null, el = ref.current; el?.focus();
    const trap = (e: KeyboardEvent) => {
      if (e.key !== 'Tab' || !el) return; const f = [...el.querySelectorAll<HTMLElement>('a, button, iframe, [tabindex="0"]')]; if (!f.length) return;
      if (e.shiftKey && (document.activeElement === f[0] || document.activeElement === el)) { e.preventDefault(); f[f.length - 1].focus(); } else if (!e.shiftKey && document.activeElement === f[f.length - 1]) { e.preventDefault(); f[0].focus(); }
    };
    el?.addEventListener('keydown', trap); return () => { el?.removeEventListener('keydown', trap); if (before && before !== document.body) before.focus(); };
  }, []);
  return ref;
}
const Arrow = () => <svg viewBox="0 0 30 22" width="24" height="18" fill="none" stroke="currentColor" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M3 11h23M18 3l8 8-8 8" /></svg>;
const Close = ({ onClick, label = 'Close' }: { onClick: () => void; label?: string }) => <button className="close" onClick={onClick} aria-label={label}><svg viewBox="0 0 20 20" width="16" height="16" stroke="currentColor" strokeWidth="3.4" strokeLinecap="round" aria-hidden><path d="M4 4l12 12M16 4L4 16" /></svg></button>;

function Loading({ n }: { n: number }) {
  return (
    <div className="loading" role="status" aria-label="Loading the island">
      <h1>Yu Xiang's Island</h1>
      <div className="track"><div className="fill" style={{ transform: `scaleX(${n})` }} /><svg className="goose" style={{ left: `${n * 100}%` }} viewBox="0 0 64 56" width="64" height="56" aria-hidden><path d="M8 34c0-9 9-13 19-12 4 0 8 1 10 0l3-12c1-6 10-7 11 0l1 2 9 2-8 4c-1 6-4 11-5 17-2 9-10 12-20 12S8 43 8 34z" fill="#fffdf6" /><path d="M52 12l10 2-9 4z" fill="#ff9a3c" /><circle cx="47" cy="11" r="1.8" fill="#2b2538" /><path d="M24 46v7h6M36 45v8h6" stroke="#ff9a3c" strokeWidth="3" fill="none" strokeLinecap="round" /></svg></div>
      <p>The goose is bringing the island. Slowly.</p>
    </div>
  );
}

const outline = (b: Blob) => { let d = ''; for (let i = 0; i <= 72; i++) { const t = (i / 72) * 2 * Math.PI, r = radius(t, b); d += `${i ? 'L' : 'M'}${(b.x + r * Math.cos(t)).toFixed(1)} ${(b.z + r * Math.sin(t)).toFixed(1)}`; } return `${d}Z`; };
function Land() {
  const r = (q: typeof DOCK, k: string) => <rect key={k} x={q.x0} y={q.z0} width={q.x1 - q.x0} height={q.z1 - q.z0} fill="#c98b57" />;
  return <>{r(DOCK, 'd')}{r(PIER, 'p')}{r(BRIDGE, 'b')}<path d={outline(SAND)} fill="#ffe2a8" /><path d={outline(ISLET_SAND)} fill="#ffe2a8" /><path d={outline(GRASS)} fill="#93d76a" /><path d={outline(ISLET)} fill="#93d76a" /><path d={outline(HILL)} fill="#b2e880" stroke="#7cc95c" strokeWidth=".8" />{PATHS.map((p, i) => <polyline key={i} points={p.pts.map((q) => q.join()).join(' ')} fill="none" stroke="#fbdca2" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />)}</>;
}
function Me() {
  const ref = useRef<SVGGElement>(null);
  useEffect(() => { let id = 0; const tick = () => { const { x, z, ry } = live.player; ref.current?.setAttribute('transform', `translate(${x} ${z}) rotate(${180 - (ry * 180) / Math.PI})`); id = requestAnimationFrame(tick); }; tick(); return () => cancelAnimationFrame(id); }, []);
  return <g ref={ref}><circle r="3.4" fill="#fff" /><path d="M0-5.6L3 0H-3Z" fill="#fff" /><circle r="2.3" fill="#f2463c" /></g>;
}

function MapPanel() {
  const { set, seen, sound, messy } = useGame(), panel = usePanel<HTMLDivElement>();
  const go = (id: string) => { set({ map: false }); emit('jump', id); };
  return (
    <div className="veil" onClick={() => set({ map: false })}>
      <div className="panel map" role="dialog" aria-modal="true" aria-label="Map" tabIndex={-1} ref={panel} onClick={(e) => e.stopPropagation()}>
        <Close onClick={() => set({ map: false })} label="Close the map" /><h2>Where to?</h2>
        <div className="tools">
          <button className="sound" aria-pressed={sound} onClick={() => void setSound(!sound)}><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5z" fill="currentColor" />{sound ? <path d="M15.5 9a4 4 0 010 6M18 6.5a8 8 0 010 11" /> : <path d="M16 9.5l5 5M21 9.5l-5 5" />}</svg><span>{sound ? 'Sound on' : 'Sound off'}</span></button>
          <button className="reset" disabled={!messy} onClick={() => { emit('tidy'); set({ map: false }); }}><svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M5 12a7.5 7.5 0 107.5-7.5H6M9.5 1L6 4.5 9.5 8" /></svg>Reset toys</button>
        </div>
        <svg viewBox="-46 -42 116 82" aria-hidden><Land />{STOPS.map((s, i) => <g key={s.id} className="pin" onClick={() => go(s.id)}><circle cx={s.at[0]} cy={s.at[1]} r="4.4" fill={s.color} stroke="#fff" strokeWidth="1.2" /><text x={s.at[0]} y={s.at[1] + 1.8} textAnchor="middle" fontSize="5" fill="#fff" fontWeight="600">{i + 1}</text></g>)}<Me /></svg>
        <ol>{STOPS.map((s) => <li key={s.id}><button onClick={() => go(s.id)}><i style={{ background: s.color }}>{STOPS.indexOf(s) + 1}</i>{s.name}{seen.includes(s.id) && <em>visited</em>}</button></li>)}</ol>
      </div>
    </div>
  );
}

function Card({ id }: { id: string }) {
  const { set, touch } = useGame.getState(), e = cards[id], panel = usePanel<HTMLElement>(), title = e.org.length > 40;
  return (
    <aside className={`panel card${id === 'bottle' ? ' letter' : ''}`} role="dialog" aria-label={e.org} tabIndex={-1} ref={panel} key={id}>
      <Close onClick={() => set({ card: null })} />
      <p className={`when${e.now ? ' now' : ''}${e.next ? ' next' : ''}`}>{e.dates}</p>
      <h2 className={title ? 'long' : ''}>{e.org}</h2>{e.role && <p className="role">{e.role}</p>}
      {e.intro && <p className="intro">{e.intro}</p>}
      {e.highlights.length > 0 && <ul>{e.highlights.map((h) => <li key={h}>{h}</li>)}</ul>}
      {id === 'arcade' && (touch ? <p className="note">Bubblo needs a keyboard, so it can only be played on a computer. Come back with one!</p> : <button className="main" onClick={() => set({ game: true })}>Play Bubblo <small>about 36 MB</small></button>)}
      {e.links && <p className="links">{e.links.map((l) => <a key={l.href} href={l.href} {...(l.href.startsWith('https') ? { target: '_blank', rel: 'noreferrer' } : {})}>{l.label}</a>)}</p>}
    </aside>
  );
}

function Game() {
  const set = useGame((s) => s.set), panel = usePanel<HTMLDivElement>(), frame = useRef<HTMLIFrameElement>(null);
  return (
    <div className="arcade" role="dialog" aria-modal="true" aria-label="Bubblo" tabIndex={-1} ref={panel}>
      <div className="bar"><h2>Bubblo</h2><p>A/D move, Space jump (hold to float), W climb, F fire (hold to charge), E read signs</p><button onClick={() => set({ game: false })}>Back to the island</button></div>
      <iframe ref={frame} src="webgl/index.html" title="Bubblo, a 2D platformer" allow="fullscreen; autoplay" onLoad={() => frame.current?.focus()} />
    </div>
  );
}

function Joystick() {
  const knob = useRef<HTMLDivElement>(null), from = useRef<{ id: number; x: number; y: number } | null>(null);
  const move = (e: Touch) => { if (from.current?.id !== e.pointerId) return; let x = (e.clientX - from.current.x) / 46, y = (e.clientY - from.current.y) / 46; const n = Math.hypot(x, y); if (n > 1) { x /= n; y /= n; } stick.x = x; stick.y = y; knob.current!.style.transform = `translate(${x * 38}px, ${y * 38}px)`; };
  const end = (e: Touch) => { if (from.current?.id !== e.pointerId) return; from.current = null; stick.x = stick.y = 0; knob.current!.style.transform = ''; };
  useEffect(() => () => { stick.x = stick.y = 0; }, []);
  return <div className="stick" aria-hidden onPointerDown={(e) => { e.currentTarget.setPointerCapture(e.pointerId); const r = e.currentTarget.getBoundingClientRect(); from.current = { id: e.pointerId, x: r.left + r.width / 2, y: r.top + r.height / 2 }; move(e); }} onPointerMove={move} onPointerUp={end} onPointerCancel={end}><div ref={knob} /></div>;
}

function Hud() {
  const { near, card, map, letters, toast, touch, moved, set } = useGame(), free = !card && !map;
  return (
    <>
      <div className="corner">
        <button className="mini" onClick={() => set({ map: true })} aria-label="Open the map and settings"><svg viewBox="-46 -42 116 82" aria-hidden><Land />{STOPS.map((s) => <circle key={s.id} cx={s.at[0]} cy={s.at[1]} r="3" fill={s.color} stroke="#fff" />)}<Me /></svg><span>Map</span></button>
        {letters > 0 && <p className="count"><b>{letters} / 10</b> letters knocked over</p>}
      </div>
      {free && near && (touch ? <p className="prompt label">{near.prompt}</p> : <button className="prompt" onClick={act}><kbd>E</kbd>{near.prompt}</button>)}
      {free && !near && !moved && <p className="hint">{touch ? 'Use the joystick to walk' : <><kbd>W</kbd><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd> or arrows to walk, <kbd className="wide">Space</kbd> to kick stuff</>}</p>}
      {toast && <p className="toast" role="status">{toast}</p>}
      {touch && free && <><Joystick /><div className="buttons"><button onClick={kick}>Kick</button><button className="go" disabled={!near} onClick={act}>Look</button></div></>}
    </>
  );
}

export function App() {
  const phase = useGame((s) => s.phase), card = useGame((s) => s.card), map = useGame((s) => s.map), game = useGame((s) => s.game), [n, setN] = useState(0.05), [ok, setOk] = useState(hasWebGL);
  useEffect(() => { const a = listenToKeys(), b = connectSounds(); return () => { a(); b(); }; }, []);
  useEffect(() => { if (!ok) location.replace(RESUME); }, [ok]);
  if (!ok) return <p className="loading">This device cannot show the island. <a href={RESUME}>Open the resume</a></p>;
  return (
    <>
      <Suspense fallback={null}><World onProgress={setN} onFail={() => setOk(false)} /></Suspense>
      {phase === 'loading' && <Loading n={n} />}
      {phase === 'play' && !game && <Hud />}
      {!game && <a className="skip" href={RESUME}><span>Skip the game</span><Arrow /><b>Resume</b></a>}
      {card && !game && <Card key={card} id={card} />}
      {map && <MapPanel />}
      {game && <Game />}
    </>
  );
}
