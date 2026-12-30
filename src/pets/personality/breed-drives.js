/**
 * What each breed was made for, and what makes each animal itself 0 to 1 for every drive. Mixes take after both parents
 */
import { clamp, lerp } from '../../core/helpers.js';
import { gardenWind } from '../../creatures/animal-behavior.js';
import { updateSelfDirected } from '../behavior/natural-choices.js';
import { BREEDS } from '../breeds/base-breeds.js';
import { NAMED_MIXES } from '../breeds/designer-breeds.js';

export const DRIVE_KEYS = [
  'herd',
  'run',
  'pull',
  'nose',
  'fetch',
  'dig',
  'guard',
  'lap',
  'hunt',
  'climb',
  'water',
  'talk',
];

export const BREED_DRIVES = {
  collie: 'herd1 run.8 fetch.5',
  aussie: 'herd.95 run.7 fetch.5',
  gsd: 'herd.7 guard.85 nose.6 run.5',
  corgi: 'herd.8 lap.4 talk.4',
  cocker: 'nose.6 fetch.7 lap.6',
  cockerp: 'nose.6 fetch.7 lap.7',
  cockerr: 'nose.6 fetch.7 lap.6',
  ecocker: 'nose.7 fetch.8 run.4',
  springer: 'nose.7 fetch.85 run.6 water.4',
  wspringer: 'nose.7 fetch.8 run.5',
  clumber: 'nose.6 fetch.6 lap.5',
  cavalier: 'lap1 fetch.3',
  lab: 'fetch1 water.85 nose.5',
  golden: 'fetch.95 water.7 lap.4',
  doodle: 'fetch.7 lap.5 water.5',
  poodle: 'lap.6 fetch.5 water.3',
  berner: 'pull.85 guard.4 lap.4',
  husky: 'pull1 run.95 talk1',
  shiba: 'hunt.6 guard.4 talk.3',
  samoyed: 'pull.9 herd.4 talk.7',
  rottie: 'guard.9 pull.8 herd.3',
  dobie: 'guard1 run.7',
  dane: 'guard.7 lap.6 pull.4',
  beagle: 'nose1 talk.8 hunt.5',
  basset: 'nose1 talk.5 lap.4',
  dachs: 'dig.85 nose.6 hunt.5 lap.3',
  jack: 'dig.95 hunt.85 run.7',
  jackr: 'dig.95 hunt.85 run.7',
  yorkie: 'hunt.6 lap.6 guard.3 dig.4',
  schnauzer: 'dig.6 guard.6 hunt.5',
  westie: 'dig.9 hunt.6 talk.3',
  boston: 'lap.7 run.4 fetch.3',
  whippet: 'run1 lap.5 hunt.4',
  basenji: 'hunt.8 run.7 talk.6',
  pitbull: 'pull.6 lap.7 run.5 fetch.4',
  boxer: 'run.7 guard.6 lap.4',
  frenchie: 'lap.95 talk.3',
  pug: 'lap1',
  dalmatian: 'run1 guard.4',
  sharpei: 'guard.8 lap.3',
  chi: 'lap.8 guard.6 talk.4',
  chib: 'lap.8 guard.6 talk.4',
  chil: 'lap.9 guard.4',
  pom: 'lap.7 guard.5 talk.7',
  shih: 'lap1',
  maltese: 'lap1',
  papillon: 'lap.7 run.4 fetch.4',
  ginger: 'hunt.5 lap.6',
  tuxedo: 'hunt.7 climb.5',
  calico: 'hunt.6 climb.4',
  tortie: 'hunt.6 talk.5',
  silver: 'hunt.7 climb.4',
  smoke: 'lap.6 hunt.3',
  rblue: 'hunt.6 lap.3',
  frblue: 'hunt.6 lap.5',
  siamese: 'talk1 lap.7 climb.6',
  siamb: 'talk1 lap.7 climb.6',
  munch: 'hunt.5 fetch.5 lap.5',
  bengal: 'climb1 hunt.9 water.7 run.7',
  shadow: 'hunt.7 lap.5',
  sphynx: 'lap1 climb.5',
  fold: 'lap.8',
  devon: 'climb.8 lap.8',
  abys: 'climb1 hunt.7 run.6',
  orient: 'talk1 climb.7 lap.6',
  savan: 'climb1 hunt1 water.8 run.8',
  manx: 'hunt.9 lap.5 run.4',
  coon: 'hunt.7 water.7 fetch.4 talk.5',
  coons: 'hunt.7 water.7 fetch.4 talk.5',
  ragdoll: 'lap1',
  persian: 'lap.7',
  snow: 'lap.6 hunt.4',
  munchl: 'lap.6 hunt.4',
  norsk: 'climb1 hunt.7',
  van: 'water1 hunt.6 fetch.5',
  birman: 'lap.95',
};

export const driveCache = {};

export const parseDrives = (s) => {
  const o = Object.fromEntries(DRIVE_KEYS.map((k) => [k, 0]));
  for (const q of (s || 'lap.5').split(' ')) {
    const m = q.match(/^([a-z]+)(.*)$/);
    o[m[1]] = +m[2] || 1;
  }
  return o;
};

export const mixDrives = (a, b) => {
  const x = drivesOf(a);
  const y = drivesOf(b);
  return Object.fromEntries(
    DRIVE_KEYS.map((k) => [k, Math.max(x[k], y[k]) * 0.7 + Math.min(x[k], y[k]) * 0.3]),
  );
};

export function drivesOf(id) {
  if (driveCache[id]) {
    return driveCache[id];
  }
  let o;
  if (BREED_DRIVES[id]) {
    o = parseDrives(BREED_DRIVES[id]);
  } else {
    const m = NAMED_MIXES.find((q) => q[0] === id);
    if (m) {
      o = mixDrives(m[1], m[2]);
    } else if (id.startsWith('mix:')) {
      const q = id.split(':');
      o = mixDrives(q[1], q[2]);
    } else if (id.startsWith('pic:')) {
      return drivesOf((BREEDS[id].pic || {}).base || 'lab');
    } else {
      o = parseDrives('');
    }
  }
  return (driveCache[id] = o);
}
/* the same breed twice is never the same animal: everybody gets their own strengths, pace and habits, fixed for life */

export /* the same breed twice is never the same animal: everybody gets their own strengths, pace and habits, fixed for life */
const individualDrive = (d, n) => {
  const s = (d.id || '') + (d.name || 'x');
  let h = 2166136261 ^ (n * 7919);
  for (let i = 0; i < s.length; i++) {
    h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  }
  h ^= h >>> 13;
  h = Math.imul(h, 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
};

export const individualCache = new WeakMap();

export function driveOf(d) {
  let o = individualCache.get(d);
  if (o && o.b === d.breed) {
    return o;
  }
  const b = drivesOf(d.breed);
  const D = {};
  DRIVE_KEYS.forEach(
    (k, i) =>
      (D[k] = clamp(
        b[k] * lerp(0.72, 1.25, individualDrive(d, i + 1)) + (individualDrive(d, i + 40) > 0.93 ? 0.4 : 0),
        0,
        1.2,
      )),
  );
  o = {
    b: d.breed,
    D,
    sp: lerp(0.92, 1.09, individualDrive(d, 20)),
    hd: lerp(-0.06, 0.07, individualDrive(d, 21)),
    wg: lerp(-0.06, 0.1, individualDrive(d, 22)),
    bob: lerp(-0.15, 0.4, individualDrive(d, 23)),
    w: {},
  };
  individualCache.set(d, o);
  return o;
}

export function drive(d) {
  return driveOf(d).D;
}

export const breedWalkSpeed = (p, k) => {
  const o = driveOf(p.data);
  const q = o.w[k];
  if (q != null) {
    return q;
  }
  let h = 0;
  for (const c of String(k)) {
    h = (h * 31 + c.charCodeAt(0)) | 0;
  }
  return (o.w[k] = lerp(0.55, 1.6, individualDrive(p.data, h & 1023)));
};

export const DRIVE_NOTES = {
  herd: ['Herding', 'rounding everybody up'],
  run: ['Running', 'anything fast'],
  pull: ['Pulling', 'carts, sleds and you'],
  nose: ['Sniffing', 'following a scent anywhere'],
  fetch: ['Fetching', 'carrying things about gently'],
  dig: ['Digging', 'holes, and what might be in them'],
  guard: ['Guarding', 'keeping an eye on the door'],
  lap: ['Cuddling', 'being close to you'],
  hunt: ['Hunting', 'small quick things'],
  climb: ['Climbing', 'the highest spot there is'],
  water: ['Water', 'puddles, taps and swims'],
  talk: ['Talking', 'telling you all about it'],
};

export const strongestDrive = (d) => {
  const D = drive(d);
  return DRIVE_KEYS.slice()
    .sort((a, b) => D[b] - D[a])
    .slice(0, 2)
    .filter((k) => D[k] > 0.25);
};

/** Runs once at start-up, in the order listed in app/features.js. */
export function setup() {
  updateSelfDirected.extend(
    (base) =>
      function (dt) {
        base(dt);
        gardenWind();
      },
  );
}
