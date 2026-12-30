/**
 * Rooms: walls, floors, size
 */
import { extensible } from '../core/extensible.js';
import { color } from '../core/helpers.js';
import { canvasTexture } from '../engine/renderer.js';

export const WALLPAPERS = [
  ['posy', 'Posies'],
  ['stripe', 'Stripes'],
  ['star', 'Stars'],
  ['cloud', 'Clouds'],
  ['check', 'Gingham'],
  ['leaf', 'Leaves'],
  ['dot', 'Dots'],
  ['paw', 'Paw prints'],
  ['brick', 'Brick'],
  ['plain', 'Plain'],
];
export const WALL_COLORS = [
  '#fbe3b9',
  '#cfe3ee',
  '#dcd3ee',
  '#d3e8d2',
  '#f9d5d3',
  '#f3ead9',
  '#f4c98f',
  '#9fc0c4',
  '#5f6f94',
  '#e9b8a4',
];
export const FLOORS = [
  ['oak', 'Oak boards'],
  ['walnut', 'Walnut'],
  ['pale', 'Pale ash'],
  ['tile', 'Tiles'],
  ['checker', 'Checkers'],
  ['carpet', 'Soft carpet'],
  ['foam', 'Play mat'],
  ['stone', 'Stone'],
];

export const ROOMS = {
  living: {
    n: 'Living room',
    p: 0,
    wall: 'posy',
    wc: '#fbe3b9',
    floor: 'oak',
    cu: '#f0915f',
  },
  bedroom: {
    n: 'Bedroom',
    p: 60,
    wall: 'star',
    wc: '#dcd3ee',
    floor: 'carpet',
    cu: '#9b86c9',
  },
  play: {
    n: 'Playroom',
    p: 80,
    wall: 'cloud',
    wc: '#b5dcf4',
    floor: 'foam',
    cu: '#f2b84b',
  },
  kitchen: {
    n: 'Kitchen',
    p: 70,
    wall: 'check',
    wc: '#d3e8d2',
    floor: 'checker',
    cu: '#e0645c',
  },
  sun: {
    n: 'Sunroom',
    p: 110,
    wall: 'leaf',
    wc: '#f3ead9',
    floor: 'stone',
    cu: '#7fae6a',
  },
};

export const ROOM_SIZES = [
  ['Comfy', 6.9, -3.7, 0],
  ['Roomy', 8.6, -4.7, 90],
  ['Grand', 10.4, -5.7, 160],
];
export const PREVIOUS_ROOM_SIZES = [
  [5.2, -2.6],
  [6.7, -3.5],
  [8.2, -4.4],
];

export const STARTING_FURNITURE = {
  living: [
    ['sofa', -4.1, -2.8, 0.22, 0],
    ['wardrobe', 4.3, -3.1, -0.14, 0],
    ['lamp', -2.05, -3.25, 0, 0],
    ['plant', 2.35, -3.2, 0, 0],
    ['perch', -0.25, -3.28, 0, 0],
    ['bed', -4.95, 1.25, 0, 0],
    ['bed', 3.1, -1.15, 0, 1],
    ['chair', -5.75, -0.95, 0.95, 0],
    ['rug', 0, 0.75, 0, 0],
    ['tower', 5.35, -0.85, -0.5, 0],
  ],
  bedroom: [
    ['bigbed', -2.7, -1.25, 0, 0],
    ['rug2', 0.3, 0.85, 0, 2],
    ['lamp', -0.9, -2.2, 0, 1],
    ['shelf', 2.9, -2.25, 0, 0],
  ],
  play: [
    ['pit', -3.3, -1.2, 0, 0],
    ['basket', 3.2, -1.9, 0, 0],
    ['rug', 0, 0.75, 0, 1],
    ['tent', 1.5, -1.7, 0, 0],
  ],
  kitchen: [
    ['fountain', -3.6, -1.7, 0, 0],
    ['table', 2.9, -1.7, 0, 0],
    ['plant', -1.8, -2.15, 0, 1],
  ],
  sun: [
    ['perch', -0.25, -2.15, 0, 0],
    ['plant', -3.6, -1.9, 0, 0],
    ['plant', 3.2, -1.9, 0, 1],
    ['rug2', 0, 0.8, 0, 3],
  ],
};

export const roomTextures = {};

export const wallTexture = extensible(function (id, c) {
  const k = 'w' + id + c;
  return (
    roomTextures[k] ||
    (roomTextures[k] = canvasTexture(
      256,
      256,
      (x) => {
        const b = color(c);
        const l = (m, h) => '#' + b.clone().lerp(color(h), m).getHexString();
        const d1 = l(0.09, '#6b3f1d');
        const d2 = l(0.2, '#a5482a');
        const w = l(0.55, '#ffffff');
        x.fillStyle = c;
        x.fillRect(0, 0, 256, 256);
        const grid = (n, f) => {
          const s = 256 / n;
          for (let i = 0; i < n; i++) {
            for (let j = 0; j < n; j++) {
              f(i * s + s / 2, (j * s + (i % 2 ? s * 0.75 : s * 0.25)) % 256, i, j);
            }
          }
        };
        if (id === 'posy' || id === 'stripe') {
          x.fillStyle = d1;
          for (let i = 0; i < 4; i++) {
            x.fillRect(i * 64, 0, id === 'stripe' ? 22 : 32, 256);
          }
        }
        if (id === 'stripe') {
          x.fillStyle = w;
          for (let i = 0; i < 4; i++) {
            x.fillRect(i * 64 + 40, 0, 5, 256);
          }
        }
        if (id === 'posy') {
          grid(4, (a, b1) => {
            x.fillStyle = d2;
            x.beginPath();
            for (let q = 0; q < 5; q++) {
              x.arc(a + Math.cos(q * 1.257) * 4, b1 + Math.sin(q * 1.257) * 4, 3, 0, 7);
            }
            x.fill();
          });
        }
        if (id === 'star') {
          grid(4, (a, b1, i) => {
            x.fillStyle = i % 2 ? w : l(0.45, '#ffe28a');
            x.beginPath();
            const r = i % 2 ? 6 : 9;
            for (let q = 0; q < 10; q++) {
              const t = q * 0.628;
              const z = q % 2 ? r * 0.45 : r;
              x.lineTo(a + Math.sin(t) * z, b1 - Math.cos(t) * z);
            }
            x.fill();
          });
        }
        if (id === 'cloud') {
          x.fillStyle = w;
          for (const [a, b1, s] of [
            [60, 60, 1],
            [190, 130, 1.2],
            [70, 200, 0.8],
          ]) {
            for (const [q, r, z] of [
              [0, 0, 16],
              [18, -8, 19],
              [38, 0, 15],
              [19, 5, 16],
            ]) {
              x.beginPath();
              x.arc(a + q * s, b1 + r * s, z * s, 0, 7);
              x.fill();
            }
          }
        }
        if (id === 'check') {
          x.fillStyle = l(0.4, '#ffffff');
          for (let i = 0; i < 8; i += 2) {
            x.fillRect(i * 32, 0, 32, 256);
          }
          x.globalAlpha = 0.55;
          for (let i = 0; i < 8; i += 2) {
            x.fillRect(0, i * 32, 256, 32);
          }
          x.globalAlpha = 1;
        }
        if (id === 'leaf') {
          grid(5, (a, b1, i, j) => {
            x.save();
            x.translate(a, b1);
            x.rotate((i * 7 + j * 3) % 6);
            x.fillStyle = (i + j) % 2 ? l(0.45, '#7fae6a') : l(0.3, '#5f8f56');
            x.beginPath();
            x.ellipse(0, 0, 4.5, 14, 0, 0, 7);
            x.fill();
            x.restore();
          });
        }
        if (id === 'dot') {
          grid(6, (a, b1, i) => {
            x.fillStyle = i % 2 ? w : d2;
            x.beginPath();
            x.arc(a, b1, 5, 0, 7);
            x.fill();
          });
        }
        if (id === 'paw') {
          grid(4, (a, b1) => {
            x.fillStyle = l(0.16, '#8a4a20');
            x.beginPath();
            x.ellipse(a, b1 + 4, 7, 5.5, 0, 0, 7);
            x.fill();
            for (const [q, r] of [
              [-8, -3],
              [-3, -8],
              [3, -8],
              [8, -3],
            ]) {
              x.beginPath();
              x.arc(a + q, b1 + r, 2.7, 0, 7);
              x.fill();
            }
          });
        }
        if (id === 'brick') {
          for (let j = 0; j < 12; j++) {
            for (let i = -1; i < 5; i++) {
              x.fillStyle = l(0.04 + ((i * 5 + j * 3) % 5) * 0.035, (i + j) % 2 ? '#8a3f24' : '#ffffff');
              x.fillRect(i * 56 + (j % 2 ? 28 : 0) + 1.5, j * 21.33 + 1.5, 53, 18.3);
            }
          }
        }
        for (let i = 0; i < 1400; i++) {
          x.fillStyle = i % 2 ? '#ffffff0d' : '#0000000a';
          x.fillRect(Math.random() * 256, Math.random() * 256, 2, 2);
        }
      },
      1,
      1,
    ))
  );
});

export const floorTexture = extensible(function (id) {
  const k = 'f' + id;
  return (
    roomTextures[k] ||
    (roomTextures[k] = canvasTexture(
      512,
      512,
      (x, w, h) => {
        const woodValue = (hu, sa, li) => {
          for (let i = 0; i < 8; i++) {
            let a = -((i * 137) % 200);
            while (a < w) {
              const l = 170 + ((i * 53 + a * 7) % 90);
              const L = li + ((i * 31 + a * 3) % 9) - 4;
              x.fillStyle = `hsl(${hu + ((i * 7 + a) % 5)},${sa}%,${L}%)`;
              x.fillRect(a, i * 64, l, 64);
              for (let q = 0; q < 11; q++) {
                x.strokeStyle = `hsla(${hu - 6},${sa}%,${L - (q % 3 ? 12 : 20)}%,.28)`;
                x.lineWidth = q % 4 ? 1 : 1.8;
                x.beginPath();
                const y = i * 64 + 3 + q * 5.7;
                const s = Math.sin(i * 3 + a);
                x.moveTo(a, y);
                x.bezierCurveTo(a + l * 0.3, y + 4 * s, a + l * 0.6, y - 4 * s, a + l, y + 1);
                x.stroke();
              }
              x.fillStyle = `hsla(${hu - 8},60%,22%,.5)`;
              x.fillRect(a, i * 64, 1.6, 64);
              x.fillRect(a, i * 64, l, 1.6);
              a += l;
            }
          }
        };
        if (id === 'oak') {
          woodValue(28, 50, 63);
        }
        if (id === 'walnut') {
          woodValue(22, 42, 40);
        }
        if (id === 'pale') {
          woodValue(36, 38, 78);
        }
        if (id === 'tile' || id === 'checker' || id === 'stone') {
          for (let i = 0; i < 4; i++) {
            for (let j = 0; j < 4; j++) {
              x.fillStyle =
                id === 'checker'
                  ? (i + j) % 2
                    ? '#f7efe0'
                    : '#8fb7b2'
                  : id === 'stone'
                    ? `hsl(${32 + ((i * 3 + j) % 6)},16%,${70 + ((i * 5 + j * 7) % 8)}%)`
                    : '#f3e6d6';
              x.fillRect(i * 128, j * 128, 128, 128);
              x.strokeStyle = id === 'stone' ? '#9c8f80' : '#d9c7b2';
              x.lineWidth = 4;
              x.strokeRect(i * 128, j * 128, 128, 128);
            }
          }
        }
        if (id === 'carpet') {
          x.fillStyle = '#e8dbe0';
          x.fillRect(0, 0, w, h);
        }
        if (id === 'foam') {
          for (let i = 0; i < 4; i++) {
            for (let j = 0; j < 4; j++) {
              x.fillStyle = ['#f6c86a', '#8ec9cf', '#f3a590', '#a9cf8e'][(i + j * 3) % 4];
              x.fillRect(i * 128, j * 128, 128, 128);
              x.strokeStyle = '#ffffff66';
              x.lineWidth = 3;
              x.strokeRect(i * 128, j * 128, 128, 128);
            }
          }
        }
        const n = id === 'carpet' ? 26000 : 5000;
        for (let i = 0; i < n; i++) {
          x.fillStyle = i % 2 ? '#ffffff16' : '#3a1c0812';
          x.fillRect(Math.random() * w, Math.random() * h, 2, id === 'carpet' ? 4 : 2);
        }
      },
      1,
      1,
    ))
  );
});
