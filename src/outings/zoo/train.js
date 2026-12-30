/** The zoo train: a round little engine with ears, four cushioned tubs and a tail that wags. */
import * as THREE from 'three';
import { ease, lerp } from '../../core/helpers.js';
import { HALF_PI } from '../../core/units.js';
import { swing } from '../../engine/idle-motion.js';
import { matte } from '../../engine/materials.js';
import { placeAt } from '../../engine/renderer.js';
import {
  cylinder,
  extrude,
  group,
  heartShape,
  roundedBox,
  sphere,
  starShape,
  torus,
} from '../../engine/shapes.js';
import { fabric, wood } from '../../engine/surface-materials.js';
import { signBoard } from '../scenery-kit.js';
import { exhibitSign } from './landmarks.js';
import { END_OF_LINE, LINE_LENGTH, STATIONS, directionOnLine, pointOnLine } from './railway.js';
import { coneModel } from '../../wardrobe/hats.js';
import { glossy } from '../../wardrobe/party-items.js';

export const TRAIN = { seatHeight: 0.44, carGap: 1.36, wheelRadius: 0.15, topSpeed: 2, railTop: 0.065 };
const CREAM = '#fff4e2';
const GOLD = '#efbf52';
const DARK = '#5a4a55';
const ENGINE_COLOR = '#ee7f73';
const TUBS = [
  { color: '#f8cf68', emblem: 'heart' },
  { color: '#7fc4d1', emblem: 'fish' },
  { color: '#f3a6bb', emblem: 'star' },
  { color: '#a8cf8c', emblem: 'bone' },
];

function wheels(model, positions, radius, color) {
  return positions.flatMap((x) =>
    [-0.3, 0.3].map((z) => {
      const face = z > 0 ? 0.045 : -0.045;
      const tyre = cylinder(radius, radius, 0.08, matte(DARK), 0, 0, 0, 24);
      const disc = cylinder(radius * 0.8, radius * 0.8, 0.085, matte(color), 0, 0, 0, 24);
      tyre.rotation.x = disc.rotation.x = HALF_PI;
      const wheel = group(tyre, disc, sphere(radius * 0.3, matte(GOLD), 0, 0, face, 1, 1, 0.5, 12));
      for (let petal = 0; petal < 5; petal++) {
        const turn = (petal / 5) * Math.PI * 2;
        wheel.add(
          sphere(
            radius * 0.2,
            matte(CREAM),
            Math.cos(turn) * radius * 0.52,
            Math.sin(turn) * radius * 0.52,
            face,
            1,
            1,
            0.3,
            10,
          ),
        );
      }
      wheel.position.set(x, radius, z);
      model.add(wheel);
      return wheel;
    }),
  );
}

const pawEmblem = (paint, size) =>
  group(
    sphere(size, paint, 0, -size * 0.3, 0, 1.1, 0.85, 0.25, 14),
    ...[
      [-1.15, 0.6],
      [-0.42, 1.2],
      [0.42, 1.2],
      [1.15, 0.6],
    ].map(([x, y]) => sphere(size * 0.4, paint, x * size, y * size, 0, 0.9, 1.15, 0.4, 10)),
  );

const EMBLEMS = {
  heart: (paint) => group(extrude(heartShape(0.075), 0.015, paint)),
  star: (paint) => group(extrude(starShape(0.095), 0.015, paint)),
  fish: (paint) =>
    group(
      sphere(0.07, paint, 0.02, 0, 0, 1.4, 0.8, 0.25, 14),
      sphere(0.045, paint, -0.1, 0, 0, 0.8, 1.2, 0.3, 10),
    ),
  bone: (paint) =>
    group(
      roundedBox(0.16, 0.05, 0.02, 0.01, paint),
      ...[-0.08, 0.08].flatMap((x) =>
        [-0.025, 0.025].map((y) => sphere(0.034, paint, x, y, 0, 1, 1, 0.35, 10)),
      ),
    ),
};

function engine() {
  const paint = glossy(ENGINE_COLOR, 0.55);
  const cream = glossy(CREAM, 0.7);
  const gold = glossy(GOLD, 0.3);
  const boiler = cylinder(0.3, 0.3, 0.66, paint, 0.16, 0.56, 0, 32);
  boiler.rotation.z = HALF_PI;
  const bands = [0, 0.32].map((x) => {
    const band = torus(0.302, 0.018, gold, x, 0.56, 0);
    band.rotation.y = HALF_PI;
    return band;
  });
  const model = group(
    roundedBox(1.26, 0.13, 0.66, 0.06, matte(DARK), 0, 0.27, 0),
    boiler,
    ...bands,
    // the round face, with eyes, a nose lamp and blushing cheeks
    sphere(0.315, cream, 0.47, 0.56, 0, 0.5, 1, 1, 28),
    sphere(0.055, new THREE.MeshBasicMaterial({ color: '#fff0b0' }), 0.645, 0.55, 0, 0.6, 1, 1, 16),
    torus(0.058, 0.014, gold, 0.625, 0.55, 0),
    // cab and roof
    roundedBox(0.46, 0.62, 0.64, 0.09, paint, -0.38, 0.62, 0),
    roundedBox(0.6, 0.09, 0.78, 0.045, cream, -0.38, 0.98, 0),
    // chimney with a scalloped top, and a brass bell
    cylinder(0.085, 0.065, 0.24, matte(DARK), 0.26, 0.93, 0, 20),
    torus(0.095, 0.03, gold, 0.26, 1.05, 0),
    sphere(0.07, gold, 0, 0.9, 0, 1, 0.9, 1, 18),
  );
  model.children.at(-6).rotation.y = HALF_PI;
  model.children.at(-2).rotation.x = HALF_PI;
  for (const side of [-1, 1]) {
    const eye = group(
      sphere(0.043, matte('#2f2529'), 0, 0, 0, 0.55, 1.15, 1, 16),
      sphere(0.015, new THREE.MeshBasicMaterial({ color: '#ffffff' }), 0.022, 0.018, 0.012, 0.6, 1, 1, 8),
    );
    eye.position.set(0.602, 0.66, side * 0.12);
    const ear = group(
      coneModel(0.105, 0.2, paint, 0, 0, 0, 18),
      coneModel(0.062, 0.13, matte('#ffd2c8'), 0.045, -0.01, 0, 14),
    );
    ear.position.set(0.4, 0.88, side * 0.17);
    ear.rotation.x = side * 0.32;
    const window = roundedBox(0.26, 0.26, 0.02, 0.05, glossy('#cdeaf2', 0.1), -0.38, 0.72, side * 0.322);
    const paw = pawEmblem(matte(CREAM), 0.062);
    paw.position.set(0.16, 0.56, side * 0.305);
    if (side < 0) paw.rotation.y = Math.PI;
    model.add(
      eye,
      ear,
      window,
      paw,
      sphere(0.045, matte('#f7a89c'), 0.575, 0.5, side * 0.185, 0.4, 0.75, 1, 12),
    );
  }
  model.userData.wheels = [
    ...wheels(model, [-0.4], 0.2, ENGINE_COLOR),
    ...wheels(model, [0.05, 0.42], TRAIN.wheelRadius, ENGINE_COLOR),
  ];
  return model;
}

function tub({ color, emblem }, isLast) {
  const paint = glossy(color, 0.65);
  const cream = glossy(CREAM, 0.7);
  const model = group(
    roundedBox(1.16, 0.12, 0.62, 0.05, matte(DARK), 0, 0.25, 0),
    // a padded seat between soft rounded walls, low at the front so nobody is hidden
    roundedBox(1.04, 0.1, 0.62, 0.05, fabric(CREAM), 0, TRAIN.seatHeight - 0.05, 0),
    roundedBox(1.2, 0.26, 0.13, 0.06, paint, 0, 0.42, 0.34),
    roundedBox(1.2, 0.46, 0.13, 0.06, paint, 0, 0.52, -0.34),
    roundedBox(0.13, 0.4, 0.74, 0.06, paint, 0.56, 0.49, 0),
    roundedBox(0.13, 0.4, 0.74, 0.06, paint, -0.56, 0.49, 0),
    roundedBox(1.24, 0.05, 0.15, 0.025, cream, 0, 0.56, 0.34),
    roundedBox(1.24, 0.05, 0.15, 0.025, cream, 0, 0.76, -0.34),
    roundedBox(0.22, 0.05, 0.06, 0.02, matte(DARK), 0.7, 0.24, 0),
  );
  const badge = EMBLEMS[emblem](matte(CREAM));
  badge.position.set(0, 0.42, 0.41);
  model.add(badge);
  if (isLast) {
    const tail = group();
    for (let i = 0; i < 6; i++)
      tail.add(
        sphere(
          0.075 - i * 0.004,
          fabric(i === 5 ? CREAM : ENGINE_COLOR),
          -i * 0.06,
          i * i * 0.017,
          0,
          1,
          1,
          1,
          12,
        ),
      );
    tail.position.set(-0.64, 0.56, 0);
    model.add(tail);
    model.userData.tail = tail;
  }
  model.userData.wheels = wheels(model, [-0.36, 0.36], TRAIN.wheelRadius, color);
  return model;
}

/** Rails and sleepers that follow every bend and hump. */
function layTrack(g) {
  const sleeperWood = wood('#a98560');
  const steel = glossy('#b4bcc6', 0.35);
  for (let distance = 0; distance < LINE_LENGTH; distance += 0.42) {
    const at = pointOnLine(distance);
    const along = directionOnLine(distance);
    const sleeper = roundedBox(0.13, 0.035, 0.86, 0.014, sleeperWood, 0, 0, 0);
    sleeper.position.set(at.x, at.y + 0.016, at.z);
    sleeper.rotation.set(0, -Math.atan2(along.z, along.x), Math.asin(along.y));
    g.add(sleeper);
  }
  for (const side of [-0.3, 0.3]) {
    const rail = [];
    for (let distance = 0; distance <= LINE_LENGTH; distance += 0.4) {
      const at = pointOnLine(distance);
      const along = directionOnLine(distance);
      const flat = Math.hypot(along.x, along.z);
      rail.push(
        new THREE.Vector3(at.x - (along.z / flat) * side, at.y + 0.048, at.z + (along.x / flat) * side),
      );
    }
    const mesh = new THREE.Mesh(
      new THREE.TubeGeometry(new THREE.CatmullRomCurve3(rail), rail.length * 2, 0.02, 6),
      steel,
    );
    mesh.receiveShadow = true;
    g.add(mesh);
  }
}

function gateHalt() {
  const timber = wood('#c79762');
  const model = group(
    roundedBox(3.4, 0.14, 0.8, 0.04, timber, 0, 0.07, 0),
    roundedBox(3.7, 0.1, 1.15, 0.05, matte(ENGINE_COLOR), 0, 1.92, 0.05),
    roundedBox(1.3, 0.07, 0.3, 0.03, wood('#a8683b'), -0.8, 0.4, -0.12),
    roundedBox(1.3, 0.24, 0.05, 0.02, wood('#a8683b'), -0.8, 0.62, -0.28),
    cylinder(0.24, 0.24, 0.05, matte(CREAM), 1.05, 1.42, 0.24, 28),
    torus(0.24, 0.025, glossy(GOLD, 0.3), 1.05, 1.42, 0.27),
    roundedBox(0.02, 0.15, 0.015, 0.005, matte(DARK), 1.05, 1.48, 0.275),
    roundedBox(0.1, 0.02, 0.015, 0.005, matte(DARK), 1.09, 1.42, 0.275),
  );
  model.children[4].rotation.x = HALF_PI;
  for (const x of [-1.5, 1.5]) model.add(cylinder(0.055, 0.055, 1.85, matte(CREAM), x, 0.95, 0, 14));
  for (let i = 0; i < 12; i++) {
    const scallop = cylinder(
      0.155,
      0.155,
      0.03,
      matte(i % 2 ? CREAM : ENGINE_COLOR),
      -1.7 + i * 0.309,
      1.87,
      0.62,
      18,
    );
    scallop.rotation.x = HALF_PI;
    model.add(scallop);
  }
  const sign = signBoard('Gate Halt', 1.35, 0.27);
  sign.position.set(-0.55, 1.45, 0.05);
  model.add(roundedBox(1.46, 0.36, 0.05, 0.04, wood('#a8683b'), -0.55, 1.45, 0.02), sign);
  return model;
}

export function buildTrain(g) {
  layTrack(g);
  const cars = [engine(), ...TUBS.map((look, i) => tub(look, i === TUBS.length - 1))];
  cars.forEach((car) => {
    placeAt(g, car, 0, 0, 0);
    car.rotation.order = 'YZX';
  });
  const stop = pointOnLine(STATIONS.gate);
  placeAt(g, gateHalt(), stop.x - 2.6, 0, stop.z - 0.98);
  placeAt(g, exhibitSign('Springs Halt'), END_OF_LINE - 0.1, 0, stop.z - 0.85, -0.1);
  placeAt(g, roundedBox(0.16, 0.42, 0.86, 0.06, matte(ENGINE_COLOR)), END_OF_LINE, 0.28, stop.z);
  const train = { cars, distance: STATIONS.gate, speed: 0, speedGoal: 0, driver: null, homeward: null };
  updateTrain(train, 0);
  return train;
}

/** With nobody aboard, the train rolls on to its station so that it never blocks the view. */
function driveHome(train) {
  const left = train.homeward - train.distance;
  const isThere = Math.abs(left) < 0.2;
  train.speedGoal = isThere ? 0 : Math.sign(left) * Math.min(TRAIN.topSpeed, 0.4 + Math.abs(left) * 0.6);
  if (isThere) train.homeward = null;
}

export function updateTrain(train, dt) {
  if (train.homeward !== null && !train.driver) driveHome(train);
  train.speed = lerp(train.speed, train.speedGoal, ease(1.6, dt));
  train.distance += train.speed * dt;
  const motion = Math.min(1, Math.abs(train.speed));
  train.cars.forEach((car, i) => {
    const distance = train.distance - i * TRAIN.carGap;
    const along = directionOnLine(distance);
    car.position.copy(pointOnLine(distance));
    car.position.y += TRAIN.railTop + Math.abs(swing(7, 0.014, i * 0.9)) * motion;
    car.rotation.set(swing(5, 0.012, i) * motion, -Math.atan2(along.z, along.x), Math.asin(along.y));
    for (const wheel of car.userData.wheels) wheel.rotation.z -= (train.speed * dt) / TRAIN.wheelRadius;
    if (car.userData.tail) car.userData.tail.rotation.y = swing(motion > 0.2 ? 11 : 2.5, 0.2 + motion * 0.4);
  });
}
