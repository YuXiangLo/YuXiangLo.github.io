/** Where everything is. Pure data and functions, shared by the models, physics, map and tests. */

export interface Blob { a: number; b: number; n: number; am: number; ph: number; x: number; z: number }

/** Radius of a wobbly super-ellipse at angle t. The water shader uses the same formula. */
export const radius = (t: number, { a, b, n, am, ph }: Blob) =>
  Math.pow(Math.pow(Math.abs(Math.cos(t)) / a, n) + Math.pow(Math.abs(Math.sin(t)) / b, n), -1 / n) *
  (1 + am * (Math.sin(3 * t + ph) * 0.5 + Math.sin(5 * t + ph * 2.1) * 0.35 + Math.sin(9 * t + ph * 0.7) * 0.18));

export const inBlob = (x: number, z: number, b: Blob, k = 1) =>
  Math.hypot(x - b.x, z - b.z) < radius(Math.atan2(z - b.z, x - b.x), b) * k;

export const SAND_Y = 0.42;
export const GRASS_Y = 1.25;
export const HILL_Y = 3.1;

export const SAND: Blob = { a: 42, b: 30, n: 2.5, am: 0.05, ph: 1.3, x: 0, z: 0 };
export const GRASS: Blob = { a: 39, b: 27, n: 2.5, am: 0.05, ph: 1.3, x: 0, z: 0 };
export const HILL: Blob = { a: 14.5, b: 8, n: 3, am: 0.04, ph: 4, x: -19, z: -13 };
export const ISLET_SAND: Blob = { a: 10.6, b: 9.4, n: 2.2, am: 0.05, ph: 2, x: 56, z: -4 };
export const ISLET: Blob = { a: 9, b: 7.8, n: 2.2, am: 0.05, ph: 2, x: 56, z: -4 };
export const LOST_ISLET: Blob = { a: 3, b: 2, n: 2, am: 0.06, ph: 3, x: 41, z: 28 };

export interface Rect { x0: number; x1: number; z0: number; z1: number }
export const DOCK: Rect = { x0: -1.4, x1: 1.4, z0: 26, z1: 36 };
export const PIER: Rect = { x0: 8.9, x1: 12.1, z0: -38, z1: -24 };
export const BRIDGE: Rect = { x0: 37, x1: 49, z0: -5.1, z1: -1.9 };
export const STAIRS: Rect = { x0: -10.3, x1: -6.7, z0: -6.9, z1: -1.7 };
export const DOCK_Y = 0.72;

const inRect = (x: number, z: number, r: Rect) => x >= r.x0 && x <= r.x1 && z >= r.z0 && z <= r.z1;

/** Height of the ground, or null over open water. */
export function groundAt(x: number, z: number): number | null {
  if (inBlob(x, z, HILL, 0.985)) return HILL_Y;
  if (inRect(x, z, STAIRS)) return GRASS_Y + ((STAIRS.z1 - z) / (STAIRS.z1 - STAIRS.z0)) * (HILL_Y - GRASS_Y);
  if (inRect(x, z, PIER) || inRect(x, z, BRIDGE)) return GRASS_Y + 0.15;
  if (inBlob(x, z, GRASS) || inBlob(x, z, ISLET)) return GRASS_Y;
  if (inRect(x, z, DOCK)) return DOCK_Y;
  if (inBlob(x, z, SAND, 0.965) || inBlob(x, z, ISLET_SAND, 0.95)) return SAND_Y;
  return null;
}

/** Solid shapes. `h` is the height used by physics, measured from the ground. */
export interface Collider { x: number; z: number; r?: number; hw?: number; hd?: number; ry?: number; h: number }
const box = (x: number, z: number, w: number, d: number, ry = 0, h = 6): Collider => ({ x, z, hw: w / 2, hd: d / 2, ry, h });
const round = (x: number, z: number, r: number, h = 3): Collider => ({ x, z, r, h });

export interface Place { x: number; z: number; ry: number }
export const PLACES = {
  campus: { x: -28, z: 4, ry: 0.22 }, cmlab: { x: -17, z: 2.6, ry: 0.04 },
  sinica: { x: -27, z: -14, ry: 0.12 }, ailabs: { x: -17.4, z: -14.6, ry: 0 },
  toxictone: { x: -9.6, z: -12.4, ry: -0.12 }, scc: { x: -21.9, z: -10.6, ry: 0.1 },
  spring: { x: 0.2, z: -5.6, ry: 0 },
  yuanta: { x: 3.8, z: -17.5, ry: 0.08 }, uccapital: { x: 17.6, z: -17.2, ry: -0.08 }, bull: { x: 14.2, z: -8.6, ry: -0.5 },
  synology: { x: 29.4, z: -12, ry: -0.1 },
  rocket: { x: 57.5, z: -6, ry: 0 }, button: { x: 52.4, z: 0.2, ry: 0.2 },
  arcade: { x: 27, z: 9, ry: -0.3 }, mailbox: { x: 3.6, z: 24, ry: -0.2 }, delivery: { x: 10.4, z: 21.1, ry: 0.06 },
  volley: { x: -23.5, z: 17, ry: 0.1 }, hoop: { x: -33, z: 11.5, ry: 0.5 },
} satisfies Record<string, Place>;

export const TREES: [x: number, z: number, scale: number, kind: number][] = [
  [-36, -4, 1.2, 1], [-35.5, 0.5, 1.05, 0], [-36.4, 7.6, 0.9, 1], [-22, 1, 0.9, 2], [-11.8, 1.6, 0.8, 0], [-31, 15.6, 1, 3], [-15, 13.8, 0.95, 0],
  [-14, 20.5, 1.05, 1], [-13.4, 24.4, 0.85, 2], [-3.5, -10.8, 1.1, 1], [-2.4, -16.5, 1.15, 0], [-0.6, -21, 1.05, 1], [22.6, -19.5, 1.1, 1],
  [24.4, -9.6, 0.8, 2], [34.8, -10, 1, 0], [31, 0.4, 0.95, 3], [33.6, 4.6, 1.1, 1], [20.5, 1, 0.9, 0], [14.6, 1.4, 0.75, 3], [33.8, 12.5, 1, 0],
  [27.6, 18, 0.85, 1], [16.4, 23.4, 0.8, 3], [-31.6, -10.4, 0.8, 2], [-13, -18.4, 0.95, 1], [-22.6, -18.8, 1, 1], [-31, -17, 0.8, 0],
];
export const PALMS: [x: number, z: number, scale: number, lean: number][] = [
  [-39.4, 3.2, 1, 0.25], [39.6, 6.6, 1.05, 0.3], [-14.6, 27.4, 0.85, 2.9], [22, 25.6, 1.1, -0.3], [6.8, 28.2, 0.9, 0.2], [64.5, -1.5, 0.95, 0.4],
];
export const LAMPS: [number, number][] = [[-4.4, 9.6], [6.9, 0.6], [-13, 9.8], [-15.8, -8.2], [-27.8, -7.4], [7.2, -11.6], [23.2, -5.6], [35.4, -1], [50.4, -7.2], [19, 13], [2.6, 19.6]];

/** Candlesticks along the pier, going up on average. `h` is the body, `up` its colour. */
export const CANDLE_W = 0.42;
export const CANDLES: { x: number; z: number; h: number; up: boolean }[] = Array.from({ length: 6 }, (_, i) => {
  const z = PIER.z1 - 1.2 - i * 2.2;
  return [{ x: PIER.x0 + 0.1, z, h: 0.5 + i * 0.22 + (i % 2) * 0.3, up: i % 3 !== 1 }, { x: PIER.x1 - 0.1, z, h: 0.6 + i * 0.2 + ((i + 1) % 2) * 0.3, up: i % 3 !== 2 }];
}).flat();
/** Each row stops people like a railing, from the first candlestick to the end of the pier, so nobody walks through one or gets caught between two. */
const RAIL_Z = PIER.z1 - 1.2 + CANDLE_W / 2;

/** Where the bottle floats, next to the pier, and where it is held up while someone reads the note. */
export const BOTTLE = { sea: [6.9, 0.2, -32.6], held: [7.7, 3.3, -32.6] } as const;

export const COLLIDERS: Collider[] = [
  ...[PIER.x0 + 0.1, PIER.x1 - 0.1].map((x) => box(x, (RAIL_Z + PIER.z0) / 2, CANDLE_W, RAIL_Z - PIER.z0, 0, 2.2)),
  box(-28, 4, 9.6, 5, 0.22, 7), box(-27.1, 7.3, 3.8, 1.4, 0.22, 3), box(-17, 2.6, 6, 4.2, 0.04, 5),
  box(-27, -14, 6.4, 4.6, 0.12, 5), box(-17.4, -14.6, 6.8, 4.4, 0, 5), box(-9.6, -12.4, 3.6, 2, -0.12, 4), box(-21.9, -10.6, 1.8, 0.7, 0.1, 3),
  round(0.2, -5.6, 3.3, 0.7),
  box(3.8, -17.5, 5, 4.4, 0.08, 8), box(17.6, -17.2, 5.6, 4.4, -0.08, 9), round(14.2, -8.6, 1.5, 2.4),
  box(29.4, -12, 8, 5, -0.1, 8),
  round(57.5, -6, 2.7, 8), box(52.4, 0.2, 1, 0.9, 0.2, 1.4),
  box(27, 9, 4.6, 3.4, -0.3, 8), box(3.6, 24, 0.8, 1.2, -0.2, 1.6), box(10.4, 21.1, 3.4, 2.4, 0.06, 2.4),
  box(-23.5, 17, 7.2, 0.3, 0.1, 2.4), round(-33, 11.5, 0.35, 5),
  ...TREES.map(([x, z, s]) => round(x, z, 0.42 * s, 4)), ...PALMS.map(([x, z, s]) => round(x, z, 0.3 * s, 4)), ...LAMPS.map(([x, z]) => round(x, z, 0.24, 3)),
];

export const PATHS: { pts: [number, number][]; y: number; w: number }[] = [
  { y: GRASS_Y, w: 1.25, pts: [[0, 26], [0.3, 21], [3.2, 17.5], [4.6, 13.5], [4, 9], [3, 5.5]] },
  { y: GRASS_Y, w: 1.15, pts: [[2.6, 6.2], [-4, 7.6], [-11, 8.2], [-17, 8], [-25.5, 10.4]] },
  { y: GRASS_Y, w: 1.05, pts: [[-13.6, 8], [-10.4, 4.2], [-8.5, -1.4]] },
  { y: HILL_Y, w: 1, pts: [[-8.5, -7], [-11, -9.2], [-17, -10.4], [-25.6, -9.2]] },
  { y: GRASS_Y, w: 1.15, pts: [[3, 5.6], [5, 0], [7.6, -5], [10.4, -10], [10.5, -24]] },
  { y: GRASS_Y, w: 1.05, pts: [[9, -8], [17, -5], [28, -6.4], [38, -3.6]] },
  { y: GRASS_Y, w: 1.05, pts: [[3.6, 6.4], [11, 9.4], [18, 12.4], [25.4, 13.4]] },
  { y: GRASS_Y, w: 1.05, pts: [[48, -3.5], [52, -2.2], [54, 0]] },
];

/** Stops on the map, in story order. `at` is where the player lands when jumping there. */
export interface Stop { id: string; name: string; at: [number, number]; color: string }
export const STOPS: Stop[] = [
  { id: 'dock', name: 'Dock', at: [0, 24.5], color: '#ff6655' },
  { id: 'campus', name: 'Campus', at: [-21.5, 9.6], color: '#e8785a' },
  { id: 'hill', name: 'Research hill', at: [-14.5, -9.4], color: '#7c65d6' },
  { id: 'harbor', name: 'Finance harbor', at: [10.5, -11.8], color: '#f28a52' },
  { id: 'synology', name: 'Synology', at: [28.6, -6.6], color: '#2d4675' },
  { id: 'launch', name: 'NVIDIA launch site', at: [53.6, 1.8], color: '#5fa81c' },
  { id: 'arcade', name: 'Arcade', at: [25.4, 13.2], color: '#5a43c9' },
];

/** Places where E does something. The robot and goose move, so they are added at runtime. */
export interface Spot { id: string; stop: string; x: number; z: number; r: number; prompt: string; card?: string;
  /** Where the player steps aside to while the card is open. */ stand?: [number, number] }
export const SPOTS: Spot[] = [
  { id: 'mailbox', stop: 'dock', x: 3.2, z: 25.2, r: 2.6, prompt: 'Open the mailbox', card: 'contact', stand: [1.4, 25.4] },
  { id: 'delivery', stop: 'dock', x: 9.4, z: 22.9, r: 3, prompt: 'Try on a hoodie', stand: [7.4, 22.4] },
  { id: 'campus', stop: 'campus', x: -26, z: 9.6, r: 3.4, prompt: 'Ring the bell', card: 'campus', stand: [-22.8, 9.2] },
  { id: 'cmlab', stop: 'campus', x: -16.8, z: 6.6, r: 2.9, prompt: 'Look inside CMLAB', card: 'cmlab', stand: [-20.6, 6.3] },
  { id: 'sinica', stop: 'hill', x: -26.4, z: -9.9, r: 2.7, prompt: 'Look inside Academia Sinica', card: 'sinica', stand: [-30.6, -9.7] },
  { id: 'scc', stop: 'hill', x: -21.6, z: -8.8, r: 1.9, prompt: 'Read the scroll', card: 'scc', stand: [-24.1, -8.9] },
  { id: 'ailabs', stop: 'hill', x: -16.8, z: -10.8, r: 2.6, prompt: 'Look inside Taiwan AI Labs', card: 'ailabs', stand: [-13, -10.7] },
  { id: 'toxictone', stop: 'hill', x: -9.8, z: -10, r: 2.6, prompt: 'Listen to ToxicTone', card: 'toxictone', stand: [-12.5, -10.5] },
  { id: 'yuanta', stop: 'harbor', x: 4.2, z: -13.6, r: 2.9, prompt: 'Look inside Yuanta', card: 'yuanta', stand: [0.5, -13.6] },
  { id: 'uccapital', stop: 'harbor', x: 17.2, z: -13.2, r: 2.9, prompt: 'Look inside UC Capital', card: 'uccapital', stand: [14, -13.2] },
  { id: 'bottle', stop: 'harbor', x: 9.7, z: -32.6, r: 2.2, prompt: 'Fish out the bottle', card: 'bottle', stand: [11, -32.6] },
  { id: 'bull', stop: 'harbor', x: 14.2, z: -8.6, r: 2.7, prompt: 'Kick the bull' },
  { id: 'synology', stop: 'synology', x: 28.8, z: -7.6, r: 3.6, prompt: 'Slide out the drives', card: 'synology', stand: [24.4, -7.6] },
  { id: 'nvidia', stop: 'launch', x: 52.4, z: 1.6, r: 3, prompt: 'Press the launch button', card: 'nvidia' },
  { id: 'arcade', stop: 'arcade', x: 26, z: 12, r: 3, prompt: 'Insert coin', card: 'arcade', stand: [23, 11.4] },
];

export const SPAWN: [number, number] = [0, 30];
export const LETTERS_Z = 15;

/** Toys that physics moves. `y` is the height of the centre above the ground. */
export type ToyKind = 'football' | 'volleyball' | 'basketball' | 'cone' | 'pin' | 'bowling' | 'parcel' | 'beachball';
export interface Toy { kind: ToyKind; x: number; z: number; y: number; size?: number; ry?: number }
export const TOYS: Toy[] = [
  // Within kicking distance of the robot, so it has something to judge.
  { kind: 'volleyball', x: 1.4, z: 2.6, y: 0.46 }, { kind: 'parcel', x: -2.8, z: 3, y: 0.45, size: 0.9, ry: 0.4 },
  { kind: 'football', x: -7.4, z: 20.6, y: 0.56 }, { kind: 'volleyball', x: -21.5, z: 19.4, y: 0.46 }, { kind: 'basketball', x: -31, z: 12.8, y: 0.5 },
  { kind: 'beachball', x: 11.4, z: 25, y: 0.75 },
  { kind: 'cone', x: -4.6, z: 21.4, y: 0.55 }, { kind: 'cone', x: -3.4, z: 22.8, y: 0.55 }, { kind: 'cone', x: 50.2, z: 0.6, y: 0.55 }, { kind: 'cone', x: 51.6, z: 2, y: 0.55 },
  { kind: 'bowling', x: 13, z: 17.4, y: 0.46 },
  { kind: 'pin', x: 17, z: 17.6, y: 0.57 }, { kind: 'pin', x: 17.7, z: 17.2, y: 0.57 }, { kind: 'pin', x: 17.7, z: 18, y: 0.57 },
  { kind: 'pin', x: 18.4, z: 16.8, y: 0.57 }, { kind: 'pin', x: 18.4, z: 17.6, y: 0.57 }, { kind: 'pin', x: 18.4, z: 18.4, y: 0.57 },
];

/** Loops for the wandering animals. The goose walks around LUO and passes between XIANG and LUO, the only gap that is wide enough. */
export const GOOSE_LOOP: [number, number][] = [[5.5, 12.8], [13.6, 12.8], [16.2, 14.4], [21, 16], [20.4, 20], [14.8, 19.8], [9, 17.9], [5.5, 17.9]];
export const ROBOT_LOOP: [number, number][] = [[5.4, -3.2], [2.2, -0.9], [-2.6, -0.8], [-4.6, -3.6], [-2.6, -0.6], [2.6, -0.8]];
