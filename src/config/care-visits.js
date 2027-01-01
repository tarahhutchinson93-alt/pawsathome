/** The grooming salon and the vet clinic: where things stand, who works there and what they say. */
export const CARE_ROOM = { halfWidth: 7.6, wallZ: -4.4, backZ: -2.8, frontZ: 2.6 };

/** `top` is how high a pet stands on it. */
export const SALON = {
  tub: { x: -4.6, z: -1.7, top: 0.08 },
  table: { x: 0, z: -1.9, top: 0.46 },
  chair: { x: 4.4, z: -1.9, top: 0.34 },
  mirror: { x: 4.4, z: -4.3 },
  shelf: { x: -1.9, z: -4.25 },
};

export const VET = {
  desk: { x: -5, z: -3 },
  scale: { x: -1.9, z: -1.6, top: 0.09 },
  table: { x: 1.5, z: -1.9, top: 0.46 },
  xray: { x: 5.2, z: -2.7 },
  tank: { x: 6.6, z: 0.6 },
  bench: { x: -6.4, z: 0.5 },
};

export const GROOMER = { id: 'cCoco', breed: 'poodle', name: 'Coco', age: 40 };
export const DOCTOR = { id: 'cMaple', breed: 'golden', name: 'Dr. Maple', age: 60 };

/** How long the fur is left, shortest last. */
export const TRIMS = [
  { label: 'Full fluff', trim: 1, says: '{pet} is every bit as fluffy as nature intended.' },
  { label: 'Neat trim', trim: 0.65, says: 'A tidy trim. {pet} looks very smart.' },
  { label: 'Summer cut', trim: 0.35, says: 'Short and breezy. {pet} feels ten degrees cooler.' },
];

export const SPRITZES = [
  ['Lavender', 'like a sleepy garden'],
  ['Vanilla', 'like a warm biscuit'],
  ['Sea breeze', 'like a day at the beach, minus the sand'],
];

export const GROOMER_CHAT = [
  'Coco says {pet} is today’s best-behaved customer.',
  'Coco saved {pet} a warm towel.',
  'Coco has never seen ears this nice.',
];

export const DOCTOR_CHAT = [
  'Dr. Maple offers {pet} a treat before anything else. Always.',
  'Dr. Maple says hello to {pet} first, and then to you.',
  'Dr. Maple remembers exactly where {pet} likes to be scratched.',
];

/** Where each part shows up on the X-ray picture, as shares of its width and height. */
export const XRAY_PARTS = [
  { name: 'Tail', at: [0.16, 0.38] },
  { name: 'Ribs', at: [0.5, 0.5] },
  { name: 'Skull', at: [0.82, 0.32] },
  { name: 'Paw', at: [0.72, 0.86] },
];

/** Little cases for helping the doctor. The first choice is the right one. */
export const CASES = [
  {
    says: '{guest} has a muddy, sore paw.',
    choices: ['Wash it gently', 'Give it a hat', 'Play a drum'],
    thanks: 'Clean and comfy. {guest} gives a paw to prove it.',
  },
  {
    says: '{guest} is panting after a long run.',
    choices: ['Fresh cool water', 'A woolly sweater', 'Another long run'],
    thanks: '{guest} drinks the whole bowl and sighs happily.',
  },
  {
    says: '{guest} keeps scratching behind one ear.',
    choices: ['Look in the ear', 'Paint the other ear', 'Sing to it'],
    thanks: 'A bit of grass! Out it comes, and {guest} wags.',
  },
  {
    says: '{guest} feels shy about being here.',
    choices: ['Sit quietly nearby', 'Clap loudly', 'Pick them up at once'],
    thanks: '{guest} creeps over and leans on you.',
  },
];

/** Furniture a pet has to walk around: [x, z, turn, width, depth]. */
export const SALON_SOLID = [
  [SALON.tub.x, SALON.tub.z, 0, 2.3, 1.5],
  [SALON.table.x, SALON.table.z, 0, 2, 1.2],
  [SALON.chair.x, SALON.chair.z, 0, 1.5, 1.4],
  [-6.7, -3.8, 0, 0.8, 0.6],
];
export const VET_SOLID = [
  [VET.desk.x, VET.desk.z, 0, 2.2, 0.8],
  [VET.table.x, VET.table.z, 0, 2, 1.2],
  [VET.xray.x, VET.xray.z, -0.25, 1.9, 0.5],
  [VET.tank.x, VET.tank.z, 0, 0.7, 1.3],
  [VET.bench.x - 0.4, VET.bench.z, 0, 0.8, 2],
];

/** How many taps each part of a visit takes. */
export const TAPS = { scrub: 4, rinse: 3, dry: 3, brush: 4, teeth: 4 };
export const HEARTBEATS = 4;
export const XRAY_QUESTIONS = 3;
/** How far up a doctor’s stool lifts them behind the desk. */
export const STOOL_HEIGHT = 0.4;
