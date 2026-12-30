/** The zoo train and the carousel. */
import * as THREE from 'three';
import { ZOO, ZOO_X } from '../../config/zoo.js';
import { ease, lerp } from '../../core/helpers.js';
import { HALF_PI, TAU } from '../../core/units.js';
import { swing } from '../../engine/idle-motion.js';
import { matte } from '../../engine/materials.js';
import { placeAt } from '../../engine/renderer.js';
import { cylinder, group, roundedBox, sphere, torus } from '../../engine/shapes.js';
import { fabric, wood } from '../../engine/surface-materials.js';
import { coneModel } from '../../wardrobe/hats.js';
import { glossy } from '../../wardrobe/party-items.js';

export const TRAIN = {
  stationX: ZOO_X.gate + 1.9,
  endX: ZOO_X.redPanda + 0.9,
  railEnds: [-ZOO.halfWidth - 1.5, ZOO_X.redPanda + 1.7],
  seatHeight: 0.42,
  carGap: 1.28,
  topSpeed: 2.1,
};
export const CAROUSEL = { x: ZOO_X.carousel, z: -6, radius: 1.55, deckHeight: 0.24, topSpeed: 1.1 };
const CAR_COLORS = ['#f6c544', '#5fa9c8', '#e98f9f'];

function wheels(model, positions, radius) {
  const spinning = positions.flatMap((x) =>
    [-0.29, 0.29].map((z) => {
      const wheel = cylinder(radius, radius, 0.07, matte('#4a4550'), 0, 0, 0, 18);
      wheel.rotation.x = HALF_PI;
      const hub = group(
        wheel,
        sphere(radius * 0.4, matte('#f6c544'), 0, 0, z > 0 ? 0.04 : -0.04, 1, 1, 0.5, 10),
      );
      for (let spoke = 0; spoke < 3; spoke++) {
        const bar = roundedBox(
          radius * 1.7,
          0.025,
          0.02,
          0.005,
          matte('#fff6e6'),
          0,
          0,
          z > 0 ? 0.036 : -0.036,
        );
        bar.rotation.z = (spoke * Math.PI) / 3;
        hub.add(bar);
      }
      hub.position.set(x, radius, z);
      model.add(hub);
      return hub;
    }),
  );
  return spinning;
}

function engine() {
  const red = glossy('#d9483b', 0.35);
  const boiler = cylinder(0.24, 0.24, 0.66, red, 0.18, 0.5, 0, 24);
  boiler.rotation.z = HALF_PI;
  const model = group(
    roundedBox(1.12, 0.12, 0.62, 0.03, matte('#3f4a5a'), 0, 0.26, 0),
    boiler,
    sphere(0.24, red, 0.5, 0.5, 0, 0.45, 1, 1, 20),
    roundedBox(0.42, 0.56, 0.6, 0.05, red, -0.32, 0.56, 0),
    roundedBox(0.56, 0.06, 0.72, 0.03, glossy('#f6c544', 0.4), -0.32, 0.9, 0),
    cylinder(0.1, 0.06, 0.26, matte('#3f4a5a'), 0.34, 0.82, 0, 18),
    sphere(0.075, glossy('#f6c544', 0.3), 0.08, 0.76, 0, 1, 0.9, 1, 14),
    sphere(0.06, new THREE.MeshBasicMaterial({ color: '#fff0b8' }), 0.62, 0.56, 0, 0.6, 1, 1, 12),
    coneModel(0.2, 0.26, matte('#3f4a5a'), 0.62, 0.16, 0, 4),
  );
  for (const side of [-1, 1])
    model.add(roundedBox(0.26, 0.24, 0.02, 0.01, matte('#cfe9f2'), -0.32, 0.66, side * 0.3));
  model.userData.wheels = wheels(model, [-0.32, 0.12, 0.42], 0.15);
  return model;
}

function carriage(color) {
  const paint = glossy(color, 0.4);
  const { seatHeight } = TRAIN;
  const model = group(
    roundedBox(1.08, 0.1, 0.66, 0.03, matte('#3f4a5a'), 0, 0.26, 0),
    roundedBox(1, 0.05, 0.6, 0.02, fabric('#fff1dc'), 0, seatHeight - 0.02, 0),
    roundedBox(1.08, 0.2, 0.05, 0.02, paint, 0, 0.4, 0.32),
    roundedBox(1.08, 0.3, 0.05, 0.02, paint, 0, 0.45, -0.32),
    roundedBox(0.05, 0.3, 0.66, 0.02, paint, 0.52, 0.45, 0),
    roundedBox(0.05, 0.3, 0.66, 0.02, paint, -0.52, 0.45, 0),
    roundedBox(0.3, 0.05, 0.06, 0.02, matte('#3f4a5a'), -0.66, 0.24, 0),
  );
  model.userData.wheels = wheels(model, [-0.32, 0.32], 0.14);
  return model;
}

export function buildTrain(g) {
  const sleepers = matte('#8a6b50');
  const [from, to] = TRAIN.railEnds;
  for (let x = from; x < to; x += 0.42)
    g.add(roundedBox(0.13, 0.03, 0.86, 0.01, sleepers, x, 0.015, ZOO.railZ));
  for (const side of [-0.29, 0.29])
    g.add(
      roundedBox(
        to - from,
        0.035,
        0.045,
        0.01,
        glossy('#9aa3ad', 0.35),
        (from + to) / 2,
        0.045,
        ZOO.railZ + side,
      ),
    );
  g.add(roundedBox(0.16, 0.5, 0.8, 0.04, matte('#d9705c'), to, 0.28, ZOO.railZ));
  const cars = [engine(), ...CAR_COLORS.map(carriage)];
  const train = { cars, x: TRAIN.stationX, speed: 0, speedGoal: 0 };
  cars.forEach((car) => {
    car.position.set(0, 0.05, ZOO.railZ);
    g.add(car);
  });
  placeAt(g, station(), TRAIN.stationX - 1.5, 0, ZOO.railZ - 0.95);
  return train;
}

const station = () =>
  group(
    roundedBox(2.6, 0.1, 0.7, 0.03, wood('#c08a52'), 0, 0.05, 0),
    cylinder(0.05, 0.05, 1.7, wood('#a8683b'), -1.1, 0.9, 0, 10),
    cylinder(0.05, 0.05, 1.7, wood('#a8683b'), 1.1, 0.9, 0, 10),
    roundedBox(2.9, 0.09, 1, 0.04, matte('#d9705c'), 0, 1.78, 0.08),
    roundedBox(2.9, 0.12, 0.05, 0.02, matte('#fff6e6'), 0, 1.7, 0.58),
  );

export function updateTrain(train, dt) {
  train.speed = lerp(train.speed, train.speedGoal, ease(1.6, dt));
  train.x += train.speed * dt;
  train.cars.forEach((car, i) => {
    car.position.x = train.x - i * TRAIN.carGap;
    car.position.y = 0.05 + swing(9, 0.004, i) * Math.min(1, Math.abs(train.speed));
    for (const wheel of car.userData.wheels) wheel.rotation.z -= (train.speed * dt) / 0.15;
  });
}

const SEATS = [
  { color: '#f7c9d4', trim: '#e98f9f' },
  { color: '#fff3da', trim: '#f6c544' },
  { color: '#c4e3ea', trim: '#5fa9c8' },
  { color: '#d9ccf0', trim: '#9b86c9' },
  { color: '#d5e8c4', trim: '#7fae6a' },
];

/** A plump little wooden horse, facing along the ride. */
function mount({ color, trim }) {
  const coat = glossy(color, 0.45);
  const horse = group(
    sphere(0.17, coat, 0, 0.42, 0, 1.55, 0.85, 0.85, 18),
    sphere(0.1, coat, 0.26, 0.62, 0, 0.9, 1.5, 0.75, 14),
    sphere(0.09, coat, 0.36, 0.72, 0, 1.4, 0.85, 0.8, 14),
    sphere(0.055, matte(trim), 0.2, 0.7, 0, 0.8, 2.2, 0.6, 10),
    sphere(0.06, matte(trim), -0.28, 0.42, 0, 0.8, 1.7, 0.7, 10),
    roundedBox(0.24, 0.04, 0.34, 0.02, matte(trim), -0.02, 0.57, 0),
  );
  for (const x of [-0.16, 0.16])
    for (const z of [-0.08, 0.08]) {
      const leg = cylinder(0.032, 0.026, 0.26, coat, x * 1.25, 0.24, z, 10);
      leg.rotation.z = x > 0 ? 0.55 : -0.5;
      horse.add(leg);
    }
  for (const side of [-1, 1]) {
    horse.add(
      sphere(0.014, matte('#2b2320'), 0.41, 0.745, side * 0.065, 1, 1.2, 0.6, 8),
      coneModel(0.022, 0.06, coat, 0.3, 0.82, side * 0.035, 8),
    );
  }
  horse.rotation.y = HALF_PI;
  return horse;
}

export function buildCarousel(g) {
  const { x, z, radius, deckHeight } = CAROUSEL;
  const gold = glossy('#e3b448', 0.3);
  const turntable = group(
    cylinder(radius, radius, 0.08, wood('#d9a066'), 0, deckHeight - 0.04, 0, 40),
    cylinder(0.26, 0.3, 2.1, glossy('#fff3e0', 0.4), 0, 1.25, 0, 20),
  );
  for (let i = 0; i < 8; i++) {
    const turn = (i / 8) * TAU;
    turntable.add(
      roundedBox(
        0.13,
        0.7,
        0.02,
        0.01,
        glossy('#a9d6e0', 0.1),
        Math.sin(turn) * 0.29,
        1.3,
        Math.cos(turn) * 0.29,
      ),
    );
    turntable.children.at(-1).rotation.y = turn;
  }
  const seats = SEATS.map((look, i) => {
    const turn = (i / SEATS.length) * TAU;
    const seat = group(mount(look), cylinder(0.018, 0.018, 2.1, gold, 0, 1.05, 0, 8));
    seat.position.set(Math.sin(turn) * radius * 0.7, deckHeight, Math.cos(turn) * radius * 0.7);
    seat.rotation.y = turn;
    turntable.add(seat);
    return seat;
  });
  const roof = group();
  for (let i = 0; i < 12; i++) {
    const slice = new THREE.Mesh(
      new THREE.ConeGeometry(radius + 0.22, 0.75, 1, 1, true, (i / 12) * TAU, TAU / 12),
      matte(i % 2 ? '#fff6e6' : '#e8735f', { side: 2 }),
    );
    slice.position.y = 2.72;
    roof.add(slice);
    const turn = ((i + 0.5) / 12) * TAU;
    roof.add(
      sphere(
        0.045,
        new THREE.MeshBasicMaterial({ color: '#ffe9b0' }),
        Math.sin(turn) * (radius + 0.2),
        2.3,
        Math.cos(turn) * (radius + 0.2),
        1,
        1,
        1,
        10,
      ),
    );
  }
  const rim = torus(radius + 0.18, 0.05, gold, 0, 2.36, 0);
  rim.rotation.x = HALF_PI;
  roof.add(rim, sphere(0.09, gold, 0, 3.14, 0));
  turntable.add(roof);
  placeAt(
    g,
    group(
      cylinder(
        radius + 0.12,
        radius + 0.2,
        deckHeight - 0.08,
        glossy('#c9705c', 0.5),
        0,
        (deckHeight - 0.08) / 2,
        0,
        40,
      ),
      turntable,
    ),
    x,
    0,
    z,
  );
  return { turntable, seats, speed: 0, speedGoal: 0.18, turn: 0 };
}

export function updateCarousel(carousel, dt) {
  carousel.speed = lerp(carousel.speed, carousel.speedGoal, ease(1.2, dt));
  carousel.turn += carousel.speed * dt;
  carousel.turntable.rotation.y = carousel.turn;
  carousel.seats.forEach((seat, i) => {
    seat.children[0].position.y = 0.12 + Math.sin(carousel.turn * 3 + i * 1.9) * 0.1;
  });
}
