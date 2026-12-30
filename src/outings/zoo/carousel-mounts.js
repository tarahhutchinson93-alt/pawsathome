/** What you can ride on the carousel: five galloping painted animals, and a shell for bigger pets. */
import * as THREE from 'three';
import { smoothstep } from '../../core/helpers.js';
import { HALF_PI } from '../../core/units.js';
import { softBody } from '../../creatures/soft-body.js';
import { matte } from '../../engine/materials.js';
import { cylinder, group, roundedBox, sphere, torus } from '../../engine/shapes.js';
import { fabric } from '../../engine/surface-materials.js';
import { coneModel } from '../../wardrobe/hats.js';
import { glossy } from '../../wardrobe/party-items.js';

/** Painted wood: no fuzz at all. */
const SMOOTH = { h: 0.02, k: 0.035, f: 0 };
const PAINT = new THREE.MeshStandardMaterial({
  vertexColors: true,
  roughness: 0.5,
  emissive: '#6b5a50',
  emissiveIntensity: 0.55,
});
const GOLD = '#efc05a';

/** Everything the five share: a leaping body with four tucked legs, a neck and a head, facing +z. */
function leapingBody({ key, coat, belly }) {
  const tint = (point, normal) => [coat, belly, smoothstep(-0.15, -0.85, normal.y)];
  const leg = (x, z, kneeY, kneeZ, footY, footZ) => [
    { c: [[x, 0.36, z], [x, kneeY, kneeZ], 0.062, 0.042] },
    { c: [[x, kneeY, kneeZ], [x, footY, footZ], 0.042, 0.034] },
  ];
  const body = softBody(
    'carousel' + key,
    [
      {
        e: [
          [0, 0.44, 0],
          [0.145, 0.145, 0.26],
        ],
      },
      {
        e: [
          [0, 0.45, -0.17],
          [0.15, 0.15, 0.13],
        ],
      },
      {
        e: [
          [0, 0.47, 0.16],
          [0.13, 0.14, 0.12],
        ],
      },
      { c: [[0, 0.5, 0.2], [0, 0.74, 0.32], 0.1, 0.075] },
      {
        e: [
          [0, 0.8, 0.36],
          [0.098, 0.095, 0.105],
        ],
      },
      { c: [[0, 0.79, 0.4], [0, 0.73, 0.5], 0.07, 0.056] },
      ...leg(0.085, 0.2, 0.27, 0.38, 0.17, 0.27),
      ...leg(-0.085, 0.22, 0.33, 0.42, 0.21, 0.37),
      ...leg(0.09, -0.22, 0.25, -0.34, 0.12, -0.46),
      ...leg(-0.09, -0.2, 0.22, -0.28, 0.08, -0.38),
    ],
    tint,
    SMOOTH,
  );
  // painted wood has no coat, and a little shine
  const [wood, fuzz] = body.children;
  body.remove(fuzz);
  wood.material = PAINT;
  return body;
}

const eyes = () =>
  [-1, 1].flatMap((side) => [
    sphere(0.021, matte('#2f2529'), side * 0.083, 0.825, 0.42, 0.7, 1.25, 1, 12),
    sphere(0.007, new THREE.MeshBasicMaterial({ color: '#fff' }), side * 0.095, 0.834, 0.43, 1, 1, 1, 6),
    sphere(0.026, matte('#f4a9a4'), side * 0.066, 0.765, 0.46, 0.5, 0.7, 1, 10),
  ]);

const curlyMane = (color) =>
  Array.from({ length: 9 }, (_, i) =>
    sphere(
      0.062 - i * 0.002,
      matte(color),
      (i % 2) * 0.03 - 0.015,
      0.9 - i * 0.045,
      0.31 - i * 0.027,
      0.75,
      1,
      1,
      12,
    ),
  );
const curlyTail = (color) =>
  Array.from({ length: 6 }, (_, i) =>
    sphere(
      0.06 - Math.abs(i - 2) * 0.008,
      matte(color),
      0,
      0.5 - i * 0.055 + (i > 3 ? (i - 3) * 0.03 : 0),
      -0.32 - i * 0.035,
      1,
      1,
      1,
      12,
    ),
  );

const pointedEars = (coat, inner, size, spread) =>
  [-1, 1].flatMap((side) => {
    const ear = coneModel(size, size * 2, matte(coat), side * spread, 0.92, 0.33, 14);
    const lining = coneModel(
      size * 0.6,
      size * 1.3,
      matte(inner),
      side * spread,
      0.91,
      0.33 + size * 0.42,
      12,
    );
    ear.rotation.z = lining.rotation.z = side * -0.18;
    return [ear, lining];
  });

const MOUNTS = [
  {
    key: 'Pony',
    coat: '#fff1e6',
    belly: '#ffe0d6',
    accent: '#f08fa5',
    parts: () => [
      ...curlyMane('#f08fa5'),
      ...curlyTail('#f08fa5'),
      ...pointedEars('#fff1e6', '#f7b9c4', 0.036, 0.055),
    ],
  },
  {
    key: 'Unicorn',
    coat: '#ece4fb',
    belly: '#fff6fb',
    accent: '#8f7fd0',
    parts: () => [
      ...curlyMane('#a99be6'),
      ...curlyTail('#8fd0dc'),
      ...pointedEars('#ece4fb', '#f7c9dc', 0.036, 0.058),
      (() => {
        const horn = coneModel(0.032, 0.2, glossy(GOLD, 0.25), 0, 0.98, 0.42, 14);
        horn.rotation.x = 0.35;
        return horn;
      })(),
    ],
  },
  {
    key: 'Bunny',
    coat: '#f7dcc0',
    belly: '#fff8ee',
    accent: '#7fb59a',
    parts: () => [
      ...[-1, 1].flatMap((side) => {
        const ear = sphere(0.05, matte('#f7dcc0'), side * 0.052, 1.02, 0.28, 0.75, 2.7, 0.5, 16);
        const lining = sphere(0.032, matte('#f7b5ad'), side * 0.052, 1.02, 0.303, 0.7, 2.7, 0.4, 14);
        ear.rotation.z = lining.rotation.z = side * -0.16;
        return [ear, lining];
      }),
      sphere(0.095, fabric('#fffaf2'), 0, 0.53, -0.35, 1, 1, 1, 16),
    ],
  },
  {
    key: 'Kitten',
    coat: '#f6b878',
    belly: '#fff3e0',
    accent: '#5fa9c8',
    parts: () => [
      ...pointedEars('#f6b878', '#f7c4b4', 0.056, 0.068),
      ...[0, 1, 2].map((i) => sphere(0.05, matte('#d98a4a'), 0, 0.585, -0.06 - i * 0.09, 1.9, 0.2, 0.4, 12)),
      ...Array.from({ length: 9 }, (_, i) =>
        sphere(
          0.036,
          matte(i % 3 === 2 ? '#d98a4a' : '#f6b878'),
          0,
          0.52 + i * 0.042,
          -0.32 - Math.sin(i * 0.42) * 0.12,
          1,
          1.2,
          1,
          10,
        ),
      ),
    ],
  },
  {
    key: 'Puppy',
    coat: '#fff6ea',
    belly: '#fffdf8',
    accent: '#e8735f',
    parts: () => [
      ...[-1, 1].map((side) => {
        const ear = sphere(0.058, matte('#a9704a'), side * 0.105, 0.8, 0.33, 0.5, 1.55, 0.95, 16);
        ear.rotation.z = side * 0.25;
        return ear;
      }),
      sphere(0.08, matte('#a9704a'), 0.07, 0.56, -0.1, 0.9, 0.35, 1.2, 14),
      sphere(0.07, matte('#a9704a'), -0.08, 0.54, 0.09, 0.8, 0.35, 1.1, 14),
      ...Array.from({ length: 5 }, (_, i) =>
        sphere(
          0.042 - i * 0.003,
          matte(i > 2 ? '#a9704a' : '#fff6ea'),
          0,
          0.53 + i * 0.05,
          -0.31 - i * 0.035,
          1,
          1.2,
          1,
          10,
        ),
      ),
    ],
  },
];

/** Where the rider sits, above the bottom of the mount. */
export const SADDLE_HEIGHT = 0.625;

/** A wide padded saddle, a tasselled blanket and reins. */
function tack(accent) {
  const cloth = fabric(accent);
  const gold = glossy(GOLD, 0.3);
  const collar = torus(0.108, 0.014, gold, 0, 0.62, 0.26);
  collar.rotation.x = 0.45;
  const tackParts = [
    roundedBox(0.36, 0.05, 0.34, 0.024, cloth, 0, 0.575, -0.03),
    sphere(0.16, cloth, 0, 0.59, -0.03, 1.15, 0.24, 1.15, 18),
    collar,
    sphere(0.02, gold, 0, 0.73, 0.55, 1.4, 0.8, 0.7, 10),
  ];
  for (const side of [-1, 1]) {
    tackParts.push(roundedBox(0.03, 0.2, 0.3, 0.014, cloth, side * 0.165, 0.48, -0.03));
    for (let i = 0; i < 4; i++)
      tackParts.push(sphere(0.018, gold, side * 0.175, 0.37, -0.14 + i * 0.074, 1, 1.3, 1, 8));
  }
  return tackParts;
}

export const paintedMounts = () =>
  MOUNTS.map((look) => {
    const nose = sphere(0.022, matte('#d98f86'), 0, 0.745, 0.552, 1.2, 0.8, 0.6, 10);
    return group(leapingBody(look), ...eyes(), nose, ...tack(look.accent), ...look.parts());
  });

/** A scallop shell on a cushion, wide enough for a Great Dane. It faces the same way as the others. */
export function shellSeat() {
  const shell = group(
    roundedBox(0.92, 0.12, 1, 0.055, glossy('#fff1e6', 0.4), 0, 0.12, 0),
    roundedBox(0.8, 0.12, 0.86, 0.055, fabric('#f7c3cf'), 0, 0.22, 0),
  );
  for (let i = 0; i < 9; i++) {
    const turn = -1.15 + (i / 8) * 2.3;
    const rib = sphere(0.13, glossy(i % 2 ? '#fff1e6' : '#f7b9c8', 0.35), 0, 0.3, 0, 0.72, 2.7, 0.42, 16);
    const fan = group(rib);
    fan.position.set(0, 0.2, -0.45);
    fan.rotation.z = turn;
    fan.rotation.x = -0.22;
    shell.add(fan);
  }
  for (const side of [-1, 1]) {
    const rail = torus(0.2, 0.04, glossy(GOLD, 0.3), side * 0.44, 0.24, 0.12, Math.PI);
    rail.rotation.y = HALF_PI;
    shell.add(rail, sphere(0.05, glossy('#fffaf2', 0.15), side * 0.44, 0.27, 0.36));
  }
  shell.add(cylinder(0.3, 0.36, 0.08, glossy(GOLD, 0.35), 0, 0.04, 0, 26));
  return shell;
}
