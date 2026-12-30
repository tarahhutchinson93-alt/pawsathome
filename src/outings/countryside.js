/**
 * Scenery
 */
import * as THREE from 'three';
import { clamp, color, noise, pick, randomBetween } from '../core/helpers.js';
import { HALF_PI, TAU } from '../core/units.js';
import { plantGrass } from '../creatures/animal-behavior.js';
import { cowModel } from '../creatures/cow.js';
import { deerModel } from '../creatures/deer.js';
import { eagleModel, marmotModel, rabbitModel } from '../creatures/farm-animals.js';
import { chickModel, henModel } from '../creatures/hen.js';
import { pigModel } from '../creatures/pig.js';
import { sheepModel } from '../creatures/sheep.js';
import { matte } from '../engine/materials.js';
import { IS_NIGHT, canvasTexture, grassPalette, placeAt, treePalette } from '../engine/renderer.js';
import { cylinder, extrude, group, roundedBox, sphere, torus } from '../engine/shapes.js';
import { SURFACE_NOISE_GLSL, fabric, wood } from '../engine/surface-materials.js';
import { OUTINGS, groundDisc, leafTree, pineTree, speckledTexture } from './destinations.js';
import { season } from '../state/season.js';
import { flowerModel } from '../wardrobe/base-items.js';
import { flatRing } from '../wardrobe/hats.js';

export const ROCK_COLORS = (s, c = '#a49c90', sq = 0.75) => {
  const g = new THREE.SphereGeometry(s, 26, 18);
  const P = g.attributes.position;
  for (let i = 0; i < P.count; i++) {
    const x = P.getX(i);
    const y = P.getY(i);
    const z = P.getZ(i);
    const X = x / s;
    const Y = y / s;
    const Z = z / s;
    const k =
      1 +
      0.2 * noise(X * 1.7 + s * 7, Y * 1.7, Z * 1.7) +
      0.1 * Math.abs(noise(X * 3.6, Y * 3.6 + s * 3, Z * 3.6)) +
      0.03 * noise(X * 9, Y * 9, Z * 9);
    P.setXYZ(i, x * k * 1.15, y * k * sq, z * k);
  }
  g.computeVertexNormals();
  const m = new THREE.Mesh(g, rockModel(c));
  return m;
};

export const rockColor = {};

export function rockModel(c) {
  if (rockColor[c]) {
    return rockColor[c];
  }
  const m = new THREE.MeshLambertMaterial({
    color: c,
  });
  m.customProgramCacheKey = () => 'rock';
  m.onBeforeCompile = (s) => {
    s.vertexShader =
      'varying vec3 vL;varying vec3 vN1;\n' +
      s.vertexShader.replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\nvL=(modelMatrix*vec4(position,1.)).xyz;vN1=normalize(mat3(modelMatrix)*normal);',
      );
    s.fragmentShader =
      'varying vec3 vL;varying vec3 vN1;\n' +
      SURFACE_NOISE_GLSL +
      s.fragmentShader.replace(
        '#include <color_fragment>',
        '#include <color_fragment>\nfloat r1=vn(vL.xz*7.+vL.y*5.)*.6+vn(vL.xy*19.)*.4,mo=smoothstep(.45,.9,vN1.y+r1*.35-.12);diffuseColor.rgb*=.78+.4*r1;diffuseColor.rgb=mix(diffuseColor.rgb,vec3(' +
          (season.isWinter ? '.95,.97,1.' : '.36,.46,.2') +
          ')*(.8+.4*r1),mo*' +
          (season.isWinter ? '.95' : '.55') +
          ');',
      );
  };
  return (rockColor[c] = m);
}

export const fence = (x0, z0, x1, z1, c = '#c9a477') => {
  const g = new THREE.Group();
  const L = Math.hypot(x1 - x0, z1 - z0);
  const n = Math.max(1, Math.round(L / 1.1));
  const m = wood(c);
  for (let i = 0; i <= n; i++) {
    g.add(cylinder(0.045, 0.055, 0.86, m, -L / 2 + (L * i) / n, 0.42, 0, 10));
  }
  for (const y of [0.32, 0.66]) {
    const r = roundedBox(L, 0.085, 0.04, 0.015, m, 0, y, 0);
    g.add(r);
  }
  g.position.set((x0 + x1) / 2, 0, (z0 + z1) / 2);
  g.rotation.y = -Math.atan2(z1 - z0, x1 - x0);
  return g;
};

export const hayBale = (r = 0.42, w = 0.62) => {
  const m = fabric('#e2bd62');
  const g = group(cylinder(r, r, w, m, 0, r, 0, 30));
  g.children[0].rotation.x = HALF_PI;
  for (const z of [-0.16, 0.16]) {
    const t = torus(r + 0.004, 0.009, matte('#c9973f'), 0, r, z);
    g.add(t);
  }
  for (const s of [-1, 1]) {
    for (const q of [0.12, 0.22, 0.32]) {
      g.add(torus(q, 0.006, matte('#c9973f'), 0, r, s * (w / 2 + 0.002)));
    }
  }
  return g;
};

export const mountainTexture = (w, h, c, sn, seed) => {
  const n = 48;
  const col = [];
  const P = [];
  const I2 = [];
  const a = color(c);
  const b = color('#ffffff');
  const d = a.clone().multiplyScalar(0.78);
  for (let i = 0; i <= n; i++) {
    const u = i / n;
    const x = (u - 0.5) * w;
    const y =
      h *
      Math.max(
        0,
        (1 - Math.abs(u - 0.5) * 2) ** 0.85 * (1 + 0.0) +
          0.13 * noise(u * 9 + seed, seed, 1) * (1 - Math.abs(u - 0.5) * 1.7) +
          0.05 * noise(u * 26 + seed, 2, seed),
      );
    for (let j = 0; j <= 8; j++) {
      const v = j / 8;
      const yy = y * v;
      const s = clamp((yy / h - sn + 0.1 * noise(u * 22 + seed, v * 3, 3)) * 9, 0, 1);
      const k = noise(u * 30 + seed, v * 5, 9) > 0.05 ? a : d;
      const q = k.clone().lerp(b, s);
      P.push(x, yy, noise(u * 14, v * 4, seed) * 0.4);
      col.push(q.r, q.g, q.b);
    }
  }
  for (let i = 0; i < n; i++) {
    for (let j = 0; j < 8; j++) {
      const k = i * 9 + j;
      I2.push(k, k + 9, k + 1, k + 1, k + 9, k + 10);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setIndex(I2);
  return new THREE.Mesh(
    g,
    new THREE.MeshBasicMaterial({
      vertexColors: true,
      side: 2,
      fog: false,
    }),
  );
};

export const nightTint = (c) => (IS_NIGHT ? '#' + color(c).lerp(color('#3a4270'), 0.55).getHexString() : c);

/** Runs once at start-up, in the order listed in app/features.js. */
export function setup() {
  Object.assign(OUTINGS, {
    hike: {
      n: 'Mountain hike',
      d: 'A long trail for big energy, deer, marmots and a waterfall',
      hi: 'Mountain air! Who’s ready for a climb?',
      sky: IS_NIGHT ? '#4a5590' : '#a5d6f2',
      fog: 17,
      far: 58,
      b: {
        x0: -5.4,
        x1: 5.6,
        z0: -2.6,
        z1: 2.4,
      },
      obs: [
        [3.35, -2.2, 0, 2.6, 1.1],
        [-4.6, -3.3, 0, 2.4, 1.3],
        [0.5, -3.1, 0, 1.9, 0.5],
      ],
      crit: [],
      mk(g) {
        const G4 = grassPalette();
        const t = season.isWinter
          ? speckledTexture('#eaf1f9', ['#d8e4f1', '#f8fbff', '#dfe9f4'], 1300, 11)
          : speckledTexture(G4[0], [...G4.slice(1), '#d9d08a'], 1500, 11);
        this.land = groundDisc(g, t);
        const near = (this.near = new THREE.Group());
        g.add(near);
        const pa = new THREE.Mesh(
          new THREE.PlaneGeometry(40, 1.25, 80, 1),
          matte('#fff', {
            map: speckledTexture(
              season.isWinter ? '#dfe6ee' : '#cfae80',
              season.isWinter ? ['#cbd6e3', '#f2f6fb'] : ['#b99768', '#dfc398', '#a98a60'],
              900,
              1,
            ),
          }),
        );
        {
          const m = pa.material.map;
          m.repeat.set(16, 1);
          const p = pa.geometry.attributes.position;
          for (let i = 0; i < p.count; i++) {
            p.setY(i, p.getY(i) + Math.sin(p.getX(i) * 0.4) * 0.18);
          }
        }
        pa.rotation.x = -Math.PI / 2;
        pa.position.set(0, 0.011, 0.85);
        pa.receiveShadow = true;
        g.add(pa);
        this.path = pa;
        this.far1 = new THREE.Group();
        for (const [x, z, w, h, c, s, q] of [
          [-13, -46, 34, 15, '#8d9bb8', 0.42, 1],
          [9, -48, 40, 19, '#8494b4', 0.38, 2],
          [30, -46, 30, 13, '#93a1bd', 0.46, 5],
          [-34, -46, 30, 14, '#93a1bd', 0.44, 8],
          [-3, -40, 26, 8.5, '#6f8c86', 0.86, 3],
          [19, -39, 28, 7.5, '#6b8a80', 0.9, 4],
          [-22, -39, 28, 7, '#6f8c86', 0.9, 6],
        ]) {
          const m = mountainTexture(w, h, nightTint(c), season.isWinter ? s * 0.5 : s, q);
          m.position.set(x, -0.4, z);
          this.far1.add(m);
        }
        g.add(this.far1);
        const hl = new THREE.Group();
        for (let i = 0; i < 30; i++) {
          const x = -21 + i * 1.45;
          const far = Math.abs(x) < 8;
          const p = pineTree(
            far ? randomBetween(0.62, 0.42) : randomBetween(1.35, 0.95),
            pick(['#4f8468', '#477a5e', '#5a8f6c']),
          );
          placeAt(
            hl,
            p,
            x,
            0,
            far ? -15 - Math.abs(Math.sin(i * 2.3)) * 6 : -9.6 - Math.abs(Math.sin(i * 2.3)) * 4.5,
            i,
          );
        }
        for (const [x, z, s] of [
          [-7.8, -5.8, 1.35],
          [7.9, -5.2, 1.4],
          [9, -2.6, 1.2],
          [-8.6, -2.4, 1.2],
          [6.2, -7.6, 1.15],
        ]) {
          placeAt(hl, pineTree(s, '#4f8468'), x, 0, z, x);
        }
        near.add(hl); // the climb
        this.st = [
          [2.35, -1.75, 0.32],
          [3.15, -2.25, 0.64],
          [4.05, -2.35, 1.02],
        ];
        for (const [i, [x, z, y]] of this.st.entries()) {
          const r = ROCK_COLORS([0.52, 0.66, 0.86][i], ['#a79f93', '#9d9589', '#a49b8f'][i], 0.7);
          const b = new THREE.Box3().setFromObject(r);
          r.position.set(x, y - b.max.y + 0.03, z);
          placeAt(near, r, x, y - b.max.y + 0.03, z, i * 1.3);
          const cap = cylinder(
            [0.36, 0.42, 0.52][i],
            [0.44, 0.5, 0.62][i],
            0.05,
            rockModel('#b5ada0'),
            x,
            y - 0.02,
            z,
            22,
          );
          cap.receiveShadow = true;
          near.add(cap);
        }
        placeAt(near, ROCK_COLORS(0.6), 4.95, 0.05, -3, 1);
        const fl = group(cylinder(0.018, 0.022, 1.25, wood('#a8683b'), 0, 0.6, 0, 8));
        const f2 = extrude(
          (() => {
            const h = new THREE.Shape();
            h.moveTo(0, 0);
            h.lineTo(0.42, -0.1);
            h.lineTo(0, -0.24);
            h.closePath();
            return h;
          })(),
          0.006,
          matte('#e8604a'),
        );
        f2.position.set(0.01, 1.2, 0);
        fl.add(f2);
        fl.position.set(4.42, 0.98, -2.75);
        near.add(fl);
        this.flag = f2; // waterfall
        for (const [x, z, s, q] of [
          [-5.7, -4.8, 1.3, 1.5],
          [-3.6, -4.95, 1.25, 1.45],
          [-4.65, -5.6, 1.6, 1.75],
          [-6.5, -3.6, 0.7, 0.9],
          [-2.9, -4.1, 0.55, 0.8],
        ]) {
          placeAt(near, ROCK_COLORS(s, '#8f887c', q), x, 0.35, z, x * 3);
        }
        const wt = canvasTexture(
          64,
          256,
          (x) => {
            x.fillStyle = '#bfe6f4';
            x.fillRect(0, 0, 64, 256);
            for (let i = 0; i < 220; i++) {
              x.fillStyle = i % 3 ? '#ffffffaa' : '#8fcbe4aa';
              x.fillRect(randomBetween(64), randomBetween(256), randomBetween(3, 1), randomBetween(46, 12));
            }
          },
          1.4,
          1.6,
        );
        const wf = new THREE.Mesh(
          new THREE.PlaneGeometry(1.05, 2.75, 8, 14),
          new THREE.MeshLambertMaterial({
            map: wt,
            transparent: true,
            opacity: 0.92,
            emissive: '#8fc9e0',
            emissiveIntensity: 0.25,
            side: 2,
          }),
        );
        {
          const p = wf.geometry.attributes.position;
          for (let i = 0; i < p.count; i++) {
            const v = (p.getY(i) + 1.37) / 2.75;
            p.setZ(i, 0.42 * (1 - v) ** 1.4 + 0.05 * Math.sin(p.getX(i) * 9));
          }
          wf.geometry.computeVertexNormals();
        }
        wf.position.set(-4.62, 1.3, -4.05);
        near.add(wf);
        this.wf = wt;
        const pl2 = new THREE.Mesh(
          new THREE.CircleGeometry(1.35, 40),
          new THREE.MeshStandardMaterial({
            color: '#4a9fbc',
            roughness: 0.1,
            envMapIntensity: 0.7,
          }),
        );
        pl2.rotation.x = -Math.PI / 2;
        pl2.scale.y = 0.62;
        pl2.position.set(-4.6, 0.02, -3.3);
        near.add(pl2);
        for (let i = 0; i < 15; i++) {
          const a = (i / 15) * TAU;
          if (a > 4.2 && a < 5.2) {
            continue;
          }
          placeAt(
            near,
            ROCK_COLORS(randomBetween(0.22, 0.12), pick(['#b9b2a6', '#a49c90']), 0.6),
            -4.6 + Math.cos(a) * 1.42,
            0.02,
            -3.3 + Math.sin(a) * 0.92,
            a,
          );
        }
        // burrows, flowers, signpost
        this.bur = [-0.3, 0.5, 1.3].map((x) => {
          const m = group(
            sphere(0.3, matte(season.isWinter ? '#dfe6ee' : '#a5794c'), 0, -0.06, 0, 1.25, 0.62, 0.9),
            sphere(0.13, matte('#3a281c'), 0, 0.06, 0.17, 1, 0.75, 0.5),
          );
          placeAt(near, m, x, 0, -3.05);
          return [x, -3.05];
        });
        if (!season.isWinter) {
          for (let i = 0; i < 70; i++) {
            const x = randomBetween(8, -8);
            const z = randomBetween(-2.9, -8);
            if (Math.hypot(x + 4.6, z + 3.6) < 1.9 || Math.hypot(x - 3.4, z + 2.3) < 1.4) {
              continue;
            }
            const f = flowerModel(
              pick(['#f7f3ff', '#b79be8', '#f6c544', '#f29ab0', '#8fb5f0']),
              randomBetween(0.055, 0.035),
            );
            const s = group(cylinder(0.007, 0.008, 0.16, matte('#5f9e4b'), 0, 0.08, 0, 5), f);
            f.position.y = 0.17;
            f.rotation.x = -0.7;
            placeAt(near, s, x, 0, z);
          }
        }
        placeAt(
          near,
          group(
            cylinder(0.045, 0.055, 1.25, wood('#8a6242'), 0, 0.62, 0, 10),
            roundedBox(0.8, 0.2, 0.045, 0.02, wood('#c98d58'), 0.18, 1.02, 0.04),
            roundedBox(0.7, 0.18, 0.045, 0.02, wood('#b57743'), -0.12, 0.76, 0.04),
          ),
          -2.1,
          0,
          -2.95,
          0.2,
        );
        const D = [deerModel(false, false), deerModel(true), deerModel(false, true)];
        D.forEach((d, i) => {
          const x = [-1.5, -0.7, 1.7][i];
          const z = [-4.6, -4.1, -5.5][i];
          placeAt(g, d, x, 0, z, [0.8, -0.5, 2.2][i]);
          this.crit.push({
            k: 'deer',
            o: d,
            x,
            z,
            p: i * 2.1,
            t: 0,
            a: 0,
          });
        });
        const mm = marmotModel();
        mm.scale.setScalar(0.001);
        placeAt(g, mm, 0.5, 0, -3);
        this.mar = mm;
        this.crit.push({
          k: 'marm',
          o: mm,
          x: 0.5,
          z: -3,
          p: 0,
          t: 3,
          i: 1,
          up: 0,
        });
        const rb = rabbitModel();
        placeAt(g, rb, 3, 0, -3.9);
        this.crit.push({
          k: 'rab',
          o: rb,
          x: 3,
          z: -3.9,
          p: 1,
          t: 2,
        });
        const eg = eagleModel();
        eg.scale.setScalar(1.6);
        g.add(eg);
        this.crit.push({
          k: 'eagle',
          o: eg,
          x: 0,
          z: -14,
          p: 0,
          t: 0,
        });
        plantGrass(g, near);
      },
    },
    farm: {
      n: 'Sunny farm',
      d: 'Real jobs for working dogs: sheep, eggs, a cart, and a barn cat’s dream',
      hi: 'Good morning, farm! There’s work to do.',
      sky: IS_NIGHT ? '#54599a' : '#b5def2',
      fog: 14,
      far: 44,
      b: {
        x0: -5.4,
        x1: 5.5,
        z0: -2.5,
        z1: 2.4,
      },
      obs: [
        [4.5, -2.45, 0, 2, 1],
        [1.7, -3, 0, 1.3, 0.7],
        [-0.9, -2.9, 0, 1.7, 0.7],
      ],
      crit: [],
      mk(g) {
        const G4 = grassPalette();
        groundDisc(g, speckledTexture(G4[0], [...G4.slice(1), '#d9c98a'], 1300, 11));
        const dr = new THREE.Mesh(
          new THREE.CircleGeometry(3.4, 44),
          matte('#fff', {
            map: speckledTexture(
              season.isWinter ? '#e3e9f0' : '#d3b084',
              season.isWinter ? ['#cdd8e5', '#f4f8fc'] : ['#c09a6b', '#e2c59b', '#b08c60'],
              1100,
              3,
            ),
          }),
        );
        dr.rotation.x = -Math.PI / 2;
        dr.scale.set(1.5, 0.62, 1);
        dr.position.set(0.6, 0.011, -0.5);
        dr.receiveShadow = true;
        g.add(dr); // barn and silo
        const rd = wood('#c4473a');
        const wh = matte('#fffaf0');
        const b = group(roundedBox(4.4, 2.5, 3, 0.03, rd, 0, 1.25, 0));
        for (const s of [-1, 1]) {
          const r1 = roundedBox(1.55, 0.1, 3.4, 0.03, matte('#6b5a58'), s * 1.75, 2.98, 0);
          const r2 = roundedBox(1.5, 0.1, 3.4, 0.03, matte('#776563'), s * 0.62, 3.82, 0);
          r1.rotation.z = -s * 1.02;
          r2.rotation.z = -s * 0.42;
          b.add(r1, r2);
        }
        const gb = new THREE.Shape();
        gb.moveTo(-2.2, 0);
        gb.lineTo(-1.35, 1.25);
        gb.lineTo(0, 1.85);
        gb.lineTo(1.35, 1.25);
        gb.lineTo(2.2, 0);
        gb.closePath();
        const gm = extrude(gb, 2.9, rd);
        gm.position.set(0, 2.45, -1.45);
        b.add(gm);
        for (const s of [-1, 1]) {
          const d = group(
            roundedBox(0.95, 1.8, 0.06, 0.02, wood('#a83a30'), 0, 0, 0),
            roundedBox(0.95, 0.1, 0.02, 0.005, wh, 0, 0.85, 0.04),
            roundedBox(0.95, 0.1, 0.02, 0.005, wh, 0, -0.85, 0.04),
            roundedBox(0.1, 1.8, 0.02, 0.005, wh, -0.43, 0, 0.04),
            roundedBox(0.1, 1.8, 0.02, 0.005, wh, 0.43, 0, 0.04),
          );
          for (const k of [-1, 1]) {
            const x = roundedBox(1.9, 0.08, 0.02, 0.005, wh, 0, 0, 0.045);
            x.rotation.z = k * 1.13;
            d.add(x);
          }
          d.position.set(s * (s > 0 ? 1.25 : 0.5), 0.95, 1.53);
          b.add(d);
        }
        b.add(
          roundedBox(0.95, 1.8, 0.02, 0.005, matte('#33221c'), 0.42, 0.95, 1.51),
          roundedBox(0.8, 0.7, 0.05, 0.02, matte('#33221c'), 0, 3.1, 1.5),
          roundedBox(0.9, 0.08, 0.04, 0.01, wh, 0, 3.48, 1.53),
          roundedBox(0.9, 0.08, 0.04, 0.01, wh, 0, 2.72, 1.53),
        );
        if (season.isWinter) {
          for (const s of [-1, 1]) {
            const r = roundedBox(1.5, 0.08, 3.4, 0.04, wh, s * 0.62, 3.9, 0);
            r.rotation.z = -s * 0.42;
            b.add(r);
          }
        }
        placeAt(g, b, 4.2, 0, -6.6, -0.22);
        placeAt(
          g,
          group(
            cylinder(0.85, 0.85, 4.4, matte('#cfd6da'), 0, 2.2, 0, 30),
            sphere(0.86, matte('#b9c2c8'), 0, 4.4, 0, 1, 0.7, 1, 24),
            ...[0.8, 1.7, 2.6, 3.5].map((y) => flatRing(0.86, 0.03, matte('#aab4ba'), y)),
          ),
          7.9,
          0,
          -7.4,
        ); // pen for the sheep
        for (const q of [
          [-5.9, -2.95, -4.6, -2.95],
          [-3.2, -2.95, -1.9, -2.95],
          [-1.9, -2.95, -1.9, -5.6],
          [-1.9, -5.6, -6.6, -5.6],
          [-6.6, -5.6, -6.6, -2.95],
          [-6.6, -2.95, -5.9, -2.95],
        ]) {
          placeAt(
            g,
            fence(...q),
            (q[0] + q[2]) / 2,
            0,
            (q[1] + q[3]) / 2,
            -Math.atan2(q[3] - q[1], q[2] - q[0]),
          );
        }
        for (const q of [
          [-1.9, -4.1, 1.1, -4.1],
          [1.1, -4.1, 1.1, -5.8],
          [2.4, -3.9, 7.4, -3.6],
          [7.4, -3.6, 7.4, 1],
        ]) {
          placeAt(
            g,
            fence(...q),
            (q[0] + q[2]) / 2,
            0,
            (q[1] + q[3]) / 2,
            -Math.atan2(q[3] - q[1], q[2] - q[0]),
          );
        }
        // hay, coop, mud, cart
        this.hay = [
          [3.75, -2.35, 0.84],
          [4.72, -2.42, 0.84],
          [4.24, -2.42, 1.52],
        ];
        for (const [x, z, y] of this.hay) {
          placeAt(g, hayBale(0.42, 0.72), x, y - 0.84, z);
        }
        const cp = group(
          roundedBox(1.15, 0.62, 0.62, 0.03, wood('#e8b56a'), 0, 0.62, 0),
          roundedBox(0.3, 0.34, 0.03, 0.01, matte('#4a2f22'), 0.25, 0.52, 0.315),
          roundedBox(0.3, 0.05, 0.55, 0.01, wood('#a8683b'), 0.25, 0.3, 0.55),
        );
        for (const s of [-1, 1]) {
          const r = roundedBox(0.78, 0.06, 0.8, 0.02, matte('#c4473a'), s * 0.3, 1.06, 0);
          r.rotation.z = -s * 0.55;
          cp.add(r);
        }
        for (const x of [-0.48, 0.48]) {
          for (const z of [-0.24, 0.24]) {
            cp.add(cylinder(0.03, 0.03, 0.32, wood('#8a5a34'), x, 0.16, z, 8));
          }
        }
        cp.children[2].rotation.x = 0.5;
        placeAt(g, cp, 1.7, 0, -3.15);
        this.nest = [
          [0.2, -1.75],
          [1.7, -2.1],
          [3.0, -1.6],
        ].map(([x, z]) => {
          const n = group(
            flatRing(0.17, 0.05, fabric('#d9b35a'), 0.05),
            cylinder(0.16, 0.16, 0.03, fabric('#c99f48'), 0, 0.025, 0, 20),
          );
          placeAt(g, n, x, 0, z);
          const e = group(
            ...[0, 1, 2].map((i) =>
              sphere(
                0.045,
                matte(['#fbf1e2', '#e2b48a', '#f3e0c6'][i]),
                Math.cos(i * 2.1) * 0.055,
                0.075,
                Math.sin(i * 2.1) * 0.055,
                1,
                1.25,
                1,
                12,
              ),
            ),
          );
          e.visible = false;
          n.add(e);
          return {
            x,
            z,
            e,
          };
        });
        const mu = new THREE.Mesh(
          new THREE.CircleGeometry(0.95, 36),
          new THREE.MeshStandardMaterial({
            color: '#6b4a30',
            roughness: 0.32,
            envMapIntensity: 0.6,
          }),
        );
        mu.rotation.x = -Math.PI / 2;
        mu.scale.y = 0.6;
        mu.position.set(-3.6, 0.016, 0.35);
        g.add(mu);
        this.mud = mu;
        const ca = new THREE.Group();
        const wd = wood('#b57743');
        ca.add(
          roundedBox(0.82, 0.05, 0.56, 0.015, wd, 0, 0.32, 0),
          roundedBox(0.82, 0.2, 0.04, 0.012, wd, 0, 0.43, 0.27),
          roundedBox(0.82, 0.2, 0.04, 0.012, wd, 0, 0.43, -0.27),
          roundedBox(0.04, 0.2, 0.56, 0.012, wd, 0.4, 0.43, 0),
          roundedBox(0.04, 0.2, 0.56, 0.012, wd, -0.4, 0.43, 0),
        );
        this.wh2 = [];
        for (const z of [-0.33, 0.33]) {
          const w = group(torus(0.2, 0.028, wood('#8a5a34'), 0, 0, 0));
          for (let i = 0; i < 6; i++) {
            const s = roundedBox(0.38, 0.022, 0.02, 0.006, wood('#8a5a34'), 0, 0, 0);
            s.rotation.z = i * 0.524;
            w.add(s);
          }
          w.position.set(-0.05, 0.23, z);
          ca.add(w);
          this.wh2.push(w);
        }
        for (const z of [-0.2, 0.2]) {
          const s = cylinder(0.014, 0.014, 1, wd, 0.88, 0.36, z * 0.9, 8);
          s.rotation.z = HALF_PI;
          ca.add(s);
        }
        for (const [x, z, s] of [
          [-0.2, 0.08, 0.15],
          [0.1, -0.1, 0.17],
          [0.2, 0.14, 0.12],
          [-0.24, -0.14, 0.12],
        ]) {
          for (let i = 0; i < 8; i++) {
            ca.add(
              sphere(
                s * 0.62,
                matte(i % 2 ? '#ec8436' : '#f0954a'),
                x + Math.cos(i * 0.785) * s * 0.4,
                0.36 + s * 0.62,
                z + Math.sin(i * 0.785) * s * 0.4,
                0.8,
                1,
                0.8,
                10,
              ),
            );
          }
          ca.add(cylinder(0.013, 0.018, 0.07, matte('#6f8f4a'), x, 0.36 + s * 1.3, z, 6));
        }
        placeAt(g, ca, -1.6, 0, 1.55, 0.1);
        this.cart = ca; // a scarecrow, rows of vegetables, trees
        const sc3 = group(
          cylinder(0.035, 0.035, 1.5, wood('#8a6242'), 0, 0.75, 0, 8),
          cylinder(0.028, 0.028, 1.2, wood('#8a6242'), 0, 1.12, 0, 8),
          roundedBox(0.42, 0.5, 0.24, 0.08, fabric('#5f8fc0'), 0, 1.0, 0),
          roundedBox(0.72, 0.14, 0.16, 0.06, fabric('#d9614a'), 0, 1.14, 0),
          sphere(0.17, fabric('#ecc98a'), 0, 1.45, 0),
          cylinder(0.34, 0.36, 0.03, fabric('#d9a441'), 0, 1.56, 0, 26),
          sphere(0.17, fabric('#d9a441'), 0, 1.6, 0, 1, 0.9, 1),
          sphere(0.018, matte('#2b2320'), -0.06, 1.48, 0.155),
          sphere(0.018, matte('#2b2320'), 0.06, 1.48, 0.155),
        );
        sc3.children[1].rotation.z = HALF_PI;
        placeAt(g, sc3, -9, 0, -4.4, 0.3);
        for (let r = 0; r < 4; r++) {
          for (let i = 0; i < 9; i++) {
            if (!season.isWinter) {
              placeAt(
                g,
                group(
                  sphere(
                    0.13,
                    fabric(['#7fb45a', '#8fc067', '#6fa24e'][i % 3]),
                    0,
                    0.1,
                    0,
                    1.1,
                    0.8,
                    1.1,
                    10,
                  ),
                  sphere(0.09, fabric('#a9d17f'), 0, 0.15, 0, 1, 0.8, 1, 8),
                ),
                -11.6 + i * 0.55,
                0,
                -5.4 - r * 0.7,
              );
            }
          }
        }
        const L = treePalette();
        for (const [x, z, s] of [
          [-7.6, -7.4, 1.4],
          [0.2, -8.6, 1.5],
          [-3.6, -9.4, 1.6],
          [10.6, -5.6, 1.5],
          [-11, -9.5, 1.7],
          [13, -9.5, 1.6],
          [2.2, -11, 1.6],
        ]) {
          placeAt(g, leafTree(s, L), x, 0, z, x);
        }
        for (let i = 0; i < 26; i++) {
          placeAt(
            g,
            sphere(randomBetween(0.7, 0.45), fabric(pick(L)), 0, 0.3, 0, 1.4, 0.8, 1, 12),
            -17 + i * 1.4,
            0,
            -14 + Math.sin(i) * 0.7,
          );
        }
        const add = (k, o, x, z, ry, e = {}) => {
          placeAt(g, o, x, 0, z, ry);
          const c = {
            k,
            o,
            x,
            z,
            p: randomBetween(6),
            t: randomBetween(3),
            ...e,
          };
          this.crit.push(c);
          return c;
        };
        this.fl = [0, 1, 2, 3, 4].map((i) =>
          add(
            'sheep',
            sheepModel(i === 2 ? '#4a4340' : '#fbf6ea', i === 2 ? '#2b2523' : '#3a3230'),
            -5.6 + i * 0.75,
            -4.5 + (i % 2) * 0.55,
            i,
            {
              hx: -5.6 + i * 0.75,
              hz: -4.5 + (i % 2) * 0.55,
            },
          ),
        );
        add('cow', cowModel(), -0.3, -4.95, 0.35);
        add('pig', pigModel(), -3.5, -0.05, 1.2);
        for (let i = 0; i < 3; i++) {
          add('hen', henModel(i), 1 + i * 0.9, -2.35 + (i % 2) * 0.3, i);
        }
        for (let i = 0; i < 4; i++) {
          add('chick', chickModel(), 1.2 + i * 0.3, -1.9, i, {
            f: i,
          });
        }
        plantGrass(g, g);
      },
    },
  });
}
