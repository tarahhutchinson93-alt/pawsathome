/** The carousel: painted animals under a scalloped canopy, with twinkling lights. */
import * as THREE from 'three';
import { ZOO_X } from '../../config/zoo.js';
import { ease, lerp, vec3 } from '../../core/helpers.js';
import { HALF_PI, TAU } from '../../core/units.js';
import { matte } from '../../engine/materials.js';
import { canvasTexture, placeAt } from '../../engine/renderer.js';
import { cylinder, extrude, group, roundedBox, sphere, starShape } from '../../engine/shapes.js';
import { fabric } from '../../engine/surface-materials.js';
import { SADDLE_HEIGHT, paintedMounts, shellSeat } from './carousel-mounts.js';
import { clock } from '../../state/clock.js';
import { glossy } from '../../wardrobe/party-items.js';

export const CAROUSEL = {
  x: ZOO_X.carousel,
  z: -6.75,
  radius: 2.25,
  deckHeight: 0.3,
  seatRing: 0.72,
  speed: { idle: 0.14, ride: 0.75, fastest: 1.35 },
};
const SHELL_CUSHION = 0.29;
const HORSE_LIFT = { base: 0.16, travel: 0.12, pace: 2.6 };
const CANOPY = { bottom: 2.42, height: 0.95, overhang: 0.32, slices: 16 };
const CREAM = '#fff4e4';
const CORAL = '#ee7f73';
const AQUA = '#8fd0d3';
const GOLD = '#efc05a';

/** Little pictures on the boards around the top. */
const paintedBoard = (index) =>
  canvasTexture(128, 72, (context) => {
    context.fillStyle = ['#bfe4ea', '#fbd5dc', '#fdeab8', '#d8e8c6'][index % 4];
    context.fillRect(0, 0, 128, 72);
    context.strokeStyle = GOLD;
    context.lineWidth = 6;
    context.strokeRect(3, 3, 122, 66);
    context.fillStyle = [CORAL, '#5f9fb8', '#e58aa5', '#e39a3f'][index % 4];
    context.beginPath();
    if (index % 4 === 0) {
      context.ellipse(64, 43, 13, 10, 0, 0, 7);
      for (const [x, y] of [
        [47, 32],
        [57, 22],
        [71, 22],
        [81, 32],
      ]) {
        context.moveTo(x + 5, y);
        context.arc(x, y, 5, 0, 7);
      }
    } else if (index % 4 === 1) {
      context.ellipse(60, 37, 19, 11, 0, 0, 7);
      context.moveTo(76, 37);
      context.lineTo(92, 26);
      context.lineTo(92, 48);
    } else if (index % 4 === 2) {
      context.moveTo(64, 54);
      context.bezierCurveTo(28, 34, 44, 12, 64, 28);
      context.bezierCurveTo(84, 12, 100, 34, 64, 54);
    } else {
      for (let point = 0; point < 10; point++) {
        const reach = point % 2 ? 9 : 20;
        context.lineTo(
          64 + Math.sin((point * Math.PI) / 5) * reach,
          37 - Math.cos((point * Math.PI) / 5) * reach,
        );
      }
    }
    context.fill();
  });

function platform(radius) {
  const deck = new THREE.Mesh(
    new THREE.CircleGeometry(radius, 56),
    matte('#fff', {
      map: canvasTexture(512, 512, (context) => {
        context.translate(256, 256);
        for (let plank = 0; plank < 40; plank++) {
          context.fillStyle = plank % 2 ? '#e3b27c' : '#d9a56c';
          context.beginPath();
          context.moveTo(0, 0);
          context.arc(0, 0, 256, (plank / 40) * TAU, ((plank + 1) / 40) * TAU);
          context.fill();
        }
        for (const [reach, width, shade] of [
          [244, 16, CORAL],
          [228, 7, CREAM],
          [92, 12, AQUA],
        ]) {
          context.strokeStyle = shade;
          context.lineWidth = width;
          context.beginPath();
          context.arc(0, 0, reach, 0, 7);
          context.stroke();
        }
      }),
    }),
  );
  deck.rotation.x = -HALF_PI;
  deck.receiveShadow = true;
  return deck;
}

/** The middle: mirrors in gold frames, and a band of color. */
function centerColumn() {
  const column = group(
    cylinder(0.46, 0.5, 2.3, glossy(CREAM, 0.4), 0, 1.15, 0, 10),
    cylinder(0.56, 0.6, 0.22, glossy(CORAL, 0.4), 0, 0.11, 0, 30),
    cylinder(0.6, 0.54, 0.2, glossy(AQUA, 0.4), 0, 2.2, 0, 30),
  );
  for (let i = 0; i < 10; i++) {
    const turn = ((i + 0.5) / 10) * TAU;
    const panel = group(
      roundedBox(0.23, 1.15, 0.03, 0.015, glossy(GOLD, 0.3)),
      roundedBox(0.18, 1.08, 0.035, 0.015, glossy(i % 2 ? '#d5eef4' : '#fbdfe4', 0.05)),
    );
    panel.position.set(Math.sin(turn) * 0.47, 1.2, Math.cos(turn) * 0.47);
    panel.rotation.y = turn;
    column.add(panel);
  }
  return column;
}

function canopy(radius, bulbs) {
  const rim = radius + CANOPY.overhang;
  const roof = group();
  for (let i = 0; i < CANOPY.slices; i++) {
    const from = (i / CANOPY.slices) * TAU;
    const width = TAU / CANOPY.slices;
    const middle = from + width / 2;
    const cloth = fabric(i % 2 ? CREAM : CORAL);
    cloth.side = 2;
    // a gentle dip in the middle, like a real tent
    const profile = [
      [rim, 0],
      [rim * 0.7, CANOPY.height * 0.3],
      [rim * 0.36, CANOPY.height * 0.66],
      [0.06, CANOPY.height],
    ].map(([x, y]) => new THREE.Vector2(x, y));
    const slice = new THREE.Mesh(new THREE.LatheGeometry(profile, 3, from, width), cloth);
    slice.position.y = CANOPY.bottom + 0.3;
    const board = new THREE.Mesh(
      new THREE.PlaneGeometry(2 * rim * Math.tan(width / 2) * 1.01, 0.3),
      matte('#fff', { map: paintedBoard(i), side: 2 }),
    );
    board.position.set(Math.sin(middle) * rim, CANOPY.bottom + 0.15, Math.cos(middle) * rim);
    board.rotation.y = middle;
    const scallop = cylinder(
      rim * Math.tan(width / 2),
      rim * Math.tan(width / 2),
      0.025,
      matte(i % 2 ? CREAM : CORAL),
      0,
      0,
      0,
      20,
    );
    scallop.rotation.x = HALF_PI;
    const valance = group(scallop, sphere(0.032, glossy(GOLD, 0.3), 0, -0.4 * 0.95 - 0.06, 0));
    valance.position.set(
      Math.sin(middle) * (rim - 0.02),
      CANOPY.bottom + 0.05,
      Math.cos(middle) * (rim - 0.02),
    );
    valance.rotation.y = middle;
    valance.scale.y = 0.62;
    roof.add(slice, board, valance);
    for (const [step, height] of [
      [0, 0.31],
      [0.5, 0.31],
    ]) {
      const turn = from + width * step;
      roof.add(
        sphere(
          0.045,
          bulbs[(i * 2 + (step ? 1 : 0)) % 2],
          Math.sin(turn) * (rim + 0.03),
          CANOPY.bottom + height,
          Math.cos(turn) * (rim + 0.03),
          1,
          1,
          1,
          10,
        ),
      );
    }
  }
  const ceiling = new THREE.Mesh(new THREE.CircleGeometry(rim - 0.05, 48), matte('#fde3cf', { side: 2 }));
  ceiling.rotation.x = HALF_PI;
  ceiling.position.y = CANOPY.bottom + 0.28;
  const star = extrude(starShape(0.16), 0.04, glossy(GOLD, 0.25));
  star.position.y = CANOPY.bottom + CANOPY.height + 0.62;
  roof.add(ceiling, sphere(0.12, glossy(GOLD, 0.25), 0, CANOPY.bottom + CANOPY.height + 0.33, 0), star);
  // the lights are bright enough: no gloomy shadow over the riders
  roof.traverse((part) => (part.castShadow = null));
  roof.userData.star = star;
  return roof;
}

function base(radius, bulbs) {
  const model = group(
    cylinder(
      radius + 0.14,
      radius + 0.22,
      CAROUSEL.deckHeight - 0.05,
      glossy(AQUA, 0.45),
      0,
      (CAROUSEL.deckHeight - 0.05) / 2,
      0,
      56,
    ),
    cylinder(radius + 0.18, radius + 0.18, 0.05, glossy(CREAM, 0.45), 0, CAROUSEL.deckHeight - 0.03, 0, 56),
    roundedBox(1.3, 0.12, 0.42, 0.05, glossy(CORAL, 0.45), 0, 0.07, radius + 0.36),
  );
  for (let i = 0; i < 26; i++) {
    const turn = (i / 26) * TAU;
    model.add(
      sphere(
        0.04,
        bulbs[i % 2],
        Math.sin(turn) * (radius + 0.19),
        0.15,
        Math.cos(turn) * (radius + 0.19),
        1,
        1,
        1,
        8,
      ),
    );
  }
  return model;
}

export function buildCarousel(g) {
  const { x, z, radius, deckHeight } = CAROUSEL;
  const bulbs = [0, 1].map(() => new THREE.MeshBasicMaterial({ color: '#ffe9b0' }));
  const floor = platform(radius);
  floor.position.y = deckHeight + 0.004;
  const center = centerColumn();
  center.position.y = deckHeight;
  const roof = canopy(radius, bulbs);
  const turntable = group(floor, center, roof);
  const models = [shellSeat(), ...paintedMounts()];
  const pole = glossy(GOLD, 0.25);
  const seats = models.map((model, i) => {
    const turn = (i / models.length) * TAU;
    const isShell = i === 0;
    // the model turns to face along the ride
    const carrier = group(model);
    model.rotation.y = HALF_PI;
    const seat = group(carrier);
    seat.position.set(
      Math.sin(turn) * radius * CAROUSEL.seatRing,
      deckHeight,
      Math.cos(turn) * radius * CAROUSEL.seatRing,
    );
    seat.rotation.y = turn;
    if (!isShell) {
      const twisted = cylinder(
        0.02,
        0.02,
        CANOPY.bottom - deckHeight + 0.2,
        pole,
        0.2,
        (CANOPY.bottom - deckHeight + 0.2) / 2,
        0,
        10,
      );
      seat.add(twisted, sphere(0.034, pole, 0.2, 1.62, 0));
    }
    seat.userData = { carrier, isShell, turn, height: isShell ? SHELL_CUSHION : SADDLE_HEIGHT };
    turntable.add(seat);
    return seat;
  });
  placeAt(g, group(base(radius, bulbs), turntable), x, 0, z);
  const { idle } = CAROUSEL.speed;
  return {
    turntable,
    seats,
    bulbs,
    star: roof.userData.star,
    speed: idle,
    speedGoal: idle,
    turn: 0.4,
    glee: 0,
  };
}

/** The point a rider sits on, in the world. */
export const saddlePoint = (seat) =>
  seat.localToWorld(vec3(0, seat.userData.carrier.position.y + seat.userData.height, 0));
/** The way a rider faces. */
export const saddleHeading = (carousel, seat) => carousel.turn + seat.userData.turn + HALF_PI;

export function updateCarousel(carousel, dt) {
  carousel.speed = lerp(carousel.speed, carousel.speedGoal, ease(1.1, dt));
  carousel.turn += carousel.speed * dt;
  carousel.turntable.rotation.y = carousel.turn;
  carousel.star.rotation.y -= dt * 0.9;
  carousel.seats.forEach(({ userData }, i) => {
    if (userData.isShell) return;
    const phase = carousel.turn * HORSE_LIFT.pace + i * 2.1;
    userData.carrier.position.y = HORSE_LIFT.base + Math.sin(phase) * HORSE_LIFT.travel;
    userData.carrier.rotation.z = Math.cos(phase) * 0.07 * Math.min(1, carousel.speed);
  });
  const isEven = Math.floor(clock.now * (1.4 + carousel.speed * 3)) % 2;
  carousel.bulbs[0].color.set(isEven ? '#fff3c4' : '#f3b45e');
  carousel.bulbs[1].color.set(isEven ? '#f3b45e' : '#fff3c4');
}
