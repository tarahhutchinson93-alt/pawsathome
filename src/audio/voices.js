/**
 * Voices, music and the sounds of a place a voice is a buzzing source (the voice box) shaped by moving resonances (throat and mouth), with breath and roughness
 */
import { sound } from './sound-effects.js';
import { extendMethod, extensible } from '../core/extensible.js';
import { clamp, lerp, randomBetween } from '../core/helpers.js';
import { chance } from '../core/units.js';
import { currentHome } from '../house/room-builder.js';
import { petsHere } from '../house/travel.js';
import { cameraShift } from '../input/camera-controls.js';
import { BREEDS } from '../pets/breeds/base-breeds.js';
import { voicePitch } from '../pets/growth/aging.js';
import { seniorAmount, stageOf } from '../pets/growth/life-stages.js';
import { hasPersonality } from '../pets/personality/personas.js';
import { Pet } from '../pets/pet.js';
import { savedGame } from '../save/game-save.js';
import { audio } from '../state/audio.js';
import { clock } from '../state/clock.js';
import { session } from '../state/session.js';

export const isAudioOn = () => audio.context && savedGame.snd && audio.graph;

export const buildAudioGraph = extensible(function (A) {
  const n = A.createBuffer(1, A.sampleRate * 2, A.sampleRate);
  const d = n.getChannelData(0);
  for (let i = 0; i < d.length; i++) {
    d[i] = Math.random() * 2 - 1;
  }
  const ir = A.createBuffer(2, A.sampleRate * 1.9, A.sampleRate);
  for (let c = 0; c < 2; c++) {
    const q = ir.getChannelData(c);
    let lp = 0;
    for (let i = 0; i < q.length; i++) {
      const t = i / A.sampleRate;
      lp += (Math.random() * 2 - 1 - lp) * (0.5 - 0.2 * t);
      q[i] = lp * Math.exp(-t * 3.1) * (t < 0.012 ? t / 0.012 : 1);
    }
  }
  const out = A.createDynamicsCompressor();
  out.threshold.value = -15;
  out.ratio.value = 3.2;
  out.attack.value = 0.006;
  out.release.value = 0.2;
  out.connect(A.destination);
  try {
    audio.masterGain.disconnect();
  } catch (e) {}
  audio.masterGain.connect(out);
  const vo = A.createGain();
  vo.gain.value = 1.05;
  vo.connect(out);
  const rv = A.createConvolver();
  rv.buffer = ir;
  const rg = A.createGain();
  rg.gain.value = 0.55;
  rv.connect(rg);
  rg.connect(out);
  const mu = A.createGain();
  mu.gain.value = 0;
  const lp = A.createBiquadFilter();
  lp.type = 'lowpass';
  lp.frequency.value = 4200;
  mu.connect(lp);
  lp.connect(out);
  const ms = A.createGain();
  ms.gain.value = 0.3;
  lp.connect(ms);
  ms.connect(rv);
  const am = A.createGain();
  am.gain.value = 0.5;
  am.connect(out);
  const vs = A.createGain();
  vs.gain.value = 0.09;
  vo.connect(vs);
  vs.connect(rv);
  audio.graph = {
    A,
    n,
    vo,
    mu,
    am,
    rv,
    out,
    buf: {},
  };
});

export const envelope = (P, pts, t0, m = 1) => {
  P.setValueAtTime(Math.max(0.0001, pts[0][1] * m), t0 + pts[0][0]);
  for (let i = 1; i < pts.length; i++) {
    P.exponentialRampToValueAtTime(Math.max(0.0001, pts[i][1] * m), t0 + pts[i][0]);
  }
};

export /* o: d length, f pitch curve [time 0-1, Hz], F formants [time, f1, f2, f3], g loudness curve, r roughness, b breath, vib [rate, depth], am [rate, depth] */
function synthesizeVoice(o, at = 0, vol = 1, pan = 0) {
  if (!isAudioOn()) {
    return;
  }
  const { A, n, vo } = audio.graph;
  const t = A.currentTime + 0.01 + at;
  const d = o.d;
  const mix = A.createGain();
  const sum = A.createGain();
  const pn = A.createStereoPanner ? A.createStereoPanner() : null;
  const T = (p) => p.map((q) => [q[0] * d, ...q.slice(1)]);
  const stops = [];
  if (o.f) {
    for (const [ty, dt, g] of [
      ['sawtooth', 1, 0.6],
      ['sawtooth', 1.006, 0.34],
      ['square', 0.5, o.sub || 0],
    ]) {
      if (!g) {
        continue;
      }
      const s = A.createOscillator();
      const gg = A.createGain();
      s.type = ty;
      gg.gain.value = g;
      envelope(s.frequency, T(o.f), t, dt);
      if (o.vib) {
        const l = A.createOscillator();
        const lg = A.createGain();
        l.frequency.value = o.vib[0];
        lg.gain.value = o.f[0][1] * o.vib[1];
        l.connect(lg);
        lg.connect(s.frequency);
        l.start(t);
        stops.push(l);
      }
      if (o.r) {
        const z = A.createBufferSource();
        const zf = A.createBiquadFilter();
        const zg = A.createGain();
        z.buffer = n;
        z.loop = true;
        zf.type = 'lowpass';
        zf.frequency.value = o.rf || 140;
        zg.gain.value = o.f[0][1] * o.r * 6;
        z.connect(zf);
        zf.connect(zg);
        zg.connect(s.frequency);
        z.start(t, Math.random());
        stops.push(z);
      }
      s.connect(gg);
      gg.connect(mix);
      s.start(t);
      stops.push(s);
    }
  }
  if (o.b) {
    const z = A.createBufferSource();
    const g = A.createGain();
    z.buffer = n;
    z.loop = true;
    g.gain.value = o.b;
    z.connect(g);
    g.connect(mix);
    z.start(t, Math.random() * 1.5);
    stops.push(z);
  }
  const Q = o.Q || [5, 6, 7];
  const G = o.G || [1, 0.62, 0.26];
  for (let i = 0; i < 3; i++) {
    const b = A.createBiquadFilter();
    const g = A.createGain();
    b.type = o.hp && i === 2 ? 'highpass' : 'bandpass';
    b.Q.value = Q[i];
    g.gain.value = G[i] * (o.f ? 2.1 : 1.6);
    envelope(b.frequency, T(o.F.map((q) => [q[0], q[i + 1]])), t);
    mix.connect(b);
    b.connect(g);
    g.connect(sum);
  }
  if (o.lo) {
    const l = A.createBiquadFilter();
    const g = A.createGain();
    l.type = 'lowpass';
    l.frequency.value = o.lo;
    g.gain.value = 0.5;
    mix.connect(l);
    l.connect(g);
    g.connect(sum);
  }
  let last = sum;
  if (o.am) {
    const a = A.createGain();
    const l = A.createOscillator();
    const lg = A.createGain();
    a.gain.value = 1 - o.am[1] / 2;
    l.frequency.value = o.am[0];
    lg.gain.value = o.am[1] / 2;
    l.connect(lg);
    lg.connect(a.gain);
    l.start(t);
    stops.push(l);
    sum.connect(a);
    last = a;
  }
  const e = A.createGain();
  e.gain.value = 0.0001;
  envelope(
    e.gain,
    T(
      o.g || [
        [0, 0.001],
        [0.08, 1],
        [0.6, 0.7],
        [1, 0.001],
      ],
    ),
    t,
    (o.v || 0.5) * vol,
  );
  last.connect(e);
  if (pn) {
    pn.pan.value = clamp(pan, -0.8, 0.8);
    e.connect(pn);
    pn.connect(vo);
  } else {
    e.connect(vo);
  }
  for (const s of stops) {
    s.stop(t + d + 0.05);
  }
}

export const scaleVoice = (o, k, kf) => ({
  ...o,
  f: o.f && o.f.map((q) => [q[0], q[1] * k]),
  F: o.F.map((q) => [q[0], ...q.slice(1).map((v) => v * kf)]),
});

export const DOG_VOICES = {
  bark: {
    d: 0.17,
    f: [
      [0, 300],
      [0.22, 520],
      [0.55, 430],
      [1, 210],
    ],
    F: [
      [0, 520, 1250, 2600],
      [0.25, 860, 1650, 3000],
      [1, 480, 1050, 2400],
    ],
    g: [
      [0, 0.001],
      [0.07, 1],
      [0.4, 0.75],
      [0.75, 0.18],
      [1, 0.001],
    ],
    r: 0.05,
    b: 0.32,
    sub: 0.16,
    v: 0.78,
  },
  arf: {
    d: 0.13,
    f: [
      [0, 430],
      [0.3, 720],
      [1, 360],
    ],
    F: [
      [0, 620, 1500, 2900],
      [0.3, 960, 1950, 3300],
      [1, 560, 1300, 2700],
    ],
    g: [
      [0, 0.001],
      [0.08, 1],
      [0.5, 0.5],
      [1, 0.001],
    ],
    r: 0.03,
    b: 0.24,
    v: 0.62,
  },
  yip: {
    d: 0.1,
    f: [
      [0, 800],
      [0.35, 1350],
      [1, 760],
    ],
    F: [
      [0, 900, 1900, 3400],
      [0.4, 1300, 2500, 3900],
      [1, 900, 1800, 3200],
    ],
    g: [
      [0, 0.001],
      [0.1, 1],
      [0.5, 0.5],
      [1, 0.001],
    ],
    r: 0.015,
    b: 0.12,
    v: 0.45,
  },
  woof: {
    d: 0.24,
    f: [
      [0, 170],
      [0.2, 290],
      [0.6, 220],
      [1, 110],
    ],
    F: [
      [0, 360, 820, 2200],
      [0.25, 600, 1100, 2500],
      [1, 340, 760, 2000],
    ],
    g: [
      [0, 0.001],
      [0.06, 1],
      [0.45, 0.7],
      [0.8, 0.15],
      [1, 0.001],
    ],
    r: 0.07,
    b: 0.34,
    sub: 0.26,
    v: 0.85,
  },
  grr: {
    d: 0.8,
    f: [
      [0, 88],
      [0.4, 112],
      [1, 82],
    ],
    F: [
      [0, 330, 800, 2100],
      [0.5, 420, 960, 2300],
      [1, 320, 760, 2000],
    ],
    g: [
      [0, 0.001],
      [0.15, 0.7],
      [0.6, 1],
      [1, 0.001],
    ],
    r: 0.11,
    rf: 60,
    b: 0.2,
    sub: 0.35,
    am: [27, 0.55],
    v: 0.48,
  },
  whine: {
    d: 0.62,
    f: [
      [0, 640],
      [0.3, 980],
      [0.65, 900],
      [1, 620],
    ],
    F: [
      [0, 700, 1500, 3000],
      [0.4, 980, 2000, 3300],
      [1, 680, 1500, 2900],
    ],
    g: [
      [0, 0.001],
      [0.15, 0.6],
      [0.6, 0.8],
      [1, 0.001],
    ],
    r: 0.006,
    b: 0.05,
    vib: [7.5, 0.022],
    Q: [8, 8, 8],
    v: 0.34,
  },
  whimper: {
    d: 0.2,
    f: [
      [0, 820],
      [0.5, 1040],
      [1, 760],
    ],
    F: [
      [0, 820, 1700, 3100],
      [1, 860, 1800, 3100],
    ],
    g: [
      [0, 0.001],
      [0.25, 0.7],
      [1, 0.001],
    ],
    r: 0.008,
    b: 0.07,
    vib: [11, 0.03],
    v: 0.38,
  },
  howl: {
    d: 2.5,
    f: [
      [0, 230],
      [0.14, 410],
      [0.3, 500],
      [0.72, 480],
      [1, 270],
    ],
    F: [
      [0, 380, 800, 2400],
      [0.25, 560, 960, 2600],
      [0.75, 540, 930, 2600],
      [1, 380, 760, 2300],
    ],
    g: [
      [0, 0.001],
      [0.12, 0.7],
      [0.35, 1],
      [0.75, 0.8],
      [1, 0.001],
    ],
    r: 0.008,
    b: 0.05,
    vib: [5, 0.014],
    Q: [7, 7, 7],
    v: 0.42,
  },
  bay: {
    d: 0.62,
    f: [
      [0, 280],
      [0.2, 520],
      [0.5, 470],
      [1, 300],
    ],
    F: [
      [0, 420, 900, 2500],
      [0.3, 720, 1200, 2700],
      [1, 430, 900, 2300],
    ],
    g: [
      [0, 0.001],
      [0.06, 1],
      [0.6, 0.8],
      [1, 0.001],
    ],
    r: 0.03,
    b: 0.14,
    sub: 0.12,
    v: 0.66,
  },
  talk: {
    d: 0.95,
    f: [
      [0, 260],
      [0.2, 420],
      [0.4, 330],
      [0.6, 480],
      [1, 280],
    ],
    F: [
      [0, 420, 900, 2400],
      [0.2, 760, 1300, 2700],
      [0.42, 460, 1000, 2400],
      [0.65, 800, 1250, 2700],
      [1, 430, 880, 2300],
    ],
    g: [
      [0, 0.001],
      [0.1, 0.8],
      [0.5, 0.75],
      [0.7, 1],
      [1, 0.001],
    ],
    r: 0.03,
    b: 0.1,
    sub: 0.12,
    v: 0.65,
  },
  sigh: {
    d: 0.75,
    F: [
      [0, 520, 1300, 2600],
      [1, 330, 900, 2000],
    ],
    g: [
      [0, 0.001],
      [0.2, 0.8],
      [1, 0.001],
    ],
    b: 0.5,
    Q: [1.6, 1.8, 2],
    v: 0.3,
  },
  pant: {
    d: 0.13,
    F: [
      [0, 900, 1900, 3400],
      [1, 700, 1600, 3000],
    ],
    g: [
      [0, 0.001],
      [0.3, 1],
      [1, 0.001],
    ],
    b: 0.55,
    Q: [1.7, 2, 2.2],
    v: 0.1,
  },
  sniff: {
    d: 0.085,
    F: [
      [0, 1500, 2900, 5200],
      [1, 2100, 3600, 6000],
    ],
    g: [
      [0, 0.001],
      [0.35, 1],
      [1, 0.001],
    ],
    b: 0.6,
    Q: [1.6, 2, 2],
    G: [0.5, 1, 0.6],
    v: 0.14,
  },
  sneeze: {
    d: 0.26,
    F: [
      [0, 1300, 2600, 4600],
      [0.3, 900, 2100, 3800],
      [1, 600, 1500, 3000],
    ],
    g: [
      [0, 0.001],
      [0.08, 1],
      [0.35, 0.35],
      [1, 0.001],
    ],
    b: 1,
    Q: [1.2, 1.4, 1.6],
    v: 0.3,
  },
  snore: {
    d: 1.05,
    f: [
      [0, 62],
      [0.5, 74],
      [1, 58],
    ],
    F: [
      [0, 300, 700, 1700],
      [0.6, 380, 820, 1900],
      [1, 280, 640, 1600],
    ],
    g: [
      [0, 0.001],
      [0.35, 0.7],
      [0.7, 1],
      [1, 0.001],
    ],
    r: 0.12,
    rf: 40,
    b: 0.3,
    am: [19, 0.5],
    v: 0.22,
  },
  yawn: {
    d: 0.95,
    f: [
      [0, 520],
      [0.3, 860],
      [1, 330],
    ],
    F: [
      [0, 600, 1300, 2700],
      [0.4, 980, 1700, 3000],
      [1, 480, 1000, 2300],
    ],
    g: [
      [0, 0.001],
      [0.25, 0.6],
      [0.6, 0.5],
      [1, 0.001],
    ],
    r: 0.01,
    b: 0.16,
    v: 0.17,
  },
};

export const CAT_VOICES = {
  meow: {
    d: 0.58,
    f: [
      [0, 470],
      [0.22, 690],
      [0.55, 640],
      [1, 400],
    ],
    F: [
      [0, 520, 1900, 3100],
      [0.28, 1020, 1750, 3300],
      [0.65, 900, 1300, 3000],
      [1, 480, 900, 2700],
    ],
    g: [
      [0, 0.001],
      [0.1, 0.6],
      [0.35, 1],
      [0.7, 0.6],
      [1, 0.001],
    ],
    r: 0.012,
    b: 0.06,
    vib: [6, 0.012],
    v: 0.55,
  },
  mew: {
    d: 0.3,
    f: [
      [0, 720],
      [0.35, 960],
      [1, 680],
    ],
    F: [
      [0, 700, 2200, 3600],
      [0.4, 1150, 2100, 3800],
      [1, 700, 1500, 3200],
    ],
    g: [
      [0, 0.001],
      [0.15, 0.9],
      [0.6, 0.6],
      [1, 0.001],
    ],
    r: 0.008,
    b: 0.05,
    v: 0.4,
  },
  ask: {
    d: 0.72,
    f: [
      [0, 430],
      [0.3, 620],
      [0.7, 700],
      [1, 560],
    ],
    F: [
      [0, 480, 1900, 3000],
      [0.35, 1050, 1700, 3200],
      [0.8, 1050, 1500, 3100],
      [1, 620, 1100, 2800],
    ],
    g: [
      [0, 0.001],
      [0.12, 0.7],
      [0.55, 1],
      [0.85, 0.7],
      [1, 0.001],
    ],
    r: 0.02,
    b: 0.06,
    vib: [6.5, 0.016],
    v: 0.5,
  },
  trill: {
    d: 0.34,
    f: [
      [0, 360],
      [0.4, 520],
      [1, 760],
    ],
    F: [
      [0, 480, 1500, 2900],
      [0.6, 760, 1900, 3100],
      [1, 980, 2100, 3300],
    ],
    g: [
      [0, 0.001],
      [0.15, 0.8],
      [0.7, 1],
      [1, 0.001],
    ],
    r: 0.02,
    b: 0.08,
    am: [31, 0.8],
    v: 0.57,
  },
  chirp: {
    d: 0.16,
    f: [
      [0, 620],
      [0.5, 900],
      [1, 820],
    ],
    F: [
      [0, 720, 1900, 3200],
      [1, 1100, 2300, 3500],
    ],
    g: [
      [0, 0.001],
      [0.2, 1],
      [1, 0.001],
    ],
    r: 0.01,
    b: 0.06,
    am: [34, 0.5],
    v: 0.34,
  },
  sad: {
    d: 0.9,
    f: [
      [0, 520],
      [0.2, 600],
      [0.6, 470],
      [1, 320],
    ],
    F: [
      [0, 560, 1500, 2900],
      [0.3, 900, 1300, 2900],
      [1, 430, 820, 2500],
    ],
    g: [
      [0, 0.001],
      [0.15, 0.8],
      [0.6, 0.6],
      [1, 0.001],
    ],
    r: 0.014,
    b: 0.09,
    vib: [5, 0.02],
    v: 0.5,
  },
  hiss: {
    d: 0.62,
    F: [
      [0, 2600, 4600, 6500],
      [0.4, 3200, 5400, 7000],
      [1, 2400, 4300, 6200],
    ],
    g: [
      [0, 0.001],
      [0.08, 1],
      [0.6, 0.6],
      [1, 0.001],
    ],
    b: 0.9,
    Q: [1, 1.2, 0.7],
    G: [0.5, 1, 0.7],
    hp: 1,
    v: 0.075,
  },
  grump: {
    d: 0.42,
    f: [
      [0, 210],
      [0.4, 260],
      [1, 170],
    ],
    F: [
      [0, 420, 1000, 2500],
      [0.5, 560, 1200, 2600],
      [1, 400, 900, 2300],
    ],
    g: [
      [0, 0.001],
      [0.15, 0.8],
      [1, 0.001],
    ],
    r: 0.07,
    rf: 70,
    b: 0.12,
    am: [24, 0.4],
    v: 0.7,
  },
  yowl: {
    d: 1.15,
    f: [
      [0, 380],
      [0.25, 560],
      [0.55, 470],
      [0.8, 590],
      [1, 380],
    ],
    F: [
      [0, 520, 1400, 2800],
      [0.3, 1100, 1600, 3100],
      [0.6, 760, 1200, 2900],
      [0.85, 1120, 1650, 3100],
      [1, 500, 1000, 2700],
    ],
    g: [
      [0, 0.001],
      [0.12, 0.8],
      [0.5, 0.85],
      [0.8, 1],
      [1, 0.001],
    ],
    r: 0.035,
    b: 0.08,
    vib: [5.5, 0.02],
    v: 0.5,
  },
  purrA: {
    d: 1.15,
    f: [
      [0, 25.5],
      [1, 26.5],
    ],
    F: [
      [0, 110, 260, 620],
      [1, 120, 280, 640],
    ],
    g: [
      [0, 0.001],
      [0.18, 1],
      [0.82, 0.9],
      [1, 0.001],
    ],
    b: 0.5,
    Q: [1.2, 1.5, 2],
    G: [1.7, 1, 0.5],
    am: [25.5, 0.9],
    v: 0.12,
  },
  purrB: {
    d: 0.95,
    f: [
      [0, 23],
      [1, 23.6],
    ],
    F: [
      [0, 95, 220, 520],
      [1, 95, 210, 500],
    ],
    g: [
      [0, 0.001],
      [0.18, 1],
      [0.8, 0.9],
      [1, 0.001],
    ],
    b: 0.4,
    Q: [1.2, 1.5, 2],
    G: [1.8, 0.9, 0.35],
    am: [23, 0.9],
    v: 0.1,
  },
};

export /* some breeds sound like nobody else */
const BREED_VOICES = {
  husky: 'talk',
  shepsky: 'talk',
  pitsky: 'talk',
  pomsky: 'talk',
  goberian: 'talk',
  horgi: 'talk',
  beagle: 'bay',
  basset: 'bay',
  bassador: 'bay',
  puggle: 'bay',
  basenji: 'yodel',
  siamese: 'loud',
  siamb: 'loud',
  orient: 'loud',
  bengmese: 'loud',
  ragamese: 'loud',
  russim: 'loud',
  persian: 'soft',
  ragdoll: 'soft',
  fold: 'soft',
  rblue: 'soft',
  coon: 'chirpy',
  coons: 'chirpy',
  norsk: 'chirpy',
  tuxcoon: 'chirpy',
  torcoon: 'chirpy',
  bengal: 'chirpy',
  abys: 'chirpy',
  savan: 'chirpy',
};

export const voiceKind = (d) =>
  BREED_VOICES[d.breed] ||
  (d.breed.startsWith('mix:')
    ? BREED_VOICES[d.breed.split(':')[1]] || BREED_VOICES[d.breed.split(':')[2]]
    : d.breed.startsWith('pic:')
      ? BREED_VOICES[(BREEDS[d.breed].pic || {}).base]
      : '') ||
  '';

export /* how are they feeling right now? */
function voiceMood(pet) {
  const l = pet.lab || '';
  const d = pet.data;
  if (pet.isDozing) {
    return 'asleep';
  }
  if ((pet.fear || 0) > 0.45) {
    return 'scared';
  }
  if (/hungry|snack/.test(l) || d.food < 32) {
    return 'hungry';
  }
  if (/guard|patrol|keeping watch|bark/.test(l)) {
    return 'alert';
  }
  if (/tug|wrestl|play fight|rough/.test(l)) {
    return 'rough';
  }
  if (/stalk|plotting|creeping|birds|squirrel/.test(l)) {
    return 'hunting';
  }
  if (/needs to go/.test(l)) {
    return 'needs';
  }
  if (/hiding|low|sad/.test(l) || d.joy < 30) {
    return 'sad';
  }
  if (pet.petted > clock.now) {
    return 'happy';
  }
  if (d.energy < 26) {
    return 'tired';
  }
  if (pet.delight > 0.45 || pet.wiggleTimer > 0.3 || /chas|zoom|ball|play|bounc|run/.test(l)) {
    return 'play';
  }
  if (/telling|sing/.test(l)) {
    return 'chatty';
  }
  return 'calm';
}

export const sneeze = (pet) =>
  synthesizeVoice(scaleVoice(DOG_VOICES.sneeze, voicePitch(pet), voicePitch(pet)));

export const speak = extensible(function (pet, m, vol = 1) {
  if (!isAudioOn() || !pet) {
    return;
  }
  const k =
    voicePitch(pet) *
    (1 + (((pet.data.id || pet.data.name || 'x').charCodeAt(0) % 7) - 3) * 0.022) *
    randomBetween(1.045, 0.96);
  const pup = stageOf(pet.data) === 0;
  const kf = lerp(1, k, 0.62);
  const K = voiceKind(pet.data);
  const big = k < 0.9;
  const pan = clamp((pet.pos.x - cameraShift.x) * 0.16, -0.7, 0.7);
  const old = 1 - 0.18 * seniorAmount(pet.data);
  const V0 = vol * (pet === session.selectedPet ? 1 : 0.6) * old;
  const go = (o, at = 0, a = 1, q = 1) =>
    synthesizeVoice(scaleVoice(o, k * q, lerp(kf, kf * q, 0.5)), at, V0 * a, pan);
  m = m || voiceMood(pet);
  if (pet.model.cat) {
    const c = K === 'loud' ? 0.86 : K === 'soft' ? 1.12 : 1;
    const L = K === 'loud' ? 1.3 : K === 'soft' ? 0.62 : 1;
    const M = pup ? CAT_VOICES.mew : CAT_VOICES.meow;
    if (m === 'scared') {
      return chance(0.5) ? go(CAT_VOICES.hiss, 0, L) : go(CAT_VOICES.sad, 0, 0.6 * L, 1.15);
    }
    if (m === 'hungry' || m === 'needs') {
      go(CAT_VOICES.ask, 0, 1.1 * L, c);
      return chance(0.5) && go(CAT_VOICES.ask, 0.85, 1.1 * L, c * 1.06);
    }
    if (m === 'sad') {
      return go(CAT_VOICES.sad, 0, L, c);
    }
    if (m === 'rough') {
      return go(CAT_VOICES.grump, 0, L, c);
    }
    if (m === 'hunting') {
      go(CAT_VOICES.chirp, 0, 0.9);
      go(CAT_VOICES.chirp, 0.2, 0.8, 1.06);
      return chance(0.5) && go(CAT_VOICES.chirp, 0.38, 0.7, 1.1);
    }
    if (m === 'tired') {
      return go(CAT_VOICES.grump, 0, 0.6, 1.2);
    }
    if (m === 'alert') {
      return go(CAT_VOICES.grump, 0, L, c * 1.1);
    }
    if (m === 'happy') {
      return chance(0.6) ? go(CAT_VOICES.trill, 0, 1, c) : go(M, 0, 0.7 * L, c * 1.12);
    }
    if (m === 'play') {
      return K === 'chirpy' || chance(0.5)
        ? (go(CAT_VOICES.trill, 0, 1, c), go(CAT_VOICES.chirp, 0.3, 0.7, 1.15))
        : go(CAT_VOICES.mew, 0, 0.9 * L, c);
    }
    if (m === 'chatty') {
      return K === 'loud'
        ? go(CAT_VOICES.yowl, 0, 1.1, c)
        : (go(M, 0, L, c * 1.05), go(CAT_VOICES.trill, 0.62, 0.7, c));
    }
    return K === 'chirpy'
      ? go(CAT_VOICES.trill, 0, 1, c)
      : K === 'loud' && chance(0.4)
        ? go(CAT_VOICES.yowl, 0, 1, c)
        : go(M, 0, L, c);
  }
  const B = pup ? DOG_VOICES.yip : big ? DOG_VOICES.woof : DOG_VOICES.bark;
  const q = pup ? 0.8 : big ? 1.12 : 1;
  if (m === 'asleep') {
    go(DOG_VOICES.whimper, 0, 0.4, 0.9);
    return go(DOG_VOICES.arf, 0.4, 0.14, 0.8);
  }
  if (m === 'scared' || m === 'sad') {
    go(DOG_VOICES.whimper, 0, 1);
    go(DOG_VOICES.whimper, 0.26, 0.9, 1.06);
    return m === 'sad' && go(DOG_VOICES.whine, 0.55, 0.9);
  }
  if (m === 'hungry' || m === 'needs') {
    go(DOG_VOICES.whine, 0, 1.1);
    return go(B, 0.7, 0.55, q);
  }
  if (m === 'rough') {
    go(DOG_VOICES.grr, 0, 1.1);
    return chance(0.5) && go(DOG_VOICES.arf, 0.72, 0.8);
  }
  if (K === 'talk' && (m === 'chatty' || m === 'calm' || m === 'happy' || chance(0.35))) {
    return go(DOG_VOICES.talk, 0, 1.05, randomBetween(1.08, 0.94));
  }
  if (K === 'yodel') {
    return go(DOG_VOICES.talk, 0, 0.9, 1.45);
  }
  if (K === 'bay' && m !== 'happy') {
    go(DOG_VOICES.bay, 0, 1);
    return m === 'alert' || m === 'hunting' ? go(DOG_VOICES.bay, 0.72, 1, 1.05) : 0;
  }
  if (m === 'alert') {
    go(B, 0, 1.1, q * 0.92);
    go(B, 0.27, 1.1, q * 0.9);
    return chance(0.5) && go(B, 0.62, 1, q * 0.88);
  }
  if (m === 'hunting') {
    go(DOG_VOICES.arf, 0, 1, 1.08);
    go(DOG_VOICES.arf, 0.17, 1, 1.14);
    return go(DOG_VOICES.whine, 0.36, 0.6, 1.1);
  }
  if (m === 'tired') {
    return go(DOG_VOICES.sigh, 0, 1);
  }
  if (m === 'happy') {
    return chance(0.5) ? go(DOG_VOICES.arf, 0, 0.7, 1.05) : go(DOG_VOICES.whine, 0, 0.45, 1.1);
  }
  if (m === 'play') {
    go(pup ? DOG_VOICES.yip : DOG_VOICES.arf, 0, 1, 1.06);
    return go(pup ? DOG_VOICES.yip : B, 0.2, 0.85, q * 1.1);
  }
  if (m === 'chatty') {
    go(DOG_VOICES.whine, 0, 0.7);
    return go(DOG_VOICES.arf, 0.55, 0.8);
  }
  return go(B, 0, 0.85, q);
});

export let purrTimer = 0;
export const noiseBurst = (o, at, v, p) =>
  synthesizeVoice(
    o,
    at,
    v * (p === session.selectedPet ? 1 : 0.4),
    clamp((p.pos.x - cameraShift.x) * 0.16, -0.7, 0.7),
  );

export function playBodySounds(dt) {
  if (!isAudioOn() || session.mode !== 'play') {
    return;
  }
  for (const pet of petsHere()) {
    if (!pet.root.visible) {
      continue;
    }
    const me = pet === session.selectedPet;
    if (!me && pet.isDozing && Math.random() > dt * 0.05) {
      continue;
    }
    pet.bsT = (pet.bsT || 0) - dt;
    const run = pet.v > 1.3;
    if (pet.v > 0.5 && !pet.free && !pet.leapArc && session.place === 'room' && me) {
      const s = Math.floor(pet.gaitPhase * 2);
      if (s !== pet.stS) {
        pet.stS = s;
        const h = currentHome().floor;
        if (h !== 'carpet' && h !== 'foam') {
          synthesizeVoice(
            {
              d: 0.035,
              F: [
                [0, pet.model.cat ? 700 : 1500, 3200, 5200],
                [1, 900, 2400, 4200],
              ],
              g: [
                [0, 0.001],
                [0.1, 1],
                [1, 0.001],
              ],
              b: 0.7,
              Q: [1.5, 2, 2],
            },
            0,
            (pet.model.cat ? 0.025 : 0.07) * (run ? 1.4 : 1),
            0,
          );
        }
      }
    }
    if (pet.bsT > 0) {
      continue;
    }
    const sn =
      (pet.pose === 'sniff' && pet.activity !== 'walk') || (pet.wp === 'sniff' && pet.activity === 'walk');
    if (sn) {
      noiseBurst(DOG_VOICES.sniff, 0, 1, pet);
      noiseBurst(DOG_VOICES.sniff, 0.13, 0.9, pet);
      if (chance(0.5)) {
        noiseBurst(DOG_VOICES.sniff, 0.26, 0.8, pet);
      }
      pet.bsT = randomBetween(1.5, 0.7);
    } else if (
      !pet.model.cat &&
      me &&
      !pet.isDozing &&
      (pet.delight > 0.35 || pet.v > 1.6 || pet.wag > 0.8)
    ) {
      for (let i = 0; i < 4; i++) {
        noiseBurst(DOG_VOICES.pant, i * 0.19, 1 - (i % 2) * 0.35, pet);
      }
      pet.bsT = randomBetween(1.6, 0.8);
    } else if (pet.isDozing) {
      if (
        hasPersonality(pet, 'sleepy') ||
        seniorAmount(pet.data) > 0.3 ||
        ['frenchie', 'pug', 'frug', 'sharpei', 'boxer', 'boston'].includes(pet.data.breed) ||
        chance(0.35)
      ) {
        noiseBurst(
          scaleVoice(DOG_VOICES.snore, pet.model.cat ? 1.7 : lerp(1, voicePitch(pet), 0.7), 1),
          0,
          pet.model.cat ? 0.45 : 1,
          pet,
        );
      } else {
        noiseBurst(DOG_VOICES.sigh, 0, 0.5, pet);
      }
      pet.bsT = randomBetween(5, 3);
    } else if (pet.pose === 'lie' && me && chance(0.12) && pet.data.energy < 70) {
      noiseBurst(scaleVoice(DOG_VOICES.sigh, 1, pet.model.cat ? 1.3 : 1), 0, 0.8, pet);
      pet.bsT = 9;
    } else {
      pet.bsT = 0.4;
    }
    if (pet.model.cat && pet.petted > clock.now && pet.data.joy > 45 && me) {
      sound.purr();
    }
  }
}

/** Runs once at start-up, in the order listed in app/features.js. */
export function setup() {
  {
    const i0 = sound.init.bind(sound);
    sound.init = function () {
      i0();
      if (!audio.context) {
        return;
      }
      if (audio.context.state === 'suspended') {
        audio.context.resume().catch(() => {});
      }
      if (audio.graph) {
        return;
      }
      buildAudioGraph(audio.context);
    };
  }
  sound.voice = function (p) {
    p.tw = 0.3;
    const n = performance.now();
    if (p.voT > n) {
      return;
    }
    p.voT = n + (p.model.cat ? 420 : 260);
    speak(p);
  };
  sound.howl = (p) => {
    if (isAudioOn()) {
      synthesizeVoice(scaleVoice(DOG_VOICES.howl, voicePitch(p), lerp(1, voicePitch(p), 0.6)), 0, 0.9, 0);
    }
  };
  sound.trill = function () {
    if (!isAudioOn()) {
      return;
    }
    const p =
      session.selectedPet && session.selectedPet.model.cat
        ? session.selectedPet
        : petsHere().find((q) => q.model.cat);
    if (p) {
      speak(p, 'happy');
    }
  };
  sound.purr = function (v = 1) {
    const n = performance.now();
    if (!isAudioOn() || purrTimer > n) {
      return;
    }
    purrTimer = n + 1950;
    const p =
      session.selectedPet && session.selectedPet.model.cat
        ? session.selectedPet
        : petsHere().find((q) => q.model.cat);
    const k = p ? lerp(1, voicePitch(p), 0.3) : 1;
    synthesizeVoice(scaleVoice(CAT_VOICES.purrA, k, 1), 0, v, 0);
    synthesizeVoice(scaleVoice(CAT_VOICES.purrB, k, 1), 1.05, v, 0);
  };
  /* the small sounds a body makes */
  extendMethod(
    Pet.prototype,
    'yawn',
    (base) =>
      function () {
        base.call(this);
        if (isAudioOn() && this.root.visible && (this === session.selectedPet || chance(0.3))) {
          setTimeout(
            () =>
              synthesizeVoice(
                scaleVoice(DOG_VOICES.yawn, voicePitch(this) * (this.model.cat ? 1.25 : 1), 1),
                0,
                this === session.selectedPet ? 1 : 0.4,
                0,
              ),
            250,
          );
        }
      },
  );
}
