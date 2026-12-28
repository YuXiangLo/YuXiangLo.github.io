/** What the robot thinks it sees, and when. It reacts to visitors, and stares at the capybara when nobody bothers it. */

export interface Thing { id: number; kind: string; x: number; y: number; z: number }
export interface Senses { player: number; robot: { x: number; z: number }; things: Thing[] }
export type Target = 'capybara' | 'player' | 'self' | { thing: number };
export interface Thought { mode: 'idle' | 'scan' | 'train' | 'proud'; target: Target; box?: string; size: number; bubble?: string; learned?: boolean }

const APPROACH = 6.5, LEFT = 9, SIGHT = 8, SCAN = 3, LINGER = 5, TRAIN = 2, PROUD = 3.2;
/** After each lesson it is a little less sure of its wrong answers: this share of the confidence above 50% is left. */
const DOUBT = [1, 0.75, 0.5, 0.25, 0.06];
export const LESSONS = DOUBT.length;
/** What it says after the lessons that did not help yet. */
const EXCUSES = ['Much better!', 'Hmm. Still a dog.', 'Wait...', 'Is it... not a dog?'];

interface Label { wrong: string; sure: number; right: string; size: number }
const label = (wrong: string, sure: number, right: string, size: number): Label => ({ wrong, sure, right, size });
/** Everything that can be kicked over to it. */
export const LABELS: Record<string, Label> = {
  football: label('Egg', 94, 'Football', 1.9), volleyball: label('Moon', 92, 'Volleyball', 1.7), basketball: label('Orange', 97, 'Basketball', 1.7),
  beachball: label('Planet', 90, 'Beach ball', 2.3), cone: label('Party hat', 96, 'Traffic cone', 1.8), pin: label('Penguin', 93, 'Bowling pin', 1.7),
  bowling: label('Olive', 95, 'Bowling ball', 1.7), parcel: label('Sofa', 89, 'Parcel', 2.2), letter: label('Barcode', 88, 'Letter', 4.2),
};
const CAPYBARA = label('Dog', 98, 'Capybara', 4.4), VISITOR = label('NPC', 99, 'Yu Xiang', 3.8), SELF = label('Handsome', 100, 'Robot', 3.8);
const GOOSE = label('Airplane', 91, 'Goose', 0), ROCKET = label('Traffic cone', 87, 'Rocket', 0);

export function createBrain() {
  let lessons = 0, time = 0, greeted = false, idle = 0, chat = 0;
  const seen = new Map<number, { x: number; z: number }>(), learned = () => lessons >= LESSONS;
  const guess = ({ wrong, sure, right }: Label) => (learned() ? `${right}: 99%` : `${wrong}: ${Math.round(50 + (sure - 50) * DOUBT[lessons])}%`);
  const look = (l: Label, target: Target): Thought => ({ mode: 'scan', target, box: guess(l), size: l.size });
  const stare = (): Thought => ({ ...look(CAPYBARA, 'capybara'), mode: 'idle' });
  const mention = (name: string, l: Label): Thought => ({ mode: 'scan', target: 'self', size: 0, bubble: `The ${name}? ${guess(l)}` });
  /** Small talk for visitors who stay. */
  const talk = [() => look(SELF, 'self'), () => mention('goose', GOOSE), () => mention('rocket', ROCKET)];
  let thought = stare();
  const think = (t: Thought) => { thought = t; time = 0; idle = 0; };
  return {
    /** One lesson. Once it has learned everything, it only shows off. */
    retrain() {
      if (thought.mode === 'train') return;
      if (learned()) think({ ...look(CAPYBARA, 'capybara'), mode: 'proud', bubble: 'I know everything now!' });
      else think({ mode: 'train', target: 'capybara', size: 0, bubble: `Training... ${lessons + 1} / ${LESSONS}` });
    },
    tick(dt: number, { player, robot, things }: Senses): Thought {
      time += dt;
      if (player > LEFT) greeted = false;
      for (const id of seen.keys()) if (!things.some((t) => t.id === id)) seen.delete(id); // it was put back
      if (thought.mode === 'train') {
        if (time >= TRAIN) {
          lessons++;
          think({ ...look(CAPYBARA, 'capybara'), mode: 'proud', learned: learned(), bubble: learned() ? 'I KNEW IT!' : EXCUSES[lessons - 1] });
          // After the last lesson it takes another look at everything around it.
          greeted = !learned(); if (learned()) seen.clear();
        }
        return thought;
      }
      if ((thought.mode === 'scan' && time >= SCAN) || (thought.mode === 'proud' && time >= PROUD)) think(stare());
      if (thought.mode !== 'idle') return thought;
      idle += dt;
      // Something new rolled into view, or something it already judged has moved again.
      const near = things.map((t) => ({ t, d: Math.hypot(t.x - robot.x, t.z - robot.z) })).filter(({ t, d }) => { const s = seen.get(t.id); return d < SIGHT && (!s || Math.hypot(s.x - t.x, s.z - t.z) > 2.5); }).sort((a, b) => a.d - b.d)[0]?.t;
      if (near) { seen.set(near.id, { x: near.x, z: near.z }); think(look(LABELS[near.kind], { thing: near.id })); }
      else if (player < APPROACH && !greeted) { greeted = true; think(look(VISITOR, 'player')); }
      else if (player < APPROACH && idle > LINGER) think(talk[chat++ % talk.length]());
      return thought;
    },
  };
}
