/**
 * Bows, roses, pearls and sparkles: dresses, tops, hats and shoes
 */
import * as THREE from 'three';
import { HALF_PI, TAU } from '../core/units.js';
import { matte } from '../engine/materials.js';
import { cylinder, extrude, group, heartShape, sphere, starShape, torus } from '../engine/shapes.js';
import { fabric } from '../engine/surface-materials.js';
import { backSeat, bowModel, flowerModel, neckwear } from './base-items.js';
import { addGown, backBow, collarR, gownBodice, skirtModel, waistband } from './dresses.js';
import { hatDome, onSides } from './everyday-items.js';
import { addHat, coneModel, flatRing } from './hats.js';
import { cloth, onChest } from './jackets.js';
import { bootShaft, smile } from './more-shoes.js';
import { addItem, glossy } from './party-items.js';
import { addShoes, shoeLaces, shoeSole, shoeUpper } from './shoes.js';

const PEARL = '#fff7f0';
const GOLD = '#f3c65a';

const pearl = (radius, x, y, z) => sphere(radius, glossy(PEARL, 0.18), x, y, z, 1, 1, 1, 12);
const gem = (color, radius, x, y, z) => {
  const stone = new THREE.Mesh(new THREE.OctahedronGeometry(radius), glossy(color, 0.08));
  stone.position.set(x, y, z);
  return stone;
};

/** A rose seen from the front: petals wound around a tight middle. */
function rose(color, size, leaf = '#5f9a45') {
  const model = group(sphere(size * 0.34, matte(color), 0, 0, size * 0.3, 1, 1, 0.9, 12));
  const shade = '#' + new THREE.Color(color).lerp(new THREE.Color('#ffffff'), 0.22).getHexString();
  for (let ring = 0; ring < 2; ring++)
    for (let i = 0; i < 5; i++) {
      const turn = (i / 5) * TAU + ring * 0.6;
      const reach = size * (0.36 + ring * 0.24);
      const petal = sphere(
        size * 0.4,
        matte(ring ? color : shade),
        Math.cos(turn) * reach,
        Math.sin(turn) * reach,
        size * (0.16 - ring * 0.12),
        1,
        0.8,
        0.42,
        12,
      );
      petal.rotation.z = turn + HALF_PI;
      model.add(petal);
    }
  for (const side of [-1, 1]) {
    const green = sphere(
      size * 0.34,
      matte(leaf),
      side * size * 0.85,
      -size * 0.35,
      -size * 0.12,
      1.3,
      0.55,
      0.3,
      10,
    );
    green.rotation.z = -side * 0.6;
    model.add(green);
  }
  return model;
}

function butterfly(color, trim, size) {
  const model = group(
    cylinder(size * 0.06, size * 0.05, size * 0.75, matte('#4a3a4f'), 0, 0, size * 0.05, 8),
  );
  for (const side of [-1, 1]) {
    const top = sphere(size * 0.4, matte(color), side * size * 0.38, size * 0.2, 0, 1, 0.85, 0.16, 14);
    const low = sphere(size * 0.3, matte(trim), side * size * 0.3, -size * 0.22, 0, 1, 0.85, 0.16, 14);
    top.rotation.set(0, side * -0.4, side * 0.5);
    low.rotation.set(0, side * -0.4, -side * 0.5);
    model.add(
      top,
      low,
      sphere(size * 0.11, matte('#ffffff'), side * size * 0.45, size * 0.26, size * 0.07, 1, 1, 0.4, 8),
    );
  }
  return model;
}

/** Puts little models in a row around the waist, where the skirt begins. */
const aroundWaist = (M, count, make, lift = 0) =>
  Array.from({ length: count }, (_, i) => {
    const angle = (i / (count - 1) - 0.5) * 3.1;
    const radius = M.Rb * 1.14 + M.fl * 0.7 + 0.02 + lift;
    const model = make(i);
    const holder = group(model);
    model.rotation.x = -HALF_PI;
    holder.rotation.z = -angle;
    holder.position.set(Math.sin(angle) * radius, M.H + 0.01 + Math.cos(angle) * radius, M.rz + 0.205);
    return ['body', holder];
  });

/** Little models one below the other down the chest. */
const downChest = (M, count, make, from = 0.05, gap = 0.062) =>
  Array.from({ length: count }, (_, i) => {
    const y = M.H + from - i * gap;
    const model = make(i);
    model.position.set(0, y, onChest(M, 0, y, 0.012));
    return ['chest', model];
  });

const pearlNecklace = (M) =>
  neckwear(M, (g, r) => {
    for (let i = 0; i < 22; i++) {
      const turn = (i / 22) * TAU;
      g.add(pearl(0.019, Math.cos(turn) * (r + 0.022), Math.sin(turn) * (r + 0.022), 0.012));
    }
  });

/** How far around the head a band reaches, in radians from the top, and how deep it sits in the fur. */
const BAND = { reach: 1.05, inFur: 0.8, widest: 1.2 };

/** Follows the real shape of this pet's head, so that a band fits a flat head and a fluffy one alike. */
function measureHead(M) {
  const seat = backSeat(M);
  const [, centerY] = M.hc;
  const lying = M.fl * BAND.inFur;
  /** How far something at that place leans over. */
  const leanAt = (along) => -along * BAND.reach;
  /** 0 is the top of the head, 1 beside the right ear. */
  const onBand = (along, lift = 0) => {
    const angle = HALF_PI + leanAt(along);
    const out = new THREE.Vector3(Math.cos(angle), Math.sin(angle), 0);
    const middle = new THREE.Vector3(0, centerY, seat.z);
    const skin = M.surf(
      middle
        .clone()
        .addScaledVector(out, M.hs * 4)
        .toArray(),
      out.clone().negate().toArray(),
    );
    // an ear in the way does not count as head
    const reach = Math.min(skin.distanceTo(middle), M.hs * BAND.widest) + lying + lift * M.hs;
    return middle.addScaledVector(out, reach).sub(seat).toArray();
  };
  const headband = (material, thick = 0.05) => {
    const points = Array.from({ length: 13 }, (_, i) => new THREE.Vector3(...onBand((i - 6) / 5.4)));
    const curve = new THREE.CatmullRomCurve3(points);
    const band = new THREE.Mesh(new THREE.TubeGeometry(curve, 40, M.hs * thick, 10), material);
    band.scale.z = 1.5;
    return band;
  };
  return { leanAt, onBand, headband };
}

/** A hat that is a headband, or sits where one would. */
const addBandHat = (id, name, price, colors, draw) =>
  addHat(id, name, price, colors, (g, s, c, M) => draw(g, s, c, measureHead(M)), 0, 0);

const put = (g, model, [x, y, z], turn = 0) => {
  model.position.set(x, y, z);
  model.rotation.z = turn;
  g.add(model);
  return model;
};

function addDresses() {
  addGown(
    'rosedress',
    'Rose garden dress',
    45,
    [
      ['#fbd3df', '#e0587f', '#ffffff'],
      ['#fff4ee', '#f08aa8', '#f6c1d0'],
      ['#e4d3f7', '#a565c8', '#ffffff'],
      ['#cfeee2', '#ef7f9f', '#ffffff'],
    ],
    (M, c) => [
      gownBodice('flowers', [c[0], c[1], '#fff3c4']),
      ...skirtModel(M, {
        c: [c[0], c[1], '#fff3c4'],
        pat: 'flowers',
        fl: 0.2,
        ln: 0.23,
        dr: 0.07,
        am: 0.03,
        fr: 0.6,
      }),
      ...skirtModel(M, {
        c: [c[2], c[2], c[2]],
        fl: 0.13,
        ln: 0.12,
        dr: 0.03,
        am: 0.03,
        fr: 0.95,
        in: 0.006,
      }),
      ...aroundWaist(M, 7, (i) => rose(i % 2 ? c[1] : c[0], 0.04), 0.012),
      ...collarR(M, c[2], c[1]),
    ],
  );
  addGown(
    'sweetheart',
    'Sweetheart dress',
    35,
    [
      ['#ff9fc0', '#ffffff', '#e0486a'],
      ['#ffffff', '#f0608a', '#f0608a'],
      ['#d9c0f5', '#ffffff', '#8e5fc9'],
    ],
    (M, c) => [
      gownBodice('hearts', c),
      ...skirtModel(M, { c, pat: 'hearts', fl: 0.19, ln: 0.21, dr: 0.05, am: 0.03, fr: 0.6 }),
      ...skirtModel(M, {
        c: ['#ffffff', '#ffffff', c[2]],
        fl: 0.14,
        ln: 0.225,
        dr: 0.06,
        am: 0.034,
        fr: 0.95,
        in: -0.012,
      }),
      waistband(M, c[2], 1.2),
      backBow(M, c[2], 0.13),
      ...downChest(M, 1, () => extrude(heartShape(0.045), 0.014, glossy(c[2], 0.25)), 0.02),
    ],
  );
  addGown(
    'mermaid',
    'Mermaid sparkle dress',
    65,
    [
      ['#5fd6cc', '#c8f7ef', '#b48cf0'],
      ['#f58fc0', '#ffe0ef', '#8fdcff'],
      ['#9a8cf5', '#e6deff', '#ffb3d9'],
    ],
    (M, c) => [
      cloth('glitter', [c[0], c[1], c[2]]),
      ...[0, 1, 2].flatMap((row) =>
        skirtModel(M, {
          c: [row % 2 ? c[2] : c[0], c[1], c[1]],
          fl: 0.03 + row * 0.03,
          ln: 0.09 + row * 0.07,
          dr: 0.02 + row * 0.02,
          am: 0.02,
          fr: 1.4,
          ph: row * 2.2,
          in: 0.012 - row * 0.006,
        }),
      ),
      ...aroundWaist(M, 9, (i) =>
        i % 2 ? pearl(0.022, 0, 0, 0) : extrude(starShape(0.032), 0.012, glossy(GOLD, 0.25)),
      ),
      ...pearlNecklace(M),
    ],
  );
  addGown(
    'butterflyd',
    'Butterfly dress',
    50,
    [
      ['#fce0ee', '#d9b8f5', '#f27fb0'],
      ['#dff3ff', '#a9c8fa', '#f6b0d0'],
      ['#fff3cf', '#ffc3d6', '#a98cf0'],
    ],
    (M, c) => [
      gownBodice('ombre', [c[0], c[1], c[2]]),
      ...skirtModel(M, { c: [c[1], c[1], c[0]], fl: 0.21, ln: 0.22, dr: 0.06, am: 0.032, fr: 0.55 }),
      ...skirtModel(M, { c: [c[0], c[0], c[2]], fl: 0.15, ln: 0.14, dr: 0.04, am: 0.03, fr: 0.8, in: 0.006 }),
      waistband(M, c[2]),
      ...onSides(M, () => butterfly(c[2], c[1], 0.085), -0.03, 0.06),
      ...onSides(M, () => butterfly(c[1], c[2], 0.055), 0.12, -0.02),
      ...aroundWaist(M, 3, () => butterfly(c[2], c[0], 0.075), 0.02),
    ],
  );
  addGown(
    'cupcake',
    'Cupcake dress',
    45,
    [
      ['#ffb8d2', '#fff6ee', '#e0486a'],
      ['#bfeee0', '#fff6ee', '#f27fa5'],
      ['#d8c4f8', '#fff3cf', '#f27fa5'],
    ],
    (M, c) => [
      gownBodice('dots', [c[1], c[0], c[0]]),
      ...skirtModel(M, {
        c: [c[0], '#ffffff', c[2]],
        pat: 'stripe',
        fl: 0.15,
        ln: 0.24,
        dr: 0.06,
        am: 0.018,
        fr: 1.2,
      }),
      ...skirtModel(M, { c: [c[1], c[1], c[1]], fl: 0.2, ln: 0.12, dr: 0.02, am: 0.045, fr: 0.5, in: 0.008 }),
      ...aroundWaist(
        M,
        5,
        () =>
          group(
            sphere(0.034, glossy(c[2], 0.2), 0, 0, 0.01),
            cylinder(0.004, 0.004, 0.05, matte('#5f9a45'), 0.01, 0.03, 0.02, 6),
          ),
        0.018,
      ),
    ],
  );
  addItem(
    'bowcardi',
    'body',
    'Bow cardigan',
    30,
    [
      ['#ffc9da', '#e0587f', '#fff6f0'],
      ['#fff4ea', '#f29ab0', '#f29ab0'],
      ['#dccbf7', '#8e5fc9', '#ffffff'],
      ['#c9ecdf', '#f27fa5', '#ffffff'],
    ],
    (M, c) => [
      cloth('fleece', [c[0], c[2], c[2]]),
      ...downChest(M, 3, () => bowModel(matte(c[1]), 0.036)),
      ...neckwear(M, (g, r) => g.add(torus(r + 0.016, 0.024, matte(c[2])))),
      ...onSides(M, () => extrude(heartShape(0.038), 0.01, matte(c[1])), -0.03, 0.02),
    ],
  );
  addItem(
    'pompomcoat',
    'body',
    'Fluffy pom-pom coat',
    50,
    [
      ['#ff9fc4', '#fff6f2', '#fff6f2'],
      ['#fff1f4', '#f7a8c0', '#f7a8c0'],
      ['#c7a9f0', '#fff3fb', '#fff3fb'],
    ],
    (M, c) => [
      cloth('fleece', [c[0], c[1], c[1]]),
      ...neckwear(M, (g, r) => {
        for (let i = 0; i < 24; i++) {
          const turn = (i / 24) * TAU;
          g.add(
            sphere(
              0.043 + (i % 3) * 0.004,
              fabric(c[1]),
              Math.cos(turn) * (r + 0.024),
              Math.sin(turn) * (r + 0.024),
              (i % 2) * 0.012,
              1,
              1,
              1,
              10,
            ),
          );
        }
        for (const side of [-1, 1]) {
          const cord = cylinder(0.006, 0.006, 0.09, matte(c[1]), side * 0.03, -r - 0.075, 0.06, 6);
          cord.rotation.z = side * 0.2;
          g.add(cord, sphere(0.03, fabric(c[2]), side * 0.042, -r - 0.13, 0.066, 1, 1, 1, 12));
        }
      }),
      ...downChest(M, 2, () => extrude(heartShape(0.024), 0.012, glossy(c[2], 0.3)), -0.03, 0.06),
    ],
  );
}

function addHats() {
  addBandHat(
    'tiara',
    'Sparkle tiara',
    45,
    [
      [GOLD, '#ff7fb8'],
      ['#e3e8f0', '#8fdcff'],
      ['#f3c0d3', '#b48cf0'],
    ],
    (g, s, c, { leanAt, onBand, headband }) => {
      const metal = glossy(c[0], 0.2);
      g.add(headband(metal, 0.035));
      [-0.56, -0.29, 0, 0.29, 0.56].forEach((along, i) => {
        const tall = [0.2, 0.3, 0.46, 0.3, 0.2][i];
        const turn = leanAt(along);
        const spike = put(g, group(), onBand(along), turn);
        spike.add(
          coneModel(s * 0.085, s * tall, metal, 0, s * tall * 0.5, 0, 10),
          pearl(s * 0.045, 0, s * tall + s * 0.03, 0),
          gem(c[1], s * (i === 2 ? 0.09 : 0.055), 0, s * tall * 0.36, s * 0.07),
        );
      });
    },
  );
  addBandHat(
    'heartboppers',
    'Heart boppers',
    20,
    [
      ['#f0608a', '#ffc9da'],
      ['#8e5fc9', '#ff9fd0'],
      ['#ffffff', '#f0608a'],
    ],
    (g, s, c, { leanAt, onBand, headband }) => {
      g.add(headband(matte(c[1])));
      for (const side of [-1, 1]) {
        const [x, y, z] = onBand(side * 0.42);
        const spring = cylinder(
          s * 0.018,
          s * 0.018,
          s * 0.42,
          matte(c[1]),
          x + side * s * 0.07,
          y + s * 0.19,
          z,
          8,
        );
        spring.rotation.z = -side * 0.35;
        const heart = extrude(heartShape(s * 0.2), s * 0.09, glossy(c[0], 0.25));
        g.add(spring);
        put(g, heart, [x + side * s * 0.15, y + s * 0.5, z - s * 0.04], -side * 0.25);
      }
    },
  );
  addBandHat(
    'pearlband',
    'Pearl headband',
    25,
    [
      ['#fbd3df', '#e0587f'],
      ['#2f2b3a', '#ffffff'],
      ['#d9c8f5', '#8e5fc9'],
    ],
    (g, s, c, { leanAt, onBand, headband }) => {
      g.add(headband(fabric(c[0]), 0.075));
      for (let i = 0; i < 11; i++) {
        const [x, y, z] = onBand((i - 5) / 6, 0.09);
        g.add(pearl(s * (i % 2 ? 0.05 : 0.07), x, y, z + s * 0.03));
      }
      put(g, bowModel(matte(c[1]), s * 0.2), onBand(0.62, 0.12), -0.7);
    },
  );
  addBandHat(
    'rosecrown',
    'Rose crown',
    35,
    [
      ['#f0608a', '#ffd0dd'],
      ['#ffffff', '#f7b3c6'],
      ['#a565c8', '#e4d3f7'],
      ['#ff8f6f', '#ffe0c0'],
    ],
    (g, s, c, { leanAt, onBand, headband }) => {
      g.add(headband(matte('#6fa552'), 0.045));
      for (let i = 0; i < 7; i++) {
        const along = (i - 3) / 4;
        const model = rose(i % 2 ? c[1] : c[0], s * (i === 3 ? 0.21 : 0.17));
        const holder = put(g, group(model), onBand(along, 0.06), leanAt(along));
        model.rotation.x = -0.45;
        holder.position.z += s * 0.04;
      }
    },
  );
  addHat(
    'teahat',
    'Tea party hat',
    40,
    [
      ['#ffc3d6', '#ffffff', '#e0587f'],
      ['#fff6ee', '#f7b3c6', '#f0608a'],
      ['#cdb6f2', '#ffffff', '#7f4fb8'],
    ],
    (g, s, c) => {
      const tilted = group(
        cylinder(s * 0.66, s * 0.68, s * 0.05, fabric(c[0]), 0, 0, 0, 34),
        cylinder(s * 0.34, s * 0.38, s * 0.24, fabric(c[0]), 0, s * 0.13, 0, 28),
        cylinder(s * 0.385, s * 0.39, s * 0.08, matte(c[2]), 0, s * 0.07, 0, 28),
        flatRing(s * 0.67, s * 0.035, matte(c[1])),
      );
      const flower = rose(c[2], s * 0.17);
      flower.position.set(s * 0.26, s * 0.12, s * 0.27);
      flower.rotation.set(-0.3, 0.6, 0);
      tilted.add(flower);
      for (let i = 0; i < 3; i++) {
        const feather = sphere(
          s * 0.3,
          matte(i % 2 ? c[1] : c[2]),
          s * (0.4 + i * 0.05),
          s * (0.38 + i * 0.05),
          s * (0.12 - i * 0.12),
          0.2,
          1.15,
          0.08,
          12,
        );
        feather.rotation.z = -0.35 - i * 0.22;
        tilted.add(feather);
      }
      tilted.position.set(s * 0.12, s * 0.2, 0);
      tilted.rotation.z = -0.2;
      g.add(tilted);
    },
  );
  addBandHat(
    'kittyband',
    'Sparkly ears with a bow',
    30,
    [
      ['#ff7fb8', '#ffe0ef', '#ffffff'],
      ['#2f2b3a', '#ff9fd0', '#ff5fa8'],
      ['#b48cf0', '#efe3ff', '#ffd23f'],
    ],
    (g, s, c, { leanAt, onBand, headband }) => {
      const shine = glossy(c[0], 0.25);
      g.add(headband(shine));
      for (const side of [-1, 1]) {
        const ear = group(
          coneModel(s * 0.23, s * 0.42, shine, 0, s * 0.16, 0, 4),
          coneModel(s * 0.14, s * 0.27, matte(c[1]), 0, s * 0.13, s * 0.085, 4),
        );
        ear.scale.z = 0.5;
        ear.children.forEach((part) => (part.rotation.y = Math.PI / 4));
        put(g, ear, onBand(side * 0.48), leanAt(side * 0.48));
      }
      put(g, bowModel(matte(c[2]), s * 0.21), onBand(0, 0.12));
    },
  );
  addBandHat(
    'butterflyclips',
    'Butterfly clips',
    20,
    [
      ['#f27fb0', '#ffd0e4', '#8fdcff'],
      ['#a98cf0', '#e4d8ff', '#ffb3d9'],
      ['#5fc8c0', '#d3f5ef', '#ff9fc0'],
    ],
    (g, s, c, { leanAt, onBand, headband }) => {
      [-0.62, -0.22, 0.2, 0.62].forEach((along, i) => {
        const model = butterfly(i % 2 ? c[2] : c[0], c[1], s * (i % 2 ? 0.3 : 0.38));
        model.rotation.x = -0.5;
        put(g, group(model), onBand(along, 0.02), leanAt(along) + (i % 2 ? 0.3 : -0.2));
      });
    },
  );
  addHat(
    'ribbonhat',
    'Ribbon sun hat',
    30,
    [
      ['#fff1dc', '#f27fa5'],
      ['#ffd6e2', '#ffffff'],
      ['#e9dcfa', '#8e5fc9'],
    ],
    (g, s, c) => {
      const brim = cylinder(s * 1.02, s * 1.08, s * 0.05, fabric(c[0]), 0, 0, 0, 40);
      g.add(
        brim,
        flatRing(s * 1.05, s * 0.035, matte(c[1])),
        hatDome({ hs: s }, c[0], 0.56),
        cylinder(s * 0.575, s * 0.585, s * 0.14, matte(c[1]), 0, s * 0.1, 0, 34),
      );
      const bow = put(g, bowModel(matte(c[1]), s * 0.32), [s * 0.36, s * 0.16, s * 0.48]);
      bow.rotation.y = 0.6;
      const flower = flowerModel('#ffffff', s * 0.11);
      flower.position.set(-s * 0.32, s * 0.12, s * 0.5);
      flower.rotation.y = -0.6;
      g.add(flower);
    },
    0.06,
  );
}

function addPrettyShoes() {
  addShoes(
    'glass',
    'Glass slippers',
    50,
    [
      ['#c9ecff', '#ffffff', '#8fc8f5'],
      ['#ffd3ea', '#ffffff', '#f58fc0'],
      ['#e2d6ff', '#ffffff', '#a98cf0'],
    ],
    (g, c) => {
      const glass = glossy(c[0], 0.06);
      g.add(
        shoeSole(c[2], 0.022, 0.146, 0.212, glossy(c[2], 0.15)),
        shoeUpper(c[0], 0.055, 0.079, 0.106, glass),
      );
      const heart = extrude(heartShape(0.026), 0.012, glossy(c[1], 0.1));
      heart.position.set(0, 0.086, 0.05);
      heart.rotation.x = -0.85;
      g.add(heart, gem(c[2], 0.012, -0.034, 0.075, 0.062), gem(c[2], 0.012, 0.034, 0.075, 0.062));
    },
    { sock: () => ['#ffffff', '#ffffff', '#ffffff'] },
  );
  addShoes(
    'bowflats',
    'Big bow flats',
    25,
    [
      ['#ff9fc0', '#ffffff'],
      ['#2f2b3a', '#ff7fb0'],
      ['#ffffff', '#f0608a'],
      ['#b79cf0', '#fff3cf'],
    ],
    (g, c) => {
      g.add(shoeSole(c[1], 0.018, 0.144, 0.21), shoeUpper(c[0], 0.054, 0.08, 0.106, glossy(c[0], 0.25)));
      const bow = bowModel(matte(c[1]), 0.05);
      bow.position.set(0, 0.092, 0.042);
      bow.rotation.x = -0.7;
      g.add(bow);
    },
    { pat: 'dots', sock: (c) => ['#ffffff', c[0], c[0]] },
  );
  addShoes(
    'heartkicks',
    'Heart sneakers',
    30,
    [
      ['#ffffff', '#f0608a', '#ffc9da'],
      ['#ffb3cf', '#ffffff', '#e0486a'],
      ['#d9c8f8', '#ff7fb8', '#ffffff'],
    ],
    (g, c, side) => {
      g.add(
        shoeSole(c[2], 0.034, 0.164, 0.232),
        shoeUpper(c[0], 0.06, 0.082, 0.11),
        sphere(0.058, matte(c[2]), 0, 0.036, 0.068, 1.05, 0.62, 0.75, 14),
      );
      shoeLaces(g, c[1]);
      const heart = extrude(heartShape(0.028), 0.006, matte(c[1]));
      heart.position.set(side * 0.079, 0.06, -0.02);
      heart.rotation.y = side * HALF_PI;
      g.add(heart);
    },
    { sock: (c) => ['#ffffff', '#ffffff', c[1]] },
  );
  addShoes(
    'pompomslip',
    'Pom-pom slippers',
    25,
    [
      ['#ffc3d6', '#ffffff'],
      ['#ffffff', '#f58fb5'],
      ['#cdb6f2', '#ffe0ef'],
    ],
    (g, c) => {
      g.add(shoeSole(c[1], 0.02, 0.158, 0.224), shoeUpper(c[0], 0.062, 0.087, 0.114, fabric(c[0])));
      const fluff = fabric(c[1]);
      g.add(sphere(0.036, fluff, 0, 0.104, 0.052));
      for (let i = 0; i < 9; i++) {
        const turn = (i / 9) * TAU;
        g.add(
          sphere(0.017, fluff, Math.cos(turn) * 0.028, 0.107 + Math.sin(turn) * 0.024, 0.062, 1, 1, 1, 8),
        );
      }
    },
  );
  addShoes(
    'rosesandal',
    'Rose sandals',
    30,
    [
      ['#f6d3b0', '#f0608a'],
      ['#ffffff', '#a565c8'],
      ['#ffc9da', '#ffffff'],
    ],
    (g, c) => {
      const strap = glossy(c[0], 0.35);
      g.add(shoeSole(c[0], 0.024, 0.146, 0.212));
      for (const [z, radius] of [
        [0.056, 0.07],
        [-0.03, 0.072],
      ]) {
        const band = torus(radius, 0.011, strap, 0, 0.026, z, Math.PI);
        band.scale.y = 0.92;
        g.add(band);
      }
      const flower = rose(c[1], 0.034);
      flower.position.set(0, 0.096, 0.056);
      flower.rotation.x = -0.6;
      g.add(flower);
    },
    { bare: true },
  );
  addShoes(
    'cowgirl',
    'Pink cowgirl boots',
    40,
    [
      ['#ff8fbf', '#ffffff', '#b83a72'],
      ['#ffffff', '#ff7fb0', '#d9a066'],
      ['#b48cf0', '#ffd0e8', '#5f3f9a'],
    ],
    (g, c, side) => {
      const leather = glossy(c[0], 0.32);
      g.add(
        shoeSole(c[2], 0.026, 0.154, 0.222),
        shoeUpper(c[0], 0.06, 0.081, 0.114, leather),
        bootShaft(leather, 0.078),
      );
      const rim = flatRing(0.069, 0.009, matte(c[1]), 0.137);
      rim.position.z = -0.026;
      const heart = extrude(heartShape(0.026), 0.007, matte(c[1]));
      heart.position.set(side * 0.069, 0.106, -0.024);
      heart.rotation.y = side * HALF_PI;
      const star = extrude(starShape(0.022), 0.006, glossy(GOLD, 0.25));
      star.position.set(0, 0.09, 0.052);
      star.rotation.x = -0.85;
      g.add(rim, heart, star);
    },
  );
  addShoes(
    'unislip',
    'Unicorn slippers',
    35,
    [
      ['#ffffff', '#f58fc0', '#8fdcff'],
      ['#ffd6ea', '#a98cf0', '#fff3a8'],
      ['#e4d8ff', '#ff9fd0', '#9ff0d8'],
    ],
    (g, c) => {
      g.add(shoeSole(c[1], 0.018, 0.156, 0.22), shoeUpper(c[0], 0.064, 0.088, 0.116, fabric(c[0])));
      const horn = coneModel(0.016, 0.07, glossy(GOLD, 0.25), 0, 0.128, 0.05, 12);
      horn.rotation.x = 0.35;
      g.add(horn);
      for (const side of [-1, 1]) {
        const ear = coneModel(0.015, 0.038, fabric(c[0]), side * 0.04, 0.112, 0.022, 10);
        ear.rotation.z = -side * 0.35;
        g.add(ear);
      }
      for (let i = 0; i < 5; i++)
        g.add(
          sphere(
            0.021,
            matte(i % 2 ? c[2] : c[1]),
            (i % 2 ? 1 : -1) * 0.012,
            0.103 - i * 0.006,
            0.02 - i * 0.026,
            1,
            1,
            1,
            10,
          ),
        );
      smile(g, '#4a3a4f', 0.114);
    },
  );
  addShoes(
    'ribbonboot',
    'Ribbon ballet boots',
    35,
    [
      ['#fbc3d4', '#ffffff'],
      ['#ffffff', '#f58fb5'],
      ['#cdb6f2', '#fff3fb'],
    ],
    (g, c) => {
      const satin = glossy(c[0], 0.3);
      g.add(
        shoeSole('#e9d2b8', 0.012, 0.136, 0.2),
        shoeUpper(c[0], 0.054, 0.078, 0.108, satin),
        bootShaft(satin, 0.07, 0.063),
      );
      for (const [y, tilt] of [
        [0.082, 0.28],
        [0.104, -0.28],
      ]) {
        const wrap = flatRing(0.068, 0.006, matte(c[1]), y);
        wrap.position.z = -0.026;
        wrap.rotation.y = tilt;
        g.add(wrap);
      }
      const bow = bowModel(matte(c[1]), 0.03);
      bow.position.set(0, 0.118, 0.046);
      g.add(bow);
    },
  );
}

/** Runs once at start-up, in the order listed in app/features.js. */
export function setup() {
  addDresses();
  addHats();
  addPrettyShoes();
}
