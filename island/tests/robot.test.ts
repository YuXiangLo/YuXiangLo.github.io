import { describe, expect, it } from 'vitest';
import { TOYS } from '../src/world/layout';
import { createBrain, LABELS, type Senses } from '../src/world/robot';

const senses = (player = 50, things: Senses['things'] = []): Senses => ({ player, robot: { x: 0, z: 0 }, things });
const run = (b: ReturnType<typeof createBrain>, seconds: number, s: Senses) => { const seen: string[] = []; for (let t = 0; t < seconds; t += 0.05) { const { box, bubble } = b.tick(0.05, s), now = box ?? bubble!; if (seen.at(-1) !== now) seen.push(now); } return seen; };

describe('the robot', () => {
  it('stares at the capybara when alone', () => expect(run(createBrain(), 30, senses())).toEqual(['Dog: 98%']));
  it('scans a visitor once per visit', () => {
    const b = createBrain();
    expect(run(b, 6, senses(5))).toEqual(['NPC: 99%', 'Dog: 98%']);
    run(b, 1, senses(20)); expect(run(b, 1, senses(5))).toEqual(['NPC: 99%']);
  });
  it('makes small talk when a visitor stays', () => expect(run(createBrain(), 30, senses(5))).toEqual(expect.arrayContaining(['Handsome: 100%', 'The goose? Airplane: 91%', 'The rocket? Traffic cone: 87%'])));
  it('judges a toy when it arrives, and again only after it moves', () => {
    const b = createBrain(), ball = { id: 1, kind: 'football', x: 3, y: 1, z: 0 };
    expect(run(b, 10, senses(50, [ball]))).toEqual(['Egg: 94%', 'Dog: 98%']);
    expect(run(b, 5, senses(50, [ball]))).toEqual(['Dog: 98%']);
    expect(run(b, 1, senses(50, [{ ...ball, x: -3 }]))).toEqual(['Egg: 94%']);
    expect(run(createBrain(), 2, senses(50, [{ ...ball, x: 20 }]))).toEqual(['Dog: 98%']);
  });
  const teach = (b: ReturnType<typeof createBrain>, times: number, s = senses()) => Array.from({ length: times }, () => { b.retrain(); return run(b, 2.3, s); }).flat();
  it('doubts its wrong answers more after each lesson, then gets it right', () => {
    expect(teach(createBrain(), 5)).toEqual(['Training... 1 / 5', 'Dog: 86%', 'Training... 2 / 5', 'Dog: 74%', 'Training... 3 / 5', 'Dog: 62%', 'Training... 4 / 5', 'Dog: 53%', 'Training... 5 / 5', 'Capybara: 99%']);
  });
  it('ignores a second press during a lesson', () => { const b = createBrain(); b.retrain(); run(b, 1, senses()); b.retrain(); expect(run(b, 1.3, senses())).toContain('Dog: 86%'); });
  it('doubts everything else too', () => { const b = createBrain(); teach(b, 2); run(b, 4, senses()); expect(run(b, 1, senses(5))).toEqual(['NPC: 75%']); });
  it('is right about everything once it has learned, and stays that way', () => {
    const b = createBrain(), ball = { id: 1, kind: 'football', x: 3, y: 1, z: 0 }, s = senses(5, [ball]);
    run(b, 10, s); teach(b, 5, s);
    const said = run(b, 60, s); b.retrain(); said.push(...run(b, 10, s));
    expect(new Set(said)).toEqual(new Set(['Capybara: 99%', 'Football: 99%', 'Yu Xiang: 99%', 'Robot: 99%', 'The goose? Goose: 99%', 'The rocket? Rocket: 99%']));
  });
  it('judges a toy again after it was put back', () => { const b = createBrain(), s = senses(50, [{ id: 1, kind: 'cone', x: 3, y: 1, z: 0 }]); run(b, 10, s); run(b, 1, senses()); expect(run(b, 1, s)).toEqual(['Party hat: 96%']); });
  it('has an opinion about every toy', () => { for (const t of TOYS) expect(LABELS[t.kind], t.kind).toBeDefined(); });
});
