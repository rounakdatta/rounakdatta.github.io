// What stands behind each row of prints on "Photos by me": the light of the place, and a few plain
// drawings of what it is known for, in one ink, a shade off its paper. Meant to be felt more than
// looked at. They are what anyone would think of there, not what these photos happen to show.
//
// The drawings are free vectors from the web; assets/places/SOURCES.md says where each comes from.
//
// Sizes are in px on a wide screen, and everything is drawn smaller on a phone. `x` is a share of
// the screen's width, and heights are above one line: the prints' top edge, which is the ground.

/** A drawing, by its name in assets/places/<album>.svg, and how tall it is drawn. */
interface Drawing {
  pic: string;
  h: number;
  flip?: true;
}

/** Where its middle is, on a wide screen and on a phone. Without `phone`, it isn't drawn on one. */
interface Spot {
  x: number;
  phone?: number;
}

/**
 * What stands there. `far`: further off, so paler. `sink`: the share of it out of sight behind the
 * prints. `soft`: how much of it, at its left and at its right, goes off into the haze, where the
 * drawing itself was cut short. `beam`: where its lamp turns, as shares of the drawing. `peek`: it
 * stays under, and comes up for a look around once in so many seconds.
 */
export interface Standing extends Drawing, Spot {
  far?: true;
  sink?: number;
  soft?: [number, number];
  beam?: [number, number];
  peek?: number;
}

/**
 * What goes by, taking `t` seconds to cross: along the ground, or `y` above it. `at`: how far along
 * it is when the page opens. `bob`: it is on water, or on the wing. `steam`: where the first one's
 * chimney is, as a share of its length.
 */
export interface Passing {
  things: (Drawing & { gap?: number })[];
  to: 'left' | 'right';
  t: number;
  at: number;
  y?: number;
  bob?: true;
  steam?: number;
}

/** What hangs in the air: coming down, or swaying where it is, on a line of its own if it is a kite. */
export interface Hanging extends Drawing, Spot {
  how: 'fall' | 'sway' | 'kite';
  y: number;
  t: number;
}

export interface Place {
  /** The paper at the top and at the foot of the screen, by day and by night. */
  day: [string, string];
  night: [string, string];
  /** The ink, by day and by night. */
  ink: [string, string];
  /** From the back forward. */
  stand: Standing[];
  pass?: Passing[];
  air?: Hanging[];
  /** Fog lying across it, or prayer flags strung over it. */
  over?: 'fog' | 'flags';
}

export const PLACES: Record<string, Place> = {
  'london-2025': {
    day: ['oklch(0.945 0.022 255)', 'oklch(0.965 0.026 62)'],
    night: ['oklch(0.205 0.026 262)', 'oklch(0.185 0.018 50)'],
    ink: ['oklch(0.5 0.06 258)', 'oklch(0.74 0.06 258)'],
    stand: [
      { pic: 'eye', h: 226, x: 0.755, phone: 0.86, far: true, sink: 0.06 },
      { pic: 'big-ben', h: 292, x: 0.555, phone: 0.62, sink: 0.05 },
      { pic: 'tower-bridge', h: 146, x: 0.905, sink: 0.08 },
      { pic: 'phone-box', h: 62, x: 0.665 },
      { pic: 'guard', h: 78, x: 0.405 },
      { pic: 'teapot', h: 46, x: 0.1 },
    ],
    pass: [{ things: [{ pic: 'bus', h: 60 }, { pic: 'cab', h: 38, gap: 34, flip: true }], to: 'left', t: 64, at: 0.66 }],
    air: [
      { pic: 'umbrella', h: 46, x: 0.475, phone: 0.44, how: 'fall', y: 180, t: 26 },
      { pic: 'umbrella', h: 58, x: 0.86, phone: 0.93, how: 'fall', y: 220, t: 22 },
      { pic: 'umbrella', h: 36, x: 0.655, how: 'fall', y: 250, t: 31 },
    ],
  },
  'scotland-2025': {
    day: ['oklch(0.945 0.014 235)', 'oklch(0.955 0.026 150)'],
    night: ['oklch(0.2 0.018 235)', 'oklch(0.185 0.02 160)'],
    ink: ['oklch(0.47 0.05 165)', 'oklch(0.72 0.05 165)'],
    stand: [
      { pic: 'hills', h: 176, x: 0.8, phone: 0.84, far: true, sink: 0.12 },
      { pic: 'castle', h: 146, x: 0.665, phone: 0.7, sink: 0.14 },
      { pic: 'nessie', h: 50, x: 0.5, phone: 0.24, peek: 28 },
      { pic: 'thistle', h: 112, x: 0.94 },
      { pic: 'cow', h: 84, x: 0.385 },
      { pic: 'piper', h: 94, x: 0.1 },
    ],
    pass: [
      { things: [{ pic: 'engine', h: 44 }, { pic: 'coach', h: 39, gap: 1 }, { pic: 'coach', h: 39, gap: 1 }], to: 'right', t: 72, at: 0.68, steam: 0.82 },
      { things: [{ pic: 'seed', h: 30 }], to: 'left', t: 58, at: 0.2, y: 150, bob: true },
      { things: [{ pic: 'seed', h: 22 }], to: 'left', t: 74, at: 0.47, y: 186, bob: true },
      { things: [{ pic: 'seed', h: 26 }], to: 'left', t: 66, at: 0.34, y: 112, bob: true },
    ],
  },
  'rajasthan-trip-2025': {
    day: ['oklch(0.95 0.018 232)', 'oklch(0.955 0.036 72)'],
    night: ['oklch(0.2 0.02 262)', 'oklch(0.19 0.026 60)'],
    ink: ['oklch(0.56 0.09 55)', 'oklch(0.76 0.08 62)'],
    stand: [
      { pic: 'fort', h: 158, x: 0.875, far: true, sink: 0.12, soft: [0, 0.1] },
      { pic: 'hawa-mahal', h: 206, x: 0.655, phone: 0.7, sink: 0.05 },
      { pic: 'camel', h: 88, x: 0.43 },
      { pic: 'peacock', h: 74, x: 0.93 },
      { pic: 'dancers', h: 92, x: 0.1 },
    ],
    pass: [{ things: [{ pic: 'caravan', h: 42 }], to: 'left', t: 130, at: 0.13 }],
    air: [
      { pic: 'kite', h: 40, x: 0.515, phone: 0.42, how: 'kite', y: 150, t: 7 },
      { pic: 'kite', h: 27, x: 0.565, how: 'kite', y: 196, t: 9 },
      { pic: 'kite', h: 46, x: 0.845, phone: 0.95, how: 'kite', y: 132, t: 8 },
      { pic: 'kite', h: 26, x: 0.96, how: 'kite', y: 184, t: 6 },
    ],
  },
  'uae-2026': {
    day: ['oklch(0.945 0.018 262)', 'oklch(0.955 0.038 45)'],
    night: ['oklch(0.2 0.026 275)', 'oklch(0.19 0.026 40)'],
    ink: ['oklch(0.56 0.08 42)', 'oklch(0.76 0.07 48)'],
    stand: [
      { pic: 'skyline', h: 226, x: 0.63, phone: 0.68, far: true, sink: 0.06, soft: [0, 0.1] },
      { pic: 'mosque', h: 122, x: 0.87, sink: 0.04 },
      { pic: 'sail', h: 142, x: 0.47, sink: 0.04 },
      { pic: 'palm', h: 90, x: 0.385 },
      { pic: 'palm', h: 112, x: 0.965, phone: 0.93 },
      { pic: 'coffee-pot', h: 62, x: 0.1 },
    ],
    pass: [
      { things: [{ pic: 'dhow', h: 84 }], to: 'left', t: 92, at: 0.66, bob: true },
      { things: [{ pic: 'falcon', h: 52 }], to: 'right', t: 56, at: 0.8, y: 146, bob: true },
    ],
  },
  'new-york-2026': {
    day: ['oklch(0.945 0.018 249)', 'oklch(0.96 0.028 82)'],
    night: ['oklch(0.2 0.022 255)', 'oklch(0.188 0.02 75)'],
    ink: ['oklch(0.52 0.055 72)', 'oklch(0.76 0.06 78)'],
    stand: [
      { pic: 'brooklyn-bridge', h: 142, x: 0.86, far: true, soft: [0.06, 0.16] },
      { pic: 'empire-state', h: 222, x: 0.635, phone: 0.82, sink: 0.03 },
      { pic: 'liberty', h: 184, x: 0.49, phone: 0.52, sink: 0.04 },
      { pic: 'water-tank', h: 74, x: 0.725 },
      { pic: 'pigeon', h: 34, x: 0.385 },
      { pic: 'pigeon', h: 27, x: 0.418, flip: true },
      { pic: 'hot-dog', h: 34, x: 0.1 },
    ],
    pass: [
      { things: [{ pic: 'taxi', h: 34 }, { pic: 'taxi', h: 34, gap: 26 }, { pic: 'taxi', h: 34, gap: 90 }], to: 'right', t: 52, at: 0.82 },
      { things: [{ pic: 'pigeon-flying', h: 36 }], to: 'left', t: 42, at: 0.44, y: 140, bob: true },
      { things: [{ pic: 'pigeon-flying', h: 26 }], to: 'left', t: 50, at: 0.28, y: 182, bob: true },
    ],
  },
  'maine-2026': {
    day: ['oklch(0.948 0.02 236)', 'oklch(0.955 0.02 200)'],
    night: ['oklch(0.2 0.024 245)', 'oklch(0.186 0.02 215)'],
    ink: ['oklch(0.48 0.06 232)', 'oklch(0.73 0.06 228)'],
    stand: [
      { pic: 'pine', h: 142, x: 0.565, phone: 0.5, far: true },
      { pic: 'pine', h: 106, x: 0.515, far: true },
      { pic: 'pine', h: 124, x: 0.955, far: true },
      { pic: 'lighthouse', h: 214, x: 0.7, phone: 0.76, sink: 0.05, beam: [0.435, 0.083] },
      { pic: 'moose', h: 88, x: 0.42 },
      { pic: 'lobster', h: 62, x: 0.855 },
      { pic: 'puffin', h: 46, x: 0.1 },
      { pic: 'puffin', h: 41, x: 0.135, flip: true },
    ],
    pass: [
      { things: [{ pic: 'schooner', h: 88 }], to: 'right', t: 96, at: 0.24, bob: true },
      { things: [{ pic: 'gull', h: 25 }], to: 'right', t: 44, at: 0.52, y: 158, bob: true },
      { things: [{ pic: 'gull', h: 17 }], to: 'right', t: 56, at: 0.58, y: 196, bob: true },
    ],
  },
  'chicago-2026': {
    day: ['oklch(0.942 0.024 245)', 'oklch(0.96 0.014 220)'],
    night: ['oklch(0.2 0.028 255)', 'oklch(0.186 0.016 235)'],
    ink: ['oklch(0.49 0.055 262)', 'oklch(0.74 0.055 258)'],
    stand: [
      { pic: 'skyline', h: 176, x: 0.72, phone: 0.89, far: true, sink: 0.1 },
      { pic: 'saxophone', h: 94, x: 0.405 },
      { pic: 'pizza', h: 52, x: 0.1 },
    ],
    pass: [{ things: [{ pic: 'train', h: 40 }, { pic: 'train', h: 40, gap: 1 }, { pic: 'train', h: 40, gap: 1 }], to: 'left', t: 66, at: 0.2 }],
    air: [
      { pic: 'wind', h: 76, x: 0.495, phone: 0.46, how: 'sway', y: 126, t: 9 },
      { pic: 'star', h: 24, x: 0.585, phone: 0.62, how: 'sway', y: 168, t: 6 },
      { pic: 'star', h: 24, x: 0.65, phone: 0.72, how: 'sway', y: 180, t: 7 },
      { pic: 'star', h: 24, x: 0.715, phone: 0.82, how: 'sway', y: 171, t: 8 },
      { pic: 'star', h: 24, x: 0.78, phone: 0.92, how: 'sway', y: 182, t: 6.5 },
    ],
  },
  'san-francisco-2026': {
    day: ['oklch(0.945 0.014 263)', 'oklch(0.955 0.028 52)'],
    night: ['oklch(0.2 0.02 268)', 'oklch(0.188 0.024 42)'],
    ink: ['oklch(0.56 0.1 38)', 'oklch(0.75 0.09 42)'],
    stand: [
      { pic: 'pyramid', h: 208, x: 0.79, far: true, sink: 0.05 },
      { pic: 'golden-gate', h: 200, x: 0.6, phone: 0.8, soft: [0.12, 0.2] },
      { pic: 'houses', h: 86, x: 0.9, sink: 0.04 },
      { pic: 'sea-lion', h: 68, x: 0.4 },
      { pic: 'crab', h: 40, x: 0.1 },
    ],
    pass: [
      { things: [{ pic: 'cable-car', h: 52 }], to: 'right', t: 60, at: 0.2 },
      { things: [{ pic: 'gull', h: 32 }], to: 'right', t: 46, at: 0.42, y: 168, bob: true },
    ],
    over: 'fog',
  },
  'nepal-2026': {
    day: ['oklch(0.942 0.022 285)', 'oklch(0.955 0.028 60)'],
    night: ['oklch(0.2 0.026 285)', 'oklch(0.188 0.022 55)'],
    ink: ['oklch(0.52 0.065 300)', 'oklch(0.75 0.06 300)'],
    stand: [
      { pic: 'peaks', h: 132, x: 0.92, far: true, soft: [0.14, 0.14] },
      { pic: 'everest', h: 184, x: 0.595, phone: 0.5, far: true, sink: 0.08, soft: [0.3, 0.3] },
      { pic: 'stupa', h: 182, x: 0.775, phone: 0.76 },
      { pic: 'temple', h: 134, x: 0.925 },
      { pic: 'yak', h: 60, x: 0.605 },
      { pic: 'trekker', h: 88, x: 0.42 },
      { pic: 'prayer-wheel', h: 58, x: 0.1 },
    ],
    over: 'flags',
  },
  'sri-lanka-2026': {
    day: ['oklch(0.95 0.022 205)', 'oklch(0.955 0.034 122)'],
    night: ['oklch(0.198 0.022 215)', 'oklch(0.186 0.022 140)'],
    ink: ['oklch(0.47 0.06 172)', 'oklch(0.72 0.06 168)'],
    stand: [
      { pic: 'sigiriya', h: 146, x: 0.6, phone: 0.68, far: true, soft: [0.22, 0.22] },
      { pic: 'palm', h: 150, x: 0.885, flip: true },
      { pic: 'dagoba', h: 154, x: 0.785, phone: 0.78 },
      { pic: 'palm', h: 206, x: 0.945, phone: 0.95, sink: 0.02 },
      { pic: 'elephant', h: 88, x: 0.425 },
      { pic: 'leopard', h: 78, x: 0.1 },
    ],
    pass: [
      { things: [{ pic: 'tuk-tuk', h: 46 }, { pic: 'tuk-tuk', h: 46, gap: 22 }, { pic: 'tuk-tuk', h: 46, gap: 60 }], to: 'right', t: 60, at: 0.84 },
      { things: [{ pic: 'turtle', h: 46 }], to: 'left', t: 84, at: 0.44, y: 134, bob: true },
      { things: [{ pic: 'turtle', h: 30 }], to: 'left', t: 98, at: 0.3, y: 190, bob: true },
    ],
  },
};
