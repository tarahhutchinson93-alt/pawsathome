/** Paw print and nose print crafts: what you can make, and in which colors. */
export const CRAFT_OBJECTS = [
  ['frame', 'Framed picture'],
  ['plaque', 'Clay keepsake'],
  ['mug', 'Mug'],
  ['pot', 'Flower pot'],
  ['cushion', 'Cushion'],
  ['ornament', 'Hanging heart'],
];

/** Pretend paint that is safe for pets and washes off with water. */
export const CRAFT_PAINTS = [
  '#e0564c',
  '#f0803c',
  '#f2b134',
  '#6fae5a',
  '#3f9a8c',
  '#4a8fc4',
  '#8e79cf',
  '#ec7f9f',
  '#5b4336',
];
export const CRAFT_BASES = ['#fffaf0', '#f9d9dc', '#cfe6e4', '#f7e3b0', '#d9d3ee', '#cfe0bf'];

export const CRAFT_LIMITS = { kept: 60, onShelf: 9 };

/** Showing crafts around the house. Meters. */
export const CRAFT_DISPLAY = {
  wall: {
    sizes: [1.2, 1.7, 2.4],
    rows: [2.05, 1.45, 2.7],
    step: 0.3,
    lowest: 1.1,
    highest: 3.1,
    fromCorner: 0.45,
    flat: 0.05,
    ledge: 0.14,
    /** Points of a craft that have to be clear, from the middle of its underside. */
    corners: [
      [0, 0.19],
      [-0.2, 0.02],
      [0.2, 0.02],
      [-0.2, 0.37],
      [0.2, 0.37],
    ],
    lookFrom: 2.8,
    touching: 0.02,
  },
  furniture: {
    size: 0.95,
    edge: 0.24,
    step: 0.06,
    apart: 0.46,
    depths: [0, -0.08, 0.08, -0.16],
    feet: [
      [-0.13, 0],
      [0.13, 0],
      [0, -0.07],
      [0, 0.07],
    ],
    level: 0.02,
    lowest: 0.35,
    highest: 2.6,
    lookFrom: 3.2,
  },
  /** Furniture with a top to put things on, where no pet naps. */
  surfaces: [
    'craftshelf',
    'craftladder',
    'sideboard',
    'fire',
    'desk',
    'nightstand',
    'dresser',
    'vanity',
    'island',
    'blanketchest',
    'telly',
    'tank',
    'piano2',
    'oven',
    'pastrycase',
    'espresso',
    'wardrobe',
    'oaktable',
    'glasstable',
    'cafetable',
  ],
};

export const CRAFT_TIMING = {
  /** Seconds to tap Dip or Press before the pet does it by itself. */
  dip: 4,
  press: 4,
  mostPresses: 3,
};
