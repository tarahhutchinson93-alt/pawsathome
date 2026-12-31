/**
 * Two extra stops for every outing, one at each end. A stop says where it is, what it looks like, what
 * is solid, and what a pet can do there. Adding one here also makes the place wide enough for it.
 */
import { mergeScenery } from '../../engine/merge-scenery.js';
import { group } from '../../engine/shapes.js';
import { SPOTS_BY_PLACE, startsActivity, startsSpotAction } from '../../input/tap-targets.js';
import { setScene } from '../../game/scenes.js';
import { yardGroup } from '../../engine/renderer.js';
import { disposeModel } from '../../seasons/seasons.js';
import { season } from '../../state/season.js';
import { clock } from '../../state/clock.js';
import { session } from '../../state/session.js';
import { OUTINGS, updateCritters } from '../destinations.js';
import * as models from './stop-models.js';

const NEXT_TO_A_STOP = 2;

const sway = (parts, name, amount, speed) => {
  parts[name].rotation.z = Math.sin(clock.now * speed) * amount;
};

/** `taps` are the round areas to tap, as [x, y, z, radius] from the middle of the stop. */
export const STOPS = {
  trampoline: {
    place: 'yard',
    name: 'Trampoline',
    label: 'Bounce on the trampoline',
    at: [-7.4, -1],
    build: models.trampoline,
    solid: [[0, 0, 2.1, 2.1]],
    taps: [[0, 0.4, 0, 0.9]],
  },
  tireSwing: {
    place: 'yard',
    name: 'Tire swing',
    label: 'Swing on the tire',
    at: [7.5, -1.1],
    build: models.tireSwing,
    solid: [[0, 0, 2.6, 0.9]],
    taps: [
      [0, 0.6, 0, 0.6],
      [0, 1.6, 0, 0.7],
    ],
    idle: (parts) => !parts.isBusy && sway(parts, 'swing', 0.04, 0.9),
  },
  drums: {
    place: 'woods',
    name: 'Mushroom drums',
    label: 'Play the mushroom drums',
    at: [-8.1, -1.1],
    build: models.mushroomDrums,
    solid: [[0, -0.1, 3.2, 1.1]],
    taps: [
      [-0.9, 0.4, 0, 0.6],
      [0.2, 0.4, 0, 0.6],
      [1.1, 0.4, 0, 0.6],
    ],
  },
  owl: {
    place: 'woods',
    name: 'Owl tree',
    label: 'Count the owl’s hoots',
    at: [8.1, -2.1],
    build: models.owlTree,
    solid: [[0, 0, 1.6, 1.5]],
    taps: [
      [0, 1.4, 0.3, 0.6],
      [0, 0.6, 0, 0.7],
    ],
    idle: (parts) => {
      parts.owl.rotation.y = Math.sin(clock.now * 0.5) * 0.5;
    },
  },
  zip: {
    place: 'hike',
    name: 'Zip line',
    label: 'Ride the zip line',
    at: [-9.1, -0.4],
    build: models.zipLine,
    solid: [
      [-0.6, 0, 2.7, 1.2],
      [models.ZIP.to[0], 0, 1.3, 1.2],
    ],
    taps: [
      [0, 1.4, 0, 0.9],
      [-1.2, 0.5, 0, 0.6],
    ],
    idle: (parts) => !parts.isBusy && sway(parts, 'seat', 0.05, 1.3),
  },
  camp: {
    place: 'hike',
    name: 'Campsite',
    label: 'Camp out in the tent',
    at: [11, -0.9],
    build: models.campsite,
    solid: [
      [-0.3, -0.5, 1.8, 1.6],
      [1.45, 0.45, 0.8, 0.8],
    ],
    taps: [
      [-0.3, 0.5, -0.4, 0.8],
      [1.45, 0.2, 0.45, 0.4],
    ],
    idle: (parts) => {
      parts.flame.scale.set(1, 1 + Math.sin(clock.now * 9) * 0.12 + Math.sin(clock.now * 14) * 0.07, 1);
    },
  },
  volley: {
    place: 'beach',
    name: 'Beach volleyball',
    label: 'Volleyball with the crab',
    at: [-13.4, 0.3],
    build: models.volleyball,
    solid: [[0, 0, 0.2, 2.1]],
    taps: [
      [0, 0.9, 0, 0.7],
      [models.NET.rival, 0.3, 0, 0.5],
    ],
    idle: (parts) => {
      if (!parts.isBusy) parts.crab.position.z = Math.sin(clock.now * 0.8) * 0.5;
    },
  },
  icecream: {
    place: 'beach',
    name: 'Ice cream stand',
    label: 'Build an ice cream',
    at: [14.4, -1.5],
    build: models.iceCreamStand,
    solid: [[0, 0, 1.9, 0.9]],
    taps: [
      [0, 0.7, 0.2, 0.8],
      [0, 1.9, 0, 0.8],
    ],
  },
  frisbee: {
    place: 'park',
    name: 'Frisbee field',
    label: 'Throw the frisbee',
    at: [-12.8, 0.1],
    build: models.frisbeeField,
    solid: [],
    taps: [
      [0.3, 0.1, -0.4, 0.45],
      [1.1, 1, -1.35, 0.5],
    ],
  },
  seesaw: {
    place: 'park',
    name: 'Seesaw',
    label: 'Seesaw with a friend',
    at: [14, -0.9],
    build: models.seesaw,
    solid: [[0, 0, 3, 0.7]],
    taps: [
      [-0.8, 0.4, 0, 0.6],
      [0.8, 0.4, 0, 0.6],
    ],
  },
  garden: {
    place: 'farm',
    name: 'Sprout garden',
    label: 'Grow a garden bed',
    at: [-13.6, -0.6],
    build: models.sproutGarden,
    solid: [[0, -0.7, 3.4, 0.9]],
    taps: [
      [-0.9, 0.3, -0.7, 0.6],
      [0.2, 0.3, -0.7, 0.6],
      [1.2, 0.3, -0.6, 0.6],
    ],
  },
  tractor: {
    place: 'farm',
    name: 'Little tractor',
    label: 'Drive the tractor',
    at: [13.7, -1.1],
    build: models.tractor,
    solid: [[0.1, 0, 2, 1.1]],
    taps: [
      [0.4, 0.7, 0, 0.6],
      [-0.5, 0.6, 0, 0.6],
    ],
  },
  parrot: {
    place: 'zoo',
    name: 'Chatty parrot',
    label: 'Talk with the parrot',
    at: [-21.6, -2.4],
    build: models.parrotPerch,
    solid: [[0, 0, 0.8, 0.7]],
    taps: [
      [0, 1.6, 0, 0.45],
      [0, 0.7, 0, 0.45],
    ],
    idle: (parts) => {
      parts.parrot.rotation.y = Math.sin(clock.now * 0.7) * 0.6;
      parts.parrot.rotation.z = Math.max(0, Math.sin(clock.now * 1.7) - 0.6) * 0.4;
    },
  },
  prints: {
    place: 'zoo',
    name: 'Footprint table',
    label: 'Whose footprints?',
    at: [19.6, -2],
    build: models.printTable,
    solid: [[0, -0.1, 1.8, 1.4]],
    taps: [
      [0, 0.3, 0, 0.6],
      [0, 1, -0.7, 0.6],
    ],
  },
  stage: {
    place: 'bistro',
    name: 'Little stage',
    label: 'Sing at open mic',
    at: [-11.8, -0.9],
    build: models.openStage,
    solid: [[0, -0.6, 2.5, 1.6]],
    taps: [
      [0, 1.2, -0.8, 0.9],
      [0, 0.3, 0, 0.7],
    ],
    idle: ({ lamps }) => {
      lamps.forEach((lamp, i) =>
        lamp.scale.setScalar(0.8 + 0.3 * Math.max(0, Math.sin(clock.now * 2 + i * 1.6))),
      );
    },
  },
  flowers: {
    place: 'bistro',
    name: 'Flower cart',
    label: 'Pick a bouquet',
    at: [11.8, -1.3],
    build: models.flowerCart,
    solid: [[0, 0, 1.8, 1]],
    taps: [
      [0, 0.9, 0.1, 0.7],
      [0, 1.7, 0, 0.7],
    ],
  },
};

/** The parts that move, by stop. They are new each time a place is built. */
export const stopParts = {};

const stopsAt = (place) => Object.entries(STOPS).filter(([, stop]) => stop.place === place);

function buildStops(scenery, stops) {
  for (const [key, { at, build }] of stops) {
    const model = group();
    stopParts[key] = build(model);
    model.position.set(at[0], 0, at[1]);
    model.traverse((part) => (part.castShadow = true));
    mergeScenery(model);
    scenery.add(model);
  }
}

function addPlaceStops(outing, stops, solids) {
  outing.obs.push(...solids);
  const buildPlace = outing.mk;
  outing.mk = function (scenery) {
    buildPlace.call(this, scenery);
    buildStops(scenery, stops);
  };
}

/** The garden is always there and only changes with the season, unlike the places you travel to. */
function addGardenStops(outing, stops, solids) {
  const { get: otherSolids } = Object.getOwnPropertyDescriptor(outing, 'obs');
  Object.defineProperty(outing, 'obs', { get: () => [...otherSolids.call(outing), ...solids] });
  let shown = null;
  let shownSeason = -1;
  setScene.extend(
    (base) =>
      function () {
        base();
        if (!yardGroup.visible || shownSeason === season.index) return;
        if (shown) {
          yardGroup.remove(shown);
          disposeModel(shown);
        }
        shownSeason = season.index;
        shown = group();
        buildStops(shown, stops);
        yardGroup.add(shown);
      },
  );
}

function addStops(place) {
  const outing = OUTINGS[place];
  const stops = stopsAt(place);
  for (const [, { at, solid }] of stops) {
    const reach = solid.map(([x, , width]) => [at[0] + x - width / 2, at[0] + x + width / 2]).flat();
    outing.b.x0 = Math.min(outing.b.x0, Math.min(at[0], ...reach) - NEXT_TO_A_STOP);
    outing.b.x1 = Math.max(outing.b.x1, Math.max(at[0], ...reach) + NEXT_TO_A_STOP);
  }
  const solids = stops.flatMap(([, { at, solid }]) =>
    solid.map(([x, z, width, depth]) => [at[0] + x, at[1] + z, 0, width, depth]),
  );
  if (place === 'yard') addGardenStops(outing, stops, solids);
  else addPlaceStops(outing, stops, solids);
  if (place === 'park') outing.b.x0 = Math.min(outing.b.x0, STOPS.frisbee.at[0] + models.RINGS.at(-1) - 1);
  if (outing.grassReach) outing.grassReach = Math.max(outing.grassReach, outing.b.x1 + 1);
  const otherSpots = SPOTS_BY_PLACE[place];
  SPOTS_BY_PLACE[place] = () => [
    ...otherSpots(),
    ...stops.map(([key, { name, label, at, taps }]) => ({
      n: name,
      h: taps.map(([x, y, z, radius]) => [at[0] + x, y, at[1] + z, radius]),
      x: at[0],
      z: at[1],
      a: [
        [label, 2, startsActivity(key)],
        ['Sniff it', 2, startsSpotAction('sniffO')],
        ['Run circles', 0, startsSpotAction('circle')],
      ],
    })),
  ];
}

/** Runs once at start-up, after every place has been set up. */
export function setup() {
  for (const place of new Set(Object.values(STOPS).map((stop) => stop.place))) addStops(place);
  updateCritters.extend(
    (base) =>
      function (dt) {
        base(dt);
        if (session.place !== 'yard') return;
        for (const [key, stop] of stopsAt(session.outingKey)) if (stopParts[key]) stop.idle?.(stopParts[key]);
      },
  );
}
