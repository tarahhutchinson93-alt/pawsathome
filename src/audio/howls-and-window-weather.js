/**
 * Howls, trills and weather you can see
 */
import * as THREE from 'three';
import { hashString, playRecording, recordingFor, recordings } from './recorded-voices.js';
import { sound } from './sound-effects.js';
import { DOG_VOICES, isAudioOn, scaleVoice, speak, synthesizeVoice, voiceKind, voiceMood } from './voices.js';
import { extensible } from '../core/extensible.js';
import { clamp, randomBetween } from '../core/helpers.js';
import { TAU, chance } from '../core/units.js';
import { roomGroup } from '../engine/renderer.js';
import { say } from '../game/session.js';
import { windowPane } from '../house/room-customizer.js';
import { roomTextures } from '../house/room-styles.js';
import { cameraShift } from '../input/camera-controls.js';
import { updateSelfDirected } from '../pets/behavior/natural-choices.js';
import { voicePitch } from '../pets/growth/aging.js';
import { stageOf } from '../pets/growth/life-stages.js';
import { sunStrength } from '../seasons/seasons.js';
import { audio } from '../state/audio.js';
import { roomState } from '../state/room-state.js';
import { season } from '../state/season.js';
import { session } from '../state/session.js';

export const howl = (pet, v = 1, at = 0, pan = 0, rt = 1) => {
  if (!isAudioOn()) {
    return;
  }
  if (!recordings || recordings.A !== audio.graph.A) {
    return synthesizeVoice(scaleVoice(DOG_VOICES.howl, voicePitch(pet) * rt, 1), at, v, pan);
  }
  const h = hashString(pet.data);
  return pet.model.cat
    ? playRecording(recordingFor(pet)[0], h, at, v * 0.5, recordingFor(pet)[1] * rt * 0.94, pan)
    : playRecording(
        'howl',
        h + (chance(0.35) ? 1 : 0),
        at,
        v * 0.6,
        clamp(voicePitch(pet) ** 0.7 * rt * (1 + (((h >> 3) % 9) - 4) * 0.018), 0.78, 1.5),
        pan,
      );
};

export /* the rain: soft patter on the glass, not hiss. The fire: a low murmur with the odd small pop */
const backgroundSoundFor = extensible((k) => {
  const key = 'bed' + k;
  if (audio.graph.buf[key]) {
    return audio.graph.buf[key];
  }
  const A = audio.graph.A;
  const sr = A.sampleRate;
  const L = k === 'rain' ? 7 : 6;
  const n = (sr * L) | 0;
  const b = A.createBuffer(2, n, sr);
  for (let c = 0; c < 2; c++) {
    const o = b.getChannelData(c);
    let a1 = 0;
    let a2 = 0;
    for (let i = 0; i < n; i++) {
      const w = Math.random() * 2 - 1;
      a1 += (w - a1) * (k === 'rain' ? 0.09 : 0.012);
      a2 += (a1 - a2) * (k === 'rain' ? 0.09 : 0.012);
      o[i] = a2 * (k === 'rain' ? 0.11 : 1.5) * (1 + 0.35 * Math.sin((i / n) * TAU * 2 + c));
    }
    const N = k === 'rain' ? 210 : 11;
    for (let j = 0; j < N; j++) {
      const s = (Math.random() * (n - sr * 0.1)) | 0;
      const f = k === 'rain' ? 500 + Math.random() ** 2 * 1500 : 180 + Math.random() * 420;
      const d = k === 'rain' ? 70 + Math.random() * 90 : 55 + Math.random() * 60;
      const v = (k === 'rain' ? 0.05 : 0.12) * (0.3 + Math.random() ** 2);
      const m = (sr * 0.07) | 0;
      for (let i = 0; i < m; i++) {
        const t = i / sr;
        o[s + i] +=
          v * Math.sin(TAU * f * t * (1 - t * 1.5)) * Math.exp(-t * d) * Math.min(1, i / (sr * 0.0012));
      }
    }
    const x = (sr * 0.25) | 0;
    for (let i = 0; i < x; i++) {
      const u = i / x;
      o[i] = o[i] * u + o[n - x + i] * (1 - u);
    }
  }
  audio.graph.buf[key] = b;
  b.end = L - 0.25;
  return b;
});

export let rainSound = null;
export let rainSoundKind = '';

export const updateRainSound = () => {
  if (!isAudioOn()) {
    if (rainSound) {
      try {
        rainSound.s.stop();
      } catch (e) {}
      rainSound = null;
      rainSoundKind = '';
    }
    return;
  }
  const A = audio.graph.A;
  const k =
    session.mode !== 'play'
      ? ''
      : session.place !== 'yard'
        ? season.weather === 'rain'
          ? 'rain'
          : roomState.items.some((i) => i.k === 'fire')
            ? 'fire'
            : ''
        : season.weather === 'rain'
          ? 'rain'
          : '';
  if (k === rainSoundKind && (!rainSound || rainSound.A === A)) {
    return;
  }
  if (rainSound) {
    const o = rainSound;
    o.g.gain.setTargetAtTime(0, A.currentTime, 0.5);
    setTimeout(() => {
      try {
        o.s.stop();
      } catch (e) {}
    }, 2200);
    rainSound = null;
  }
  rainSoundKind = k;
  if (!k) {
    return;
  }
  const s = A.createBufferSource();
  const g = A.createGain();
  s.buffer = backgroundSoundFor(k);
  s.loop = true;
  s.loopEnd = s.buffer.end;
  g.gain.value = 0;
  g.gain.setTargetAtTime(k === 'rain' ? 1.15 : 0.4, A.currentTime, 1.2);
  s.connect(g);
  g.connect(audio.graph.am);
  s.start();
  rainSound = {
    s,
    g,
    A,
  };
};
/* what falls outside falls past the windows too */

export let rainPanes = [];

export let paneKind = '';

export const paneTexture = (k) =>
  roomTextures['pane' + k] ||
  (roomTextures['pane' + k] = (() => {
    const c = document.createElement('canvas');
    c.width = c.height = 256;
    const x = c.getContext('2d');
    if (k === 'rain') {
      x.lineCap = 'round';
      for (let i = 0; i < 70; i++) {
        const a = (i * 83) % 256;
        const b = (i * 149) % 256;
        const l = 14 + ((i * 7) % 26);
        for (const o of [0, -256]) {
          const g = x.createLinearGradient(a, b + o, a - 2, b + l + o);
          g.addColorStop(0, '#ffffff00');
          g.addColorStop(1, '#eef7ffcc');
          x.strokeStyle = g;
          x.lineWidth = 1.3 + (i % 3) * 0.5;
          x.beginPath();
          x.moveTo(a, b + o);
          x.lineTo(a - 2, b + l + o);
          x.stroke();
        }
      }
    } else {
      for (let i = 0; i < 46; i++) {
        const a = (i * 83) % 256;
        const b = (i * 149) % 256;
        const r = 1.6 + (i % 4) * 0.9;
        x.fillStyle = '#ffffffe6';
        for (const o of [0, -256]) {
          x.beginPath();
          x.arc(a, b + o, r, 0, 7);
          x.fill();
        }
      }
    }
    const t = new THREE.CanvasTexture(c);
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    return t;
  })());

export const raindropTexture = () =>
  roomTextures.dropT ||
  (roomTextures.dropT = (() => {
    const c = document.createElement('canvas');
    c.width = c.height = 256;
    const x = c.getContext('2d');
    for (let i = 0; i < 60; i++) {
      const a = (i * 97 + 13) % 250;
      const b = (i * 61 + 7) % 250;
      const r = 1.6 + (i % 5) * 0.8;
      const g = x.createRadialGradient(a - r * 0.3, b - r * 0.4, 0.2, a, b, r);
      g.addColorStop(0, '#ffffffee');
      g.addColorStop(0.5, '#cfe4f377');
      g.addColorStop(1, '#5f7f9a88');
      x.fillStyle = g;
      x.beginPath();
      x.ellipse(a, b, r * 0.85, r * 1.15, 0, 0, 7);
      x.fill();
    }
    return new THREE.CanvasTexture(c);
  })());

export let paneTimer = 0;

export function sunPatch() {
  if (session.place === 'room' && roomTextures.sun) {
    roomGroup.traverse((o) => {
      if (o.isMesh && o.material.map === roomTextures.sun) {
        o.material.opacity = 0.24 * clamp((sunStrength - 0.66) / 0.34, 0, 1);
      }
    });
  }
}

export function updatePanes(dt) {
  if (session.place !== 'room' || !rainPanes.length) {
    return;
  }
  const k = season.weather === 'rain' ? 'rain' : season.weather === 'snow' ? 'snow' : '';
  if (k !== paneKind) {
    paneKind = k;
    for (const q of rainPanes) {
      q.f.visible = !!k;
      q.d.visible = k === 'rain';
      if (k) {
        q.f.material.map = paneTexture(k);
        q.f.material.needsUpdate = true;
      }
    }
    if (k === 'rain' && session.mode === 'play') {
      say('It’s raining outside. Listen to it on the window.');
    }
  }
  if (!k) {
    return;
  }
  paneTimer += dt;
  const t = paneTexture(k);
  t.offset.y = (k === 'rain' ? paneTimer * 1.5 : paneTimer * 0.09) % 1;
  t.offset.x = k === 'snow' ? Math.sin(paneTimer * 0.35) * 0.05 : 0;
  const g = k === 'rain' ? 0.66 : 0.95;
  for (const q of rainPanes) {
    q.o.material.color.setRGB(g, g * 1.02, g * 1.07);
  }
}

/** Runs once at start-up, in the order listed in app/features.js. */
function extendSpeak(base) {
  return function (pet, m, vol = 1) {
    if (!isAudioOn() || !pet || !recordings || recordings.A !== audio.graph.A) {
      return base(pet, m, vol);
    }
    m = m || voiceMood(pet);
    const pan = clamp((pet.pos.x - cameraShift.x) * 0.16, -0.7, 0.7);
    const V0 = vol * (pet === session.selectedPet ? 1 : 0.55);
    if (!pet.model.cat && stageOf(pet.data) > 0 && voiceKind(pet.data) === 'talk') {
      if ((m === 'calm' || m === 'happy' || m === 'chatty' || m === 'hungry') && chance(0.5)) {
        return playRecording(
          'woo',
          (Math.random() * 2) | 0,
          0,
          V0 * 0.55,
          clamp(voicePitch(pet) ** 0.7 * randomBetween(1.05, 0.96), 0.8, 1.4),
          pan,
        );
      }
      if (m === 'chatty' && chance(0.6)) {
        return howl(pet, V0 * 0.8, 0, pan);
      }
    }
    return base(pet, m, vol);
  };
}

function extendWindowPane(base) {
  return function (h) {
    const o = base(h);
    if (h.wv === 'space') {
      return o;
    }
    const f = new THREE.Mesh(
      o.geometry,
      new THREE.MeshBasicMaterial({
        transparent: true,
        depthWrite: false,
        opacity: 0.85,
      }),
    );
    const d = new THREE.Mesh(
      o.geometry,
      new THREE.MeshBasicMaterial({
        map: raindropTexture(),
        transparent: true,
        depthWrite: false,
        opacity: 0.8,
      }),
    );
    f.position.z = 0.012;
    d.position.z = 0.018;
    f.visible = d.visible = false;
    f.renderOrder = 1;
    d.renderOrder = 2;
    o.add(f, d);
    rainPanes = rainPanes.filter((q) => q.o.parent && roomGroup.getObjectById(q.o.id));
    rainPanes.push({
      o,
      f,
      d,
    });
    paneKind = '?';
    return o;
  };
}

export function setup() {
  sound.howl = (p) => howl(p);
  speak.extend(extendSpeak);
  /* the rain: soft patter on the glass, not hiss. The fire: a low murmur with the odd small pop */
  windowPane.extend(extendWindowPane);
  updateSelfDirected.extend(
    (base) =>
      function (dt) {
        base(dt);
        updateRainSound();
        updatePanes(dt);
        if (sunStrength < 0.995) {
          sunPatch();
        }
        if (paneKind === '' && session.place === 'room') {
          for (const q of rainPanes) {
            q.o.material.color.setRGB(1, 1, 1);
          }
        }
      },
  );
  /* nature first: real birds, a brook, dirt under paws, and only a little music */
}
