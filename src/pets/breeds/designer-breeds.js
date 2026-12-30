/**
 * A parti cocker, more breeds, and ready-made mixes that don't turn up every day
 */
import { clamp, lerp, noise, smoothstep } from '../../core/helpers.js';
import { BREEDS, mixColor, tabby } from './base-breeds.js';
import { BASE_BREEDS, mixedBreed, spotDistance } from './mixed-breeds.js';
import { BREED_GROUPS, blazeAmount, browDots, eyePatch, maskAmount } from './more-breeds.js';
import { BREED_WEIGHT_KG } from '../growth/life-stages.js';

export let DESIGNER_BREEDS;
export const DARK_BROWN = '#26232a';
export const hairGrain = (p, f = 30) => noise(p.x * f, p.y * f * 0.9, p.z * f * 0.87);
/* white strands falling over dark ears */ export const hairStrands = (p, q) =>
  smoothstep(
    0.12,
    0.5,
    Math.sin(p.z * 78 + p.x * 20 + noise(p.x * 7, p.y * 3, p.z * 7) * 4) * 0.8 +
      noise(p.x * 18, p.y * 3, p.z * 18) * 0.6,
  );
/* freckles a little bigger than the finest fur, so they read from across the room */ export const paintFreckles =
  (p, den = 0.6) => smoothstep(0.013, 0.0, spotDistance(p, 0.06, 0.01, 0.018, den));

export const partiPainter = (K, G) => (c, p, n, q, w) => {
  const f = clamp(w.head + w.cheek + w.muz * 0.25, 0, 1);
  const fr = smoothstep(0, 0.2, q.z);
  const e = (s) => {
    const x = q.x * s - 0.47;
    const y = q.y - 0.1;
    return smoothstep(0.34, 0.25, Math.hypot(x * (x < 0 ? 1.35 : 0.95), y * (y > 0 ? 0.8 : 0.92) - 0.02));
  };
  const t = (s) => smoothstep(0.24, 0.15, Math.hypot((q.x * s - 0.63) * 1.1, (q.y + 0.22) * 0.72));
  const pt = Math.max(e(1), e(-1) * 1.0, t(1), t(-1)) * fr;
  mixColor(c, G, f * pt * smoothstep(0.3, 0.42, q.y));
  mixColor(c, K, f * pt * smoothstep(0.44, 0.32, q.y) * 1.05);
  const low = smoothstep(0.5, 0.05, q.y);
  const st = hairStrands(p, q) * lerp(0.55, 1, smoothstep(-1.1, -0.4, q.y));
  mixColor(c, K, w.ear * clamp(low * (1 - 0.85 * st), 0, 1) * 1.05);
  const mz = clamp(w.muz * 1.2 + w.cheek * 0.7, 0, 1);
  const rn = smoothstep(-0.6, 0.1, hairGrain(p, 24));
  mixColor(
    c,
    K,
    mz *
      smoothstep(0.4, 0.24, Math.hypot(q.x * 1.15, (q.y + 0.5) * 0.9)) *
      smoothstep(0.5, 0.75, q.z) *
      lerp(0.55, 1, rn),
  );
  mixColor(c, K, mz * paintFreckles(p, 0.62));
  mixColor(c, '#eab0ac', w.muz * smoothstep(0.085, 0.04, Math.hypot(q.x + 0.17, (q.y + 0.43) * 1.1)) * 0.85);
  mixColor(c, K, (w.leg + w.paw) * paintFreckles(p, 0.1) * 0.5);
  mixColor(c, '#f1e6d2', w.paw * 0.7 + w.leg * smoothstep(0.12, 0.06, p.y) * 0.6);
};

export const withFriendlyLook = (o) => ({
  k: 'dog',
  ...o,
});

export const KITTEN_BASE = (o) => ({
  k: 'cat',
  ...o,
});

export const tanPoints = (c, p, n, q, w, T) => {
  mixColor(
    c,
    T,
    w.leg * smoothstep(0.24, 0.15, p.y) +
      w.paw +
      w.cheek * smoothstep(0.12, -0.15, q.y) * 0.9 +
      w.muz * smoothstep(0.1, 0.22, Math.abs(q.x)) +
      w.head * browDots(q) +
      w.body * smoothstep(0.55, 0.85, n.z) * smoothstep(0.18, 0.08, Math.abs(p.x)) * 0.8,
  );
};

export /* mixes with a name of their own. shape and coat can each lean on one parent */
const NAMED_MIXES = [
  [
    'pitmatian',
    'pitbull',
    'dalmatian',
    1,
    'a',
    'b',
    'Dalmatian Pit Bull',
    'Built like a pit, dotted like a domino',
    ['Domino', 'Pepper', 'Checkers'],
    {
      fur: 0.42,
      R: 1.12,
    },
  ],
  [
    'pitsky',
    'pitbull',
    'husky',
    2,
    'a',
    'b',
    'Pitsky',
    'Husky coat, pit bull hugs',
    ['Nova', 'Diesel', 'Echo'],
    {
      fur: 0.7,
      eye: '#8cc4ea',
      ear: 'half',
    },
  ],
  [
    'horgi',
    'corgi',
    'husky',
    3,
    'a',
    'b',
    'Horgi',
    'A husky seen from very far away',
    ['Loki', 'Pancake', 'Ziggy'],
    {
      eye: '#5b3217',
      eye2: '#8cc4ea',
      H: 0.25,
    },
  ],
  [
    'corgmat',
    'corgi',
    'dalmatian',
    4,
    'a',
    'b',
    'Corgi Dalmatian',
    'Short legs, plenty of polka dots',
    ['Dot', 'Sprinkle', 'Pogo'],
    {
      fur: 0.55,
      ct: 'smooth',
      H: 0.25,
    },
  ],
  [
    'dalmadood',
    'dalmatian',
    'poodle',
    5,
    'b',
    'a',
    'Dalmadoodle',
    'Spots that went curly',
    ['Oreo', 'Scribble', 'Freckle'],
    {
      ct: 'curl',
      curl: 1,
      fur: 1.05,
      puff: 0,
      tail: 'plain',
      tf: 1.1,
      H: 0.42,
    },
  ],
  [
    'pomsky',
    'pom',
    'husky',
    6,
    'a',
    'b',
    'Pomsky',
    'Pocket wolf',
    ['Kodi', 'Luna', 'Blizzard'],
    {
      eye: '#8cc4ea',
      H: 0.29,
      L: 0.43,
      fur: 1.3,
    },
  ],
  [
    'goberian',
    'golden',
    'husky',
    7,
    'a',
    'b',
    'Goberian',
    'Sunny nature, snowy coat',
    ['Koda', 'Juno', 'Aspen'],
    {
      ct: 'silky',
      wave: 0.2,
      fur: 1.15,
      eye: '#8cc4ea',
      ear: 'half',
    },
  ],
  [
    'shepsky',
    'gsd',
    'husky',
    8,
    'a',
    'a',
    'Shepsky',
    'Guards the house, then sings about it',
    ['Ranger', 'Skye', 'Odin'],
    {
      eye: '#4a2a12',
      eye2: '#8cc4ea',
    },
  ],
  [
    'chiweenie',
    'chi',
    'dachs',
    9,
    'b',
    'b',
    'Chiweenie',
    'Long story, short legs',
    ['Frankie', 'Peanut', 'Olive'],
    {
      ear: 'up',
      earL: 1.25,
      H: 0.215,
      L: 0.6,
    },
  ],
  [
    'puggle',
    'pug',
    'beagle',
    10,
    'b',
    'a',
    'Puggle',
    'Follows the nose, wrinkles the forehead',
    ['Bagel', 'Nugget', 'Toby'],
    {
      sn: 0.68,
    },
  ],
  ['frug', 'frenchie', 'pug', 11, 'a', 'b', 'Frug', 'Snores in stereo', ['Dumpling', 'Waffle', 'Bean'], {}],
  [
    'jackchi',
    'jack',
    'chi',
    12,
    'b',
    'a',
    'Jack Chi',
    'Tiny, spring-loaded',
    ['Zip', 'Tinker', 'Bubbles'],
    {},
  ],
  [
    'dorgi',
    'dachs',
    'corgi',
    13,
    'a',
    'b',
    'Dorgi',
    'Royal family approved',
    ['Berry', 'Muffin', 'Truffle'],
    {
      fur: 0.75,
      H: 0.225,
    },
  ],
  [
    'bernedood',
    'berner',
    'poodle',
    14,
    'a',
    'a',
    'Bernedoodle',
    'A tricolor teddy bear',
    ['Moose', 'Hazel', 'Teddy'],
    {
      ct: 'curl',
      curl: 1,
      fur: 1.5,
      puff: 0,
      ft: {
        muz: 1.7,
        ear: 1.2,
        tail: 1.3,
      },
    },
  ],
  [
    'aussied',
    'aussie',
    'poodle',
    15,
    'a',
    'a',
    'Aussiedoodle',
    'Marbled mop with a plan',
    ['Marble', 'River', 'Sage'],
    {
      ct: 'curl',
      curl: 1,
      fur: 1.4,
      puff: 0,
      ear: 'flop',
      tail: 'plain',
      tf: 1.3,
      eye: '#6b3f1f',
      eye2: '#6fb4e2',
      ft: {
        muz: 1.7,
        ear: 1.2,
        tail: 1.3,
      },
    },
  ],
  [
    'cockapoo',
    'cocker',
    'poodle',
    16,
    'a',
    'a',
    'Cockapoo',
    'Bounces, curls, repeats',
    ['Honey', 'Bramble', 'Archie'],
    {
      ct: 'curl',
      curl: 1,
      fur: 1.45,
      puff: 0,
      ft: {
        muz: 1.7,
        ear: 1.4,
        tail: 1.3,
      },
      tail: 'plain',
      tf: 1.2,
    },
  ],
  [
    'borador',
    'collie',
    'lab',
    17,
    'b',
    'a',
    'Borador',
    'Fetches the ball, then files it',
    ['Jet', 'Meg', 'Finn'],
    {
      ct: 'smooth',
      fur: 0.75,
      ear: 'flop',
    },
  ],
  [
    'sheprador',
    'gsd',
    'lab',
    18,
    'b',
    'a',
    'Sheprador',
    'Everybody’s best friend',
    ['Sam', 'Sadie', 'Rex'],
    {
      ear: 'half',
      fur: 0.75,
    },
  ],
  [
    'bassador',
    'basset',
    'lab',
    19,
    'a',
    'b',
    'Bassador',
    'A labrador, lowered',
    ['Biscuit', 'Gravy', 'Otis'],
    {
      H: 0.26,
    },
  ],
  [
    'minuet',
    'munch',
    'persian',
    20,
    'a',
    'b',
    'Minuet',
    'Persian fluff on Munchkin legs',
    ['Waltz', 'Minnie', 'Truffle'],
    {
      H: 0.225,
      fur: 1.5,
    },
  ],
  [
    'genetta',
    'munch',
    'bengal',
    21,
    'a',
    'b',
    'Genetta',
    'A very small leopard',
    ['Tiki', 'Jungle', 'Fig'],
    {
      H: 0.225,
    },
  ],
  [
    'bambino',
    'munch',
    'sphynx',
    22,
    'a',
    'b',
    'Bambino',
    'Bald, short and thrilled about it',
    ['Gnocchi', 'Bambi', 'Olive'],
    {
      H: 0.22,
      fur: 0.1,
      earL: 1.3,
      ct: 'smooth',
    },
  ],
  [
    'ragamese',
    'ragdoll',
    'siamese',
    23,
    'a',
    'b',
    'Ragamese',
    'Floppy, but with commentary',
    ['Indie', 'Pearl', 'Sookie'],
    {
      fur: 1.05,
    },
  ],
  [
    'highfold',
    'fold',
    'persian',
    24,
    'a',
    'b',
    'Highland Fold',
    'A fluffy owl',
    ['Bonnie', 'Angus', 'Heather'],
    {
      fold: 1,
      fur: 1.45,
      ct: 'silky',
      wave: 0.14,
    },
  ],
  [
    'tuxcoon',
    'coon',
    'tuxedo',
    25,
    'a',
    'b',
    'Tuxedo Maine Coon',
    'Black tie, lion’s mane',
    ['Winston', 'Gatsby', 'Domino'],
    {
      ct: 'silky',
      wave: 0.14,
      fur: 1.5,
      tf: 1.7,
      ft: {
        chest: 1.7,
        tail: 1.7,
        belly: 1.4,
        cheek: 1.3,
      },
    },
  ],
  [
    'torcoon',
    'coon',
    'tortie',
    26,
    'a',
    'b',
    'Tortie Maine Coon',
    'A bonfire in a fur coat',
    ['Ember', 'Autumn', 'Hazel'],
    {
      ct: 'silky',
      wave: 0.14,
      fur: 1.45,
      tf: 1.7,
      ft: {
        chest: 1.7,
        tail: 1.7,
        belly: 1.4,
        cheek: 1.3,
      },
    },
  ],
  [
    'calrex',
    'devon',
    'calico',
    27,
    'a',
    'b',
    'Calico Rex',
    'Patchwork, slightly crinkled',
    ['Quilt', 'Poppy', 'Marmalade'],
    {
      ct: 'curl',
      curl: 1,
      fur: 0.6,
    },
  ],
  [
    'bengmese',
    'bengal',
    'siamese',
    28,
    'a',
    'a',
    'Bengal Siamese',
    'Spots and a lot to say',
    ['Rumble', 'Suki', 'Topaz'],
    {
      eye: '#5ab4f0',
    },
  ],
  [
    'russim',
    'rblue',
    'siamese',
    29,
    'b',
    'a',
    'Blue Siamese Mix',
    'Silver velvet, blue eyes',
    ['Misty', 'Pewter', 'Ivy'],
    {
      eye: '#5ab4f0',
    },
  ],
];

/** Runs once at start-up, in the order listed in app/features.js. */
const moreBreedWeightKg = {
  cockerp: 13,
  cockerr: 13,
  rottie: 50,
  dobie: 38,
  dane: 64,
  samoyed: 26,
  pom: 3,
  shih: 6.5,
  maltese: 3.4,
  boston: 9,
  whippet: 14,
  basset: 27,
  papillon: 4,
  sharpei: 25,
  basenji: 10,
  sphynx: 4.2,
  fold: 4.6,
  devon: 3.6,
  norsk: 7,
  van: 6,
  abys: 4,
  birman: 5,
  orient: 4,
  savan: 7.5,
  manx: 5,
};

export function setup() {
  DESIGNER_BREEDS = {
    cockerp: withFriendlyLook({
      ...BREEDS.cocker,
      n: 'Parti-color Cocker Spaniel',
      d: 'Eye patches, freckles and one blue eye',
      names: ['Domino', 'Patches', 'Oreo'],
      c: '#fffaf0',
      eye: '#5a3018',
      eye2: '#a9d0ea',
      nose2: '#e7a5a8',
      paint: partiPainter(DARK_BROWN, '#8b858c'),
    }),
    cockerr: withFriendlyLook({
      ...BREEDS.cocker,
      n: 'Red parti Cocker Spaniel',
      d: 'Copper patches and a face full of freckles',
      names: ['Copper', 'Ginger', 'Penny'],
      c: '#fffaf0',
      eye: '#6b4320',
      nose2: '#e7a5a8',
      paint: partiPainter('#a5562a', '#d9a070'),
    }),
    rottie: withFriendlyLook({
      n: 'Rottweiler',
      d: 'Leans on people he likes. Likes everyone',
      names: ['Bear', 'Roxy', 'Tank'],
      ear: 'flop',
      earL: 0.68,
      earY: 0.08,
      tail: 'stub',
      H: 0.44,
      L: 0.56,
      R: 1.2,
      hs: 1.06,
      sn: 0.9,
      sw: 1.22,
      cheek: 1.1,
      ct: 'smooth',
      fur: 0.5,
      c: '#1f1c1d',
      eye: '#3a200f',
      paint(c, p, n, q, w) {
        tanPoints(c, p, n, q, w, '#a85f2c');
      },
    }),
    dobie: withFriendlyLook({
      n: 'Doberman',
      d: 'Elegant bodyguard, secret lap dog',
      names: ['Duke', 'Raven', 'Zeus'],
      ear: 'half',
      earL: 1.05,
      tail: 'plain',
      tf: 0.7,
      H: 0.5,
      L: 0.54,
      R: 0.95,
      slim: 0.94,
      sn: 1.35,
      sw: 0.95,
      ct: 'smooth',
      fur: 0.38,
      c: '#211d1e',
      eye: '#4a2a12',
      paint(c, p, n, q, w) {
        tanPoints(c, p, n, q, w, '#a4602f');
      },
    }),
    dane: withFriendlyLook({
      n: 'Great Dane',
      d: 'Thinks sofas are for one. That one',
      names: ['Moose', 'Dottie', 'Apollo'],
      ear: 'flop',
      earL: 0.7,
      earY: 0.08,
      tail: 'plain',
      tf: 0.85,
      H: 0.52,
      L: 0.6,
      R: 1.02,
      slim: 0.95,
      sn: 1.3,
      sw: 1.15,
      jowl: 1,
      ct: 'smooth',
      fur: 0.38,
      c: '#f7f4ee',
      eye: '#6d8fa8',
      paint(c, p, n, q, w) {
        const m = noise(p.x * 7 + 2, p.y * 8, p.z * 7 + 1) + noise(p.x * 17, p.y * 15, p.z * 16) * 0.35;
        mixColor(c, '#26252a', (w.body + w.neck * 0.6 + w.leg * 0.8 + w.tail) * smoothstep(0.16, 0.24, m));
        mixColor(
          c,
          '#26252a',
          w.ear * 0.95 +
            (w.head + w.cheek * 0.6) * smoothstep(0.02, 0.12, m + 0.05) * (1 - blazeAmount(q, 0.13)),
        );
      },
    }),
    samoyed: withFriendlyLook({
      n: 'Samoyed',
      d: 'A smiling snowdrift',
      names: ['Yuki', 'Nimbus', 'Alaska'],
      ear: 'up',
      earL: 0.92,
      tail: 'curl',
      tf: 1.7,
      H: 0.41,
      L: 0.52,
      R: 1.1,
      sn: 0.98,
      cheek: 1.12,
      ct: 'plush',
      fur: 1.5,
      ft: {
        chest: 1.35,
        tail: 1.4,
        cheek: 1.2,
      },
      c: '#fffdf7',
      eye: '#2b170c',
      paint(c, p, n, q, w) {
        mixColor(c, '#f2e6d2', w.ear * 0.5 + w.body * smoothstep(0.5, 1, n.y) * 0.25 + w.muz * 0.15);
      },
    }),
    pom: withFriendlyLook({
      n: 'Pomeranian',
      d: 'A dandelion that barks',
      names: ['Mango', 'Tinker', 'Fizz'],
      ear: 'up',
      earL: 0.72,
      tail: 'curl',
      tf: 1.5,
      H: 0.24,
      L: 0.38,
      R: 1.05,
      hs: 0.98,
      sn: 0.55,
      cheek: 1.18,
      eyeB: 1.06,
      ct: 'plush',
      fur: 1.75,
      ft: {
        chest: 1.35,
        cheek: 1.3,
        tail: 1.4,
      },
      c: '#e5964a',
      eye: '#26140b',
      paint(c, p, n, q, w) {
        mixColor(
          c,
          '#f7cf95',
          w.muz * 0.7 +
            (w.neck + w.body) * smoothstep(0.2, 0.8, n.z) * 0.7 +
            w.body * smoothstep(0, -0.7, n.y) * 0.7 +
            w.tail * 0.6 +
            w.paw * 0.5,
        );
      },
    }),
    shih: withFriendlyLook({
      n: 'Shih Tzu',
      d: 'Small, silky, sits like royalty',
      names: ['Bao', 'Lulu', 'Gizmo'],
      ear: 'flop',
      earL: 1.1,
      tail: 'curl',
      tf: 1.4,
      H: 0.25,
      L: 0.46,
      R: 1.05,
      hs: 1.08,
      sn: 0.4,
      cheek: 1.15,
      eyeB: 1.08,
      ct: 'silky',
      wave: 0.2,
      fur: 1.45,
      ft: {
        ear: 1.6,
        muz: 2.4,
        cheek: 1.5,
        head: 1.3,
        belly: 1.5,
        leg: 1.5,
        tail: 1.8,
      },
      c: '#fffaf2',
      eye: '#2a160c',
      paint(c, p, n, q, w) {
        const T = '#b98350';
        const m = noise(p.x * 3.6 + 1, p.y * 4, p.z * 5 + 4);
        mixColor(c, T, w.ear + (w.head + w.cheek * 0.4) * (1 - blazeAmount(q, 0.15)) * 0.9);
        mixColor(c, T, w.body * smoothstep(0, 0.08, m) * smoothstep(-0.3, 0.1, n.y));
      },
    }),
    maltese: withFriendlyLook({
      n: 'Maltese',
      d: 'Two kilos of silk and confidence',
      names: ['Pearl', 'Snowy', 'Lily'],
      ear: 'flop',
      earL: 1.05,
      tail: 'curl',
      tf: 1.4,
      H: 0.235,
      L: 0.42,
      R: 0.92,
      sn: 0.62,
      eyeB: 1.06,
      ct: 'silky',
      wave: 0.1,
      fur: 1.6,
      ft: {
        ear: 1.7,
        muz: 2.3,
        cheek: 1.5,
        head: 1.3,
        belly: 1.6,
        leg: 1.5,
        tail: 1.8,
      },
      c: '#fffefa',
      eye: '#1f110a',
      paint(c, p, n, q, w) {
        mixColor(c, '#f3e6d4', w.ear * 0.35);
      },
    }),
    boston: withFriendlyLook({
      n: 'Boston Terrier',
      d: 'Always dressed for dinner',
      names: ['Tux', 'Olive', 'Moxie'],
      ear: 'up',
      earL: 0.95,
      ew: 1.05,
      tail: 'stub',
      tf: 0.7,
      H: 0.34,
      L: 0.44,
      R: 1,
      hs: 1.06,
      sn: 0.4,
      sw: 1.12,
      cheek: 1.1,
      eyeB: 1.12,
      ct: 'smooth',
      fur: 0.38,
      c: '#242024',
      eye: '#2a160c',
      paint(c, p, n, q, w) {
        mixColor(
          c,
          '#fffdf8',
          w.muz +
            w.head * blazeAmount(q, 0.13) +
            (w.neck + w.body) * smoothstep(0.25, 0.7, n.z) * smoothstep(0.22, 0.1, Math.abs(p.x)) +
            w.paw +
            w.leg * smoothstep(0.16, 0.1, p.y) * (p.z > 0 ? 1 : 0.4),
        );
      },
    }),
    whippet: withFriendlyLook({
      n: 'Whippet',
      d: 'Fastest dog on the sofa',
      names: ['Dash', 'Willow', 'Comet'],
      ear: 'half',
      earL: 0.7,
      earY: 0.02,
      tail: 'plain',
      tf: 0.65,
      H: 0.46,
      L: 0.53,
      R: 0.9,
      slim: 0.86,
      hs: 0.9,
      sn: 1.4,
      sw: 0.82,
      ct: 'smooth',
      fur: 0.35,
      c: '#c8a07a',
      eye: '#3a2010',
      paint(c, p, n, q, w) {
        mixColor(
          c,
          '#6b513d',
          (w.body + w.leg * 0.6 + w.neck) *
            smoothstep(
              0.2,
              0.7,
              Math.sin(p.z * 52 + Math.sin(p.y * 15) * 1.6 + noise(p.x * 12, p.y * 9, p.z * 12) * 4),
            ) *
            0.6,
        );
        mixColor(
          c,
          '#fffaf1',
          (w.neck + w.body) * smoothstep(0.2, 0.7, n.z) + w.paw + w.muz * 0.6 + w.head * blazeAmount(q, 0.07),
        );
      },
    }),
    basset: withFriendlyLook({
      n: 'Basset Hound',
      d: 'Ears first, legs later',
      names: ['Droopy', 'Mabel', 'Hank'],
      ear: 'flop',
      earL: 1.5,
      earY: -0.1,
      ew: 1.25,
      tail: 'plain',
      tf: 0.9,
      H: 0.235,
      L: 0.68,
      R: 1.14,
      hs: 1.08,
      sn: 1.18,
      sw: 1.16,
      jowl: 1,
      ct: 'smooth',
      fur: 0.45,
      c: '#fffaf1',
      eye: '#4a2a14',
      paint(c, p, n, q, w) {
        const m = noise(p.x * 3 + 1, p.y * 3.5, p.z * 4.6 + 2);
        mixColor(c, '#a9642f', w.ear + (w.head + w.cheek * 0.6) * (1 - blazeAmount(q, 0.12)));
        mixColor(c, '#2b2320', w.body * smoothstep(-0.25, 0.2, n.y) * smoothstep(-0.02, 0.08, m + 0.12));
        mixColor(
          c,
          '#a9642f',
          w.body * smoothstep(-0.15, 0.1, n.y) * smoothstep(0.05, -0.06, m) * 0.8 +
            w.tail * smoothstep(0.52, 0.42, p.y),
        );
      },
    }),
    papillon: withFriendlyLook({
      n: 'Papillon',
      d: 'Wears butterflies for ears',
      names: ['Fleur', 'Pippin', 'Mimi'],
      ear: 'up',
      earL: 1.45,
      ew: 1.35,
      tail: 'curl',
      tf: 1.4,
      H: 0.29,
      L: 0.43,
      R: 0.88,
      sn: 0.72,
      eyeB: 1.06,
      ct: 'silky',
      wave: 0.15,
      fur: 1,
      ft: {
        ear: 2,
        chest: 1.8,
        tail: 2.2,
        leg: 1.2,
      },
      c: '#fffaf1',
      eye: '#2a160c',
      paint(c, p, n, q, w) {
        const T = '#7a4526';
        const m = noise(p.x * 3.4 + 6, p.y * 4, p.z * 5);
        mixColor(c, T, w.ear + (w.head + w.cheek * 0.5) * (1 - blazeAmount(q, 0.17)));
        mixColor(c, T, w.body * smoothstep(0.06, 0.13, m) * smoothstep(-0.3, 0.1, n.y));
      },
    }),
    sharpei: withFriendlyLook({
      n: 'Shar-Pei',
      d: 'Came with extra skin, just in case',
      names: ['Wrinkles', 'Mochi', 'Boba'],
      ear: 'half',
      earL: 0.5,
      ew: 0.85,
      tail: 'curl',
      tf: 0.7,
      H: 0.37,
      L: 0.5,
      R: 1.12,
      hs: 1.1,
      sn: 0.85,
      sw: 1.35,
      cheek: 1.18,
      jowl: 1,
      ct: 'smooth',
      fur: 0.42,
      c: '#c99a63',
      eye: '#3a200f',
      paint(c, p, n, q, w) {
        mixColor(
          c,
          '#8a6238',
          (w.head * smoothstep(0.25, 0.6, q.z) +
            w.neck +
            w.cheek * 0.5 +
            w.body * smoothstep(0.1, 0.25, p.z) * 0.6) *
            smoothstep(
              0.55,
              0.9,
              Math.sin(p.y * 85 + Math.sin(p.x * 26) * 1.5 + noise(p.x * 9, p.y * 9, p.z * 9) * 2.4),
            ) *
            0.55,
        );
        mixColor(c, '#7a5636', w.muz * 0.7);
      },
    }),
    basenji: withFriendlyLook({
      n: 'Basenji',
      d: 'Doesn’t bark. Has other ways',
      names: ['Zuri', 'Kito', 'Amara'],
      ear: 'up',
      earL: 1,
      tail: 'curl',
      tf: 0.75,
      H: 0.42,
      L: 0.45,
      R: 0.92,
      slim: 0.94,
      sn: 1,
      ct: 'smooth',
      fur: 0.38,
      c: '#c3672f',
      eye: '#3a200f',
      paint(c, p, n, q, w) {
        mixColor(
          c,
          '#fffaf1',
          w.paw +
            w.leg * smoothstep(0.15, 0.09, p.y) +
            w.muz * 0.95 +
            w.head * blazeAmount(q, 0.1) +
            (w.neck + w.body) * smoothstep(0.2, 0.7, n.z) +
            w.body * smoothstep(-0.4, -0.8, n.y) +
            w.tail * smoothstep(0.62, 0.7, p.y),
        );
      },
    }),
    /* cats */
    sphynx: KITTEN_BASE({
      n: 'Sphynx',
      d: 'No coat. Will borrow yours',
      names: ['Nefer', 'Peach', 'Velvet'],
      earL: 1.38,
      H: 0.375,
      L: 0.5,
      R: 1.02,
      slim: 0.95,
      hs: 0.98,
      sn: 1,
      cheek: 1.12,
      eyeB: 1.08,
      tf: 0.6,
      ct: 'smooth',
      fur: 0.1,
      c: '#e6b7a4',
      eye: '#7fc0d6',
      nose: '#d98a86',
      paint(c, p, n, q, w) {
        const f = smoothstep(0.6, 0.95, Math.sin(p.y * 70 + noise(p.x * 8, p.y * 7, p.z * 8) * 5));
        mixColor(
          c,
          '#b9826f',
          (w.head * smoothstep(0.15, 0.5, q.y) +
            w.neck +
            w.body * smoothstep(0, 0.3, Math.abs(p.z)) * 0.6 +
            w.leg * smoothstep(0.12, 0.3, p.y) * 0.6) *
            f *
            0.5,
        );
        mixColor(
          c,
          '#a98f8c',
          w.body *
            smoothstep(0.1, 0.2, noise(p.x * 3.6 + 2, p.y * 4, p.z * 4)) *
            smoothstep(-0.2, 0.3, n.y) *
            0.45 +
            w.ear * 0.25,
        );
      },
    }),
    fold: KITTEN_BASE({
      n: 'Scottish Fold',
      d: 'An owl who happens to be a cat',
      names: ['Hamish', 'Isla', 'Biscuit'],
      fold: 1,
      earL: 0.6,
      hs: 1.1,
      H: 0.35,
      L: 0.5,
      R: 1.12,
      sn: 0.72,
      cheek: 1.22,
      eyeB: 1.12,
      tf: 1.15,
      ct: 'plush',
      fur: 0.95,
      c: '#a7adb6',
      eye: '#e0a02e',
      paint(c, p, n, q, w) {
        tabby(c, p, q, w, '#7b818c');
        mixColor(c, '#f2f1ee', w.muz + (w.neck + w.body) * smoothstep(0.3, 0.8, n.z) * 0.7 + w.paw * 0.5);
      },
    }),
    devon: KITTEN_BASE({
      n: 'Devon Rex',
      d: 'Part cat, part pixie, all curls',
      names: ['Pixie', 'Merlin', 'Figgy'],
      earL: 1.4,
      H: 0.385,
      L: 0.48,
      R: 0.92,
      slim: 0.9,
      hs: 0.98,
      sn: 0.75,
      cheek: 1.18,
      eyeB: 1.12,
      tf: 0.7,
      ct: 'curl',
      curl: 1,
      fur: 0.6,
      c: '#8c7566',
      eye: '#b9c44a',
      paint(c, p, n, q, w) {
        tabby(c, p, q, w, '#5a473d');
        mixColor(c, '#efe3d3', w.muz * 0.7 + w.body * smoothstep(0, -0.7, n.y) * 0.6);
      },
    }),
    norsk: KITTEN_BASE({
      n: 'Norwegian Forest Cat',
      d: 'Dressed for a blizzard, prefers the radiator',
      names: ['Astrid', 'Magnus', 'Saga'],
      earL: 1.25,
      H: 0.41,
      L: 0.57,
      R: 1.12,
      sn: 1.12,
      tf: 1.8,
      ct: 'silky',
      wave: 0.12,
      fur: 1.55,
      ft: {
        chest: 1.8,
        tail: 1.7,
        belly: 1.4,
        cheek: 1.25,
      },
      c: '#6f665e',
      eye: '#9ab84a',
      paint(c, p, n, q, w) {
        tabby(c, p, q, w, '#2f2a27');
        mixColor(
          c,
          '#fffaf2',
          w.muz +
            (w.neck + w.body) * smoothstep(0.15, 0.7, n.z) +
            w.body * smoothstep(-0.1, -0.7, n.y) +
            w.paw +
            w.leg * smoothstep(0.14, 0.08, p.y) +
            w.cheek * smoothstep(-0.05, -0.45, q.y) +
            w.head * blazeAmount(q, 0.09),
        );
      },
    }),
    van: KITTEN_BASE({
      n: 'Turkish Van',
      d: 'The one cat who likes a swim',
      names: ['Mira', 'Pasha', 'Coral'],
      H: 0.4,
      L: 0.56,
      R: 1.05,
      sn: 1.05,
      earL: 1.08,
      tf: 1.6,
      ct: 'silky',
      wave: 0.1,
      fur: 1.15,
      ft: {
        chest: 1.4,
        tail: 1.7,
      },
      c: '#fffcf5',
      eye: '#e0a02e',
      eye2: '#6fb8e8',
      paint(c, p, n, q, w) {
        mixColor(
          c,
          '#c0713a',
          w.tail + w.ear * 0.85 + w.head * (1 - blazeAmount(q, 0.14)) * smoothstep(0.15, 0.4, q.y),
        );
        mixColor(c, '#9a5526', w.tail * smoothstep(0.4, 0.9, Math.sin(p.y * 60)) * 0.5);
      },
    }),
    abys: KITTEN_BASE({
      n: 'Abyssinian',
      d: 'Warm as toast, never sits still',
      names: ['Saffron', 'Cairo', 'Amber'],
      earL: 1.25,
      H: 0.4,
      L: 0.5,
      R: 0.92,
      slim: 0.92,
      sn: 1.08,
      tf: 0.9,
      ct: 'smooth',
      fur: 0.6,
      c: '#b87440',
      eye: '#a6b83e',
      paint(c, p, n, q, w) {
        mixColor(
          c,
          '#5e3b22',
          (w.body + w.neck + w.head) *
            smoothstep(-0.1, 0.5, hairGrain(p, 34)) *
            smoothstep(-0.4, 0.4, n.y) *
            0.55 +
            w.tail * smoothstep(0.75, 0.85, p.y),
        );
        mixColor(c, '#e2a56c', w.body * smoothstep(-0.1, -0.7, n.y) + w.muz * 0.5 + w.leg * 0.3);
        mixColor(c, '#4a2e1c', w.head * Math.max(eyePatch(q, 1, 0.27), eyePatch(q, -1, 0.27)) * 0.5);
      },
    }),
    birman: KITTEN_BASE({
      n: 'Birman',
      d: 'White gloves, soft voice, good manners',
      names: ['Mei', 'Sable', 'Orchid'],
      H: 0.375,
      L: 0.55,
      R: 1.08,
      cheek: 1.1,
      tf: 1.5,
      ct: 'silky',
      wave: 0.14,
      fur: 1.4,
      ft: {
        chest: 1.5,
        tail: 1.6,
        belly: 1.3,
      },
      c: '#f0dcc0',
      eye: '#4f9fe6',
      paint(c, p, n, q, w) {
        const B = '#5c4238';
        mixColor(
          c,
          B,
          w.ear * 0.95 +
            w.tail * 0.95 +
            w.leg * smoothstep(0.3, 0.12, p.y) * 0.9 +
            (w.head + w.cheek) * maskAmount(q, 0.75) * 0.95 +
            w.muz * 0.9,
        );
        mixColor(c, '#fffdf8', w.paw + w.leg * smoothstep(0.1, 0.06, p.y));
      },
    }),
    orient: KITTEN_BASE({
      n: 'Oriental Shorthair',
      d: 'All ears, all opinions',
      names: ['Kiko', 'Ebony', 'Jazz'],
      earL: 1.48,
      H: 0.42,
      L: 0.55,
      R: 0.86,
      slim: 0.86,
      hs: 0.92,
      sn: 1.4,
      sw: 0.9,
      cheek: 0.92,
      tf: 0.75,
      ct: 'smooth',
      fur: 0.45,
      c: '#5a3a2a',
      eye: '#74c05a',
      paint(c, p, n, q, w) {
        mixColor(c, '#7a523c', w.body * smoothstep(0.2, -0.7, n.y) * 0.5 + w.muz * 0.3);
      },
    }),
    savan: KITTEN_BASE({
      n: 'Savannah',
      d: 'Long legs, high shelves, no fear',
      names: ['Zola', 'Kesi', 'Safari'],
      earL: 1.42,
      H: 0.45,
      L: 0.56,
      R: 0.94,
      slim: 0.92,
      hs: 0.94,
      sn: 1.12,
      tf: 0.9,
      ct: 'smooth',
      fur: 0.5,
      c: '#d6a765',
      eye: '#c0b23c',
      paint(c, p, n, q, w) {
        mixColor(
          c,
          '#33241c',
          (w.body + w.leg + w.neck * 0.7 + w.tail) *
            smoothstep(0.006, -0.006, spotDistance(p, 0.085, 0.02, 0.034, 0.9)),
        );
        tabby(
          c,
          p,
          q,
          {
            body: 0,
            leg: 0,
            tail: 0,
            head: w.head,
            cheek: w.cheek,
          },
          '#33241c',
        );
        mixColor(
          c,
          '#fbeed8',
          w.muz + w.body * smoothstep(-0.2, -0.8, n.y) + w.cheek * smoothstep(-0.2, -0.5, q.y),
        );
        mixColor(c, '#33241c', w.muz * 0.0 + w.tail * smoothstep(0.78, 0.86, p.y));
      },
    }),
    manx: KITTEN_BASE({
      n: 'Manx',
      d: 'No tail, no problem',
      names: ['Bobbin', 'Stubbs', 'Clover'],
      tail: 'stub',
      H: 0.37,
      L: 0.47,
      R: 1.16,
      hs: 1.05,
      cheek: 1.18,
      ct: 'plush',
      fur: 0.95,
      c: '#d88f45',
      eye: '#c9a63a',
      paint(c, p, n, q, w) {
        tabby(c, p, q, w, '#a85f22');
        mixColor(
          c,
          '#fffaf0',
          w.muz +
            (w.neck + w.body) * smoothstep(0.2, 0.7, n.z) +
            w.paw +
            w.body * smoothstep(-0.2, -0.7, n.y),
        );
      },
    }),
  };
  Object.assign(BREEDS, DESIGNER_BREEDS);
  Object.assign(BASE_BREEDS, DESIGNER_BREEDS);
  Object.assign(BREED_WEIGHT_KG, moreBreedWeightKg);
  /* mixes with a name of their own. shape and coat can each lean on one parent */
  {
    const O = {};
    for (const [id, a, b, s, w, c, n, d, names, x] of NAMED_MIXES) {
      O[id] = {
        ...mixedBreed('mix:' + a + ':' + b + ':' + s + ':' + w + ':' + c),
        n,
        d,
        names,
        ...x,
      };
      BREED_WEIGHT_KG[id] =
        (w === 'a'
          ? 0.68 * BREED_WEIGHT_KG[a] + 0.32 * BREED_WEIGHT_KG[b]
          : 0.32 * BREED_WEIGHT_KG[a] + 0.68 * BREED_WEIGHT_KG[b]) || 10;
    }
    Object.assign(BREEDS, O);
    Object.assign(BASE_BREEDS, O);
    BREED_WEIGHT_KG.pomsky = 8;
  }
  {
    const add = (n, l) => BREED_GROUPS.find((g) => g[0] === n)[1].push(...l);
    BREED_GROUPS.find((g) => g[0] === 'Spaniels')[1].splice(1, 0, 'cockerp', 'cockerr');
    add('Herders and workers', ['samoyed', 'rottie', 'dobie', 'dane']);
    add('Hounds and terriers', ['basset', 'whippet', 'basenji', 'boston']);
    add('Bullies, boxers and spots', ['sharpei']);
    add('Shorthair cats', ['sphynx', 'fold', 'devon', 'abys', 'orient', 'savan', 'manx']);
    add('Longhair cats', ['norsk', 'van', 'birman']);
    BREED_GROUPS.splice(
      BREED_GROUPS.findIndex((g) => g[0] === 'Shorthair cats'),
      0,
      ['Little companions', ['pom', 'shih', 'maltese', 'papillon']],
      ['Unusual dog mixes', NAMED_MIXES.filter((m) => BASE_BREEDS[m[0]].k === 'dog').map((m) => m[0])],
    );
    BREED_GROUPS.push([
      'Unusual cat mixes',
      NAMED_MIXES.filter((m) => BASE_BREEDS[m[0]].k === 'cat').map((m) => m[0]),
    ]);
  }
}
