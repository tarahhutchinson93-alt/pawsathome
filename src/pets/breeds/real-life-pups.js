/**
 * Real pups, made from their photos
 */
import * as THREE from 'three';
import { BREED_RECORDINGS } from '../../audio/recorded-voices.js';
import { extendMethod } from '../../core/extensible.js';
import { clamp, noise, smoothstep, vec3 } from '../../core/helpers.js';
import { matte } from '../../engine/materials.js';
import { canvasTexture } from '../../engine/renderer.js';
import { group, roundedBox, sphere, torus } from '../../engine/shapes.js';
import { fabric } from '../../engine/surface-materials.js';
import { roomTextures } from '../../house/room-styles.js';
import { BREEDS, mixColor } from './base-breeds.js';
import { hairGrain, paintFreckles, withFriendlyLook } from './designer-breeds.js';
import { BASE_BREEDS } from './mixed-breeds.js';
import { BREED_GROUPS, blazeAmount, browDots } from './more-breeds.js';
import { BREED_WEIGHT_KG } from '../growth/life-stages.js';
import { BREED_DRIVES } from '../personality/breed-drives.js';
import { Pet } from '../pet.js';
import { saveGame, savedGame } from '../../save/game-save.js';
import { adoption } from '../../state/adoption.js';
import { session } from '../../state/session.js';
import { adoptPet } from '../../ui/adoption.js';
import { bowModel, neckwear } from '../../wardrobe/base-items.js';
import { chestBits, hoodLayer } from '../../wardrobe/everyday-items.js';
import { addItem } from '../../wardrobe/party-items.js';

export let REAL_LIFE_PUPS;

export const snowflakeTexture = (c) =>
  roomTextures['sf' + c] ||
  (roomTextures['sf' + c] = canvasTexture(
    128,
    128,
    (x) => {
      x.fillStyle = c;
      x.fillRect(0, 0, 128, 128);
      x.strokeStyle = '#fffaf0';
      x.lineWidth = 3;
      x.lineCap = 'round';
      for (let i = 0; i < 7; i++) {
        const a = [20, 62, 104, 40, 84, 18, 100][i];
        const b = [22, 40, 18, 78, 88, 112, 116][i];
        const r = i % 2 ? 6 : 9;
        for (let k = 0; k < 3; k++) {
          const t = k * 1.047;
          x.beginPath();
          x.moveTo(a - Math.cos(t) * r, b - Math.sin(t) * r);
          x.lineTo(a + Math.cos(t) * r, b + Math.sin(t) * r);
          x.stroke();
        }
      }
    },
    2,
    1,
  ));

/** Runs once at start-up, in the order listed in app/features.js. */
function extendFace(base) {
  return function () {
    base.call(this);
    const M = this.model;
    if (M.b.noseK) {
      const o = this.bones.head.children.find(
        (o) => o.isMesh && o.geometry.type === 'SphereGeometry' && o.material.isMeshStandardMaterial,
      );
      if (o) {
        o.scale.multiplyScalar(M.b.noseK);
      }
      const k = M.b.noseK - 1;
      for (const q of this.bones.head.children) {
        if (
          q.isMesh &&
          q.material.color &&
          q.material.color.getHexString() === '0d0807' &&
          q.geometry.type === 'SphereGeometry'
        ) {
          q.position.z += M.hs * 0.115 * k;
          q.position.x *= 1 + k;
          q.scale.multiplyScalar(1 + k);
        }
      }
    }
    if (!M.b.teeth) {
      return;
    }
    const hs = M.hs;
    const n = M.nose;
    const m = new THREE.MeshLambertMaterial({
      color: '#fff6e2',
      emissive: '#6b6152',
    });
    const y = n.y - hs * 0.235;
    [-0.13, -0.075, -0.02, 0.045, 0.1].forEach((x, i) => {
      const z = M.surf([x * hs * 1.25, y, n.z + 0.2], [0, 0, -1]).z;
      this.at(
        'head',
        roundedBox(hs * 0.05, hs * (i % 2 ? 0.075 : 0.055), hs * 0.03, 0.002, m),
        vec3(x * hs * 1.25, y + (i === 2 ? -0.002 : 0), z + hs * 0.045),
      );
    });
  };
}

function extendAdoptPet(base) {
  return function () {
    const b = BREEDS[adoption.previewId];
    const n0 = savedGame.pets.length;
    base();
    if (b && b.wear && savedGame.pets.length > n0 && session.selectedPet) {
      for (const [k, v] of Object.entries(b.wear)) {
        session.selectedPet.data.wear[k] = {
          ...v,
        };
        if (!savedGame.owned.includes(v.id)) {
          savedGame.owned.push(v.id);
        }
      }
      if (session.selectedPet.dress) {
        session.selectedPet.dress();
      }
      saveGame();
    }
  };
}

export function setup() {
  REAL_LIFE_PUPS = {
    bluechi: withFriendlyLook({
      n: 'Blue Chihuahua Mix',
      d: 'Silver face, one notched ear, best co-pilot ever',
      names: ['Baby', 'Sadie', 'Luna'],
      ear: 'up',
      earL: 1.62,
      ew: 1.2,
      notch: 1,
      tail: 'plain',
      tf: 0.7,
      H: 0.31,
      L: 0.42,
      R: 0.84,
      hs: 1.03,
      sn: 0.95,
      sw: 0.78,
      dome: 0.45,
      eyeB: 1.02,
      ct: 'silky',
      wave: 0.05,
      fur: 0.72,
      noseK: 1.15,
      c: '#5d626c',
      eye: '#2f2422',
      nose: '#26262b',
      wear: {
        body: {
          id: 'mesh',
          c: 0,
        },
      },
      paint(c, p, n, q, w) {
        const S = '#c9ccd2';
        const D = '#474b55';
        const T = '#c39a78';
        const W = '#f1ece6';
        const g = noise(p.x * 34, p.y * 22, p.z * 34);
        const st = smoothstep(-0.15, 0.45, g);
        mixColor(c, D, (w.body + w.neck) * smoothstep(0.1, 0.8, n.y) * 0.55 + w.tail * 0.5);
        mixColor(c, '#8b9099', (w.body + w.neck + w.leg) * st * 0.45);
        const f = clamp(w.head + w.cheek + w.muz, 0, 1);
        mixColor(c, S, (w.cheek + w.head * smoothstep(0.75, 0.2, q.y)) * smoothstep(-0.05, 0.45, q.z) * 0.8);
        mixColor(
          c,
          D,
          w.head * smoothstep(0.3, 0.0, Math.abs(q.x)) * smoothstep(0.3, 0.75, q.y) * (0.35 + 0.5 * st),
        );
        mixColor(c, '#dfe1e4', w.muz * smoothstep(-0.05, 0.2, Math.abs(q.x) - 0.02) * 0.95);
        mixColor(c, D, w.muz * smoothstep(0.2, 0.05, Math.abs(q.x)) * smoothstep(-0.35, -0.05, q.y) * 0.75);
        mixColor(c, '#eceded', w.head * browDots(q) * 0.8);
        mixColor(
          c,
          '#6a5a5c',
          f *
            smoothstep(0.3, 0.2, Math.hypot(Math.abs(q.x) - 0.44, q.y + 0.1)) *
            smoothstep(0.2, 0.5, q.z) *
            0.55,
        );
        mixColor(c, D, w.ear * (1 - smoothstep(0.1, 0.6, n.z) * 0.75));
        mixColor(c, '#a67f80', w.ear * smoothstep(0.45, 0.85, n.z) * 0.75);
        mixColor(
          c,
          W,
          (w.neck + w.body) *
            smoothstep(0.35, 0.8, n.z) *
            smoothstep(0.09, 0.03, Math.abs(p.x)) *
            smoothstep(0.24, 0.33, p.y) *
            smoothstep(0.46, 0.38, p.y),
        );
        mixColor(c, '#d8d2cb', w.neck * smoothstep(0.2, 0.8, n.z) * 0.55);
        mixColor(
          c,
          T,
          (w.leg * smoothstep(0.27, 0.12, p.y) + w.paw) * (0.7 + 0.3 * st) +
            w.body * smoothstep(-0.35, -0.85, n.y) * 0.75,
        );
      },
    }),
    whitepit: withFriendlyLook({
      ...BREEDS.pitbull,
      n: 'White Pit Bull',
      d: 'Freckled ears, enormous grin',
      names: ['Casper', 'Ghost', 'Pearl'],
      R: 1.12,
      sw: 1.2,
      sn: 0.9,
      cheek: 1.12,
      rose: 1,
      noseK: 1.4,
      ct: 'smooth',
      fur: 0.45,
      c: '#fbf9f6',
      eye: '#2c1812',
      nose: '#1b1a1d',
      wear: {
        neck: {
          id: 'snowbow',
          c: 0,
        },
      },
      paint(c, p, n, q, w) {
        const K = '#4a4950';
        const G = '#c3c1c4';
        const P = '#f0b3b0';
        const gr = smoothstep(-0.2, 0.5, hairGrain(p, 40));
        mixColor(c, P, w.ear * smoothstep(0.3, 0.8, n.z) * 0.85);
        mixColor(c, '#5a3a3c', w.ear * smoothstep(0.3, 0.8, n.z) * paintFreckles(p, 0.5));
        mixColor(c, G, w.ear * smoothstep(0.1, -0.5, n.z) * 0.55);
        mixColor(
          c,
          '#8d8b90',
          w.muz * smoothstep(0.2, 0.5, q.z) * smoothstep(-0.02, -0.3, q.y) * (0.45 + 0.5 * gr),
        );
        mixColor(c, K, (w.muz + w.cheek * 0.5) * paintFreckles(p, 0.55) * 0.85);
        mixColor(c, P, w.muz * smoothstep(-0.5, -0.6, q.y) * 0.25);
        mixColor(
          c,
          '#6b6468',
          (w.head + w.cheek) *
            smoothstep(0.27, 0.17, Math.hypot(Math.abs(q.x) - 0.43, (q.y - 0.09) * 1.05)) *
            smoothstep(0.2, 0.5, q.z) *
            0.75,
        );
        mixColor(
          c,
          '#8f8d94',
          (w.body + w.neck) * smoothstep(0.0, 0.5, n.z) * paintFreckles(p, 0.18) * 0.7 +
            w.body * paintFreckles(p, 0.07) * 0.6,
        );
        mixColor(c, '#a9a5ab', w.leg * smoothstep(0.055, 0.03, Math.hypot(p.y - 0.24, p.z - 0.16)) * 0.8);
        mixColor(c, '#f3dcd8', w.paw * 0.35 + w.body * smoothstep(-0.4, -0.9, n.y) * 0.5);
      },
    }),
    redtri: withFriendlyLook({
      ...BREEDS.aussie,
      n: 'Red Tri Aussie',
      d: 'Copper eyebrows, one white leg, always carrying a toy',
      names: ['Maple', 'Copper', 'Rusty'],
      ear: 'half',
      fold: 1,
      earL: 1.05,
      eyeB: 0.96,
      noseK: 1.2,
      sn: 1.02,
      wave: 0.22,
      fur: 1.25,
      ft: {
        chest: 1.9,
        belly: 1.4,
        leg: 1.3,
        ear: 1.9,
        cheek: 1.15,
        tail: 1.3,
      },
      c: '#7d4c31',
      eye: '#a2602b',
      nose: '#80504c',
      paint(c, p, n, q, w) {
        const W = '#fffaf2';
        const COPPER = '#b8733a';
        const DARK = '#5c3422';
        const grain = smoothstep(-0.2, 0.5, hairGrain(p, 26));
        const isWhiteLeg = smoothstep(0.02, -0.02, p.x) * smoothstep(-0.02, 0.05, p.z);
        // a darker saddle, with sun-bleached tips on the ears
        mixColor(c, DARK, (w.body + w.neck) * smoothstep(0, 0.8, n.y) * 0.45 * grain + w.tail * 0.3);
        mixColor(c, DARK, w.ear * smoothstep(0.4, 0.8, q.y) * 0.4);
        mixColor(c, '#a87a52', w.ear * smoothstep(0.55, 0.1, q.y) * 0.75 * grain);
        // copper: cheeks, eyebrows, ruff and legs
        mixColor(c, COPPER, w.cheek * smoothstep(0.2, -0.15, q.y) * 0.95);
        mixColor(c, COPPER, w.head * smoothstep(0.12, -0.15, q.y) * smoothstep(-0.1, 0.35, q.z) * 0.8);
        mixColor(c, COPPER, w.head * browDots(q) * 0.95);
        mixColor(
          c,
          COPPER,
          w.neck * smoothstep(-0.1, 0.5, n.z) * smoothstep(0.02, 0.09, Math.abs(p.x)) * 0.7,
        );
        mixColor(c, COPPER, (w.leg * smoothstep(0.34, 0.22, p.y) + w.paw) * 0.95);
        // white: muzzle, a thin blaze, the big bib, one whole front leg, and toes everywhere
        mixColor(c, COPPER, w.muz * 0.85);
        mixColor(c, W, w.muz * smoothstep(0.4, 0.26, Math.abs(q.x) + Math.max(0, q.y + 0.1) * 0.5));
        mixColor(c, W, w.head * blazeAmount(q, 0.085));
        mixColor(
          c,
          W,
          (w.neck + w.body) *
            smoothstep(0.15, 0.6, n.z) *
            smoothstep(0.16, 0.09, Math.abs(p.x)) *
            smoothstep(0, 0.12, p.z),
        );
        mixColor(c, W, w.body * smoothstep(-0.45, -0.85, n.y) * 0.85);
        mixColor(c, W, (w.leg * smoothstep(0.32, 0.25, p.y) + w.paw) * isWhiteLeg);
        mixColor(c, W, w.paw * smoothstep(0.075, 0.05, p.y) + w.leg * smoothstep(0.05, 0.03, p.y));
      },
    }),
    blackpeke: withFriendlyLook({
      n: 'Black Pekingese Mix',
      d: 'Wild hair, wise eyes, a few proud little teeth',
      names: ['Gizmo', 'Ewok', 'Bear'],
      ear: 'flop',
      earL: 1.18,
      ew: 1.05,
      tail: 'curl',
      tf: 1.25,
      H: 0.235,
      L: 0.46,
      R: 1.08,
      hs: 1.12,
      sn: 0.3,
      sw: 1.12,
      cheek: 1.12,
      eyeB: 1.24,
      puff: 0,
      dome: 0.55,
      teeth: 1,
      ct: 'silky',
      wave: 0.22,
      fur: 1.3,
      ft: {
        ear: 1.7,
        head: 1.75,
        brow: 1.3,
        muz: 1.5,
        cheek: 1.1,
        chest: 1.5,
        belly: 1.2,
        leg: 1.1,
        tail: 1.7,
      },
      c: '#3b271e',
      eye: '#22130e',
      nose: '#141214',
      paint(c, p, n, q, w) {
        const K = '#17151a';
        const g = noise(p.x * 26, p.y * 20, p.z * 26);
        const st = smoothstep(0, 0.5, g);
        mixColor(c, '#5a3a29', w.body * smoothstep(-0.2, 0.6, n.y) * 0.55 * (0.5 + 0.5 * st));
        mixColor(
          c,
          K,
          w.head +
            w.cheek * 0.9 +
            w.muz +
            w.ear * 0.85 +
            w.leg * 0.75 +
            w.paw * 0.8 +
            w.body * smoothstep(0, -0.7, n.y) * 0.6 +
            w.tail * 0.5,
        );
        mixColor(c, '#4a3227', w.ear * st * 0.5 + w.leg * st * 0.4);
        mixColor(
          c,
          '#a9a49f',
          (w.muz * smoothstep(-0.3, -0.5, q.y) +
            w.cheek * smoothstep(-0.42, -0.62, q.y) * smoothstep(0.2, 0.6, q.z)) *
            (0.35 + 0.65 * smoothstep(-0.1, 0.4, noise(p.x * 70, p.y * 18, p.z * 70))),
        );
        mixColor(c, '#6b625e', w.head * smoothstep(0.6, 0.95, q.y) * st * 0.45);
        mixColor(
          c,
          '#ece6df',
          (w.neck + w.body) *
            smoothstep(0.35, 0.8, n.z) *
            smoothstep(0.075, 0.03, Math.abs(p.x) + 0.02 * g) *
            smoothstep(0.3, 0.25, p.y) *
            smoothstep(0.1, 0.15, p.y),
        );
      },
    }),
  };
  Object.assign(BREEDS, REAL_LIFE_PUPS);
  Object.assign(BASE_BREEDS, REAL_LIFE_PUPS);
  Object.assign(BREED_WEIGHT_KG, {
    bluechi: 3.4,
    whitepit: 27,
    redtri: 25,
    blackpeke: 5.6,
  });
  Object.assign(BREED_RECORDINGS, {
    bluechi: ['chi', 0.9],
    whitepit: ['bull', 0.98],
    redtri: ['herd', 0.96],
    blackpeke: ['pug', 1.08],
  });
  BREED_GROUPS.unshift(['Real-life pups', ['redtri', 'bluechi', 'whitepit', 'blackpeke']]);
  Object.assign(BREED_DRIVES, {
    bluechi: BREED_DRIVES.chi,
    whitepit: BREED_DRIVES.pitbull,
    redtri: BREED_DRIVES.aussie,
    blackpeke: BREED_DRIVES.shih,
  });
  /* the little row of teeth that won't stay in */
  extendMethod(Pet.prototype, 'face', extendFace);
  /* their wardrobe */
  addItem(
    'mesh',
    'body',
    'Mesh harness',
    25,
    [
      ['#f58bb4', '#e0669a', '#2b2a30'],
      ['#7fc4d6', '#5aa9bf', '#2b2a30'],
      ['#b7a2e0', '#9680cc', '#33303f'],
      ['#f2b84b', '#dc9c2e', '#33303f'],
    ],
    (M, c) => [
      [
        'cloth',
        {
          kind: 'harness',
          pat: 'dots',
          c,
          sz: 2.1,
        },
      ],
    ],
  );
  addItem('snowbow', 'neck', 'Snowflake bow tie', 20, [['#c42a32'], ['#2f6f4f'], ['#3a5fa0']], (M, c) =>
    neckwear(M, (g, r) => {
      g.add(torus(r + 0.012, 0.012, matte('#2f2b2b')));
      const b = bowModel(
        matte('#fff', {
          map: snowflakeTexture(c[0]),
        }),
        0.125,
      );
      b.scale.y = 0.85;
      b.position.set(0, -r - 0.022, 0.045);
      b.rotation.x = -0.35;
      g.add(b);
    }),
  );
  addItem(
    'zipjk',
    'body',
    'Zip-up jacket',
    40,
    [
      ['#26272b', '#26272b', '#4a4d78'],
      ['#33527e', '#33527e', '#e9785a'],
      ['#5c6b5a', '#5c6b5a', '#f2b84b'],
    ],
    (M, c) => [
      [
        'cloth',
        {
          kind: 'sweater',
          pat: 'plain',
          c,
        },
      ],
      ...hoodLayer(M, c[0]),
      ...chestBits(M, () => roundedBox(0.018, 0.052, 0.012, 0.003, matte('#d5d7dc')), 6, 0.05, 0.06),
    ],
  );
  addItem(
    'teddy',
    'body',
    'Fuzzy bear hoodie',
    45,
    [
      ['#3f8f86', '#3f8f86', '#e0a83a'],
      ['#e58aa5', '#e58aa5', '#c98d58'],
      ['#6f8fc8', '#6f8fc8', '#efe3cf'],
    ],
    (M, c) => {
      const h = hoodLayer(M, c[2]);
      const H0 = h[0][1];
      const r = M.Rb;
      return [
        [
          'cloth',
          {
            kind: 'sweater',
            pat: 'plain',
            c,
          },
        ],
        ...h,
        ...[-1, 1].map((s) => [
          'chest',
          (() => {
            const e = group(
              sphere(r * 0.3, fabric(c[2]), 0, 0, 0, 1, 1, 0.55, 14),
              sphere(r * 0.17, matte('#fff1dc'), 0, 0, r * 0.13, 1, 1, 0.4, 12),
            );
            e.position.set(s * r * 0.72, H0.position.y + r * 0.32, H0.position.z - r * 0.25);
            e.rotation.x = -0.5;
            return e;
          })(),
        ]),
      ];
    },
  );
  /* they come home in what they wore in the photo */
  adoptPet.extend(extendAdoptPet);
}
