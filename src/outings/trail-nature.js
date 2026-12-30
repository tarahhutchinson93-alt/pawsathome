/**
 * The long trail, properly wild
 */
import { backgroundSoundFor } from '../audio/howls-and-window-weather.js';
import { TUNES, musicVolume, updateMusic } from '../audio/music.js';
import { playRecording, recordings } from '../audio/recorded-voices.js';
import { VOICE_CLIPS } from '../audio/recordings.js';
import { isAudioOn, synthesizeVoice } from '../audio/voices.js';
import { extendMethod } from '../core/extensible.js';
import { clamp, randomBetween } from '../core/helpers.js';
import { TAU, chance } from '../core/units.js';
import { IS_NIGHT } from '../engine/renderer.js';
import { updateSelfDirected } from '../pets/behavior/natural-choices.js';
import { MOVING_POSES, POSES, Pet } from '../pets/pet.js';
import { savedGame } from '../save/game-save.js';
import { audio } from '../state/audio.js';
import { outing } from '../state/outing.js';
import { season } from '../state/season.js';
import { session } from '../state/session.js';

export let brookSound = null;
export let birdsongTimer = 2;
export let footstepHeight = -1;

export function updateNatureSounds(dt) {
  const out = session.place === 'yard' && session.mode === 'play';
  const A = isAudioOn() ? audio.graph.A : null;
  if (!A) {
    if (brookSound) {
      try {
        brookSound.s.stop();
      } catch (e) {}
      brookSound = null;
    }
    return;
  }
  const near =
    out &&
    (session.outingKey === 'hike' ||
      session.outingKey === 'woods' ||
      (session.outingKey === 'farm' && session.selectedPet && session.selectedPet.pos.x > 6.5));
  const lvl0 = !near
    ? 0
    : session.outingKey === 'hike'
      ? outing.trailObstacles
        ? outing.trailObstacles.userData.wet || 0.06
        : clamp(
            1.15 -
              Math.hypot(
                (session.selectedPet ? session.selectedPet.pos.x : 0) + 4.6,
                (session.selectedPet ? session.selectedPet.pos.z : 0) + 3.4,
              ) *
                0.13,
            0.14,
            0.95,
          )
      : session.outingKey === 'woods'
        ? 0.4
        : 0.18;
  if (near && (!brookSound || brookSound.A !== A)) {
    const s = A.createBufferSource();
    const g = A.createGain();
    s.buffer = backgroundSoundFor('brook');
    s.loop = true;
    s.loopEnd = s.buffer.end;
    g.gain.value = 0;
    s.connect(g);
    g.connect(audio.graph.am);
    s.start();
    brookSound = {
      s,
      g,
      A,
    };
  }
  if (brookSound) {
    brookSound.g.gain.setTargetAtTime(lvl0 * 1.1, A.currentTime, 0.7);
    if (!near && (brookSound.off = (brookSound.off || 0) + dt) > 4) {
      try {
        brookSound.s.stop();
      } catch (e) {}
      brookSound = null;
    } else if (near) {
      brookSound.off = 0;
    }
  }
  if (out && (birdsongTimer -= dt) < 0 && recordings && recordings.A === A) {
    const wild = session.outingKey === 'hike' || session.outingKey === 'woods';
    birdsongTimer = wild ? randomBetween(6.5, 2.2) : randomBetween(20, 9);
    const pan = randomBetween(0.8, -0.8);
    if (IS_NIGHT) {
      playRecording('cricket', (Math.random() * 2) | 0, 0, wild ? 0.1 : 0.07, randomBetween(1.04, 0.96), pan);
    } else if (!(season.isWinter && chance(0.6)) && season.weather !== 'rain') {
      const i = (Math.random() * VOICE_CLIPS.bird.length) | 0;
      const far = randomBetween(1, 0.35);
      playRecording('bird', i, 0, (wild ? 0.17 : 0.09) * far, randomBetween(1.05, 0.95), pan);
      if (wild && chance(0.4)) {
        playRecording(
          'bird',
          i,
          VOICE_CLIPS.bird[i][1] + randomBetween(1.6, 0.7),
          0.1 * far,
          randomBetween(1.05, 0.95),
          -pan * 0.7,
        );
      }
    }
  }
  /* paws on a dirt path */
  if (
    out &&
    session.selectedPet &&
    session.selectedPet.v > 0.5 &&
    !session.selectedPet.leapArc &&
    !(session.selectedPet.jumpTime < 1) &&
    session.outingKey !== 'beach'
  ) {
    const s = Math.floor(session.selectedPet.gaitPhase * 2);
    if (s !== footstepHeight) {
      footstepHeight = s;
      const run = session.selectedPet.v > 1.4;
      synthesizeVoice(
        {
          d: 0.05,
          F: [
            [0, 520, 1300, 2600],
            [1, 300, 800, 1800],
          ],
          g: [
            [0, 0.001],
            [0.12, 1],
            [0.5, 0.3],
            [1, 0.001],
          ],
          b: 0.6,
          Q: [1.2, 1.4, 1.6],
          lo: 900,
        },
        0,
        (run ? 0.05 : 0.028) *
          (session.outingKey === 'hike' ? 1.3 : 0.7) *
          clamp(session.selectedPet.root.scale.x, 0.5, 1.2),
        0,
      );
    }
  }
}

/** Runs once at start-up, in the order listed in app/features.js. */
export function setup() {
  /* nature first: real birds, a brook, dirt under paws, and only a little music */
  {
    const brook = () => {
      const key = 'bedbrook';
      if (audio.graph.buf[key]) {
        return audio.graph.buf[key];
      }
      const A = audio.graph.A;
      const sr = A.sampleRate;
      const L = 8;
      const n = (sr * L) | 0;
      const b = A.createBuffer(2, n, sr);
      for (let c = 0; c < 2; c++) {
        const o = b.getChannelData(c);
        let a1 = 0;
        let a2 = 0;
        for (let i = 0; i < n; i++) {
          a1 += (Math.random() * 2 - 1 - a1) * 0.05;
          a2 += (a1 - a2) * 0.05;
          o[i] = a2 * 0.22 * (1 + 0.3 * Math.sin((i / n) * TAU * 3 + c * 2));
        }
        for (let j = 0; j < 760; j++) {
          const s = (Math.random() * (n - sr * 0.13)) | 0;
          const f = 280 + Math.random() ** 1.6 * 1100;
          const d = 26 + Math.random() * 46;
          const up = 0.6 + Math.random() * 2.4;
          const v = 0.05 * (0.25 + Math.random() ** 2);
          const m = (sr * 0.11) | 0;
          let ph = 0;
          for (let i = 0; i < m; i++) {
            const t = i / sr;
            ph += (TAU * f * (1 + up * t)) / sr;
            o[s + i] += v * Math.sin(ph) * Math.exp(-t * d) * Math.min(1, i / (sr * 0.003));
          }
        }
        const x = (sr * 0.3) | 0;
        for (let i = 0; i < x; i++) {
          const u = i / x;
          o[i] = o[i] * u + o[n - x + i] * (1 - u);
        }
      }
      audio.graph.buf[key] = b;
      b.end = L - 0.3;
      return b;
    };
    backgroundSoundFor.extend((base) => (k) => (k === 'brook' ? brook() : base(k)));
  }
  updateSelfDirected.extend(
    (base) =>
      function (dt) {
        base(dt);
        updateNatureSounds(dt);
      },
  );
  updateMusic.extend(
    (base) =>
      function (dt) {
        base(dt);
        if (!isAudioOn() || savedGame.mus === 0) {
          return;
        }
        if (
          session.place === 'yard' &&
          (session.outingKey === 'hike' || session.outingKey === 'woods') &&
          !session.openGame
        ) {
          audio.graph.mu.gain.value = musicVolume * (outing.trailObstacles ? 0.32 : 0.5);
        }
      },
  );
  Object.assign(TUNES.hike, {
    ld: 'kal',
    ac: 'gtr',
    bpm: 84,
    soft: 1,
  });
  /* a real leap: gather, stretch out over it, tuck, reach for the ground */
  POSES.duck = {
    hh: 0.6,
    sh: 0.47,
    ff: 0.08,
    rf: 0.03,
    hp: 0.62,
  };
  for (const k of ['duck']) {
    if (!MOVING_POSES.includes(k)) {
      MOVING_POSES.push(k);
    }
  }
  Pet.prototype.bound = function (h, T) {
    this.jumpTime = 0;
    this.jumpHeight = h;
    this.jumpRate = 1 / T;
    this.bd = 1;
  };
  extendMethod(
    Pet.prototype,
    'hop',
    (base) =>
      function (h) {
        this.bd = 0;
        this.jumpRate = 2.1;
        return base.call(this, h);
      },
  );
}
