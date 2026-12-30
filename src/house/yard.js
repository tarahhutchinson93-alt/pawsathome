import * as THREE from 'three';
import { activityProps } from '../activities/home/base-activities.js';
import { extensible } from '../core/extensible.js';
import { pick, randomBetween } from '../core/helpers.js';
import { HALF_PI } from '../core/units.js';
import { matte } from '../engine/materials.js';
import { canvasTexture, gardenGroup, grassPalette, placeAt, treePalette } from '../engine/renderer.js';
import { cylinder, extrude, group, heartShape, roundedBox, sphere, torus } from '../engine/shapes.js';
import { createPumpkin } from '../seasons/seasons.js';
import { scenery } from '../state/scenery.js';
import { season } from '../state/season.js';
import { flowerModel } from '../wardrobe/base-items.js';

export function wardrobeModel(wd, wd2) {
  const g = new THREE.Group();
  const W = 1.9;
  const H = 2.75;
  const D = 0.72;
  const ins = matte('#f6dfba');
  g.add(
    roundedBox(W, 0.14, D, 0.03, wd2, 0, 0.07, 0),
    roundedBox(W + 0.12, 0.14, D + 0.08, 0.05, wd2, 0, H, 0),
    roundedBox(0.07, H - 0.1, D, 0.02, wd, -W / 2 + 0.03, H / 2, 0),
    roundedBox(0.07, H - 0.1, D, 0.02, wd, W / 2 - 0.03, H / 2, 0),
    roundedBox(W - 0.06, H - 0.1, 0.05, 0.02, ins, 0, H / 2, -D / 2 + 0.04),
    roundedBox(W - 0.1, 0.05, D - 0.08, 0.02, wd, 0, 2.2, 0),
    roundedBox(W - 0.1, 0.05, D - 0.08, 0.02, wd, 0, 0.55, 0),
  );
  const rod = cylinder(0.022, 0.022, W - 0.1, matte('#d9b25a'), 0, 1.98, 0);
  rod.rotation.z = HALF_PI;
  g.add(rod);
  const cs = ['#d9534f', '#f2b134', '#6fae7a', '#f8a9c4', '#4a9fb8', '#a77bc0', '#fff4e2', '#5f8dbb'];
  cs.forEach((c, i) => {
    const s = new THREE.Shape();
    s.moveTo(-0.16, 0);
    s.lineTo(-0.16, 0.42);
    s.lineTo(-0.3, 0.32);
    s.lineTo(-0.36, 0.46);
    s.quadraticCurveTo(-0.2, 0.66, -0.08, 0.68);
    s.quadraticCurveTo(0, 0.6, 0.08, 0.68);
    s.quadraticCurveTo(0.2, 0.66, 0.36, 0.46);
    s.lineTo(0.3, 0.32);
    s.lineTo(0.16, 0.42);
    s.lineTo(0.16, 0);
    s.closePath();
    const m = extrude(s, 0.05, matte(c), 0.015);
    m.rotation.y = 1.05;
    m.scale.set(0.74, 1.15, 1);
    m.position.set(-0.76 + i * 0.215, 1.12, 0.02);
    g.add(m);
    const hk = torus(0.04, 0.008, matte('#d9b25a'), -0.74 + i * 0.215, 1.94, 0.03);
    g.add(hk);
  });
  g.add(
    roundedBox(0.42, 0.24, 0.42, 0.05, matte('#f7e3c0'), -0.6, 2.36, 0),
    roundedBox(0.36, 0.2, 0.4, 0.05, matte('#f3a8a0'), 0.55, 2.34, 0),
  );
  const st = new THREE.Group();
  st.add(cylinder(0.26, 0.27, 0.02, matte('#e9c77b')), sphere(0.15, matte('#e9c77b'), 0, 0.02, 0, 1, 0.8, 1));
  st.position.set(0, 2.25, 0.05);
  g.add(st);
  for (let i = 0; i < 4; i++) {
    g.add(
      roundedBox(
        0.16,
        0.14,
        0.3,
        0.05,
        matte(['#f7c83c', '#d9534f', '#5fa86a', '#6d8fc0'][i]),
        -0.62 + i * 0.4,
        0.66,
        0.04,
      ),
    );
  }
  g.add(
    roundedBox(W - 0.12, 0.36, 0.05, 0.02, wd, 0, 0.34, D / 2 - 0.02),
    sphere(0.04, matte('#d9b25a'), -0.25, 0.34, D / 2 + 0.04),
    sphere(0.04, matte('#d9b25a'), 0.25, 0.34, D / 2 + 0.04),
  );
  const mk = (s) => {
    const p = new THREE.Group();
    const w = W / 2 - 0.02;
    p.add(
      roundedBox(w, H - 0.7, 0.06, 0.02, wd, (s * w) / 2, 0, 0),
      roundedBox(w - 0.24, H - 1.02, 0.03, 0.012, matte('#e3b07c'), (s * w) / 2, 0, 0.035),
      sphere(0.045, matte('#d9b25a'), s * (w - 0.08), -0.05, 0.08),
    );
    const h = extrude(heartShape(0.1), 0.012, matte('#fff1dc'));
    h.position.set((s * w) / 2, 0.35, 0.05);
    p.add(h);
    p.position.set(-s * (W / 2 - 0.02), 1.62, D / 2);
    return p;
  };
  scenery.doorLeft = mk(1);
  scenery.doorRight = mk(-1);
  g.add(scenery.doorLeft, scenery.doorRight);
  return g;
}

export const buildGarden = extensible(function () {
  const yard = gardenGroup;
  const G4 = grassPalette();
  const g0 = G4[0];
  const gr = new THREE.Mesh(
    new THREE.CircleGeometry(30, 48),
    matte('#fff', {
      map: canvasTexture(
        256,
        256,
        (c) => {
          c.fillStyle = g0;
          c.fillRect(0, 0, 256, 256);
          for (let i = 0; i < 500; i++) {
            c.fillStyle = G4[1 + (i % 3)];
            c.fillRect(randomBetween(256), randomBetween(256), 2, randomBetween(9, 4));
          }
        },
        14,
        14,
      ),
    }),
  );
  gr.rotation.x = -Math.PI / 2;
  gr.receiveShadow = true;
  yard.add(gr);
  const wh = matte('#fffaf0');
  for (let i = 0; i < 40; i++) {
    const x = -9.8 + i * 0.5;
    yard.add(roundedBox(0.3, 1.05, 0.07, 0.03, wh, x, 0.52, -3.95));
  }
  yard.add(
    roundedBox(20, 0.12, 0.06, 0.02, wh, 0, 0.35, -4.01),
    roundedBox(20, 0.12, 0.06, 0.02, wh, 0, 0.8, -4.01),
  );
  const lf = treePalette();
  for (const [x, z, s] of [
    [-4.9, -4.9, 1.3],
    [-2.2, -6.4, 1],
    [1.4, -6.8, 1.15],
    [4.4, -5, 1.45],
    [7, -6, 1.2],
    [-7.6, -6.2, 1.2],
  ]) {
    const t = group(cylinder(0.14 * s, 0.2 * s, 1.6 * s, matte('#a06d42'), 0, 0.8 * s, 0));
    for (const [a, b, c, r] of [
      [0, 2.2, 0, 0.85],
      [-0.55, 1.8, 0.1, 0.6],
      [0.55, 1.85, 0.1, 0.62],
      [0.1, 2.75, 0, 0.55],
    ]) {
      t.add(sphere(r * s, matte(lf[(a > 0 ? 1 : 0) + (x > 0 ? 2 : 0)]), a * s, b * s, c * s));
      if (season.isWinter) {
        t.add(sphere(r * s * 0.93, wh, a * s, (b + 0.17) * s, c * s, 1, 0.9, 1));
      }
    }
    placeAt(yard, t, x, 0, z);
  }
  for (let i = 0; i < 34; i++) {
    const x = randomBetween(8, -8);
    const z = i < 20 ? randomBetween(-3.35, -3.75) : randomBetween(3, -3);
    if (Math.abs(x) < 5.2 && z > -3.3) {
      continue;
    }
    if (season.isWinter) {
      placeAt(yard, sphere(randomBetween(0.4, 0.2), wh, 0, 0, 0, 1.4, 0.5, 1), x, 0, z - 0.1);
    } else {
      if (season.index === 2) {
        const L = sphere(0.09, matte(pick(['#e08a3c', '#cf5f2e', '#e8b545'])), 0, 0, 0, 1.3, 0.1, 0.9, 8);
        placeAt(yard, L, x, 0.015, z, x * 3);
        continue;
      }
      const f = flowerModel(
        pick(
          season.index
            ? ['#f6c544', '#fff', '#f0803c', '#e0564c']
            : ['#f78fb0', '#fff', '#ffd34d', '#a78be0'],
        ),
        0.09,
      );
      const s = group(cylinder(0.012, 0.012, 0.26, matte('#5f9e4b'), 0, 0.13, 0), f);
      f.position.y = 0.28;
      f.rotation.x = -0.5;
      placeAt(yard, s, x, 0, z);
    }
  }
  // dog house
  const h = group(roundedBox(1.5, 1.05, 1.3, 0.05, matte('#e8896a'), 0, 0.55, 0));
  for (const s of [-1, 1]) {
    const r = roundedBox(1.12, 0.1, 1.55, 0.04, matte('#6f8fb8'), s * 0.46, 1.32, 0);
    r.rotation.z = -s * 0.72;
    h.add(r);
  }
  const gb = new THREE.Shape();
  gb.moveTo(-0.72, 0);
  gb.lineTo(0.72, 0);
  gb.lineTo(0, 0.62);
  const gm = extrude(gb, 1.2, matte('#e8896a'));
  gm.position.set(0, 1.02, -0.6);
  h.add(gm);
  const ds = new THREE.Shape();
  ds.moveTo(-0.33, 0);
  ds.lineTo(-0.33, 0.45);
  ds.absarc(0, 0.45, 0.33, Math.PI, 0, true);
  ds.lineTo(0.33, 0);
  const dm = new THREE.Mesh(new THREE.ShapeGeometry(ds), matte('#5a382b'));
  dm.position.set(0, 0.06, 0.662);
  h.add(dm);
  activityProps.house = placeAt(yard, h, 4.5, 0, -2.75, -0.45);
  if (season.isWinter) {
    const m = group(
      sphere(0.42, wh, 0, 0.36, 0),
      sphere(0.3, wh, 0, 0.92, 0),
      sphere(0.21, wh, 0, 1.34, 0),
      sphere(0.028, matte('#2b2320'), -0.07, 1.4, 0.19),
      sphere(0.028, matte('#2b2320'), 0.07, 1.4, 0.19),
    );
    const n = new THREE.Mesh(new THREE.ConeGeometry(0.035, 0.2, 8), matte('#f08a3c'));
    n.position.set(0, 1.33, 0.28);
    n.rotation.x = HALF_PI;
    const t = torus(0.2, 0.055, matte('#d9534f'), 0, 1.15, 0);
    t.rotation.x = HALF_PI;
    m.add(
      n,
      t,
      cylinder(0.24, 0.24, 0.03, matte('#3a3340'), 0, 1.5, 0),
      cylinder(0.15, 0.15, 0.22, matte('#3a3340'), 0, 1.61, 0),
    );
    placeAt(yard, m, -4.7, 0, -2.8, 0.4);
  } else {
    placeAt(
      yard,
      group(
        roundedBox(1.1, 0.08, 0.4, 0.03, matte('#c98d58'), 0, 0.45, 0),
        roundedBox(0.08, 0.45, 0.36, 0.02, matte('#b57743'), -0.42, 0.22, 0),
        roundedBox(0.08, 0.45, 0.36, 0.02, matte('#b57743'), 0.42, 0.22, 0),
      ),
      -4.7,
      0,
      -2.8,
      0.3,
    );
  }
  if (season.index === 0) {
    for (let i = 0; i < 26; i++) {
      const x = -6.4 + i * 0.36 + randomBetween(0.1);
      const c = pick(['#f2557d', '#ffd34d', '#f9a8c4', '#fff4e2', '#b48be0']);
      if (Math.abs(x + 4.7) < 0.8 || x > 3.4) {
        continue;
      }
      placeAt(
        yard,
        group(
          cylinder(0.012, 0.014, 0.24, matte('#5f9e4b'), 0, 0.12, 0, 6),
          sphere(0.055, matte(c), 0, 0.27, 0, 0.85, 1.15, 0.85, 12),
        ),
        x,
        0,
        -3.5 + (i % 2) * 0.16,
      );
    }
  }
  if (season.index === 1) {
    for (let i = 0; i < 7; i++) {
      const x = -6.2 + i * 1.15;
      if (Math.abs(x + 4.7) < 0.6) {
        continue;
      }
      const f = group(cylinder(0.17, 0.17, 0.03, matte('#6b4226'), 0, 0, 0, 20));
      for (let q = 0; q < 12; q++) {
        const a = q * 0.5236;
        f.add(sphere(0.075, matte('#f8c22d'), Math.cos(a) * 0.22, 0, Math.sin(a) * 0.22, 1, 0.25, 1, 8));
      }
      f.rotation.x = 1.25;
      f.position.y = 1.12 + (i % 2) * 0.16;
      placeAt(
        yard,
        group(
          cylinder(0.022, 0.026, 1.15 + (i % 2) * 0.16, matte('#5f9e4b'), 0, 0.56, 0, 8),
          sphere(0.12, matte('#74b05c'), 0.12, 0.5, 0, 1.3, 0.2, 0.7, 10),
          sphere(0.12, matte('#74b05c'), -0.12, 0.72, 0, 1.3, 0.2, 0.7, 10),
          f,
        ),
        x,
        0,
        -3.62,
      );
    }
  }
  if (season.index === 2) {
    placeAt(yard, createPumpkin(1.5), -3.75, 0, -2.95);
    placeAt(yard, createPumpkin(1), -3.4, 0, -2.6);
    placeAt(yard, createPumpkin(1.15), 3.35, 0, -3.05);
  }
});
