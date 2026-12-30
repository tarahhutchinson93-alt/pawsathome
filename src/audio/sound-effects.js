/**
 * Sound
 */
import { randomBetween } from '../core/helpers.js';
import { voicePitch } from '../pets/growth/aging.js';
import { savedGame } from '../save/game-save.js';
import { audio } from '../state/audio.js';

export const sound = {
  init() {
    if (audio.context || !savedGame.snd) {
      return;
    }
    try {
      audio.context = new (window.AudioContext || window.webkitAudioContext)();
      audio.masterGain = audio.context.createGain();
      audio.masterGain.gain.value = 0.5;
      audio.masterGain.connect(audio.context.destination);
    } catch (e) {}
  },
  tone(f0, f1, d, ty = 'sine', v = 0.2, at = 0, form) {
    if (!audio.context || !savedGame.snd) {
      return;
    }
    const t = audio.context.currentTime + at;
    const o = audio.context.createOscillator();
    const g = audio.context.createGain();
    o.type = ty;
    o.frequency.setValueAtTime(f0, t);
    o.frequency.exponentialRampToValueAtTime(f1, t + d);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(v, t + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t + d);
    let n = o;
    if (form) {
      const b = audio.context.createBiquadFilter();
      b.type = 'bandpass';
      b.Q.value = 2.2;
      b.frequency.setValueAtTime(form[0], t);
      b.frequency.linearRampToValueAtTime(form[1], t + d * 0.4);
      b.frequency.linearRampToValueAtTime(form[2], t + d);
      n.connect(b);
      n = b;
    }
    n.connect(g);
    g.connect(audio.masterGain);
    o.start(t);
    o.stop(t + d + 0.03);
  },
  bark(p = 1) {
    for (const a of [0, 0.17]) {
      this.tone(620 * p, 300 * p, 0.12, 'sawtooth', 0.5, a, [900, 1500, 700]);
      this.tone(420 * p, 190 * p, 0.1, 'square', 0.12, a, [600, 900, 500]);
    }
  },
  meow(p = 1) {
    this.tone(560 * p, 720 * p, 0.16, 'sawtooth', 0.42, 0, [800, 1700, 2100]);
    this.tone(730 * p, 430 * p, 0.36, 'sawtooth', 0.45, 0.13, [2100, 1500, 700]);
  },
  voice(pet) {
    if (pet.model.cat) {
      this.meow((1.02 + (pet.data.name.length % 4) * 0.05) * voicePitch(pet));
    } else {
      this.bark((0.96 + (pet.data.name.length % 4) * 0.06) * voicePitch(pet));
    }
    pet.tw = 0.3;
  },
  trill(p = 1) {
    this.tone(420 * p, 760 * p, 0.2, 'sawtooth', 0.28, 0, [700, 1300, 1700]);
    for (let i = 0; i < 4; i++) {
      this.tone((450 + i * 60) * p, (480 + i * 60) * p, 0.035, 'triangle', 0.1, i * 0.045);
    }
  },
  purr() {
    for (let i = 0; i < 5; i++) {
      this.tone(52, 44, 0.07, 'sawtooth', 0.16, i * 0.085, [180, 240, 180]);
    }
  },
  pop() {
    this.tone(520, 880, 0.09, 'sine', 0.22);
  },
  yay() {
    [523, 659, 784, 1047].forEach((f, i) => this.tone(f, f, 0.22, 'triangle', 0.2, i * 0.09));
  },
  coin() {
    this.tone(988, 988, 0.08, 'triangle', 0.18);
    this.tone(1319, 1319, 0.25, 'triangle', 0.18, 0.08);
  },
  crunch() {
    this.tone(randomBetween(300, 200), 90, 0.05, 'square', 0.12);
  },
  splash() {
    this.tone(900, 1500, 0.07, 'sine', 0.1);
  },
};

export const chimeTimer = 0;
export const chimeIndex = 0;
export const CHIME_CHORDS = [
  [262, 330, 392, 494],
  [220, 262, 330, 392],
  [175, 220, 262, 330],
  [196, 247, 294, 392],
];
