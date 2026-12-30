/**
 * The seating corner in the garden. Each patio is a floor plus pieces from the furniture catalog,
 * so a new one is a new entry in PATIOS.
 */
import { matte } from '../engine/materials.js';
import { gardenGroup } from '../engine/renderer.js';
import { cylinder, group, roundedBox } from '../engine/shapes.js';
import { fabric, wood } from '../engine/surface-materials.js';
import { FURNITURE } from './furniture-catalog.js';
import { buildNavGrid } from './pathfinding.js';
import { buildGarden } from './yard.js';
import { SPOTS_BY_PLACE, startsSpotAction } from '../input/tap-targets.js';
import { OUTINGS } from '../outings/destinations.js';
import { updateSelfDirected } from '../pets/behavior/natural-choices.js';
import { savedGame } from '../save/game-save.js';
import { clock } from '../state/clock.js';
import { session } from '../state/session.js';

const CENTER = { x: 0, z: -2.6 };
const FLOOR = { width: 3.3, depth: 1.5, height: 0.05 };

const FLOORS_BY_KIND = {
  boards: (model) => {
    for (let i = 0; i < 9; i++)
      model.add(
        roundedBox(FLOOR.width, FLOOR.height, 0.155, 0.012, wood('#c08a56'), 0, 0.02, -0.66 + i * 0.165),
      );
  },
  stones: (model) => {
    for (let column = 0; column < 6; column++)
      for (let row = 0; row < 3; row++) {
        const tint = ['#c9c0b2', '#b9b0a2', '#d6cdbf'][(column * 2 + row) % 3];
        const x = -1.36 + column * 0.545;
        model.add(roundedBox(0.52, FLOOR.height, 0.47, 0.03, matte(tint), x, 0.02, -0.5 + row * 0.5));
      }
  },
  rug: (model) => {
    model.add(roundedBox(FLOOR.width, 0.03, FLOOR.depth, 0.012, fabric('#d98f7a'), 0, 0.012, 0));
    for (const z of [-0.5, 0, 0.5])
      model.add(roundedBox(FLOOR.width, 0.03, 0.12, 0.012, fabric('#fff1dc'), 0, 0.016, z));
  },
  gravel: (model) => {
    const bed = cylinder(1.62, 1.62, 0.04, matte('#cfc4b2'), 0, 0.015, 0, 44);
    bed.scale.z = 0.48;
    model.add(bed);
  },
};

/** `pieces` are [furniture, x, z, turn, color]; pets hop up on the first one. */
const PATIOS = {
  deck: {
    name: 'Wooden deck',
    floor: 'boards',
    pieces: [
      ['rattansofa', -0.35, -0.2, 0, 1],
      ['planters', 1.32, -0.25, 0, 0],
    ],
  },
  terrace: {
    name: 'Stone terrace',
    floor: 'stones',
    pieces: [
      ['adirondack', -1.05, -0.15, 0.3, 0],
      ['gardenbistro', 0.55, -0.15, 0, 3],
    ],
  },
  canopy: {
    name: 'Canopy corner',
    floor: 'rug',
    pieces: [
      ['gardendaybed', -0.4, -0.1, 0, 2],
      ['lanterns', 1.15, 0, -0.3, 1],
    ],
  },
  fireside: {
    name: 'Fireside',
    floor: 'gravel',
    pieces: [
      ['adirondack', -1.05, -0.1, 0.5, 2],
      ['firebowl', 0.1, 0.05, 0, 0],
      ['adirondack', 1.15, -0.1, -0.5, 1],
    ],
  },
  sunny: {
    name: 'Sun loungers',
    floor: 'boards',
    pieces: [
      ['sunlounger', -0.95, 0, 0, 0],
      ['parasoltable', 0.25, -0.1, 0, 2],
    ],
  },
};

export const PATIO_CHOICES = [['', 'None'], ...Object.entries(PATIOS).map(([key, { name }]) => [key, name])];

let builtPieces = [];

const chosenPatio = () => PATIOS[savedGame.yd?.pat];

function buildPatio() {
  builtPieces = [];
  const patio = chosenPatio();
  if (!patio) return;
  const floor = group();
  FLOORS_BY_KIND[patio.floor](floor);
  floor.position.set(CENTER.x, 0, CENTER.z);
  gardenGroup.add(floor);
  for (const [key, x, z, turn, color] of patio.pieces) {
    const model = FURNITURE[key].mk(FURNITURE[key].cols[color]);
    model.position.set(CENTER.x + x, 0.03, CENTER.z + z);
    model.rotation.y = turn;
    model.traverse((part) => {
      if (part.isMesh) part.castShadow = part.receiveShadow = !part.material.transparent;
    });
    gardenGroup.add(model);
    builtPieces.push({ key, model });
  }
}

const patioObstacles = () =>
  (chosenPatio()?.pieces ?? []).map(([key, x, z, turn]) => [
    CENTER.x + x,
    CENTER.z + z,
    turn,
    FURNITURE[key].w,
    FURNITURE[key].d,
  ]);

function patioSpots() {
  const patio = chosenPatio();
  if (!patio) return [];
  const [key, offsetX, offsetZ] = patio.pieces[0];
  const seat = FURNITURE[key];
  const [seatX, seatZ] = seat.sp[0];
  const x = CENTER.x + offsetX;
  const z = CENTER.z + offsetZ;
  return [
    {
      n: patio.name,
      h: patio.pieces.map((piece) => [CENTER.x + piece[1], 0.45, CENTER.z + piece[2], 0.62]),
      x,
      z,
      top: [x + seatX, seat.h + 0.03, z + seatZ],
      a: [
        ['Hop up', 2, startsSpotAction('up')],
        ['Nap beside it', 2, startsSpotAction('shade')],
        ['Sniff it all over', 2, startsSpotAction('sniffO')],
      ],
      auto: ['up', 'shade'],
    },
  ];
}

function animatePatio(dt) {
  for (const { key, model } of builtPieces) {
    FURNITURE[key].animate?.(model.userData, dt, clock.now);
    model.userData.fire?.children.forEach((flame, i) =>
      flame.scale.set(
        1 + 0.1 * Math.sin(clock.now * 11 + i),
        0.8 + 0.3 * Math.abs(Math.sin(clock.now * (6 + i) + i * 2)),
        1,
      ),
    );
  }
}

/** Runs once at start-up, in the order listed in app/features.js. */
export function setup() {
  buildGarden.extend(
    (base) =>
      function buildGardenWithPatio() {
        base();
        buildPatio();
        if (session.place === 'yard' && session.outingKey === 'yard') buildNavGrid();
      },
  );
  const garden = OUTINGS.yard;
  const otherObstacles = Object.getOwnPropertyDescriptor(garden, 'obs').get;
  Object.defineProperty(garden, 'obs', {
    get: () => [...otherObstacles.call(garden), ...patioObstacles()],
  });
  const otherSpots = SPOTS_BY_PLACE.yard;
  SPOTS_BY_PLACE.yard = () => [...otherSpots(), ...patioSpots()];
  updateSelfDirected.extend(
    (base) =>
      function (dt) {
        base(dt);
        if (session.place === 'yard' && session.outingKey === 'yard') animatePatio(dt);
      },
  );
}
