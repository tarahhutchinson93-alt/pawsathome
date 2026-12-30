/**
 * The garden, too
 */
import * as THREE from 'three';
import { activityProps } from '../activities/home/base-activities.js';
import { sound } from '../audio/sound-effects.js';
import { byId, randomBetween } from '../core/helpers.js';
import { HALF_PI } from '../core/units.js';
import { birdModel } from '../creatures/small-wildlife.js';
import { matte } from '../engine/materials.js';
import { gardenGroup, placeAt } from '../engine/renderer.js';
import { cylinder, group, roundedBox, sphere, torus } from '../engine/shapes.js';
import { fabric, wood } from '../engine/surface-materials.js';
import { setScene, showHome } from '../game/scenes.js';
import { say } from '../game/session.js';
import { PATIO_CHOICES } from './garden-patio.js';
import { petsHere } from './travel.js';
import { buildGarden } from './yard.js';
import { ROCK_COLORS, rockModel } from '../outings/countryside.js';
import { updateSelfDirected } from '../pets/behavior/natural-choices.js';
import { saveGame, savedGame } from '../save/game-save.js';
import { stopAll } from '../scripting/script-runner.js';
import { disposeModel } from '../seasons/seasons.js';
import { clock } from '../state/clock.js';
import { pointer } from '../state/pointer.js';
import { season } from '../state/season.js';
import { session } from '../state/session.js';
import { view } from '../state/view.js';
import { createElement } from '../ui/hud.js';
import { ICONS, svgIcon } from '../ui/icons.js';
import { setMenu } from '../ui/toolbar.js';
import { flowerModel } from '../wardrobe/base-items.js';
import { chipRow, colorIn, sectionHeading } from '../wardrobe/design-studio.js';
import { coneModel } from '../wardrobe/hats.js';
import { glossy } from '../wardrobe/party-items.js';

export const YARD_PARTS = {
  fence: ['#fffaf0', '#c98d58', '#8fb7a3', '#a9c4d6', '#f2b8c0', '#7a5238'],
  house: ['#e8896a', '#6fa9b8', '#f2c14e', '#a98bc9', '#8fb57a', '#f3e3cc'],
  roof: ['#6f8fb8', '#7a5238', '#c4473a', '#4a5560', '#5f8f6a', '#fffaf0'],
};

export const YARD_LIGHTS = [
  ['', 'None'],
  ['bulb', 'Fairy lights'],
  ['lant', 'Lanterns'],
];
export const YARD_FENCES = [
  ['pond', 'Lily pond'],
  ['arch', 'Rose arch'],
  ['sand', 'Sandbox'],
  ['veg', 'Vegetable patch'],
  ['gnome', 'Garden gnome'],
  ['bird', 'Bird bath'],
  ['swing', 'Tree swing'],
  ['wind', 'Windmill'],
];
export const YARD_WALLS = [
  ['', 'Grass only'],
  ['stone', 'Stepping stones'],
  ['brick', 'Brick path'],
];

export function openGarden() {
  const D = byId('gdn');
  stopAll();
  pointer.panDistance = view.orbit = 0;
  D.hidden = false;
  byId('top').hidden = byId('foot').hidden = true;
  gardenDraw();
}

export function gardenDraw() {
  const y = savedGame.yd;
  const X = byId('gdB');
  const top = X.scrollTop;
  const fid = document.activeElement && document.activeElement.id;
  const redo = () => {
    disposeModel(gardenGroup);
    buildGarden();
    setScene();
    sound.pop();
    saveGame();
    gardenDraw();
  };
  const sw = (k, cs, n) => {
    const r = createElement('div');
    r.className = 'sw wide';
    cs.forEach((c, i) => {
      const b = createElement(
        'button',
        null,
        () => {
          if (k !== 'fence') {
            pointer.panDistance = 3;
            view.orbit = 0;
          }
          y[k] = c;
          redo();
        },
        (y[k] || cs[0]) === c,
      );
      b.style.background = c;
      b.id = 'gd-' + k + i;
      b.setAttribute('aria-label', n + ' ' + (i + 1));
      r.append(b);
    });
    r.append(
      colorIn(
        'gd-' + k + 'o',
        n + ', any color you like',
        y[k] || cs[0],
        () => {},
        () => {
          y[k] = byId('gd-' + k + 'o').value;
          redo();
        },
      ),
    );
    return [sectionHeading(n), r];
  };
  y.f = Array.isArray(y.f) ? y.f : [];
  const fr = createElement('div');
  fr.className = 'chips wide';
  for (const [k, n] of YARD_FENCES) {
    const b = createElement(
      'button',
      n,
      () => {
        view.orbit = 0;
        pointer.panDistance = {
          pond: -5,
          arch: -2,
          sand: 6.4,
          veg: 6.5,
          gnome: -3,
          bird: 2,
          swing: -5,
          wind: 6.5,
        }[k];
        y.f = y.f.includes(k) ? y.f.filter((q) => q !== k) : [...y.f, k];
        redo();
      },
      y.f.includes(k),
    );
    b.id = 'gd-f' + k;
    fr.append(b);
  }
  X.replaceChildren(
    sectionHeading('Add something'),
    fr,
    ...chipRow('Patio', PATIO_CHOICES, y.pat || '', (k) => {
      pointer.panDistance = 0;
      y.pat = k;
      redo();
    }),
    ...chipRow('Path', YARD_WALLS, y.path || '', (k) => {
      y.path = k;
      redo();
    }),
    ...chipRow('Lights', YARD_LIGHTS, y.li || '', (k) => {
      y.li = k;
      redo();
    }),
    ...sw('fence', YARD_PARTS.fence, 'Fence color'),
    ...sw('house', YARD_PARTS.house, 'Little house color'),
    ...sw('roof', YARD_PARTS.roof, 'Roof color'),
  );
  X.scrollTop = top;
  if (fid && byId(fid)) {
    byId(fid).focus({
      preventScroll: true,
    });
  }
}

/** Runs once at start-up, in the order listed in app/features.js. */
function extendBuildGarden(base) {
  return function () {
    base();
    const y = savedGame.yd || {};
    const g = gardenGroup;
    if (y.fence) {
      g.traverse((o) => {
        if (
          o.isMesh &&
          o.position.z < -3.9 &&
          o.position.z > -4.1 &&
          o.material.color &&
          o.parent === g &&
          o.position.y < 1
        ) {
          o.material = matte(y.fence);
        }
      });
    }
    const h = activityProps.house;
    if (h) {
      h.traverse((o) => {
        if (!o.isMesh || !o.material.color) {
          return;
        }
        const c = '#' + o.material.color.getHexString();
        if (y.house && c === '#e8896a') {
          o.material = matte(y.house);
        } else if (y.roof && c === '#6f8fb8') {
          o.material = matte(y.roof);
        }
      });
    }
    if (y.path) {
      const st = y.path === 'stone';
      for (let i = 0; i < 11; i++) {
        const x = -4.4 + i * 0.82;
        const z = 1.62 + Math.sin(i * 0.9) * 0.14;
        if (st) {
          const r = cylinder(0.27, 0.29, 0.035, rockModel('#b9b2a6'), x, 0.012, z, 16);
          r.scale.z = 0.8;
          r.receiveShadow = true;
          g.add(r);
        } else {
          for (let j = 0; j < 3; j++) {
            for (let q = 0; q < 2; q++) {
              const r = roundedBox(
                0.38,
                0.03,
                0.17,
                0.01,
                matte(['#c97a5a', '#b96a4c', '#d68c6c'][(i + j + q) % 3]),
                x + q * 0.41 - 0.2 + (j % 2 ? 0.1 : 0),
                0.012,
                1.42 + j * 0.19,
              );
              r.castShadow = false;
              g.add(r);
            }
          }
        }
      }
    }
    if (y.li) {
      const m = new THREE.MeshBasicMaterial({
        color: '#ffe3a0',
      });
      for (let i = 0; i < (y.li === 'bulb' ? 40 : 9); i++) {
        if (y.li === 'bulb') {
          const x = -9.8 + i * 0.5;
          g.add(
            sphere(
              0.05,
              [
                m,
                new THREE.MeshBasicMaterial({
                  color: '#ffb58a',
                }),
                new THREE.MeshBasicMaterial({
                  color: '#a9e0d8',
                }),
              ][i % 3],
              x,
              1.18 - 0.12 * Math.abs(Math.sin(i * 0.7)),
              -3.86,
              1,
              1.2,
              1,
              8,
            ),
          );
        } else {
          const x = -6.6 + i * 1.65;
          placeAt(
            g,
            group(
              cylinder(0.02, 0.02, 1.35, matte('#4a5560'), 0, 0.67, 0, 8),
              roundedBox(0.2, 0.26, 0.2, 0.02, m, 0, 1.32, 0.12),
              roundedBox(0.24, 0.04, 0.24, 0.01, matte('#4a5560'), 0, 1.47, 0.12),
            ),
            x,
            0,
            -3.72,
          );
        }
      }
    }
    const F = y.f || [];
    if (F.includes('pond')) {
      const w = new THREE.Mesh(
        new THREE.CircleGeometry(0.85, 36),
        new THREE.MeshStandardMaterial({
          color: '#4fa6c2',
          roughness: 0.1,
        }),
      );
      w.rotation.x = -Math.PI / 2;
      w.scale.y = 0.62;
      w.position.set(-6.3, 0.018, -1.4);
      g.add(w);
      for (let i = 0; i < 14; i++) {
        placeAt(
          g,
          ROCK_COLORS(randomBetween(0.17, 0.11), '#b0a89b', 0.6),
          -6.3 + Math.cos(i * 0.449) * 0.92,
          0.02,
          -1.4 + Math.sin(i * 0.449) * 0.6,
        );
      }
      if (!season.isWinter) {
        for (const [x, z] of [
          [-6.5, -1.3],
          [-6.05, -1.55],
          [-6.2, -1.15],
        ]) {
          g.add(cylinder(0.13, 0.13, 0.012, matte('#6fae62'), x, 0.03, z, 16));
          const f = flowerModel('#f7b3c8', 0.05);
          f.rotation.x = -1.2;
          f.position.set(x + 0.05, 0.06, z);
          g.add(f);
        }
      }
    }
    if (F.includes('arch')) {
      const a = new THREE.Group();
      for (const x of [-0.7, 0.7]) {
        a.add(roundedBox(0.09, 2, 0.36, 0.02, matte('#fffaf0'), x, 1, 0));
      }
      const t = torus(0.7, 0.05, matte('#fffaf0'), 0, 1.95, 0.14, Math.PI);
      const t2 = t.clone();
      t2.position.z = -0.14;
      a.add(t, t2);
      for (let i = 0; i < 34; i++) {
        const k = i / 33;
        const s = i % 2 ? 0.14 : -0.14;
        const x = k < 0.3 ? -0.7 : k > 0.7 ? 0.7 : -Math.cos(((k - 0.3) / 0.4) * Math.PI) * 0.72;
        const y2 =
          k < 0.3
            ? (k / 0.3) * 1.9
            : k > 0.7
              ? ((1 - k) / 0.3) * 1.9
              : 1.95 + Math.sin(((k - 0.3) / 0.4) * Math.PI) * 0.72;
        a.add(sphere(0.09, fabric('#5f9e57'), x, y2, s, 1, 1, 0.8, 8));
        if (!season.isWinter && i % 2) {
          const f = sphere(
            0.06,
            fabric(['#f2809a', '#fbd0dc', '#e85f7a'][i % 3]),
            x + 0.04,
            y2 + 0.02,
            s * 1.7,
            1,
            1,
            1,
            9,
          );
          a.add(f);
        }
      }
      placeAt(g, a, -2.3, 0, -3.35);
    }
    if (F.includes('sand')) {
      const b = wood('#c98d58');
      placeAt(
        g,
        group(
          roundedBox(1.5, 0.05, 1.1, 0.02, fabric('#eed6a2'), 0, 0.05, 0),
          roundedBox(1.6, 0.16, 0.09, 0.03, b, 0, 0.08, 0.56),
          roundedBox(1.6, 0.16, 0.09, 0.03, b, 0, 0.08, -0.56),
          roundedBox(0.09, 0.16, 1.2, 0.03, b, 0.78, 0.08, 0),
          roundedBox(0.09, 0.16, 1.2, 0.03, b, -0.78, 0.08, 0),
          coneModel(0.16, 0.2, fabric('#dcbc84'), 0.3, 0.17, -0.15),
          cylinder(0.09, 0.07, 0.13, matte('#e8604a'), -0.3, 0.14, 0.1, 16),
        ),
        6.4,
        0,
        -0.9,
        0.15,
      );
    }
    if (F.includes('veg')) {
      for (let r = 0; r < 3; r++) {
        placeAt(
          g,
          roundedBox(1.7, 0.09, 0.34, 0.04, matte('#7a5236'), 0, 0.04, 0),
          6.7,
          0,
          -2.6 + r * 0.0 - r * 0.42,
        );
        if (!season.isWinter) {
          for (let i = 0; i < 6; i++) {
            const x = 6 + i * 0.28;
            const z = -2.6 - r * 0.42;
            if (r === 0) {
              g.add(sphere(0.085, fabric(i % 2 ? '#8fc067' : '#a9d17f'), x, 0.13, z, 1, 0.8, 1, 9));
            } else if (r === 1) {
              g.add(coneModel(0.04, 0.09, matte('#f08a3c'), x, 0.1, z, 8));
              for (let q = 0; q < 3; q++) {
                g.add(cylinder(0.004, 0.004, 0.14, matte('#6fae52'), x + (q - 1) * 0.02, 0.2, z, 4));
              }
            } else {
              g.add(
                cylinder(0.01, 0.012, 0.34, matte('#5f9e4b'), x, 0.22, z, 5),
                sphere(0.045, matte('#e0453a'), x + 0.04, 0.26, z + 0.03, 1, 1, 1, 8),
                sphere(0.04, matte('#e0453a'), x - 0.04, 0.18, z + 0.03, 1, 1, 1, 8),
              );
            }
          }
        }
      }
    }
    if (F.includes('gnome')) {
      const n = group(
        sphere(0.13, matte('#5f8fc0'), 0, 0.14, 0, 1, 1.15, 0.9),
        sphere(0.09, matte('#f3c9a5'), 0, 0.3, 0.02),
        sphere(0.09, matte('#fffaf0'), 0, 0.24, 0.06, 1, 1.15, 0.7),
        coneModel(0.1, 0.26, matte('#d9433a'), 0, 0.47, 0.0),
        sphere(0.022, matte('#e8a58a'), 0, 0.3, 0.11),
        sphere(0.045, matte('#4a3326'), -0.06, 0.03, 0.08, 1, 0.6, 1.4),
        sphere(0.045, matte('#4a3326'), 0.06, 0.03, 0.08, 1, 0.6, 1.4),
      );
      for (const s of [-1, 1]) {
        n.add(sphere(0.011, matte('#2b2320'), s * 0.035, 0.33, 0.095));
      }
      placeAt(g, n, -3.1, 0, -3.15, 0.3);
    }
    if (F.includes('bird')) {
      const s = rockModel('#c9c2b6');
      placeAt(
        g,
        group(
          cylinder(0.2, 0.24, 0.06, s, 0, 0.03, 0),
          cylinder(0.07, 0.1, 0.6, s, 0, 0.34, 0),
          cylinder(0.36, 0.2, 0.12, s, 0, 0.68, 0, 28),
          cylinder(0.31, 0.31, 0.01, glossy('#6fc0d6', 0.1), 0, 0.735, 0, 28),
        ),
        2.5,
        0,
        -3.25,
      );
      const b = birdModel();
      b.position.set(2.72, 0.74, -3.25);
      b.rotation.y = -0.6;
      g.add(b);
    }
    if (F.includes('swing')) {
      const p = wood('#a8683b');
      placeAt(
        g,
        group(
          cylinder(0.012, 0.012, 2.2, matte('#d9c08a'), -0.3, 1.5, 0, 6),
          cylinder(0.012, 0.012, 2.2, matte('#d9c08a'), 0.3, 1.5, 0, 6),
          roundedBox(0.75, 0.05, 0.26, 0.015, p, 0, 0.4, 0),
        ),
        -6,
        0,
        -3.4,
        0.3,
      );
    }
    if (F.includes('wind')) {
      const w = group(
        coneModel(0.34, 1.4, matte('#fffaf0'), 0, 0.7, 0, 10),
        sphere(0.05, matte('#d9433a'), 0, 1.32, 0.2),
      );
      w.children[0].scale.y = 1;
      const f = new THREE.Group();
      for (let i = 0; i < 4; i++) {
        const b = roundedBox(
          0.13,
          0.62,
          0.015,
          0.004,
          matte(['#e98f6a', '#f6c86a', '#8ec9cf', '#c9b6e8'][i]),
          0,
          0.34,
          0,
        );
        const q = group(b);
        q.rotation.z = i * HALF_PI;
        f.add(q);
      }
      f.position.set(0, 1.32, 0.22);
      w.add(f);
      placeAt(g, w, 6.8, 0, 0.9, -0.4);
      activityProps.mill = f;
    } else {
      activityProps.mill = null;
    }
  };
}

export function setup() {
  buildGarden.extend(extendBuildGarden);
  updateSelfDirected.extend(
    (base) =>
      function (dt) {
        base(dt);
        if (activityProps.mill && session.place === 'yard') {
          activityProps.mill.rotation.z += dt * 0.9;
        }
      },
  );
  byId('gdX').innerHTML = svgIcon(ICONS.x);
  byId('gdX').onclick = () => {
    byId('gdn').hidden = true;
    pointer.panDistance = 0;
    showHome();
    setMenu('explore');
    say('What a garden. Everyone wants to go and sniff it.');
    for (const p of petsHere()) {
      p.novel = clock.now + 40;
    }
  };
}
