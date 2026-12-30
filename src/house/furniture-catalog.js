/**
 * The furniture shop w,d footprint; h seat height; use = what pets do with it; like = how much dogs and cats fancy it
 */
import * as THREE from 'three';
import { DIG_FINDS } from '../activities/home/base-activities.js';
import { color, vec3 } from '../core/helpers.js';
import { HALF_PI, TAU } from '../core/units.js';
import { fishModel } from '../creatures/small-wildlife.js';
import { matte } from '../engine/materials.js';
import { IS_NIGHT, canvasTexture } from '../engine/renderer.js';
import {
  cylinder,
  extrude,
  group,
  heartShape,
  roundedBox,
  sphere,
  starShape,
  torus,
} from '../engine/shapes.js';
import { fabric, wood } from '../engine/surface-materials.js';
import { roomTextures, wallTexture } from './room-styles.js';
import { flowerModel } from '../wardrobe/base-items.js';

export const furnitureLegs = (g, x, z, h, m, r = 0.045) => {
  for (const a of [-1, 1]) {
    for (const b of [-1, 1]) {
      g.add(cylinder(r, r * 0.75, h, m, a * x, h / 2, b * z, 12));
    }
  }
  return g;
};

export const FURNITURE = {
  sofa: {
    n: 'Sofa',
    p: 60,
    w: 2.9,
    d: 1.15,
    use: 'rest',
    h: 0.76,
    sp: [
      [0.52, 0.14],
      [-0.52, 0.14],
    ],
    like: [7, 6],
    cols: ['#5fa3a8', '#d9785f', '#7f8fbf', '#8aa86a', '#caa27a'],
    mk(c) {
      const l = '#' + color(c).lerp(color('#fff'), 0.14).getHexString();
      const a = fabric(c);
      const b = fabric(l);
      const g = group(
        roundedBox(2.5, 0.42, 1, 0.12, a, 0, 0.36, 0),
        roundedBox(2.5, 0.95, 0.32, 0.14, a, 0, 0.8, -0.42),
        roundedBox(0.34, 0.72, 1.06, 0.15, a, -1.24, 0.5, 0.02),
        roundedBox(0.34, 0.72, 1.06, 0.15, a, 1.24, 0.5, 0.02),
        roundedBox(1.04, 0.22, 0.82, 0.1, b, -0.54, 0.64, 0.08),
        roundedBox(1.04, 0.22, 0.82, 0.1, b, 0.54, 0.64, 0.08),
      );
      const q = roundedBox(0.44, 0.44, 0.16, 0.08, fabric('#f6c36b'), -0.8, 0.96, -0.14);
      q.rotation.set(-0.25, 0.35, 0.15);
      const r = roundedBox(0.4, 0.4, 0.16, 0.08, fabric('#f28f7c'), 0.8, 0.95, -0.14);
      r.rotation.set(-0.25, -0.4, -0.12);
      g.add(q, r);
      return furnitureLegs(g, 1.1, 0.36, 0.16, wood('#8a5530'));
    },
  },
  chair: {
    n: 'Armchair',
    p: 35,
    w: 1.4,
    d: 1.15,
    use: 'rest',
    h: 0.7,
    sp: [[0, 0.12]],
    like: [4, 6],
    cols: ['#e0a458', '#8fb7b2', '#c97b84', '#6f7fae'],
    mk(c) {
      const a = fabric(c);
      const b = fabric('#' + color(c).lerp(color('#fff'), 0.18).getHexString());
      const g = group(
        roundedBox(1.2, 0.36, 1, 0.12, a, 0, 0.34, 0),
        roundedBox(1.2, 1.05, 0.3, 0.15, a, 0, 0.82, -0.42),
        roundedBox(0.28, 0.66, 1, 0.13, a, -0.52, 0.5, 0.02),
        roundedBox(0.28, 0.66, 1, 0.13, a, 0.52, 0.5, 0.02),
        roundedBox(0.82, 0.2, 0.84, 0.1, b, 0, 0.58, 0.06),
      );
      return furnitureLegs(g, 0.45, 0.36, 0.16, wood('#8a5530'));
    },
  },
  bed: {
    n: 'Pet bed',
    p: 25,
    w: 1.65,
    d: 1.55,
    use: 'rest',
    h: 0.1,
    sp: [[0, -0.08]],
    like: [9, 7],
    cols: ['#ef9f86', '#8fb7c9', '#b9a3d6', '#9cc08a', '#d8b48a'],
    mk(c) {
      const t = torus(0.78, 0.155, fabric(c), 0, 0.14, 0);
      t.rotation.x = HALF_PI;
      t.scale.y = 0.92;
      return group(t, cylinder(0.74, 0.74, 0.12, fabric('#fff1dc'), 0, 0.06, 0, 36));
    },
  },
  bigbed: {
    n: 'Big bed',
    p: 90,
    w: 2.5,
    d: 2.3,
    use: 'rest',
    h: 0.66,
    sp: [
      [0.5, 0.2],
      [-0.5, 0.35],
    ],
    like: [7, 8],
    cols: ['#9fb4dc', '#f0a9a0', '#b8cf9f', '#e7c27a'],
    mk(c) {
      const g = group(
        roundedBox(2.4, 0.3, 2.2, 0.06, wood('#b57743'), 0, 0.24, 0),
        roundedBox(2.4, 1.25, 0.14, 0.07, wood('#b57743'), 0, 0.72, -1.08),
        roundedBox(2.26, 0.28, 2.08, 0.12, fabric('#fffaf0'), 0, 0.46, 0.02),
        roundedBox(2.34, 0.16, 1.5, 0.08, fabric(c), 0, 0.58, 0.34),
        roundedBox(2.34, 0.17, 0.34, 0.08, fabric('#fffaf0'), 0, 0.6, -0.42),
      );
      for (const x of [-0.56, 0.56]) {
        const p = roundedBox(0.9, 0.2, 0.46, 0.1, fabric('#fffdf6'), x, 0.68, -0.8);
        p.rotation.x = 0.3;
        g.add(p);
      }
      return furnitureLegs(g, 1.05, 0.95, 0.12, wood('#8a5530'), 0.06);
    },
  },
  tower: {
    n: 'Cat tower',
    p: 50,
    w: 1.9,
    d: 1.05,
    use: 'tower',
    like: [1, 9],
    cols: ['#ef9f86', '#8fb7c9', '#9cc08a'],
    mk(c) {
      const tw = fabric('#e9cfa6');
      const rp = fabric('#cfa36d');
      const g = group(
        roundedBox(1.7, 0.1, 0.95, 0.04, tw, 0, 0.05, 0),
        cylinder(0.09, 0.09, 0.72, rp, -0.42, 0.44, 0.12),
        cylinder(0.1, 0.1, 1.45, rp, 0.45, 0.8, -0.12),
        roundedBox(0.95, 0.1, 0.82, 0.04, tw, -0.42, 0.78, 0.12),
        roundedBox(1, 0.1, 0.84, 0.04, tw, 0.45, 1.5, -0.12),
        roundedBox(0.84, 0.03, 0.7, 0.012, fabric(c), -0.42, 0.83, 0.12),
        roundedBox(0.88, 0.03, 0.72, 0.012, fabric('#74b8ba'), 0.45, 1.55, -0.12),
      );
      g.add(
        cylinder(0.008, 0.008, 0.4, matte('#fff'), 0.1, 1.25, 0.24),
        sphere(0.07, fabric('#f27a9b'), 0.1, 1.03, 0.24),
      );
      for (let i = 0; i < 13; i++) {
        const r = torus(0.104, 0.012, matte('#b98a55'), 0.45, 0.16 + i * 0.105, -0.12);
        r.rotation.x = HALF_PI;
        g.add(r);
      }
      return g;
    },
  },
  wardrobe: {
    n: 'Wardrobe',
    p: 0,
    one: 1,
    w: 2.05,
    d: 0.85,
    cols: ['#c98d58', '#f3e3cc', '#7a5238', '#8fb7b2'],
    mk(c) {
      const k = wood(c);
      const k2 = wood('#' + color(c).lerp(color('#3a1c08'), 0.16).getHexString());
      const g = group(
        roundedBox(1.9, 2.75, 0.7, 0.05, k, 0, 1.38, 0),
        roundedBox(2.02, 0.14, 0.8, 0.05, k2, 0, 2.75, 0),
        roundedBox(1.94, 0.14, 0.74, 0.03, k2, 0, 0.07, 0),
      );
      for (const s of [-1, 1]) {
        g.add(
          roundedBox(0.86, 1.96, 0.04, 0.02, k2, s * 0.46, 1.64, 0.36),
          roundedBox(0.66, 1.7, 0.03, 0.012, k, s * 0.46, 1.64, 0.385),
          sphere(0.045, matte('#d9b25a'), s * 0.1, 1.55, 0.42),
        );
        const h = extrude(heartShape(0.09), 0.012, matte('#fff1dc'));
        h.position.set(s * 0.46, 1.98, 0.4);
        g.add(h);
      }
      g.add(
        roundedBox(1.78, 0.36, 0.04, 0.02, k2, 0, 0.36, 0.36),
        sphere(0.04, matte('#d9b25a'), -0.25, 0.36, 0.41),
        sphere(0.04, matte('#d9b25a'), 0.25, 0.36, 0.41),
      );
      return g;
    },
  },
  cushion: {
    n: 'Floor cushion',
    p: 12,
    w: 1.2,
    d: 1.1,
    use: 'rest',
    h: 0.13,
    sp: [[0, -0.04]],
    like: [7, 6],
    cols: ['#b9a3d6', '#f2b84b', '#8fb7c9', '#e58aa5'],
    mk(c) {
      const q = roundedBox(1.1, 0.17, 1, 0.085, fabric(c), 0, 0.09, 0);
      return group(q, sphere(0.035, fabric('#fff1dc'), 0, 0.175, 0, 1, 0.4, 1));
    },
  },
  lamp: {
    n: 'Floor lamp',
    p: 15,
    w: 0.6,
    d: 0.6,
    cols: ['#fff0c9', '#f7c7b8', '#c9e2e4'],
    mk(c) {
      const g = group(
        cylinder(0.2, 0.24, 0.05, wood('#b57743'), 0, 0.03, 0),
        cylinder(0.025, 0.025, 1.75, wood('#b57743'), 0, 0.9, 0),
        new THREE.Mesh(
          new THREE.CylinderGeometry(0.2, 0.36, 0.42, 28, 1, true),
          new THREE.MeshLambertMaterial({
            color: c,
            emissive: '#ffce7a',
            emissiveIntensity: IS_NIGHT ? 0.9 : 0.25,
            side: 2,
          }),
        ),
      );
      g.children[2].position.y = 1.85;
      g.userData.light = [0, 1.8, 0.2];
      return g;
    },
  },
  plant: {
    n: 'House plant',
    p: 12,
    w: 0.65,
    d: 0.65,
    use: 'plant',
    like: [1, 2.5],
    cols: ['#e27f5b', '#fffaf0', '#5a8fa3'],
    mk(c) {
      const g = group(
        cylinder(0.22, 0.16, 0.34, matte(c), 0, 0.17, 0),
        cylinder(0.24, 0.24, 0.07, matte(c), 0, 0.34, 0),
      );
      for (let i = 0; i < 15; i++) {
        const a = i * 2.4;
        const l = sphere(
          0.1,
          matte(['#6fae62', '#5a9a55', '#7dba6d'][i % 3]),
          0,
          0.34,
          0,
          0.72,
          3.1,
          0.2,
          12,
        );
        const h = new THREE.Group();
        h.add(l);
        h.position.y = 0.32;
        h.rotation.set(0.2 + 0.045 * i, a, 0, 'YXZ');
        g.add(h);
      }
      g.userData.sway = 1;
      return g;
    },
  },
  rug: {
    n: 'Round rug',
    p: 20,
    flat: 1,
    w: 3.5,
    d: 2.8,
    cols: ['#6fb3bd', '#e98f6a', '#8f86c4', '#8fb56f'],
    mk(c) {
      const m = new THREE.Mesh(
        new THREE.CircleGeometry(1.75, 56),
        matte('#fff', {
          map: rugTexture(c),
        }),
      );
      m.rotation.x = -Math.PI / 2;
      m.scale.y = 0.8;
      const e = torus(1.75, 0.018, fabric(c));
      e.rotation.x = HALF_PI;
      e.scale.y = 0.8;
      return group(m, e);
    },
  },
  rug2: {
    n: 'Woven rug',
    p: 25,
    flat: 1,
    w: 3.6,
    d: 2.2,
    cols: ['#d9785f', '#5f8fa8', '#b9a3d6', '#9cc08a'],
    mk(c) {
      const m = new THREE.Mesh(
        new THREE.PlaneGeometry(3.6, 2.2),
        matte('#fff', {
          map: canvasTexture(512, 320, (x) => {
            const l = '#' + color(c).lerp(color('#fff'), 0.72).getHexString();
            const k = '#' + color(c).lerp(color('#3a1c08'), 0.3).getHexString();
            x.fillStyle = c;
            x.fillRect(0, 0, 512, 320);
            x.fillStyle = l;
            x.fillRect(18, 18, 476, 284);
            x.fillStyle = c;
            x.fillRect(32, 32, 448, 256);
            for (let i = 0; i < 9; i++) {
              for (let j = 0; j < 5; j++) {
                x.save();
                x.translate(58 + i * 49.5, 60 + j * 50);
                x.rotate(0.785);
                x.fillStyle = (i + j) % 2 ? l : k;
                x.fillRect(-13, -13, 26, 26);
                x.fillStyle = c;
                x.fillRect(-5, -5, 10, 10);
                x.restore();
              }
            }
            for (let i = 0; i < 9000; i++) {
              x.fillStyle = i % 2 ? '#ffffff1c' : '#00000014';
              x.fillRect(Math.random() * 512, Math.random() * 320, 3, 1.5);
            }
          }),
        }),
      );
      m.rotation.x = -Math.PI / 2;
      const g = group(m);
      for (const s of [-1, 1]) {
        for (let i = 0; i < 22; i++) {
          const f = cylinder(0.012, 0.012, 0.12, matte('#fff1dc'), s * 1.86, 0.005, -1.04 + i * 0.099, 5);
          f.rotation.z = HALF_PI;
          g.add(f);
        }
      }
      return g;
    },
  },
  shelf: {
    n: 'Bookcase',
    p: 35,
    w: 1.4,
    d: 0.5,
    use: 'high',
    h: 1.87,
    sp: [[0, 0.02]],
    like: [0, 4],
    cols: ['#c98d58', '#f3e3cc', '#7a5238'],
    mk(c) {
      const k = wood(c);
      const g = group(
        roundedBox(1.35, 0.06, 0.42, 0.02, k, 0, 1.83, 0),
        roundedBox(1.35, 0.08, 0.42, 0.02, k, 0, 0.06, 0),
        roundedBox(0.06, 1.85, 0.42, 0.02, k, -0.65, 0.93, 0),
        roundedBox(0.06, 1.85, 0.42, 0.02, k, 0.65, 0.93, 0),
        roundedBox(1.3, 1.8, 0.03, 0.01, k, 0, 0.93, -0.19),
      );
      const cs = ['#d9534f', '#f2b134', '#6fae7a', '#4a9fb8', '#a77bc0', '#fff4e2', '#e58aa5', '#5f6f94'];
      for (let s = 0; s < 3; s++) {
        const y = 0.1 + s * 0.58;
        if (s) {
          g.add(roundedBox(1.28, 0.04, 0.4, 0.012, k, 0, y, 0));
        }
        let x = -0.58;
        let i = s * 3;
        while (x < 0.5) {
          if ((i + s) % 7 === 5) {
            g.add(sphere(0.09, matte(cs[i % 8]), x + 0.1, y + 0.12, 0.04));
            x += 0.24;
          } else {
            const w = 0.06 + ((i * 37) % 5) * 0.011;
            const h = 0.3 + ((i * 53) % 6) * 0.03;
            const b = roundedBox(
              w,
              h,
              0.26,
              0.01,
              matte(cs[(i * 3 + s) % 8]),
              x + w / 2,
              y + 0.025 + h / 2,
              0.02,
            );
            if (i % 9 === 4) {
              b.rotation.z = -0.16;
              x += 0.04;
            }
            g.add(b);
            x += w + 0.012;
          }
          i++;
        }
      }
      return g;
    },
  },
  fire: {
    n: 'Fireplace',
    p: 120,
    w: 2,
    d: 0.75,
    use: 'fire',
    like: [8, 8],
    cols: ['#c98a6a', '#e9e0d2', '#8a8f98'],
    mk(c) {
      const b = new THREE.MeshLambertMaterial({
        map: wallTexture('brick', c),
      });
      const g = group(
        roundedBox(1.9, 1.35, 0.5, 0.03, b, 0, 0.68, -0.08),
        roundedBox(2.15, 0.12, 0.68, 0.04, wood('#a8683b'), 0, 1.4, 0),
        roundedBox(1.9, 0.08, 0.8, 0.02, matte('#b9ab9c'), 0, 0.04, 0.05),
      );
      const o = roundedBox(1.05, 0.78, 0.1, 0.03, matte('#2a1a16'), 0, 0.5, 0.16);
      g.add(o);
      for (const [x, r] of [
        [-0.16, 0.3],
        [0.14, -0.25],
        [0, 1.4],
      ]) {
        const l = cylinder(0.055, 0.055, 0.6, wood('#6b4327'), x, 0.17, 0.27, 10);
        l.rotation.set(HALF_PI, 0, r + HALF_PI);
        g.add(l);
      }
      const fl = new THREE.Group();
      for (let i = 0; i < 5; i++) {
        const f = new THREE.Mesh(
          new THREE.ConeGeometry(0.1 - 0.012 * i, 0.42 - 0.04 * i, 10),
          new THREE.MeshBasicMaterial({
            color: ['#ff8a2b', '#ffb13b', '#ff6a1f', '#ffd96b', '#ffe9a8'][i],
            transparent: true,
            opacity: 0.85,
          }),
        );
        f.position.set((i - 2) * 0.12, 0.36, 0.24 + (i % 2) * 0.04);
        fl.add(f);
      }
      g.add(fl);
      g.userData.fire = fl;
      g.userData.glow = [0, 0.5, 0.7];
      for (const [x, k] of [
        [-0.7, '#6fae7a'],
        [0.72, '#e58aa5'],
      ]) {
        g.add(cylinder(0.07, 0.05, 0.16, matte(k), x, 1.54, 0, 16));
      }
      return g;
    },
  },
  tank: {
    n: 'Fish tank',
    p: 85,
    w: 1.45,
    d: 0.65,
    use: 'tank',
    like: [3, 8],
    cols: ['#7a5238', '#f3e3cc', '#5f6f94'],
    mk(c) {
      const g = group(
        roundedBox(1.35, 0.5, 0.52, 0.03, wood(c), 0, 0.25, 0),
        roundedBox(1.3, 0.05, 0.5, 0.015, matte('#3a3340'), 0, 0.53, 0),
        roundedBox(1.3, 0.05, 0.5, 0.015, matte('#3a3340'), 0, 1.2, 0),
      );
      const w = new THREE.Mesh(
        new THREE.BoxGeometry(1.24, 0.62, 0.44),
        new THREE.MeshLambertMaterial({
          color: '#7fd0e6',
          transparent: true,
          opacity: 0.38,
          depthWrite: false,
        }),
      );
      w.position.y = 0.86;
      const bk = new THREE.Mesh(new THREE.PlaneGeometry(1.24, 0.62), matte('#3f9bbd'));
      bk.position.set(0, 0.86, -0.215);
      g.add(bk, roundedBox(1.22, 0.07, 0.42, 0.02, matte('#e9d2a0'), 0, 0.59, 0));
      for (let i = 0; i < 7; i++) {
        const l = sphere(
          0.03,
          matte(i % 2 ? '#5fae62' : '#8fcf7a'),
          -0.5 + i * 0.16,
          0.72,
          -0.08 + (i % 3) * 0.05,
          1,
          4 + (i % 3),
          0.5,
          8,
        );
        g.add(l);
      }
      const f = [];
      for (let i = 0; i < 4; i++) {
        const h = fishModel(i);
        h.scale.setScalar(1.45);
        h.userData.o = i;
        g.add(h);
        f.push(h);
      }
      g.add(w);
      g.userData.fish = f;
      return g;
    },
  },
  post: {
    n: 'Scratching post',
    p: 15,
    w: 0.65,
    d: 0.65,
    use: 'post',
    like: [1.5, 7],
    cols: ['#cfa36d', '#b9a3d6', '#8fb7c9'],
    mk(c) {
      const g = group(
        roundedBox(0.62, 0.07, 0.62, 0.03, fabric('#e9cfa6'), 0, 0.035, 0),
        cylinder(0.1, 0.1, 1.02, fabric(c), 0, 0.58, 0),
        sphere(0.13, fabric('#f27a9b'), 0, 1.13, 0, 1, 0.7, 1),
      );
      for (let i = 0; i < 16; i++) {
        const r = torus(
          0.103,
          0.013,
          matte('#' + color(c).lerp(color('#5a3318'), 0.22).getHexString()),
          0,
          0.12 + i * 0.061,
          0,
        );
        r.rotation.x = HALF_PI;
        g.add(r);
      }
      return g;
    },
  },
  box: {
    n: 'Cardboard box',
    p: 5,
    w: 1.4,
    d: 1.05,
    use: 'boxy',
    h: 0.03,
    sp: [[-0.08, 0]],
    like: [2.5, 9],
    cols: ['#d3a068'],
    mk() {
      const a = matte('#d3a068', {
        side: 2,
      });
      const b = matte('#e2b680', {
        side: 2,
      });
      const g = group(
        roundedBox(1.15, 0.03, 0.82, 0.01, a, 0, 0.02, 0),
        roundedBox(1.15, 0.4, 0.03, 0.01, a, 0, 0.2, 0.4),
        roundedBox(1.15, 0.4, 0.03, 0.01, a, 0, 0.2, -0.4),
        roundedBox(0.03, 0.4, 0.82, 0.01, a, -0.57, 0.2, 0),
        roundedBox(0.03, 0.4, 0.82, 0.01, a, 0.57, 0.2, 0),
      );
      for (const [w, d, x, z, rx, rz] of [
        [1.1, 0.24, 0, 0.5, 0.6, 0],
        [1.1, 0.24, 0, -0.5, -0.6, 0],
        [0.24, 0.78, 0.67, 0, 0, -0.6],
        [0.24, 0.78, -0.67, 0, 0, 0.6],
      ]) {
        const f = roundedBox(w, 0.02, d, 0.008, b, x, 0.35, z);
        f.rotation.set(rx, 0, rz);
        g.add(f);
      }
      const h = extrude(heartShape(0.09), 0.004, matte('#a8683b'));
      h.position.set(0, 0.2, 0.417);
      g.add(h);
      return g;
    },
  },
  pit: {
    n: 'Ball pit',
    p: 75,
    w: 2.1,
    d: 1.9,
    use: 'pit',
    h: 0.06,
    sp: [[0, 0]],
    like: [7, 5],
    cols: ['#8ec9cf', '#f3a590', '#f6c86a'],
    mk(c) {
      const t = torus(0.86, 0.2, fabric(c), 0, 0.2, 0);
      t.rotation.x = HALF_PI;
      const g = group(t, cylinder(0.84, 0.84, 0.1, fabric(c), 0, 0.05, 0, 36));
      const b = [];
      const k = ['#e0564c', '#f6c544', '#5fa9d8', '#7fbf5a', '#f27a9b'].map((q) => matte(q));
      for (let i = 0; i < 80; i++) {
        const a = i * 2.4;
        const r = Math.sqrt(i / 80) * 0.74;
        const o = sphere(
          0.088,
          k[i % 5],
          Math.cos(a) * r,
          0.24 + ((i * 37) % 7) * 0.018,
          Math.sin(a) * r,
          1,
          1,
          1,
          9,
        );
        o.userData.y = o.position.y;
        g.add(o);
        b.push(o);
      }
      g.userData.balls = b;
      return g;
    },
  },
  tent: {
    n: 'Teepee',
    p: 55,
    w: 1.6,
    d: 1.5,
    use: 'rest',
    h: 0.05,
    sp: [[0, 0.05]],
    like: [5, 7],
    cols: ['#f4e6cf', '#f6c8c0', '#cfe0d2'],
    mk(c) {
      const g = group(cylinder(0.7, 0.7, 0.09, fabric('#ef9f86'), 0, 0.045, 0, 32));
      const m = fabric(c);
      m.side = 2;
      const v = [];
      const ix = [];
      const N = 10;
      for (let i = 0; i <= N; i++) {
        const a = 0.62 + (i / N) * (TAU - 1.24);
        v.push(Math.sin(a) * 0.82, 0, Math.cos(a) * 0.78, Math.sin(a) * 0.05, 1.75, Math.cos(a) * 0.05);
      }
      for (let i = 0; i < N; i++) {
        const a = i * 2;
        ix.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
      }
      const q = new THREE.BufferGeometry();
      q.setAttribute('position', new THREE.Float32BufferAttribute(v, 3));
      q.setIndex(ix);
      q.computeVertexNormals();
      g.add(new THREE.Mesh(q, m));
      for (let i = 0; i < 5; i++) {
        const a = 0.62 + (i / 4) * (TAU - 1.24);
        const p = cylinder(0.022, 0.028, 2.15, wood('#a8683b'), 0, 0, 0, 8);
        const b = vec3(Math.sin(a) * 0.84, 0, Math.cos(a) * 0.8);
        const t = vec3(-Math.sin(a) * 0.12, 2.02, -Math.cos(a) * 0.12);
        p.position.copy(b).add(t).multiplyScalar(0.5);
        p.quaternion.setFromUnitVectors(vec3(0, 1, 0), t.clone().sub(b).normalize());
        g.add(p);
      }
      for (let i = 0; i < 7; i++) {
        const s = extrude(starShape(0.05), 0.004, matte('#f6b93b'));
        const a = 2 + i * 0.42;
        s.position.set(Math.sin(a) * 0.62, 0.45 + (i % 3) * 0.22, Math.cos(a) * 0.6);
        s.lookAt(s.position.x * 3, s.position.y, s.position.z * 3);
        g.add(s);
      }
      return g;
    },
  },
  perch: {
    n: 'Window seat',
    p: 40,
    w: 1.95,
    d: 0.75,
    use: 'perch',
    h: 0.62,
    sp: [
      [0.42, 0.06],
      [-0.45, 0.06],
    ],
    like: [5, 9],
    cols: ['#e98f6a', '#8fb7c9', '#9cc08a'],
    mk(c) {
      const k = wood('#f3e3cc');
      const g = group(
        roundedBox(1.85, 0.48, 0.62, 0.04, k, 0, 0.24, 0),
        roundedBox(1.88, 0.14, 0.66, 0.06, fabric(c), 0, 0.54, 0),
      );
      for (const x of [-0.46, 0.46]) {
        g.add(
          roundedBox(0.8, 0.3, 0.03, 0.012, wood('#e6d2b6'), x, 0.24, 0.31),
          sphere(0.03, matte('#d9b25a'), x, 0.24, 0.34),
        );
      }
      const p = roundedBox(0.4, 0.4, 0.14, 0.07, fabric('#fff1dc'), -0.8, 0.76, -0.12);
      p.rotation.set(-0.2, 0.5, 0);
      g.add(p);
      return g;
    },
  },
  table: {
    n: 'Wobbly side table',
    p: 20,
    w: 0.85,
    d: 0.8,
    use: 'vase',
    like: [2.5, 6],
    cols: ['#c98d58', '#f3e3cc', '#7a5238'],
    mk(c) {
      const k = wood(c);
      const g = group(
        cylinder(0.4, 0.4, 0.05, k, 0, 0.72, 0, 36),
        cylinder(0.04, 0.05, 0.7, k, 0, 0.36, 0, 14),
        cylinder(0.24, 0.28, 0.05, k, 0, 0.03, 0, 28),
      );
      const v = group(
        cylinder(0.055, 0.075, 0.2, matte('#5fa9d8'), 0, 0.1, 0, 18),
        cylinder(0.07, 0.055, 0.03, matte('#5fa9d8'), 0, 0.21, 0, 18),
      );
      for (const [x, z, q] of [
        [0, 0, '#f78fb0'],
        [0.05, 0.03, '#ffd34d'],
        [-0.05, 0.02, '#fff'],
      ]) {
        const f = flowerModel(q, 0.05);
        f.position.set(x, 0.36, z);
        f.rotation.x = -0.6;
        v.add(cylinder(0.006, 0.006, 0.16, matte('#5f9e4b'), x * 0.6, 0.28, z * 0.6, 6), f);
      }
      v.position.set(0.12, 0.745, 0.08);
      g.add(v);
      g.userData.vase = v;
      return g;
    },
  },
  basket: {
    n: 'Toy basket',
    p: 25,
    w: 0.85,
    d: 0.7,
    use: 'basket',
    like: [9, 6],
    cols: ['#cfa36d', '#8fb7c9', '#ef9f86'],
    mk(c) {
      const g = group(cylinder(0.38, 0.3, 0.34, fabric(c), 0, 0.17, 0, 30));
      const r = torus(0.38, 0.035, fabric(c), 0, 0.34, 0);
      r.rotation.x = HALF_PI;
      g.add(
        r,
        sphere(0.1, matte('#e0564c'), -0.14, 0.36, 0.06),
        sphere(0.09, matte('#5fa9d8'), 0.12, 0.37, 0.1),
        sphere(0.085, matte('#f6c544'), 0, 0.38, -0.12),
      );
      const b = DIG_FINDS[0][1]();
      b.scale.setScalar(1.5);
      b.position.set(0.16, 0.42, -0.05);
      b.rotation.set(0.4, 0.5, 0.9);
      g.add(b);
      return g;
    },
  },
  player: {
    n: 'Record player',
    p: 45,
    w: 1,
    d: 0.55,
    use: 'music',
    like: [4, 2],
    cols: ['#c98d58', '#e58aa5', '#8fb7b2'],
    mk(c) {
      const k = wood(c);
      const g = furnitureLegs(
        group(roundedBox(0.95, 0.3, 0.5, 0.04, k, 0, 0.58, 0)),
        0.36,
        0.17,
        0.44,
        wood('#8a5530'),
        0.03,
      );
      const r = group(
        cylinder(0.17, 0.17, 0.018, matte('#2b2830'), 0, 0, 0, 36),
        cylinder(0.055, 0.055, 0.021, matte('#f0803c'), 0, 0.001, 0, 20),
      );
      r.position.set(-0.14, 0.745, 0.02);
      const a = cylinder(0.01, 0.01, 0.22, matte('#d9d4cc'), 0.13, 0.77, 0.05, 8);
      a.rotation.set(0, 0, 1.2);
      g.add(
        r,
        a,
        sphere(0.022, matte('#d9b25a'), 0.36, 0.62, 0.255),
        sphere(0.022, matte('#d9b25a'), 0.36, 0.53, 0.255),
      );
      g.userData.disc = r;
      return g;
    },
  },
  fountain: {
    n: 'Water fountain',
    p: 30,
    w: 0.75,
    d: 0.75,
    use: 'fount',
    like: [5, 6],
    cols: ['#dfe9ee', '#f6c8c0', '#c5dcc0'],
    mk(c) {
      const m = matte(c);
      const g = group(
        cylinder(0.32, 0.28, 0.2, m, 0, 0.1, 0, 32),
        cylinder(
          0.29,
          0.29,
          0.02,
          new THREE.MeshLambertMaterial({
            color: '#8fd6f0',
            transparent: true,
            opacity: 0.85,
          }),
          0,
          0.195,
          0,
          30,
        ),
        cylinder(0.09, 0.12, 0.26, m, 0, 0.26, -0.05, 20),
        sphere(0.1, m, 0, 0.4, -0.05, 1, 0.55, 1),
      );
      const s = new THREE.Mesh(
        new THREE.CylinderGeometry(0.02, 0.035, 0.2, 10, 1, true),
        new THREE.MeshLambertMaterial({
          color: '#c4ecfa',
          transparent: true,
          opacity: 0.75,
        }),
      );
      s.position.set(0, 0.3, 0.09);
      g.add(s);
      g.userData.jet = s;
      return g;
    },
  },
  wheel: {
    n: 'Running wheel',
    p: 95,
    w: 1.9,
    d: 0.85,
    use: 'wheel',
    like: [4, 7],
    cols: ['#f6c86a', '#8ec9cf', '#f3a590'],
    mk(c) {
      const w = new THREE.Group();
      const m = wood('#e2b680');
      for (const z of [-0.3, 0.3]) {
        const t = torus(0.9, 0.045, fabric(c), 0, 0, z);
        w.add(t);
      }
      for (let i = 0; i < 30; i++) {
        const a = (i / 30) * TAU;
        const b = roundedBox(0.19, 0.03, 0.6, 0.01, m, Math.cos(a) * 0.9, Math.sin(a) * 0.9, 0);
        b.rotation.z = a + HALF_PI;
        w.add(b);
      }
      for (let i = 0; i < 4; i++) {
        const s = roundedBox(1.76, 0.05, 0.04, 0.015, m, 0, 0, -0.31);
        s.rotation.z = i * 0.785;
        w.add(s);
      }
      w.position.y = 1;
      const g = group(w);
      for (const x of [-0.55, 0.55]) {
        const l = roundedBox(0.08, 1.1, 0.08, 0.02, wood('#b57743'), x * 0.6, 0.52, -0.39);
        l.rotation.z = x * 0.6;
        g.add(l);
      }
      g.add(roundedBox(1.5, 0.08, 0.8, 0.03, wood('#b57743'), 0, 0.04, -0.02));
      g.userData.wheel = w;
      return g;
    },
  },
  slide: {
    n: 'Little slide',
    p: 65,
    w: 2.3,
    d: 0.85,
    use: 'slide',
    like: [7, 3],
    cols: ['#5fa9d8', '#e98f6a', '#9cc08a'],
    mk(c) {
      const s = matte(c);
      const g = group(roundedBox(0.6, 0.06, 0.66, 0.02, wood('#c98d58'), -0.72, 0.92, 0));
      for (const x of [-0.98, -0.46]) {
        for (const z of [-0.29, 0.29]) {
          g.add(cylinder(0.035, 0.035, 0.92, wood('#c98d58'), x, 0.46, z, 10));
        }
      }
      for (let i = 0; i < 4; i++) {
        g.add(roundedBox(0.05, 0.05, 0.6, 0.015, wood('#c98d58'), -1.05 - 0.0, 0.18 + i * 0.2, 0));
      }
      const L = 1.75;
      const r = roundedBox(L, 0.05, 0.6, 0.02, s, 0.31, 0.5, 0);
      const a = -0.5;
      r.rotation.z = a;
      g.add(r);
      for (const z of [-0.31, 0.31]) {
        const e = roundedBox(L, 0.16, 0.05, 0.02, s, 0.31, 0.55, z);
        e.rotation.z = a;
        g.add(e);
      }
      g.add(roundedBox(0.42, 0.05, 0.6, 0.02, s, 1.17, 0.08, 0));
      return g;
    },
  },
  tunnel2: {
    n: 'Crinkle tunnel',
    p: 35,
    w: 2.2,
    d: 1.2,
    use: 'tube',
    like: [5, 8],
    cols: ['#f3a590', '#8ec9cf', '#a9cf8e'],
    mk(c) {
      const g = new THREE.Group();
      const k = ['#f6c86a', c];
      for (let i = 0; i < 8; i++) {
        const m = new THREE.Mesh(
          new THREE.CylinderGeometry(0.56, 0.56, 0.26, 28, 1, true),
          matte(k[i % 2], {
            side: 2,
          }),
        );
        m.rotation.z = HALF_PI;
        m.position.set(-0.91 + i * 0.26, 0.5, 0);
        g.add(m);
        const r = torus(0.565, 0.02, matte('#fffaf0'), -1.04 + i * 0.26, 0.5, 0);
        r.rotation.y = HALF_PI;
        g.add(r);
      }
      const r = torus(0.565, 0.03, matte('#fffaf0'), 1.04, 0.5, 0);
      r.rotation.y = HALF_PI;
      g.add(r);
      return g;
    },
  },
  clock: {
    n: 'Grandfather clock',
    p: 40,
    w: 0.75,
    d: 0.5,
    cols: ['#8a5530', '#f3e3cc'],
    mk(c) {
      const k = wood(c);
      const g = group(
        roundedBox(0.6, 1.9, 0.36, 0.04, k, 0, 0.97, 0),
        roundedBox(0.72, 0.12, 0.44, 0.04, k, 0, 1.95, 0),
        roundedBox(0.68, 0.16, 0.42, 0.03, k, 0, 0.08, 0),
        cylinder(0.2, 0.2, 0.02, matte('#fffaf0'), 0, 1.62, 0.19, 32),
        roundedBox(0.3, 0.85, 0.02, 0.01, matte('#3a2418'), 0, 0.88, 0.185),
      );
      g.children[3].rotation.x = HALF_PI;
      const p = group(
        cylinder(0.008, 0.008, 0.5, matte('#d9b25a'), 0, -0.25, 0, 6),
        cylinder(0.06, 0.06, 0.015, matte('#e8c25a'), 0, -0.52, 0, 20),
      );
      p.children[1].rotation.x = HALF_PI;
      p.position.set(0, 1.25, 0.2);
      const h = roundedBox(0.018, 0.12, 0.01, 0.004, matte('#3a2418'), 0, 1.66, 0.205);
      const q = roundedBox(0.014, 0.16, 0.01, 0.004, matte('#3a2418'), 0, 1.68, 0.21);
      g.add(p, h, q);
      g.userData.pend = p;
      return g;
    },
  },
};

export function rugTexture(c) {
  return (
    roomTextures['rug' + c] ||
    (roomTextures['rug' + c] = canvasTexture(512, 512, (x) => {
      const r = (q, k) => {
        x.fillStyle = k;
        x.beginPath();
        x.arc(256, 256, q, 0, 7);
        x.fill();
      };
      const w = '#fff3de';
      const a = '#f3a873';
      r(256, w);
      r(238, c);
      r(196, w);
      r(184, a);
      r(120, w);
      r(110, c);
      x.fillStyle = w;
      const paw = (a, b, s) => {
        x.beginPath();
        x.ellipse(a, b + s * 0.3, s * 0.5, s * 0.4, 0, 0, 7);
        x.fill();
        for (const [p, q] of [
          [-0.55, -0.15],
          [-0.2, -0.5],
          [0.2, -0.5],
          [0.55, -0.15],
        ]) {
          x.beginPath();
          x.arc(a + p * s, b + q * s, s * 0.17, 0, 7);
          x.fill();
        }
      };
      paw(256, 250, 84);
      for (let i = 0; i < 12; i++) {
        const t = i * 0.5236;
        paw(256 + Math.cos(t) * 217, 256 + Math.sin(t) * 217, 17);
      }
      for (let i = 0; i < 16000; i++) {
        x.fillStyle = i % 2 ? '#ffffff18' : '#0000000e';
        const t = Math.random() * TAU;
        const q = Math.sqrt(Math.random()) * 256;
        x.fillRect(256 + Math.cos(t) * q, 256 + Math.sin(t) * q, 2, 3);
      }
    }))
  );
}
