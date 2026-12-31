/**
 * Helpful things for pets with special needs, all based on what real vets and rehab nurses use.
 * `for` lists the needs from pets/care/special-needs.js that it suits.
 */
export const CARE_GEAR = {
  halo: {
    name: 'Bumper halo',
    price: 35,
    for: ['blind', 'both'],
    does: 'A soft ring touches things first, so no more bumped noses, and a braver walk.',
  },
  scent: {
    name: 'Scent markers',
    price: 20,
    for: ['blind', 'both'],
    does: 'A dab of a different smell by each thing. New rooms make sense right away.',
  },
  collar: {
    name: 'Buzz collar',
    price: 30,
    for: ['deaf', 'both'],
    does: 'A gentle buzz means “look at me”. It works from anywhere, and wakes them softly.',
  },
  tag: {
    name: '“Say hello first” tag',
    price: 10,
    for: ['deaf', 'blind', 'both', 'oneeye'],
    does: 'Friends and strangers know to go slowly, so there are fewer surprises.',
  },
  socks: {
    name: 'Grippy socks',
    price: 20,
    for: ['three', 'threef', 'wobbly'],
    does: 'No more sliding on smooth floors.',
  },
  harness: {
    name: 'Lift-and-help harness',
    price: 35,
    for: ['three', 'threef', 'wobbly', 'wheels'],
    does: 'A handle on the back lets you take some of the weight. They tire half as fast.',
  },
  ramp: {
    name: 'Little ramp',
    price: 30,
    for: ['three', 'threef', 'wobbly', 'wheels'],
    does: 'They walk up onto sofas and beds by themselves, with no jumping.',
  },
  tires: {
    name: 'All-terrain wheels',
    price: 35,
    for: ['wheels'],
    does: 'Chunky tires for grass, sand and snow. Full speed outdoors.',
  },
  dragbag: {
    name: 'Drag bag',
    price: 20,
    for: ['wheels'],
    does: 'A smooth sack for time out of the cart. It protects their legs and speeds up a good rest.',
  },
  goggles: {
    name: 'Eye goggles',
    price: 25,
    for: ['oneeye', 'blind', 'both'],
    does: 'Keeps wind, sand and twigs away from the eyes on trips.',
  },
};

/** How each need feels in play. Rates are per second of walking, from 0, rested, to 1, worn out. */
export const EVERYDAY = {
  tiring: { three: 0.03, threef: 0.036, wheels: 0.026, wobbly: 0.03 },
  /** Resting recovers this much per second. */
  recovery: 0.16,
  /** Seconds of rest once worn out. */
  breather: { shortest: 4, longest: 6 },
  /** Playing on while worn out goes at this share of the usual pace. */
  wornOutPace: 0.72,
  /** Chance per second. */
  slipChance: 0.09,
  bumpChance: 0.75,
  startleChance: 0.5,
  /** Pace on grass, sand and snow with ordinary cart wheels, and in rooms that are not mapped yet. */
  softGroundPace: 0.7,
  newPlacePace: 0.78,
  haloPace: 1.12,
  /** Each level of practice takes this much off tiredness, slips and bumps. */
  practiceHelps: 0.09,
  mostPractice: 5,
};

/** Practicing together: what it is called for each need. */
export const PRACTICE_NAMES = {
  deaf: 'Hand signal practice',
  blind: 'Follow the smell',
  both: 'Follow the smell',
  three: 'Water walking',
  threef: 'Water walking',
  wheels: 'Water walking',
  wobbly: 'Water walking',
  oneeye: 'Hello from the good side',
};
