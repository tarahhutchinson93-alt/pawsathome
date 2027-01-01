/**
 * The band each note is worked out once and kept: plucked strings really are a plucked string in miniature
 */
import { isAudioOn } from './voices.js';
import { extensible } from '../core/extensible.js';
import { clamp, ease, lerp, randomBetween } from '../core/helpers.js';
import { TAU, chance } from '../core/units.js';
import { IS_NIGHT } from '../engine/renderer.js';
import { savedGame } from '../save/game-save.js';
import { audio } from '../state/audio.js';
import { season } from '../state/season.js';
import { session } from '../state/session.js';

export const midiToFrequency = (m) => 440 * 2 ** ((m - 69) / 12);

export function instrumentBuffer(k, m) {
  const key = k + m;
  if (audio.graph.buf[key]) {
    return audio.graph.buf[key];
  }
  const A = audio.graph.A;
  const sr = A.sampleRate;
  const f = midiToFrequency(m);
  const L = {
    pno: 2.6,
    gtr: 2.2,
    uke: 1.3,
    bjo: 1,
    bas: 1.5,
    kal: 1.7,
    bel: 2.6,
    flt: 1.1,
    shk: 0.09,
    brs: 0.22,
    wood: 0.09,
  }[k];
  const b = A.createBuffer(1, (sr * L) | 0, sr);
  const o = b.getChannelData(0);
  const n = o.length;
  if (['gtr', 'uke', 'bjo', 'bas'].includes(k)) {
    const N = Math.max(2, Math.round(sr / f - 0.5));
    const r = new Float32Array(N);
    const br = {
      gtr: 0.42,
      uke: 0.55,
      bjo: 0.85,
      bas: 0.16,
    }[k];
    const dk = {
      gtr: 0.9965,
      uke: 0.993,
      bjo: 0.988,
      bas: 0.9955,
    }[k];
    let lp = 0;
    for (let i = 0; i < N; i++) {
      lp += (Math.random() * 2 - 1 - lp) * br;
      r[i] = lp;
    }
    const ps = Math.max(1, (N * 0.21) | 0);
    const r2 = r.slice();
    for (let i = 0; i < N; i++) {
      r[i] = r2[i] - r2[(i + ps) % N] * 0.8;
    }
    b.rate = (f * (N + 0.5)) / sr;
    let j = 0;
    let b1 = 0;
    for (let i = 0; i < n; i++) {
      const v = r[j];
      const w = r[(j + 1) % N];
      r[j] = (v * (0.5 + 0.0) + w * 0.5) * dk;
      j = (j + 1) % N;
      b1 += (v - b1) * (k === 'bas' ? 0.25 : 0.8);
      o[i] = b1;
    }
  } else if (k === 'pno') {
    const P = [
      [1, 1, 1.5],
      [2, 0.42, 2.2],
      [3, 0.2, 3.1],
      [4, 0.09, 4.2],
      [5, 0.05, 5.5],
      [7, 0.02, 7],
    ];
    for (let i = 0; i < n; i++) {
      const t = i / sr;
      let v = 0;
      for (const [h, a, d] of P) {
        if (f * h < sr * 0.4) {
          v +=
            a * Math.sin(TAU * f * h * (1 + h * h * 0.00012) * t) * Math.exp(-t * d * (1 + (m - 60) * 0.018));
        }
      }
      o[i] =
        v * (1 - Math.exp(-t * 420)) + (t < 0.012 ? (Math.random() * 2 - 1) * 0.05 * (1 - t / 0.012) : 0);
    }
  } else if (k === 'kal' || k === 'bel') {
    const P =
      k === 'kal'
        ? [
            [1, 1, 3],
            [2.76, 0.16, 9],
            [5.4, 0.09, 16],
          ]
        : [
            [1, 1, 1.9],
            [2, 0.3, 2.6],
            [3.01, 0.22, 3.6],
            [5.4, 0.1, 6],
          ];
    for (let i = 0; i < n; i++) {
      const t = i / sr;
      let v = 0;
      for (const [h, a, d] of P) {
        v += a * Math.sin(TAU * f * h * t) * Math.exp(-t * d);
      }
      o[i] = v * (1 - Math.exp(-t * 900));
    }
  } else if (k === 'flt') {
    let lp = 0;
    for (let i = 0; i < n; i++) {
      const t = i / sr;
      const vb = 1 + 0.0035 * Math.sin(t * 33) * clamp(t * 3, 0, 1);
      const e = Math.min(1, t / 0.07) * Math.min(1, (L - t) / 0.2);
      lp += (Math.random() * 2 - 1 - lp) * 0.2;
      o[i] =
        e *
        (Math.sin(TAU * f * vb * t) +
          0.18 * Math.sin(12.5664 * f * vb * t) +
          0.05 * Math.sin(18.85 * f * t) +
          lp * 0.12);
    }
  } else {
    let lp = 0;
    for (let i = 0; i < n; i++) {
      const t = i / sr;
      const w = Math.random() * 2 - 1;
      lp += (w - lp) * (k === 'shk' ? 0.9 : k === 'brs' ? 0.45 : 0.3);
      o[i] =
        k === 'wood'
          ? Math.sin(TAU * 820 * t) * Math.exp(-t * 90) + w * 0.15 * Math.exp(-t * 200)
          : (k === 'shk' ? w - lp : lp) *
            Math.exp(-t * (k === 'shk' ? 55 : 17)) *
            (k === 'brs' ? Math.min(1, t / 0.03) : 1);
    }
  }
  let pk = 0;
  for (let i = 0; i < n; i++) {
    pk = Math.max(pk, Math.abs(o[i]));
  }
  for (let i = 0; i < n; i++) {
    o[i] *= (0.8 / pk) * Math.min(1, (n - i) / (sr * 0.03));
  }
  return (audio.graph.buf[key] = b);
}

export const playNote = (k, m, t, v, pan = 0, to) => {
  const A = audio.graph.A;
  const s = A.createBufferSource();
  const g = A.createGain();
  s.buffer = instrumentBuffer(k, m);
  if (s.buffer.rate) {
    s.playbackRate.value = s.buffer.rate;
  }
  g.gain.value = v;
  s.connect(g);
  if (pan && A.createStereoPanner) {
    const p = A.createStereoPanner();
    p.pan.value = pan;
    g.connect(p);
    p.connect(to || audio.graph.mu);
  } else {
    g.connect(to || audio.graph.mu);
  }
  s.start(t);
};

export /* tunes: key (midi), beats a bar, tempo, chords one per bar, melodies as [scale step, beats]. A step of null rests */
const MAJOR_SCALE = [0, 2, 4, 5, 7, 9, 11];

export const scaleStep = (r, s, sc2 = MAJOR_SCALE) => r + 12 * Math.floor(s / 7) + sc2[((s % 7) + 7) % 7];

export const TUNES = {
  home: {
    r: 60,
    n: 3,
    bpm: 92,
    sw: 0,
    ld: 'kal',
    ac: 'pno',
    cr: ['0', '5', '3', '4', '0', '2', '3 4', '0', '3', '2', '1', '0', '3', '2', '1 4', '0'],
    a: [
      [4, 1],
      [5, 1],
      [4, 1],
      [2, 2],
      [0, 1],
      [3, 1],
      [5, 1],
      [7, 1],
      [6, 2],
      [4, 1],
      [4, 1],
      [5, 1],
      [7, 1],
      [8, 2],
      [6, 1],
      [5, 1],
      [3, 1],
      [1, 1],
      [0, 3],
    ],
    b: [
      [7, 2],
      [5, 1],
      [6, 1],
      [4, 2],
      [5, 1],
      [3, 1],
      [1, 1],
      [4, 3],
      [7, 2],
      [5, 1],
      [8, 1],
      [6, 1],
      [4, 1],
      [3, 1],
      [1, 1],
      [-1, 1],
      [0, 3],
    ],
    pc: 'brs',
  },
  cozy: {
    r: 65,
    n: 4,
    bpm: 78,
    ld: 'kal',
    ac: 'pno',
    cr: ['0', '4', '5', '3', '0', '4', '3', '4 0'],
    a: [
      [4, 1],
      [2, 0.5],
      [4, 0.5],
      [7, 2],
      [6, 1],
      [4, 0.5],
      [6, 0.5],
      [8, 2],
      [7, 1],
      [5, 0.5],
      [4, 0.5],
      [2, 2],
      [3, 1],
      [2, 0.5],
      [1, 0.5],
      [2, 2],
    ],
    b: [
      [0, 1],
      [2, 1],
      [4, 1.5],
      [2, 0.5],
      [1, 1],
      [4, 1],
      [6, 2],
      [5, 1],
      [4, 0.5],
      [3, 0.5],
      [5, 2],
      [4, 1],
      [1, 1],
      [0, 2],
    ],
    pc: 'shk',
  },
  night: {
    r: 62,
    n: 3,
    bpm: 66,
    ld: 'pno',
    ac: 'kal',
    cr: ['0', '3', '0', '4', '5', '3', '4', '0'],
    a: [
      [2, 2],
      [4, 1],
      [5, 3],
      [4, 2],
      [2, 1],
      [1, 3],
      [0, 2],
      [2, 1],
      [3, 2],
      [5, 1],
      [4, 2],
      [1, 1],
      [0, 3],
    ],
    b: [
      [7, 2],
      [6, 1],
      [5, 2],
      [3, 1],
      [4, 3],
      [6, 2],
      [4, 1],
      [2, 2],
      [4, 1],
      [3, 3],
      [1, 2],
      [-1, 1],
      [0, 3],
    ],
    pc: null,
    soft: 1,
  },
  yard: {
    r: 67,
    n: 4,
    bpm: 112,
    sw: 0.14,
    ld: 'uke',
    ac: 'gtr',
    cr: ['0', '3', '4', '0', '5', '1', '4', '0'],
    a: [
      [4, 0.5],
      [4, 0.5],
      [5, 0.5],
      [4, 0.5],
      [2, 1],
      [0, 1],
      [3, 0.5],
      [3, 0.5],
      [5, 0.5],
      [3, 0.5],
      [7, 2],
      [6, 0.5],
      [6, 0.5],
      [8, 0.5],
      [6, 0.5],
      [4, 1],
      [1, 1],
      [2, 1],
      [0, 1],
      [0, 2],
    ],
    b: [
      [7, 1],
      [7, 0.5],
      [5, 0.5],
      [4, 1],
      [2, 1],
      [5, 1],
      [3, 0.5],
      [1, 0.5],
      [5, 2],
      [6, 1],
      [4, 0.5],
      [6, 0.5],
      [8, 1],
      [6, 1],
      [7, 1],
      [4, 1],
      [0, 2],
    ],
    pc: 'shk',
  },
  beach: {
    r: 60,
    n: 4,
    bpm: 104,
    sw: 0.16,
    ld: 'uke',
    ac: 'uke',
    cr: ['0', '0', '3', '0', '4', '3', '0', '4'],
    a: [
      [null, 0.5],
      [4, 0.5],
      [4, 0.5],
      [7, 0.5],
      [4, 1],
      [2, 1],
      [null, 0.5],
      [2, 0.5],
      [4, 0.5],
      [2, 0.5],
      [0, 2],
      [null, 0.5],
      [5, 0.5],
      [5, 0.5],
      [7, 0.5],
      [5, 1],
      [3, 1],
      [4, 1.5],
      [2, 0.5],
      [0, 2],
    ],
    b: [
      [8, 1],
      [6, 0.5],
      [8, 0.5],
      [6, 2],
      [7, 1],
      [5, 0.5],
      [7, 0.5],
      [5, 2],
      [4, 1],
      [2, 0.5],
      [4, 0.5],
      [7, 1],
      [4, 1],
      [1, 1],
      [2, 1],
      [4, 2],
    ],
    pc: 'shk',
  },
  woods: {
    r: 62,
    n: 3,
    bpm: 96,
    ld: 'flt',
    ac: 'gtr',
    cr: ['0', '4', '5', '2', '3', '0', '3', '4', '0', '4', '5', '2', '3', '0', '4', '0'],
    a: [
      [4, 2],
      [2, 1],
      [1, 2],
      [2, 1],
      [0, 3],
      [2, 3],
      [3, 2],
      [5, 1],
      [4, 2],
      [2, 1],
      [1, 1],
      [2, 1],
      [3, 1],
      [4, 3],
    ],
    b: [
      [7, 2],
      [4, 1],
      [6, 2],
      [4, 1],
      [5, 1],
      [7, 1],
      [5, 1],
      [4, 3],
      [5, 2],
      [3, 1],
      [2, 2],
      [0, 1],
      [1, 2],
      [-1, 1],
      [0, 3],
    ],
    pc: null,
  },
  hike: {
    r: 64,
    n: 4,
    bpm: 100,
    ld: 'flt',
    ac: 'gtr',
    cr: ['0', '4', '5', '3', '0', '4', '3', '0'],
    a: [
      [0, 1],
      [2, 0.5],
      [4, 0.5],
      [7, 1.5],
      [6, 0.5],
      [4, 1],
      [6, 0.5],
      [4, 0.5],
      [1, 2],
      [5, 1],
      [4, 0.5],
      [2, 0.5],
      [5, 1.5],
      [7, 0.5],
      [5, 1],
      [3, 1],
      [4, 2],
    ],
    b: [
      [9, 1.5],
      [7, 0.5],
      [4, 2],
      [8, 1.5],
      [6, 0.5],
      [4, 2],
      [5, 0.5],
      [7, 0.5],
      [5, 1],
      [3, 1],
      [1, 1],
      [2, 1],
      [1, 1],
      [0, 2],
    ],
    pc: 'wood',
  },
  farm: {
    r: 67,
    n: 4,
    bpm: 112,
    sw: 0.06,
    ld: 'uke',
    ac: 'gtr',
    cr: ['0', '0', '3', '0', '0', '5', '4', '0'],
    a: [
      [0, 0.5],
      [2, 0.5],
      [4, 0.5],
      [2, 0.5],
      [5, 0.5],
      [4, 0.5],
      [2, 1],
      [0, 0.5],
      [2, 0.5],
      [4, 0.5],
      [5, 0.5],
      [7, 2],
      [5, 0.5],
      [7, 0.5],
      [5, 0.5],
      [3, 0.5],
      [5, 1],
      [3, 1],
      [4, 0.5],
      [2, 0.5],
      [1, 0.5],
      [2, 0.5],
      [0, 2],
    ],
    b: [
      [7, 1],
      [7, 0.5],
      [8, 0.5],
      [7, 0.5],
      [5, 0.5],
      [4, 1],
      [5, 0.5],
      [4, 0.5],
      [2, 0.5],
      [4, 0.5],
      [5, 2],
      [6, 0.5],
      [6, 0.5],
      [4, 0.5],
      [6, 0.5],
      [8, 1],
      [6, 1],
      [7, 0.5],
      [4, 0.5],
      [2, 0.5],
      [1, 0.5],
      [0, 2],
    ],
    pc: 'wood',
  },
  game: {
    r: 65,
    n: 4,
    bpm: 100,
    ld: 'kal',
    ac: 'uke',
    cr: ['0', '5', '3', '4'],
    a: [
      [2, 0.5],
      [4, 0.5],
      [7, 1],
      [4, 0.5],
      [2, 0.5],
      [4, 1],
      [0, 0.5],
      [2, 0.5],
      [5, 1],
      [4, 2],
      [3, 0.5],
      [5, 0.5],
      [7, 1],
      [5, 0.5],
      [3, 0.5],
      [5, 1],
      [4, 0.5],
      [3, 0.5],
      [1, 1],
      [4, 2],
    ],
    b: [
      [7, 1],
      [4, 1],
      [6, 0.5],
      [7, 0.5],
      [4, 1],
      [5, 1],
      [2, 1],
      [4, 2],
      [5, 1],
      [3, 1],
      [4, 0.5],
      [5, 0.5],
      [3, 1],
      [1, 0.5],
      [3, 0.5],
      [6, 1],
      [4, 2],
    ],
    pc: 'shk',
    soft: 1,
  },
};

/** Places without a tune of their own borrow one. */
const BORROWED_TUNES = { park: 'yard', zoo: 'farm', bistro: 'cozy', salon: 'cozy', vet: 'cozy' };
const tuneForOuting = (key) => (TUNES[key] ? key : (BORROWED_TUNES[key] ?? 'woods'));

export const tuneNow = () =>
  session.openGame && session.openGame !== 'list'
    ? 'game'
    : IS_NIGHT && session.place !== 'yard'
      ? songNumber % 3 === 2
        ? 'cozy'
        : 'night'
      : session.place === 'yard'
        ? tuneForOuting(session.outingKey)
        : songNumber % 2
          ? 'cozy'
          : 'home';
export let songNumber = 0;
export let songGap = 0;
export let musicVolume = 0;

export function composeSong(k) {
  const T = TUNES[k];
  const b = 60 / (T.bpm * 0.9);
  const ev = [];
  const form = ['a', 'b'];
  const soft = T.soft ? 0.72 : 1;
  const bars = T.cr.length;
  let t0 = 0;
  for (const [fi, sec] of form.entries()) {
    let t = 0;
    let i = 0;
    const M = T[sec];
    while (t < bars * T.n - 0.01) {
      const [written, d] = M[i % M.length];
      let s = written;
      if (s !== null && (d >= 1.5 || t % T.n < 0.01 || (d >= 1 && t % 1 < 0.01))) {
        /* long and strong notes always belong to the chord under them */
        const cs = T.cr[Math.min(bars - 1, Math.floor(t / T.n))].split(' ').map(Number);
        const c = cs[Math.min(cs.length - 1, Math.floor((t % T.n) / (T.n / cs.length)))];
        const iv = (((s - c) % 7) + 7) % 7;
        if (![0, 2, 4].includes(iv)) {
          s += iv === 6 || iv === 3 ? 1 : -1;
        }
      }
      const loop = Math.floor(i / M.length);
      i++;
      if (s !== null) {
        const sw = T.sw && t % 1 > 0.4 ? T.sw : 0;
        const v = (0.3 + 0.07 * (t % T.n === 0) + randomBetween(0.03)) * soft;
        ev.push([
          t0 + (t + sw) * b + randomBetween(0.012),
          T.ld,
          scaleStep(T.r + (T.ld === 'gtr' || T.ld === 'uke' || T.ld === 'bjo' || T.ld === 'pno' ? 0 : 12), s),
          v * (fi === 2 ? 0.92 : 1),
          0.12,
        ]);
        if (fi === 2 && d >= 1 && loop === 0 && chance(0.4)) {
          ev.push([
            t0 + (t + sw + d / 2) * b,
            T.ld,
            scaleStep(T.r, s + (chance(0.5) ? 2 : -3)) + (T.ld === 'flt' || T.ld === 'kal' ? 12 : 0),
            v * 0.45,
            0.12,
          ]);
        }
      }
      t += d;
    }
    for (let q = 0; q < bars; q++) {
      const cs = T.cr[q].split(' ').map(Number);
      for (let bt = 0; bt < T.n; bt++) {
        const c = cs[Math.min(cs.length - 1, Math.floor(bt / (T.n / cs.length)))];
        const t1 = t0 + (q * T.n + bt) * b;
        const ch = [c, c + 2, c + 4].map(
          (s) => scaleStep(T.r - 12, s) + (scaleStep(T.r - 12, s) < T.r - 9 ? 12 : 0),
        );
        if (bt === 0) {
          ev.push([t1, 'bas', scaleStep(T.r - 12, bt ? c + 4 : c), 0.13 * soft, 0]);
        }
        if (T.n === 3) {
          if (bt) {
            ch.slice(bt - 1, bt + 1).forEach((m, j) =>
              ev.push([t1 + j * 0.02, T.ac, m + 12, 0.06 * soft, -0.22]),
            );
          } else if (T.ac === 'kal') {
            ev.push([t1, T.ac, ch[1] + 12, 0.12, -0.25]);
          }
        } else if (T.bpm > 98) {
          if (bt === 2) {
            ch.forEach((m, j) => ev.push([t1 + j * 0.03, T.ac, m + 12, 0.055 * soft, -0.22]));
          }
          if (bt % 2) {
            ev.push([
              t1 + (0.5 + (T.sw || 0)) * b,
              T.ac,
              ch[(bt * 2 + q) % 3] + (bt % 2 ? 12 : 0),
              0.08 * soft,
              -0.25,
            ]);
          }
        } else {
          ev.push([t1, T.ac, ch[bt % 3] + 12, 0.075 * soft, -0.2]);
        }
        if (0) {
          if (T.pc === 'shk') {
            ev.push([t1, 'shk', 60, 0.035, 0.3], [t1 + b / 2, 'shk', 60, 0.06, 0.3]);
          } else if (T.pc === 'brs') {
            if (bt) {
              ev.push([t1, 'brs', 60, 0.045, 0.3]);
            }
          } else if (bt % 2) {
            ev.push([t1, 'wood', 60, 0.05, 0.3]);
          }
        }
      }
    }
    t0 += bars * T.n * b;
  }
  ev.push(
    [t0, T.ld, T.r + (T.ld === 'flt' || T.ld === 'kal' ? 12 : 0), 0.3 * soft, 0.1],
    [t0 + 0.05, T.ac, T.r + 4, 0.14, -0.2],
    [t0 + 0.1, T.ac, T.r + 7, 0.12, -0.2],
    [t0, 'bas', T.r - 12, 0.12 * soft, 0],
  );
  if (season.isWinter && session.place === 'yard') {
    for (const e of ev.slice()) {
      if (e[1] === T.ld && chance(0.3)) {
        ev.push([e[0], 'bel', e[2] + 12, e[3] * 0.22, 0.35]);
      }
    }
  }
  const gv =
    {
      yard: 2.3,
      beach: 2.2,
      farm: 2.4,
      game: 1.5,
      woods: 0.58,
      hike: 0.52,
      night: 1.25,
    }[k] || 1;
  for (const e of ev) {
    e[3] *= gv;
  }
  return {
    k,
    ev: ev.sort((a, c) => a[0] - c[0]),
    i: 0,
    len: t0 + 2.6,
  };
}

export const updateMusic = extensible(function (dt) {
  if (!isAudioOn()) {
    return;
  }
  const A = audio.graph.A;
  const want = savedGame.mus === 0 ? 0 : session.openGame ? 0.055 : 0.085;
  musicVolume = lerp(musicVolume, want, ease(1.2, dt));
  audio.graph.mu.gain.value = musicVolume;
  if (savedGame.mus === 0) {
    audio.noteQueue = null;
    return;
  }
  const k = tuneNow();
  const fam = (q) => (q === 'home' || q === 'cozy' || q === 'night' ? 'in' : q);
  if (audio.noteQueue && fam(audio.noteQueue.k) !== fam(k)) {
    audio.noteQueue = null;
    songGap = 1.2;
  }
  if (!audio.noteQueue) {
    if ((songGap -= dt) > 0) {
      return;
    }
    audio.noteQueue = composeSong(k);
    audio.noteQueue.t = A.currentTime + 0.15;
    songNumber++;
  }
  if (A.currentTime - audio.noteQueue.t > audio.noteQueue.len + 30) {
    audio.noteQueue = null;
    return;
  }
  while (
    audio.noteQueue.i < audio.noteQueue.ev.length &&
    audio.noteQueue.t + audio.noteQueue.ev[audio.noteQueue.i][0] < A.currentTime + 0.35
  ) {
    const e = audio.noteQueue.ev[audio.noteQueue.i++];
    const t = audio.noteQueue.t + e[0];
    if (t > A.currentTime - 0.02) {
      playNote(e[1], e[2], Math.max(t, A.currentTime), e[3] * 2.1, e[4]);
    }
  }
  if (
    audio.noteQueue.i >= audio.noteQueue.ev.length &&
    A.currentTime > audio.noteQueue.t + audio.noteQueue.len
  ) {
    audio.noteQueue = null;
    songGap = randomBetween(34, 18);
  }
});
