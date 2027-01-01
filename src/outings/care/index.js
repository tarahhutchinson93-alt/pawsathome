/** Two indoor day trips for looking after pets: a grooming salon and a vet clinic. */
import { groomLabel } from '../../pets/care/coat-type.js';
import * as THREE from 'three';
import {
  CARE_ROOM,
  DOCTOR,
  GROOMER,
  SALON,
  SALON_SOLID,
  STOOL_HEIGHT,
  VET,
  VET_SOLID,
} from '../../config/care-visits.js';
import { CAFE_REGULARS } from '../../config/cafe.js';
import { randomBetween } from '../../core/helpers.js';
import { mergeScenery } from '../../engine/merge-scenery.js';
import { IS_NIGHT } from '../../engine/renderer.js';
import { petsHere } from '../../house/travel.js';
import { SPOTS_BY_PLACE, startsActivity, startsSpotAction } from '../../input/tap-targets.js';
import { Pet } from '../../pets/pet.js';
import { holdPose } from '../../scripting/script-runner.js';
import { clock } from '../../state/clock.js';
import { session } from '../../state/session.js';
import { careRooms } from '../../state/care-rooms.js';
import { OUTINGS, inviteGuests, updateCritters } from '../destinations.js';
import { inviteRegulars } from '../invite-regulars.js';
import { buildSalon } from './salon-models.js';
import { buildClinic, stethoscope } from './vet-models.js';

const STAFF_NEEDS = { food: 90, water: 90, clean: 95, joy: 95, energy: 95 };
/** Where each helper sits: behind their table, facing you. */
const STAFF_SEATS = { salon: [1.75, -3.25], vet: [-5, -3.7] };
const NOTICES_WITHIN = 3.5;
const WAITING_GUESTS = 2;
const FISH = { reach: 0.38, speed: 0.6 };

/** A helper is part of the scenery: always there, never asked to do anything else. */
function hire(g, who, wear, [x, z], y) {
  const helper = new Pet({ ...who, ...STAFF_NEEDS, tr: {}, wear, loc: who.place });
  helper.pos.set(x, y, z);
  helper.free = true;
  helper.yaw = helper.wantYaw = 0;
  holdPose(helper, 'sit', 0, null);
  g.add(helper.root);
  return helper;
}

function buildSalonPlace(g) {
  const room = new THREE.Group();
  buildSalon(room);
  // nothing in here moves, so it can be joined together and there is little to draw
  g.add(mergeScenery(room));
  careRooms.groomer = hire(
    g,
    { ...GROOMER, place: 'salon' },
    { body: { id: 'apron', c: 1 } },
    STAFF_SEATS.salon,
    0,
  );
}

function buildVetPlace(g) {
  const room = new THREE.Group();
  const { screen, fish } = buildClinic(room);
  // the screen and the fish change, so they stay as they are
  g.add(room);
  careRooms.screen = screen;
  careRooms.fish = fish;
  careRooms.doctor = hire(
    g,
    { ...DOCTOR, place: 'vet' },
    { face: { id: 'square', c: 0 } },
    STAFF_SEATS.vet,
    STOOL_HEIGHT,
  );
  const scope = stethoscope();
  scope.position.set(0, 0.02, 0.04);
  careRooms.doctor.bones.neck.add(scope);
}

const place = (name, about, hi, sky, build, obstacles) => ({
  n: name,
  d: about,
  hi,
  sky: IS_NIGHT ? '#54599a' : sky,
  keepsSky: true,
  indoors: true,
  fog: 14,
  far: 36,
  b: {
    x0: -CARE_ROOM.halfWidth + 0.5,
    x1: CARE_ROOM.halfWidth - 0.5,
    z0: CARE_ROOM.backZ,
    z1: CARE_ROOM.frontZ,
  },
  grassReach: 0,
  obs: obstacles,
  crit: [],
  mk: build,
});

const spot = (n, x, z, tapHeight, radius, actions) => ({
  n,
  h: [[x, tapHeight, z, radius]],
  x,
  z: z + 0.9,
  a: actions.map(([label, key]) => [groomLabel(key, session.selectedPet, label), 2, startsActivity(key)]),
});

const salonSpots = () => [
  spot('Bath tub', SALON.tub.x, SALON.tub.z, 0.3, 1, [
    ['Bubble bath', 'spabath'],
    ['Full spa day', 'spaday'],
  ]),
  spot('Grooming table', SALON.table.x, SALON.table.z, 0.5, 0.9, [
    ['Brush out', 'spabrush'],
    ['Paw balm', 'spapaws'],
    ['Ear cleaning', 'spaears'],
    ['Blow dry', 'spadry'],
    ['Nail trim', 'spanails'],
    ['Haircut', 'spatrim'],
  ]),
  spot('Mirror chair', SALON.chair.x, SALON.chair.z, 0.4, 0.8, [['Finishing spritz', 'spabows']]),
  {
    n: 'Bottle shelf',
    h: [[SALON.shelf.x, 1.4, SALON.shelf.z, 0.8]],
    x: SALON.shelf.x,
    z: -2.6,
    a: [['Sniff the shampoos', 2, startsSpotAction('lookup')]],
  },
];

const vetSpots = () => [
  spot('Front desk', VET.desk.x, VET.desk.z, 0.9, 0.9, [
    ['Check in', 'vethello'],
    ['Read my health chart', 'vetchart'],
    ['Pet care quiz', 'vetquiz'],
  ]),
  spot('Scale', VET.scale.x, VET.scale.z, 0.3, 0.75, [['Weigh in', 'vetweigh']]),
  spot('Exam table', VET.table.x, VET.table.z, 0.5, 0.9, [
    ['Treat what’s wrong', 'vettreat'],
    ['Checkup', 'vetcheck'],
    ['Booster and sticker', 'vetboost'],
    ['Tooth brushing', 'vetteeth'],
    ['Help the doctor', 'vethelp'],
  ]),
  spot('X-ray screen', VET.xray.x, VET.xray.z, 1.35, 0.8, [['X-ray peek', 'vetxray']]),
  {
    n: 'Fish tank',
    h: [[VET.tank.x, 0.8, VET.tank.z, 0.6]],
    x: VET.tank.x - 1,
    z: VET.tank.z,
    a: [['Watch the fish', 2, startsSpotAction('watchO')]],
  },
];

/** The helper looks at whoever is nearest, and the fish swim to and fro. */
function updateRoom(dt) {
  if (session.place !== 'yard') return;
  const helper =
    session.outingKey === 'salon' ? careRooms.groomer : session.outingKey === 'vet' ? careRooms.doctor : null;
  if (!helper) return;
  const guest = session.selectedPet;
  const isCloseBy = guest && Math.abs(guest.pos.x - helper.pos.x) < NOTICES_WITHIN;
  helper.look = isCloseBy ? guest.headPos() : null;
  helper.wag = clock.now < careRooms.cheersUntil ? 1 : 0.3;
  helper.t = 99;
  helper.update(dt, clock.now);
  if (session.outingKey !== 'vet') return;
  careRooms.fish.forEach((fish, i) => {
    const swim = clock.now * FISH.speed + i * 2;
    fish.position.x = Math.sin(swim) * FISH.reach;
    fish.rotation.y = Math.cos(swim) > 0 ? 0 : Math.PI;
  });
}

/** Runs once at start-up, in the order listed in app/features.js. */
export function setup() {
  OUTINGS.salon = place(
    'Grooming salon',
    'Bubble baths, blow dries, nail trims and haircuts with Coco',
    'Bubbles & Bows! Coco has the warm towels ready.',
    '#f7d3dd',
    buildSalonPlace,
    SALON_SOLID,
  );
  OUTINGS.vet = place(
    'Vet clinic',
    'Weigh-ins, gentle checkups and X-ray peeks with Dr. Maple',
    'Little Paws Clinic. Dr. Maple has treats in every pocket.',
    '#cfeae6',
    buildVetPlace,
    VET_SOLID,
  );
  SPOTS_BY_PLACE.salon = salonSpots;
  SPOTS_BY_PLACE.vet = vetSpots;
  updateCritters.extend(
    (base) =>
      function (dt) {
        base(dt);
        updateRoom(dt);
      },
  );
  inviteGuests.extend(
    (base) =>
      function () {
        base();
        if (session.place !== 'yard' || !['salon', 'vet'].includes(session.outingKey)) return;
        // a full house gets one other patient or customer, a quiet one gets two
        const own = petsHere().filter((pet) => !pet.isVisitor).length;
        inviteRegulars(CAFE_REGULARS, own > WAITING_GUESTS + 1 ? 1 : WAITING_GUESTS, {
          area: { x0: -4, x1: 4, z0: 0.6, z1: randomBetween(2, 1.6) },
        });
      },
  );
}
