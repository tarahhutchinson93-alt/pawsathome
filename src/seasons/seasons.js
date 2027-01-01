/**
 * Seasons
 */
import * as THREE from 'three';
import { sound } from '../audio/sound-effects.js';
import { byId, clamp, color, ease, lerp, randomBetween, vec3 } from '../core/helpers.js';
import { HALF_PI, chance } from '../core/units.js';
import { matte } from '../engine/materials.js';
import { emitParticles, particleMaterials } from '../engine/particles.js';
import {
  IS_NIGHT,
  canvasTexture,
  currentSky,
  gardenGroup,
  scene,
  snowMaterials,
  sunLight,
} from '../engine/renderer.js';
import { cylinder, extrude, group, roundedBox, sphere } from '../engine/shapes.js';
import { fabric } from '../engine/surface-materials.js';
import { fadeScreen, setScene } from '../game/scenes.js';
import { say } from '../game/session.js';
import { redrawView } from '../house/room-builder.js';
import { isTrip, leavePlace, petsHere } from '../house/travel.js';
import { buildGarden } from '../house/yard.js';
import { OUTINGS } from '../outings/destinations.js';
import { stageNow } from '../pets/behavior/decisions.js';
import { writeDiary } from '../pets/personality/nature.js';
import { saveGame, savedGame } from '../save/game-save.js';
import { finishScript, scripts } from '../scripting/script-runner.js';
import { clock } from '../state/clock.js';
import { season } from '../state/season.js';
import { session } from '../state/session.js';
import { svgIcon } from '../ui/icons.js';
import { openSeasonCalendar } from '../ui/season-calendar.js';
import { drawTray, setTool } from '../ui/toolbar.js';

export const SEASON_NAMES = ['Spring', 'Summer', 'Fall', 'Winter'];

export const SEASON_SPEEDS = {
  off: ['Stay in this season', 0, 0],
  slow: ['Slowly', 1, 2],
  normal: ['Normally', 0.5, 1],
  fast: ['Quickly', 0.2, 0.5],
};

export const SEASON_ICONS = [
  '<path d="M12 21v-9M12 14c-4 0-6-2-6-5.500 4 0 6 2 6 5.500zM12 12c0-4 2-6 6-6 0 4-2 6-6 6z"/>',
  '<circle cx="12" cy="12" r="4"/><path d="M12 3v2M12 19v2M3 12h2M19 12h2M5.600 5.600l1.400 1.400M17 17l1.400 1.400M18.400 5.600 17 7M7 17l-1.400 1.400"/>',
  '<path d="M5 19c0-9 5-14 14-14 0 9-5 14-14 14zM5 19l8-8"/>',
  '<path d="M12 3v18M4.200 7.500l15.600 9M19.800 7.500l-15.600 9M9.500 4.500 12 7l2.500-2.500M9.500 19.500 12 17l2.500 2.500"/>',
];
export const SEASON_BLURBS = [
  'Splash in puddles and smell the flowers. Watch for showers: cats go indoors.',
  'Kiddie pool, sprinkler and watermelon in the garden. Fireflies come out in the evening.',
  'Leaves to jump in and a pumpkin to push around. The woods are at their best.',
  'Snow to roll in, sled rides and snowballs. There’s a snowman in the garden.',
];
export const SEASONAL_ACTIVITIES = [
  [
    ['bloom', 'Smell the flowers'],
    ['puddle', 'Puddle splash'],
  ],
  [
    ['splash', 'Kiddie pool'],
    ['sprink', 'Sprinkler'],
    ['melon', 'Watermelon'],
  ],
  [
    ['pile', 'Leaf pile'],
    ['pump', 'Push a pumpkin'],
  ],
  [
    ['pile', 'Snow pile'],
    ['sled', 'Sled ride'],
  ],
];
export let fallingPoints;
export let fallingKind = '';
export const fallingVelocities = [];
export let newSeasonNotice = '';
export let sunStrength = 1;
export let puddle;
export let sprinkler;
export let melon;
export let pumpkinModel;
export let fallingTextures = {};

export function ensureSeason() {
  const s = savedGame.sea;
  if (!s || typeof s !== 'object' || !(s.i >= 0 && s.i < 4)) {
    savedGame.sea = {
      i: season.index,
      t: 0,
      sp: 'normal',
    };
  }
  savedGame.sea.i |= 0;
  savedGame.sea.t = clamp(+savedGame.sea.t || 0, 0, 1);
  if (!Object.hasOwn(SEASON_SPEEDS, savedGame.sea.sp)) {
    savedGame.sea.sp = 'normal';
  }
}
/* time passes while you're out: called on load */

export /* time passes while you're out: called on load */
function advanceSeasonOffline(h) {
  const had = !!savedGame.sea;
  ensureSeason();
  newSeasonNotice = '';
  const d = SEASON_SPEEDS[savedGame.sea.sp][2];
  if (!d || !had) {
    return;
  }
  let t = savedGame.sea.t + h / 24 / d;
  let n = 0;
  while (t >= 1 && n++ < 40) {
    t--;
    savedGame.sea.i = (savedGame.sea.i + 1) % 4;
  }
  if (n >= 40) {
    t = 0;
  }
  savedGame.sea.t = t;
  if (n) {
    newSeasonNotice = SEASON_NAMES[savedGame.sea.i];
  }
}

export function setSeason() {
  season.index = savedGame.sea.i;
  season.isWinter = season.index === 3;
  const w = season.isWinter;
  particleMaterials.dirt = w ? particleMaterials.dirtW : particleMaterials.dirtB;
  particleMaterials.leaf = season.index === 2 ? particleMaterials.leafA : particleMaterials.leafG;
  if (!IS_NIGHT) {
    sunLight.color.set(['#fff0d2', '#ffecc0', '#ffdba4', '#f3f3fb'][season.index]);
  }
  season.weather = '';
  season.weatherTimer = randomBetween(80, 30);
  season.wetness = 0;
  if (season.isWinter) {
    season.weather = 'snow';
  }
  byId('sea').innerHTML = svgIcon(SEASON_ICONS[season.index]);
  byId('sea').setAttribute(
    'aria-label',
    'Season: ' + SEASON_NAMES[season.index].toLowerCase() + '. Open the calendar',
  );
}

export function freeOut(k) {
  const O = OUTINGS[k];
  if (!O.g) {
    return;
  }
  disposeModel(O.g);
  scene.remove(O.g);
  O.g = null;
  if (O.crit) {
    O.crit.length = 0;
  }
}

export const disposeModel = (g) => {
  g.traverse((o) => {
    if (o.geometry) {
      o.geometry.dispose();
    }
  });
  g.clear();
};

export /* repaint the world for the season we are in */
function applySeason(quiet) {
  if (savedGame.sea.i === season.index && quiet) {
    return;
  }
  if (!quiet) {
    byId('fade').textContent = SEASON_NAMES[savedGame.sea.i] + ' is here';
    fadeScreen();
  }
  for (const s of [...scripts]) {
    if (s.stage) {
      finishScript(s);
    }
  }
  setSeason();
  disposeModel(gardenGroup);
  buildGarden();
  for (const k in OUTINGS) {
    freeOut(k);
  }
  redrawView();
  if (session.tool === 'snow' || session.tool === 'fly') {
    setTool('pet');
  }
  setScene();
  if (session.mode === 'play') {
    drawTray();
  }
  if (!quiet) {
    writeDiary(SEASON_NAMES[season.index] + ' arrived.');
    say(
      [
        'Spring! Everything smells new.',
        'Summer! Long days and warm paws.',
        'Fall! The leaves are coming down.',
        'Winter! It’s snowing.',
      ][season.index],
    );
    saveGame();
  }
}

export function updateSeason(dt) {
  if (!savedGame.sea || !fallingPoints) {
    return;
  }
  const s = savedGame.sea;
  const h = SEASON_SPEEDS[s.sp][1];
  if (h && session.mode === 'play') {
    s.t += dt / 3600 / h;
  }
  if (s.t >= 1) {
    if (session.mode === 'play' && !session.isPartyOn && !stageNow()) {
      s.i = (s.i + 1) % 4;
      s.t = 0;
      applySeason();
      if (!byId('seaD').hidden) {
        openSeasonCalendar();
      }
    } else {
      s.t = 1;
    }
  }
  // no weather under a roof
  const out = session.place === 'yard' && session.mode === 'play' && !OUTINGS[session.outingKey].indoors;
  if ((season.weatherTimer -= dt) < 0) {
    season.weatherTimer = randomBetween(150, 70);
    const r = Math.random();
    const was = season.weather;
    season.weather =
      season.index === 3
        ? r < 0.75
          ? 'snow'
          : ''
        : season.index === 0
          ? r < 0.42
            ? 'rain'
            : 'petal'
          : season.index === 2
            ? r < 0.28
              ? 'rain'
              : 'leaf'
            : r < 0.1
              ? 'rain'
              : '';
    if (out && season.weather === 'rain' && was !== 'rain') {
      say(
        session.selectedPet && session.selectedPet.model.cat
          ? 'Rain! ' + session.selectedPet.data.name + ' gives you a look.'
          : 'Here comes the rain!',
      );
    } else if (out && was === 'rain') {
      say('The rain has stopped. Look at those puddles!');
    }
  }
  const k =
    season.weather === 'rain'
      ? 'rain'
      : season.index === 3
        ? season.weather
        : season.index === 0
          ? 'petal'
          : season.index === 2
            ? 'leaf'
            : IS_NIGHT
              ? 'glow'
              : '';
  fallingPoints.visible = out && !!k;
  season.wetness = clamp(season.wetness + dt * (season.weather === 'rain' ? 0.08 : -0.012), 0, 1);
  sunStrength = lerp(sunStrength, season.weather === 'rain' ? (out ? 0.5 : 0.66) : 1, ease(1.2, dt));
  sunLight.intensity = (IS_NIGHT ? 1.45 : [2.15, 2.35, 2.05, 1.95][season.index]) * sunStrength;
  if (out && scene.background && scene.background.isColor) {
    const b = color(currentSky());
    if (sunStrength < 0.99) {
      b.lerp(color(IS_NIGHT ? '#454a70' : '#a9b6c0'), (1 - sunStrength) * 1.6);
    }
    scene.background.copy(b);
    if (scene.fog) {
      scene.fog.color.copy(b);
    }
  }
  if (fallingPoints.visible) {
    if (k !== fallingKind) {
      fallingKind = k;
      fallingPoints.material.map = fallingTextures[k];
      fallingPoints.material.size = {
        rain: 0.5,
        snow: 0.075,
        petal: 0.085,
        leaf: 0.13,
        glow: 0.1,
      }[k];
      fallingPoints.material.opacity = k === 'rain' ? 0.8 : 1;
      fallingPoints.material.needsUpdate = true;
    }
    const a = fallingPoints.geometry.attributes.position;
    const n = {
      rain: 220,
      snow: 220,
      petal: 70,
      leaf: 70,
      glow: 26,
    }[k];
    const v = {
      rain: 7,
      snow: 0.55,
      petal: 0.42,
      leaf: 0.6,
      glow: 0,
    }[k];
    fallingPoints.geometry.setDrawRange(0, n);
    for (let i = 0; i < n; i++) {
      const q = fallingVelocities[i];
      let y = a.getY(i) - v * (0.7 + q * 0.6) * dt;
      if (k === 'glow') {
        y = 0.35 + q * 1.2 + Math.sin(clock.now * 0.7 + i) * 0.25;
      }
      if (y < 0.02) {
        y = 5;
      }
      a.setXYZ(
        i,
        a.getX(i) +
          (k === 'rain' ? 0 : Math.sin(clock.now * (0.8 + q) + i) * (k === 'snow' ? 0.12 : 0.4) * dt),
        y,
        a.getZ(i),
      );
    }
    a.needsUpdate = true;
    if (k === 'glow') {
      fallingPoints.material.opacity = 0.65 + 0.35 * Math.sin(clock.now * 2.2);
    }
    if (k === 'rain') {
      if (chance(dt * 14)) {
        emitParticles('drop', vec3(randomBetween(4, -4), 0.02, randomBetween(2.4, -2)), 1, {
          z: 0.05,
          g: 2,
          vy: 0.5,
        });
      }
      if (chance(dt * 9)) {
        sound.tone(randomBetween(1500, 900), randomBetween(800, 500), 0.03, 'sine', 0.012);
      }
      for (const pet of petsHere()) {
        if (
          pet.isVisitor ||
          pet.script ||
          pet.leapArc ||
          pet.activity === 'walk' ||
          pet.leaving ||
          pet.petted > clock.now
        ) {
          continue;
        }
        if (pet.model.cat && pet !== session.selectedPet && !isTrip(session.outingKey) && chance(dt * 0.5)) {
          leavePlace(pet, 'living');
        } else if (!pet.model.cat && chance(dt * 0.03)) {
          pet.shake = 0.8;
        }
      }
    }
  }
  const on = (q) => scripts.some((s) => s.key === q);
  const pw = out && !isTrip(session.outingKey) ? Math.max(season.wetness, on('puddle') ? 1 : 0) : 0;
  puddle.visible = pw > 0.04;
  if (puddle.visible) {
    puddle.scale.set(0.4 + 0.6 * pw, 1, 0.4 + 0.6 * pw);
  }
  sprinkler.visible = on('sprink');
  melon.visible = on('melon');
  pumpkinModel.visible = on('pump');
  for (const f of snowMaterials) {
    f[0].visible = season.isWinter;
  }
}

export function createSeasonProps() {
  const T = (f) =>
    canvasTexture(64, 64, (c) => {
      c.translate(32, 32);
      f(c);
    });
  fallingTextures = {
    rain: T((c) => {
      c.fillStyle = '#d6ecfa';
      c.fillRect(-1.5, -26, 3, 52);
    }),
    snow: T((c) => {
      c.fillStyle = '#fff';
      c.beginPath();
      c.arc(0, 0, 24, 0, 7);
      c.fill();
    }),
    petal: T((c) => {
      c.fillStyle = '#f9bdd2';
      c.rotate(0.6);
      c.beginPath();
      c.ellipse(0, 0, 24, 14, 0, 0, 7);
      c.fill();
    }),
    leaf: T((c) => {
      c.fillStyle = '#e08a3c';
      c.rotate(0.7);
      c.beginPath();
      c.moveTo(-26, 0);
      c.quadraticCurveTo(0, -22, 26, 0);
      c.quadraticCurveTo(0, 22, -26, 0);
      c.fill();
      c.strokeStyle = '#a9562a';
      c.lineWidth = 3;
      c.beginPath();
      c.moveTo(-26, 0);
      c.lineTo(20, 0);
      c.stroke();
    }),
    glow: T((c) => {
      const g = c.createRadialGradient(0, 0, 2, 0, 0, 28);
      g.addColorStop(0, '#fffbd0');
      g.addColorStop(0.3, '#ffe98a');
      g.addColorStop(1, '#ffe98a00');
      c.fillStyle = g;
      c.fillRect(-32, -32, 64, 64);
    }),
  };
  const g = new THREE.BufferGeometry();
  const p = new Float32Array(660);
  for (let i = 0; i < 220; i++) {
    p[i * 3] = randomBetween(7, -7);
    p[i * 3 + 1] = randomBetween(5);
    p[i * 3 + 2] = randomBetween(3.4, -5.5);
    fallingVelocities.push(Math.random());
  }
  g.setAttribute('position', new THREE.BufferAttribute(p, 3));
  fallingPoints = new THREE.Points(
    g,
    new THREE.PointsMaterial({
      size: 0.08,
      transparent: true,
      depthWrite: false,
      alphaTest: 0.02,
    }),
  );
  fallingPoints.frustumCulled = false;
  fallingPoints.visible = false;
  scene.add(fallingPoints);
  const wm = new THREE.MeshStandardMaterial({
    color: '#7fa9bd',
    roughness: 0.08,
    transparent: true,
    opacity: 0.72,
    envMapIntensity: 1.1,
  });
  puddle = new THREE.Group();
  for (const [x, z, r] of [
    [-1.7, 0.9, 0.62],
    [0.4, 0.5, 0.5],
    [2.2, 1.1, 0.7],
    [-3.3, -0.6, 0.5],
  ]) {
    const m = new THREE.Mesh(new THREE.CircleGeometry(r, 30), wm);
    m.rotation.x = -HALF_PI;
    m.scale.y = 0.68;
    m.position.set(x, 0.016, z);
    m.receiveShadow = true;
    puddle.add(m);
  }
  puddle.visible = false;
  scene.add(puddle);
  sprinkler = group(
    cylinder(0.13, 0.16, 0.07, matte('#4a9fb8'), 0, 0.035, 0),
    cylinder(0.03, 0.03, 0.22, matte('#f6b93b'), 0, 0.16, 0, 12),
    roundedBox(0.36, 0.04, 0.05, 0.015, matte('#e8725a'), 0, 0.28, 0),
  );
  sprinkler.position.set(0, 0, 0.5);
  melon = new THREE.Group();
  const wf = new THREE.Shape();
  wf.absarc(0, 0, 0.3, Math.PI, 0, false);
  wf.closePath();
  const wr = new THREE.Shape();
  wr.absarc(0, 0, 0.345, Math.PI, 0, false);
  wr.closePath();
  const a = extrude(wr, 0.09, matte('#5f9e4b'));
  const b = extrude(wf, 0.1, matte('#ef5b5b'));
  b.position.z = -0.005;
  melon.add(a, b);
  for (let i = 0; i < 7; i++) {
    const s = i - 3;
    for (const zz of [-0.012, 0.106]) {
      melon.add(sphere(0.013, matte('#2b2320'), s * 0.07, -0.08 - (i % 2) * 0.07, zz, 0.8, 1.4, 0.5, 8));
    }
  }
  melon.position.set(0, 0.36, 1);
  pumpkinModel = createPumpkin(1.15);
  for (const m of [sprinkler, melon, pumpkinModel]) {
    m.traverse((o) => {
      o.castShadow = true;
    });
    m.visible = false;
    scene.add(m);
  }
  updateSeason(0);
}

export function createPumpkin(s) {
  const g = new THREE.Group();
  const m = fabric('#e8842f');
  for (let i = 0; i < 8; i++) {
    const a = i * 0.785;
    g.add(sphere(0.13 * s, m, Math.cos(a) * 0.1 * s, 0.15 * s, Math.sin(a) * 0.1 * s, 1, 1.12, 1, 14));
  }
  g.add(cylinder(0.018 * s, 0.03 * s, 0.1 * s, matte('#6f8a45'), 0, 0.32 * s, 0, 8));
  return g;
}
