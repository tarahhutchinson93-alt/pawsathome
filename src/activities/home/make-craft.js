/** Paw and nose print crafts: choose, dip, press, and keep what you made. */
import * as THREE from 'three';
import { celebrate, overTime, tapInTime, walkAllTheWay } from '../activity-kit.js';
import { borrowGuest } from '../cafe/cafe-kit.js';
import { ACTIVITIES } from './base-activities.js';
import { sound } from '../../audio/sound-effects.js';
import { CRAFT_TIMING } from '../../config/crafts.js';
import { REWARDS } from '../../config/rewards.js';
import { vec3 } from '../../core/helpers.js';
import { HALF_PI, seconds } from '../../core/units.js';
import { craftModel } from '../../crafts/craft-models.js';
import { ART_SIZE, craftTitle, designOf, drawCraft } from '../../crafts/designs.js';
import { hangOnWall, hasFurnitureSpot, standOnFurniture } from '../../crafts/display.js';
import { keepCraft, ownsShelf, showOnShelf } from '../../crafts/keepsakes.js';
import { saveGame } from '../../save/game-save.js';
import { pickOne } from '../outings/countryside-activities.js';
import { matte } from '../../engine/materials.js';
import { emitParticles } from '../../engine/particles.js';
import { scene } from '../../engine/renderer.js';
import { cylinder, group, roundedBox } from '../../engine/shapes.js';
import { wood } from '../../engine/surface-materials.js';
import { earnCoins } from '../../game/coins.js';
import { changeNeed, isNear, say } from '../../game/session.js';
import { flatten } from '../../house/room-builder.js';
import { petsHere } from '../../house/travel.js';
import { frameActivity } from '../../input/overview.js';
import { angleTo, setStatus } from '../../pets/behavior/furniture-use.js';
import { roamTo } from '../../pets/movement/personal-space.js';
import { writeDiary } from '../../pets/personality/nature.js';
import { releaseCrew } from '../../pets/social/park-regulars.js';
import { isPetFree, noseReach } from '../../pets/social/together.js';
import { holdPose, untilStill, walkTo } from '../../scripting/script-runner.js';
import { clock } from '../../state/clock.js';
import { craftOrder } from '../../state/craft-order.js';
import { closeCraftPanel, craftHelper, openCraftPanel } from '../../ui/craft-panel.js';

const PAPER = { x: 0, z: 0.75, size: 0.92 };
const TRAY = { x: 0, z: 0.05 };
const SHOWN_SCALE = 2.3;
const REACH = 0.52;
const STAND_BACK = 0.1;
const CROWDING = 1.2;
/** Below the full count, so the finishing touches wait for the end. */
const UNFINISHED = 0.5;
const BEHIND_PAPER = 0.4;
const POT_GAP = 0.36;
const ONLOOKERS = { x: 2.4, z: -0.4 };
const PRESS_SECONDS = { nose: 0.55, paw: 0.4 };
const VIEW = { width: 2.4, follow: 0.4 };
const STORED = 'It’s in storage: Decorate, then Crafts.';
const PRAISE = ['Oh, that is a good one.', 'Beautiful. Hold still…', 'And the finishing touch!'];

/** The board on the floor: paper that shows the picture so far, and little pots of paint. */
function layOutPaper(craft) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = ART_SIZE;
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  const paper = new THREE.Mesh(new THREE.PlaneGeometry(PAPER.size, PAPER.size), matte('#ffffff', { map }));
  paper.rotation.x = -HALF_PI;
  paper.position.y = 0.03;
  paper.receiveShadow = true;
  const board = group(
    roundedBox(PAPER.size + 0.12, 0.024, PAPER.size + 0.12, 0.01, wood('#c98d58'), 0, 0.012, 0),
    paper,
  );
  board.position.set(PAPER.x, 0.026, PAPER.z);
  craft.c.forEach((paint, i) => {
    const x = (i - (craft.c.length - 1) / 2) * POT_GAP + TRAY.x;
    board.add(
      cylinder(0.14, 0.12, 0.05, matte('#fffaf0'), x, 0.025, TRAY.z - PAPER.z, 26),
      cylinder(0.12, 0.12, 0.01, matte(paint), x, 0.05, TRAY.z - PAPER.z, 26),
    );
  });
  scene.add(board);
  const draw = (prints) => {
    const context = canvas.getContext('2d');
    context.fillStyle = craft.b;
    context.fillRect(0, 0, ART_SIZE, ART_SIZE);
    drawCraft(context, craft, prints);
    map.needsUpdate = true;
  };
  draw(0);
  const putAway = () => {
    scene.remove(board);
    flatten(board);
  };
  return { board, draw, putAway };
}

function* waitForChoice() {
  openCraftPanel();
  while (craftOrder.isOpen) yield seconds(0.1);
  return craftOrder.chosen;
}

/** Close enough for a paw to reach, without standing on the picture. */
const placeAtPaper = (pet, side) => PAPER.x + side * (REACH + noseReach(pet));

/** Sends curious onlookers a few steps back. */
function keepPaperClear(makers) {
  for (const other of petsHere())
    if (!makers.includes(other) && isPetFree(other) && isNear(other, PAPER.x, PAPER.z, CROWDING))
      roamTo(other, other.pos.x < PAPER.x ? -ONLOOKERS.x : ONLOOKERS.x, ONLOOKERS.z, false);
}

const sideOf = (pet) => (pet.pos.x < PAPER.x ? -1 : 1);

function* dip(pet, craft) {
  const isNose = craft.k === 'nose';
  const pot = vec3(TRAY.x, 0.08, TRAY.z);
  setStatus(pet, 'dipping in the paint');
  holdPose(pet, 'sit', angleTo(pet, pot), pot);
  yield* tapInTime(isNose ? 'Dip the nose' : 'Dip the paw', CRAFT_TIMING.dip);
  holdPose(pet, isNose ? 'sniff' : 'five', angleTo(pet, pot), pot);
  yield seconds(0.5);
  sound.splash();
  emitParticles('star', pot, 2, { z: 0.1 });
  yield seconds(0.5);
}

function* press(pet, craft) {
  const isNose = craft.k === 'nose';
  const target = vec3(PAPER.x, 0.05, PAPER.z);
  setStatus(pet, 'making a print');
  holdPose(pet, 'sit', angleTo(pet, target), target);
  const wasTapped = yield* tapInTime('Press!', CRAFT_TIMING.press);
  holdPose(pet, isNose ? 'sniff' : 'five', angleTo(pet, target), target);
  yield seconds(PRESS_SECONDS[craft.k]);
  sound.pop();
  sound.tone(300, 180, 0.12, 'sine', 0.12);
  return wasTapped;
}

function* showResult(pet, craft) {
  const model = craftModel(craft);
  model.position.set(PAPER.x, 0.06, PAPER.z);
  scene.add(model);
  try {
    sound.yay();
    emitParticles('star', vec3(PAPER.x, 0.6, PAPER.z), 8, { sp: 3 });
    yield* overTime(0.7, (progress) => model.scale.setScalar(0.1 + (SHOWN_SCALE - 0.1) * progress));
    holdPose(pet, 'sit', angleTo(pet, model.position), vec3(PAPER.x, 0.4, PAPER.z));
    pet.delight = 1;
    say(`${craftTitle(craft)}. It’s perfect!`);
    const start = clock.now;
    yield* overTime(4, () => (model.rotation.y = Math.sin((clock.now - start) * 1.6) * 0.55));
  } finally {
    scene.remove(model);
    flatten(model);
  }
}

/** Storage, unless you would like to see it right away. */
function* choosePlace(craft) {
  const places = [
    ['Hang it on the wall', () => hangOnWall(craft) && 'Up it goes! Move it under Decorate, Crafts.'],
    ['Put it on a shelf', () => standOnFurniture(craft) && 'It looks right at home there.'],
    ['Keepsake shelf', () => showOnShelf(craft) && 'On the keepsake shelf, for everyone to see.'],
    ['Keep it in storage', () => STORED],
  ].filter(([label]) =>
    label === 'Put it on a shelf' ? hasFurnitureSpot() : label !== 'Keepsake shelf' || ownsShelf(),
  );
  const choice = yield* pickOne(
    'Where should it go?',
    places.map(([label]) => label),
  );
  say(places[choice][1]() || `No free spot. ${STORED}`);
  saveGame();
}

export function* makeCraft(pet) {
  holdPose(pet, 'sit');
  let craft;
  try {
    craft = yield* waitForChoice();
  } finally {
    closeCraftPanel();
  }
  if (!craft) return;
  const helper = craft.n.length > 1 ? craftHelper() : null;
  const borrowed = helper && borrowGuest(helper);
  const paper = layOutPaper(craft);
  try {
    const viewWidth = VIEW.width + noseReach(pet) * 2;
    frameActivity(pet, () => [pet.pos.x * VIEW.follow, 0.35, PAPER.z - 0.1, viewWidth, 3.4, 0.55, 0]);
    const makers = [pet, helper].filter(Boolean);
    const side = sideOf(pet);
    if (helper) {
      helper.sideRollAngle = 0;
      helper.isDozing = false;
      walkTo(helper, placeAtPaper(helper, -side), PAPER.z - STAND_BACK, true);
    }
    yield* walkAllTheWay(pet, placeAtPaper(pet, side), PAPER.z - STAND_BACK);
    if (helper) yield untilStill(helper);
    makers.forEach((maker, i) =>
      maker.nudge(placeAtPaper(maker, i ? -side : side), PAPER.z - STAND_BACK, BEHIND_PAPER),
    );
    yield seconds(0.5);
    say(
      craft.k === 'nose' ? 'Pet-safe paint, and one very willing nose.' : 'Pet-safe paint is ready. Paws up!',
    );
    const { prints } = designOf(craft);
    const presses = Math.min(prints, CRAFT_TIMING.mostPresses);
    let onTime = 0;
    for (let i = 0; i < Math.max(presses, makers.length); i++) {
      const maker = makers[i % makers.length];
      keepPaperClear(makers);
      yield* dip(maker, craft);
      if (yield* press(maker, craft)) onTime++;
      const done = Math.ceil((prints * (i + 1)) / presses);
      paper.draw(done >= prints ? prints - UNFINISHED : done);
      say(PRAISE[i % PRAISE.length]);
      yield seconds(0.7);
      holdPose(maker, 'sit', maker.yaw, null);
    }
    keepPaperClear(makers);
    paper.draw(Infinity);
    emitParticles('heart', vec3(PAPER.x, 0.4, PAPER.z), 4);
    yield seconds(1.6);
    yield* showResult(pet, craft);
    keepCraft(craft);
    writeDiary(`We made a keepsake: ${craftTitle(craft)}.`);
    earnCoins(REWARDS.makeCraft.coins + onTime, 'craft', REWARDS.makeCraft.cooldownSeconds);
    saveGame();
    yield* choosePlace(craft);
    makers.forEach((maker) => changeNeed(maker, 'clean', -4));
    yield* celebrate(pet, 12);
  } finally {
    paper.putAway();
    if (borrowed) releaseCrew([borrowed]);
  }
}

/** Runs once at start-up, in the order listed in app/features.js. */
export function setup() {
  ACTIVITIES.craft = makeCraft;
}
