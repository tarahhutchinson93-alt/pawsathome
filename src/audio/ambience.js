/**
 * And the place itself
 */
import { recordings } from './recorded-voices.js';
import { sound } from './sound-effects.js';
import { isAudioOn, playBodySounds, synthesizeVoice } from './voices.js';
import { byId, randomBetween } from '../core/helpers.js';
import { chance } from '../core/units.js';
import { IS_NIGHT } from '../engine/renderer.js';
import { say } from '../game/session.js';
import { updateSelfDirected } from '../pets/behavior/natural-choices.js';
import { saveGame, savedGame } from '../save/game-save.js';
import { audio } from '../state/audio.js';
import { clock } from '../state/clock.js';
import { season } from '../state/season.js';
import { session } from '../state/session.js';
import { ICONS, svgIcon } from '../ui/icons.js';

export let ambientNodes = null;
export let ambientKind = '';
export let ambientTimer = 2;

export function updateAmbience(dt) {
  if (!isAudioOn()) {
    return;
  }
  const A = audio.graph.A;
  const k =
    session.mode !== 'play'
      ? ''
      : session.place !== 'yard' || ['salon', 'vet'].includes(session.outingKey)
        ? ''
        : session.outingKey === 'beach'
          ? 'sea'
          : session.outingKey === 'hike' || session.outingKey === 'woods'
            ? 'wind'
            : 'air';
  if (k !== ambientKind) {
    if (ambientNodes) {
      const o = ambientNodes;
      o.g.gain.setTargetAtTime(0, A.currentTime, 0.4);
      setTimeout(() => {
        try {
          o.s.stop();
        } catch (e) {}
      }, 1800);
      ambientNodes = null;
    }
    ambientKind = k;
    if (k) {
      const s = A.createBufferSource();
      const f = A.createBiquadFilter();
      const g = A.createGain();
      s.buffer = audio.graph.n;
      s.loop = true;
      f.type = k === 'stream' ? 'bandpass' : 'lowpass';
      f.frequency.value = {
        sea: 620,
        stream: 1500,
        wind: 420,
        air: 300,
        fire: 240,
        rain: 2600,
      }[k];
      f.Q.value = k === 'stream' ? 0.5 : 0.2;
      g.gain.value = 0;
      g.gain.setTargetAtTime(
        {
          sea: 0.13,
          stream: 0.035,
          wind: 0.07,
          air: 0.015,
          fire: 0.07,
          rain: 0.05,
        }[k],
        A.currentTime,
        1,
      );
      s.connect(f);
      f.connect(g);
      g.connect(audio.graph.am);
      s.start();
      ambientNodes = {
        s,
        f,
        g,
      };
    }
  }
  if (ambientNodes && k === 'sea') {
    const w = 0.5 + 0.5 * Math.sin(clock.now * 0.9);
    ambientNodes.g.gain.setTargetAtTime(0.05 + 0.17 * w * w, A.currentTime, 0.3);
    ambientNodes.f.frequency.setTargetAtTime(380 + 900 * w, A.currentTime, 0.3);
  }
  if (ambientNodes && k === 'wind') {
    const w = 0.5 + 0.5 * Math.sin(clock.now * 0.23) * Math.sin(clock.now * 0.61);
    ambientNodes.g.gain.setTargetAtTime(0.03 + 0.07 * w, A.currentTime, 0.6);
    ambientNodes.f.frequency.setTargetAtTime(280 + 420 * w, A.currentTime, 0.6);
  }
  if (
    (ambientTimer -= dt) < 0 &&
    session.place === 'yard' &&
    session.mode === 'play' &&
    (session.outingKey === 'beach' || !recordings)
  ) {
    ambientTimer = randomBetween(16, 7);
    const pn2 = randomBetween(0.8, -0.8);
    if (session.outingKey === 'beach') {
      if (chance(0.5)) {
        for (let i = 0; i < 3; i++) {
          synthesizeVoice(
            {
              d: 0.3,
              f: [
                [0, 1100],
                [0.3, 1500],
                [1, 900],
              ],
              F: [
                [0, 1300, 2600, 4000],
                [1, 1100, 2200, 3600],
              ],
              r: 0.02,
              b: 0.05,
            },
            i * 0.36,
            0.09,
            pn2,
          );
        }
      }
    } else if (IS_NIGHT) {
      for (let i = 0; i < 6; i++) {
        synthesizeVoice(
          {
            d: 0.05,
            f: [
              [0, 4300],
              [1, 4250],
            ],
            F: [
              [0, 4300, 4400, 5000],
              [1, 4300, 4400, 5000],
            ],
            g: [
              [0, 0.001],
              [0.3, 1],
              [1, 0.001],
            ],
          },
          i * 0.075,
          0.05,
          pn2,
        );
      }
    } else if (!season.isWinter || chance(0.3)) {
      const f = randomBetween(3600, 2200);
      const n = (2 + Math.random() * 4) | 0;
      const ty = (Math.random() * 3) | 0;
      for (let i = 0; i < n; i++) {
        synthesizeVoice(
          {
            d: ty === 1 ? 0.22 : 0.09,
            f:
              ty === 0
                ? [
                    [0, f],
                    [1, f * 1.28],
                  ]
                : ty === 1
                  ? [
                      [0, f * 1.2],
                      [0.5, f * 0.9],
                      [1, f * 1.1],
                    ]
                  : [
                      [0, f * 1.3],
                      [1, f],
                    ],
            F: [
              [0, f, f * 1.6, 5200],
              [1, f * 1.1, f * 1.7, 5400],
            ],
            g: [
              [0, 0.001],
              [0.25, 1],
              [1, 0.001],
            ],
            vib: ty === 1 ? [28, 0.06] : null,
          },
          i * (ty === 1 ? 0.3 : 0.14),
          0.04,
          pn2,
        );
      }
    }
  }
}
/* sound button: everything, no music, nothing */

export /* sound button: everything, no music, nothing */
function drawSoundButton() {
  const off = !savedGame.snd;
  const nm = savedGame.mus === 0;
  byId('snd').innerHTML = svgIcon(
    off
      ? ICONS.soff
      : nm
        ? ICONS.son
        : '<path d="M9 18V6l10-2v12"/><circle cx="6.500" cy="18" r="2.500"/><circle cx="16.500" cy="16" r="2.500"/>',
  );
  byId('snd').setAttribute('aria-pressed', savedGame.snd);
  byId('snd').setAttribute(
    'aria-label',
    off ? 'Sound is off' : nm ? 'Sounds on, music off' : 'Sounds and music on',
  );
}

/** Runs once at start-up, in the order listed in app/features.js. */
export function setup() {
  byId('snd').onclick = () => {
    if (savedGame.snd && savedGame.mus !== 0) {
      savedGame.mus = 0;
      say('Music off. The pets still have plenty to say.');
    } else if (savedGame.snd) {
      savedGame.snd = false;
      say('Sound off.');
    } else {
      savedGame.snd = true;
      savedGame.mus = 1;
      say('Sounds and music on.');
    }
    sound.init();
    if (audio.graph && !savedGame.snd) {
      audio.graph.mu.gain.value = 0;
      if (ambientNodes) {
        try {
          ambientNodes.s.stop();
        } catch (e) {}
        ambientNodes = null;
        ambientKind = '';
      }
      audio.noteQueue = null;
    }
    drawSoundButton();
    saveGame();
  };
  updateSelfDirected.extend(
    (base) =>
      function (dt) {
        base(dt);
        playBodySounds(dt);
        updateAmbience(dt);
      },
  );
}
