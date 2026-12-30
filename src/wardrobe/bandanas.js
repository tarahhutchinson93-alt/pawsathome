/**
 * Print bandanas
 */
import * as THREE from 'three';
import { matte } from '../engine/materials.js';
import { canvasTexture } from '../engine/renderer.js';
import { torus } from '../engine/shapes.js';
import { ITEMS_BY_ID, neckwear } from './base-items.js';
import { addItem } from './party-items.js';

export const printTextures = (bg, bg2, draw, bars) =>
  canvasTexture(
    256,
    256,
    (x) => {
      x.fillStyle = bg;
      x.fillRect(0, 0, 256, 256);
      if (bars) {
        x.fillStyle = bg2;
        for (let i = 0; i < 8; i++) {
          x.fillRect(i * 32, 0, 14, 256);
        }
      }
      for (let i = 0; i < 4; i++) {
        for (let j = 0; j < 4; j++) {
          x.save();
          x.translate(32 + i * 64, 32 + j * 64 + (i % 2 ? 22 : -6));
          x.rotate(((i * 3 + j * 5) % 4) * 0.12 - 0.2);
          x.scale(1.05, 1.05);
          draw(x, (i + j * 2) % 3, bg2);
          x.restore();
        }
      }
    },
    1,
    1,
  );

export const paintDots = (x, c, a, b, r, s = 1) => {
  x.fillStyle = c;
  x.beginPath();
  x.ellipse(a, b, r, r * s, 0, 0, 7);
  x.fill();
};

export const BANDANA_PRINTS = {
  spots(x, k, q) {
    paintDots(x, q, 0, 0, 10);
  },
  deer(x, k) {
    if (k === 2) {
      paintDots(x, '#2f6b43', 0, 0, 15);
      paintDots(x, '#3f8f5a', 0, 0, 10);
      x.fillStyle = '#d42f3a';
      x.fillRect(-3, 10, 6, 9);
      return;
    }
    x.strokeStyle = '#6b4327';
    x.lineWidth = 3;
    for (const s of [-1, 1]) {
      x.beginPath();
      x.moveTo(s * 5, -10);
      x.lineTo(s * 12, -24);
      x.moveTo(s * 9, -17);
      x.lineTo(s * 17, -18);
      x.stroke();
    }
    paintDots(x, '#a5673c', 0, 0, 14, 1.08);
    paintDots(x, '#c98d58', 0, 8, 9, 0.75);
    paintDots(x, '#2b2320', -5, -3, 2.2);
    paintDots(x, '#2b2320', 5, -3, 2.2);
    paintDots(x, k ? '#2b2320' : '#d42f3a', 0, 5, 4);
  },
  snowy(x, k) {
    if (k === 1) {
      x.strokeStyle = '#fff';
      x.lineWidth = 3;
      for (let i = 0; i < 3; i++) {
        x.save();
        x.rotate(i * 1.047);
        x.beginPath();
        x.moveTo(0, -14);
        x.lineTo(0, 14);
        x.stroke();
        x.restore();
      }
      return;
    }
    paintDots(x, '#fff', 0, 10, 14);
    paintDots(x, '#fff', 0, -8, 10);
    paintDots(x, '#2b2320', -3, -10, 1.6);
    paintDots(x, '#2b2320', 4, -10, 1.6);
    x.fillStyle = '#f0803c';
    x.fillRect(0, -7, 8, 3);
    x.fillStyle = '#d42f3a';
    x.fillRect(-10, -1, 20, 4);
  },
  candy(x, k) {
    if (k === 0) {
      x.strokeStyle = '#fff';
      x.lineWidth = 7;
      x.beginPath();
      x.moveTo(0, 18);
      x.lineTo(0, -6);
      x.arc(7, -6, 7, Math.PI, 0);
      x.stroke();
      return;
    }
    paintDots(x, k === 1 ? '#f6c544' : '#3f8f5a', 0, 0, 9);
    x.fillStyle = '#fff';
    x.fillRect(-3, -13, 6, 5);
  },
  paws(x) {
    paintDots(x, '#fff', 0, 6, 9, 0.85);
    for (const [a, b] of [
      [-10, -3],
      [-4, -10],
      [4, -10],
      [10, -3],
    ]) {
      paintDots(x, '#fff', a, b, 3.7);
    }
  },
  sun(x, k) {
    for (let i = 0; i < 10; i++) {
      x.save();
      x.rotate(i * 0.628);
      paintDots(x, '#f6c544', 0, -12, 4, 1.7);
      x.restore();
    }
    paintDots(x, '#6b4327', 0, 0, 7);
  },
  bones(x) {
    x.fillStyle = '#fffaf0';
    x.fillRect(-11, -3, 22, 6);
    for (const [a, b] of [
      [-11, -4],
      [-11, 4],
      [11, -4],
      [11, 4],
    ]) {
      paintDots(x, '#fffaf0', a, b, 5);
    }
  },
};

export const printTexture = {};

export const bandana = (M, c) =>
  neckwear(M, (g, r0) => {
    const ft = M.b.ft || {};
    const e = Math.min(0.1, M.fl * (ft.chest || 1));
    const r = r0 + e * 0.55;
    const out = e * 0.75;
    const t =
      printTexture[c[2] + c[0]] ||
      (printTexture[c[2] + c[0]] = printTextures(
        c[0],
        c[1],
        BANDANA_PRINTS[c[2]] || BANDANA_PRINTS.paws,
        c[2] !== 'spots',
      ));
    const m = matte('#ffffff', {
      map: t,
      side: 2,
    });
    g.add(torus(r + 0.012, 0.022, matte(c[0])));
    const pg = new THREE.BufferGeometry();
    const v = [];
    const u = [];
    const ix = [];
    const N = 18;
    for (let i = 0; i <= N; i++) {
      const a = (i / N - 0.5) * 2.7;
      for (let j = 0; j <= 7; j++) {
        const k = j / 7;
        const tip = (1 - Math.abs(i / N - 0.5) * 2) ** 0.9 * 0.26 * k;
        v.push(
          Math.sin(a) * (r + 0.026 + k * 0.014),
          -Math.cos(a) * (r + 0.022 + k * 0.014) -
            tip * 0.46 -
            (out + 0.02) * Math.min(1, k * 2.2) * (1 - Math.abs(i / N - 0.5) * 2) ** 0.6 * 1.05,
          0.006 - tip * 0.9,
        );
        u.push((i / N) * 1.15, k * 0.62);
      }
    }
    for (let i = 0; i < N; i++) {
      for (let j = 0; j < 7; j++) {
        const a = i * 8 + j;
        ix.push(a, a + 8, a + 1, a + 1, a + 8, a + 9);
      }
    }
    pg.setAttribute('position', new THREE.Float32BufferAttribute(v, 3));
    pg.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2));
    pg.setIndex(ix);
    pg.computeVertexNormals();
    g.add(new THREE.Mesh(pg, m));
  });

/** Runs once at start-up, in the order listed in app/features.js. */
export function setup() {
  ITEMS_BY_ID.bandana.make = (M, c) => bandana(M, [c[0], c[1], 'spots']);
  addItem(
    'holband',
    'neck',
    'Holiday bandana',
    20,
    [
      ['#3f8f5a', '#57ab70', 'deer'],
      ['#5f9fd0', '#74b0dc', 'snowy'],
      ['#c9343f', '#d84a54', 'candy'],
    ],
    bandana,
  );
  addItem(
    'funband',
    'neck',
    'Print bandana',
    20,
    [
      ['#e9785a', '#ee8a6e', 'paws'],
      ['#5fa9c0', '#72b6cb', 'sun'],
      ['#8e6fc9', '#9c80d2', 'bones'],
    ],
    bandana,
  );
  /* the mirror really reflects, but only while someone is looking into it */
}
