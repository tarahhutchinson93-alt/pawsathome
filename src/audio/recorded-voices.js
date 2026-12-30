/**
 * Real voices every bark and meow is a real animal. Each breed has its own set, and each pet keeps its own favorite bark and its own pitch
 */
import { VOICE_CLIPS, VOICE_CREDITS } from './recordings.js';
import {
  CAT_VOICES,
  DOG_VOICES,
  buildAudioGraph,
  isAudioOn,
  scaleVoice,
  speak,
  synthesizeVoice,
  voiceMood,
} from './voices.js';
import { byId, clamp, lerp, randomBetween } from '../core/helpers.js';
import { chance } from '../core/units.js';
import { animalSpeak } from '../creatures/animal-behavior.js';
import { cameraShift } from '../input/camera-controls.js';
import { BREEDS } from '../pets/breeds/base-breeds.js';
import { voicePitch } from '../pets/growth/aging.js';
import { seniorAmount, stageOf } from '../pets/growth/life-stages.js';
import { audio } from '../state/audio.js';
import { session } from '../state/session.js';
import { createElement } from '../ui/hud.js';

export let RECORDINGS_URL;
export let recordings = null;

export async function loadRecordings(A) {
  try {
    const response = await fetch(RECORDINGS_URL);
    const buffer = await A.decodeAudioData(await response.arrayBuffer());
    recordings = {
      b: buffer,
      off: firstPeakSeconds(buffer) - FIRST_PEAK_IN_SOURCE,
      A,
    };
  } catch (error) {
    console.warn('Recorded voices are unavailable, using synthesized ones.', error);
  }
}

export const FIRST_PEAK_IN_SOURCE = 0.10038;
export const PEAK_SEARCH_SECONDS = 0.4;

export function firstPeakSeconds(buffer) {
  const samples = buffer.getChannelData(0);
  const searchLength = Math.min(samples.length, Math.floor(buffer.sampleRate * PEAK_SEARCH_SECONDS));
  let peak = 0;
  let peakIndex = 0;
  for (let i = 0; i < searchLength; i++) {
    const level = Math.abs(samples[i]);
    if (level > peak) {
      peak = level;
      peakIndex = i;
    }
  }
  return peakIndex / buffer.sampleRate;
}

export const playRecording = (g, i, at, v, rate, pan = 0, cut = 1) => {
  const L = VOICE_CLIPS[g];
  const c = L[((i % L.length) + L.length) % L.length];
  const A = audio.graph.A;
  const t = A.currentTime + 0.01 + at;
  const s = A.createBufferSource();
  const e = A.createGain();
  const d = c[1] * cut;
  s.buffer = recordings.b;
  s.playbackRate.value = rate;
  e.gain.setValueAtTime(v, t);
  if (cut < 1) {
    e.gain.setValueAtTime(v, t + (d / rate) * 0.7);
    e.gain.linearRampToValueAtTime(0.0001, t + d / rate);
  }
  s.connect(e);
  if (A.createStereoPanner) {
    const p = A.createStereoPanner();
    p.pan.value = clamp(pan, -0.8, 0.8);
    e.connect(p);
    p.connect(audio.graph.vo);
  } else {
    e.connect(audio.graph.vo);
  }
  s.start(t, Math.max(0, recordings.off + c[0]), d + 0.01);
  return d / rate;
};

export /* who sounds like what: [voice, pitch] */
const BREED_RECORDINGS = {
  cocker: ['span', 1.06],
  cockerp: ['span', 1.08],
  cockerr: ['span', 1.04],
  ecocker: ['span', 1],
  springer: ['span', 0.96],
  wspringer: ['span', 0.98],
  clumber: ['span', 0.82],
  cavalier: ['span', 1.2],
  cockapoo: ['span', 1.16],
  lab: ['lab', 0.96],
  golden: ['lab', 1.02],
  borador: ['lab', 1.04],
  sheprador: ['lab', 0.92],
  bassador: ['hound', 0.94],
  doodle: ['pood', 0.84],
  poodle: ['pood', 0.96],
  bernedood: ['pood', 0.76],
  aussied: ['pood', 0.9],
  dalmadood: ['pood', 0.88],
  collie: ['herd', 1.08],
  aussie: ['herd', 1],
  gsd: ['bold', 0.98],
  shepsky: ['bold', 1.02],
  corgi: ['corg', 1.04],
  horgi: ['corg', 0.94],
  corgmat: ['corg', 0.98],
  dorgi: ['corg', 1.12],
  berner: ['big', 1],
  dane: ['big', 0.84],
  rottie: ['deep', 0.96],
  dobie: ['bold', 0.88],
  boxer: ['deep', 1.06],
  husky: ['bold', 1.14],
  pitsky: ['bold', 1.1],
  goberian: ['bold', 1.06],
  samoyed: ['mid', 0.92],
  shiba: ['mid', 1.1],
  basenji: ['mid', 1.2],
  dalmatian: ['mid', 0.88],
  pitmatian: ['bull', 0.92],
  whippet: ['mid', 1.02],
  beagle: ['hound', 1.14],
  basset: ['hound', 0.86],
  puggle: ['hound', 1.22],
  pitbull: ['bull', 0.94],
  sharpei: ['bull', 0.86],
  frenchie: ['bull', 1.2],
  frug: ['pug', 0.94],
  pug: ['pug', 1.02],
  shih: ['pug', 1.16],
  boston: ['bull', 1.3],
  dachs: ['dach', 1.04],
  chiweenie: ['dach', 1.26],
  jack: ['terr', 1],
  jackr: ['terr', 0.96],
  jackchi: ['terr', 1.12],
  yorkie: ['terr', 1.22],
  westie: ['terr', 0.92],
  schnauzer: ['terr', 0.8],
  chi: ['chi', 1],
  chib: ['chi', 1.05],
  chil: ['chi', 0.96],
  pom: ['tiny', 1.02],
  pomsky: ['tiny', 0.86],
  maltese: ['tiny', 1.14],
  papillon: ['tiny', 1.08],
  ginger: ['std', 1],
  tuxedo: ['sweet', 1],
  calico: ['std', 1.09],
  tortie: ['sweet', 1.08],
  silver: ['std', 0.94],
  smoke: ['sweet', 0.94],
  rblue: ['soft', 1.06],
  frblue: ['soft', 0.98],
  siamese: ['loud', 1],
  siamb: ['loud', 1.05],
  orient: ['loud', 1.12],
  bengmese: ['loud', 0.95],
  ragamese: ['loud', 0.92],
  munch: ['sweet', 1.18],
  munchl: ['sweet', 1.14],
  minuet: ['soft', 1.22],
  genetta: ['sweet', 1.22],
  bambino: ['loud', 1.2],
  bengal: ['grand', 1.06],
  abys: ['soft', 1.12],
  savan: ['grand', 0.98],
  sphynx: ['loud', 1.09],
  devon: ['mew', 0.92],
  fold: ['soft', 1.1],
  highfold: ['soft', 1.04],
  manx: ['std', 1.04],
  coon: ['grand', 0.86],
  coons: ['grand', 0.83],
  tuxcoon: ['grand', 0.92],
  torcoon: ['grand', 0.95],
  norsk: ['grand', 0.9],
  ragdoll: ['soft', 0.9],
  persian: ['soft', 0.94],
  snow: ['std', 1.05],
  van: ['std', 0.9],
  birman: ['soft', 1.02],
  russim: ['loud', 0.98],
  calrex: ['mew', 0.88],
};

export const hashString = (d) => {
  let h = 7;
  for (const c of String(d.id || d.name || 'x') + d.breed) {
    h = (h * 31 + c.charCodeAt(0)) >>> 0;
  }
  return h;
};

export function recordingFor(pet) {
  const d = pet.data;
  const b = d.breed;
  let r = BREED_RECORDINGS[b];
  if (!r && b.startsWith('mix:')) {
    const [, x, y] = b.split(':');
    const X = BREED_RECORDINGS[x];
    const Y = BREED_RECORDINGS[y];
    r =
      X && Y
        ? hashString(d) % 2
          ? [X[0], ((X[1] * 3 + 1) / 4) * 1.03]
          : [Y[0], ((Y[1] * 3 + 1) / 4) * 0.98]
        : X || Y;
  }
  if (!r && b.startsWith('pic:')) {
    r = BREED_RECORDINGS[(BREEDS[b].pic || {}).base];
  }
  if (!r) {
    const k = pet.root.scale.x * pet.model.H;
    r = pet.model.cat
      ? ['std', 1]
      : k > 0.62
        ? ['big', 1]
        : k > 0.46
          ? ['lab', 1]
          : k > 0.32
            ? ['mid', 1]
            : ['terr', 1];
  }
  return r;
}

/** Runs once at start-up, in the order listed in app/features.js. */
function extendSpeak(base) {
  return function (pet, m, vol = 1) {
    if (!isAudioOn() || !pet) {
      return;
    }
    if (!recordings || recordings.A !== audio.graph.A) {
      return base(pet, m, vol);
    }
    m = m || voiceMood(pet);
    const d = pet.data;
    const h = hashString(d);
    const pup = stageOf(d) === 0;
    const old = seniorAmount(d);
    const me = 1 + (((h >> 3) % 9) - 4) * 0.021;
    const pan = clamp((pet.pos.x - cameraShift.x) * 0.16, -0.7, 0.7);
    const V0 = vol * (pet === session.selectedPet ? 1 : 0.55) * (1 - 0.2 * old);
    let [g, rt] = recordingFor(pet);
    const own = h % 5;
    const syn = (o, at, a, q = 1) =>
      synthesizeVoice(
        scaleVoice(o, voicePitch(pet) * me * q, lerp(1, voicePitch(pet), 0.6)),
        at,
        V0 * a * 0.8,
        pan,
      );
    if (pet.model.cat) {
      if (pup) {
        g = 'mew';
        rt = 1.16;
      }
      const k = rt * me * (1 - 0.07 * old);
      const any = () => (chance(0.65) ? own : (Math.random() * 9) | 0);
      const say1 = (G, i, at, v, q = 1, cut = 1) =>
        playRecording(
          G,
          i,
          at,
          V0 * v,
          (G === g ? k : lerp(1, k, 0.6)) * q * randomBetween(1.03, 0.97),
          pan,
          cut,
        );
      if (m === 'scared') {
        return chance(0.45) ? syn(CAT_VOICES.hiss, 0, 1.2) : say1('low', 0, 0, 0.45, 1.04);
      }
      if (m === 'rough') {
        return say1('low', (Math.random() * 2) | 0, 0, 0.5, 0.92);
      }
      if (m === 'sad') {
        return say1(pup ? 'mew' : 'low', 1, 0, 0.42, pup ? 0.9 : 1);
      }
      if (m === 'hungry' || m === 'needs') {
        const t = say1(pup ? 'mew' : g === 'loud' ? 'loud' : 'ask', any(), 0, 0.62);
        if (chance(0.6)) {
          say1(pup ? 'mew' : g === 'loud' ? 'loud' : 'ask', any(), t + randomBetween(0.3, 0.12), 0.66, 1.04);
        }
        return;
      }
      if (m === 'hunting') {
        for (let i = 0; i < 3; i++) {
          say1('chirp', i, i * 0.19, 0.3, 1.12 + i * 0.05, 0.55);
        }
        return;
      }
      if (m === 'happy') {
        return chance(0.55) ? say1('trill', h, 0, 0.34) : say1(g, any(), 0, 0.36, 1.05);
      }
      if (m === 'play') {
        return g === 'grand' || chance(0.45)
          ? (say1('trill', h, 0, 0.36), chance(0.5) && say1('trill', h + 1, 0.45, 0.34, 1.08))
          : say1(g, any(), 0, 0.42, 1.07);
      }
      if (m === 'chatty') {
        const t = say1(g, any(), 0, 0.55);
        say1(g, any(), t + 0.2, 0.5, 1.04);
        return;
      }
      if (m === 'tired' || m === 'alert') {
        return say1(g, any(), 0, 0.3, 0.95);
      }
      return say1(g, any(), 0, g === 'soft' ? 0.36 : g === 'loud' ? 0.6 : 0.5);
    }
    const k = (pup ? rt * 1.42 : rt) * me * (1 - 0.09 * old);
    const any = () => (chance(0.6) ? own : (Math.random() * 9) | 0);
    const bk = (at, v, q = 1) =>
      at + playRecording(g, any(), at, V0 * v, k * q * randomBetween(1.035, 0.965), pan, pup ? 0.8 : 1);
    if (m === 'asleep') {
      bk(0.05, 0.08, 1.12);
      return bk(0.42, 0.06, 1.1);
    }
    if (m === 'scared' || m === 'sad') {
      syn(DOG_VOICES.whimper, 0, 0.9);
      syn(DOG_VOICES.whimper, 0.27, 0.8, 1.07);
      return m === 'scared' && chance(0.4) && bk(0.7, 0.3, 1.12);
    }
    if (m === 'hungry' || m === 'needs') {
      syn(DOG_VOICES.whine, 0, 0.9);
      return bk(0.75, 0.4);
    }
    if (m === 'rough') {
      syn(DOG_VOICES.grr, 0, 0.8);
      if (chance(0.6)) {
        bk(0.75, 0.42, 1.05);
      }
      return;
    }
    if (m === 'alert') {
      let t = bk(0, 0.62, 0.97);
      t = bk(t + 0.09, 0.66, 0.96);
      if (chance(0.7)) {
        t = bk(t + randomBetween(0.3, 0.12), 0.62, 0.95);
      }
      if (chance(0.4)) {
        bk(t + 0.1, 0.6, 0.96);
      }
      return;
    }
    if (m === 'hunting') {
      let t = bk(0, 0.45, 1.06);
      t = bk(t + 0.06, 0.48, 1.09);
      bk(t + 0.05, 0.48, 1.1);
      return;
    }
    if (m === 'tired') {
      return syn(DOG_VOICES.sigh, 0, 1);
    }
    if (m === 'happy') {
      return chance(0.6) ? bk(0, 0.3, 1.06) : syn(DOG_VOICES.whine, 0, 0.35, 1.1);
    }
    if (m === 'play') {
      const t = bk(0, 0.46, 1.06);
      if (chance(0.65)) {
        bk(t + 0.08, 0.48, 1.08);
      }
      return;
    }
    if (m === 'chatty') {
      const t = bk(0, 0.42);
      bk(t + randomBetween(0.35, 0.15), 0.45, 1.03);
      return;
    }
    return bk(0, 0.45);
  };
}

function extendAnimalSpeak(base) {
  return function (k, c, n = 1, v = 1) {
    if (!isAudioOn()) {
      return;
    }
    if (!recordings || recordings.A !== audio.graph.A || !VOICE_CLIPS[k]) {
      return base(k, c, n, v * 0.6);
    }
    let t = 0;
    const L = {
      cow: 0.3,
      sheep: 0.26,
      pig: 0.3,
      hen: 0.3,
    }[k];
    const r = k === 'sheep' && c && c.baby ? 1.35 : k === 'cow' && c && c.baby ? 1.4 : 1;
    n = k === 'cow' || k === 'sheep' ? 1 : n;
    for (let i = 0; i < n; i++) {
      t +=
        playRecording(
          k,
          (Math.random() * 3) | 0,
          t,
          L * v,
          r * randomBetween(1.05, 0.96),
          clamp(((c ? c.o.position.x : 0) - cameraShift.x) * 0.14, -0.7, 0.7),
        ) + (k === 'pig' ? 0.05 : 0.09);
    }
  };
}

export function setup() {
  RECORDINGS_URL = new URL('../../assets/audio/animal-voices.mp3', import.meta.url);
  buildAudioGraph.extend(
    (base) =>
      function (A) {
        base(A);
        loadRecordings(A);
      },
  );
  speak.extend(extendSpeak);
  /* farm animals are real too, and only speak when somebody visits them */
  animalSpeak.extend(extendAnimalSpeak);
  /* thank you to the people who recorded them */
  {
    const d = createElement('details');
    d.className = 'cred';
    d.append(createElement('summary', 'Whose voices are these?'));
    const p = createElement('p');
    p.textContent =
      'The barks, meows, farm animals, birdsong and crickets are real recordings shared on freesound.org by ' +
      VOICE_CREDITS.map(
        (c) => c[0] + ' (sound ' + c[2].join(', ') + ', ' + (c[1] === 'CC0' ? 'CC0' : 'CC BY 3.0') + ')',
      ).join('; ') +
      '. They were trimmed and leveled for this game. Clips came by way of the ESC-50 collection by K. J. Piczak. Licenses: creativecommons.org/licenses/by/3.0 and creativecommons.org/publicdomain/zero/1.0.';
    d.append(p);
    byId('book').firstElementChild.append(d);
  }
}
