/**
 * Giving treats by hand. Treats never go in the bowl, and a full tummy still has room for one.
 */
import { hashString } from '../../audio/recorded-voices.js';
import { sound } from '../../audio/sound-effects.js';
import { TREATS, TREAT_LIMIT } from '../../config/treats.js';
import { lerp, vec3 } from '../../core/helpers.js';
import { chance, seconds } from '../../core/units.js';
import { matte } from '../../engine/materials.js';
import { emitParticles } from '../../engine/particles.js';
import { scene } from '../../engine/renderer.js';
import { cylinder, group, roundedBox, sphere } from '../../engine/shapes.js';
import { changeNeed, say } from '../../game/session.js';
import { petsHere } from '../../house/travel.js';
import { mouthAt, setStatus } from '../behavior/furniture-use.js';
import { discoverFavorite } from '../personality/nature.js';
import { angleToCamera, spotInFront } from '../personality/persona-habits.js';
import { saveGame, savedGame } from '../../save/game-save.js';
import {
  holdPose,
  playScript,
  scripts,
  stopPetScript,
  untilStill,
  walkTo,
} from '../../scripting/script-runner.js';
import { clock } from '../../state/clock.js';
import { session } from '../../state/session.js';
import { updateHud } from '../../ui/hud.js';

const BISCUIT_FOOD_INDEX = 2;
const TOSS_SECONDS = 0.6;
const CATCH_CHANCE = { dog: 0.75, cat: 0.5 };

const SHAPES = {
  bone: (m) =>
    group(
      roundedBox(0.09, 0.028, 0.03, 0.012, m, 0, 0, 0),
      ...[-1, 1].flatMap((end) =>
        [-1, 1].map((side) => sphere(0.02, m, end * 0.045, 0, side * 0.014, 1, 1, 1, 10)),
      ),
    ),
  cube: (m) => group(roundedBox(0.05, 0.05, 0.05, 0.012, m, 0, 0, 0)),
  chunk: (m) =>
    group(sphere(0.032, m, 0, 0, 0, 1.25, 0.8, 1, 10), sphere(0.024, m, 0.026, 0.008, 0, 1, 0.9, 1, 10)),
  fish: (m) =>
    group(sphere(0.03, m, 0, 0, 0, 1.6, 0.55, 0.8, 12), sphere(0.018, m, -0.05, 0, 0, 0.7, 0.4, 1.3, 8)),
  stick: (m) => {
    const stick = cylinder(0.017, 0.012, 0.17, m, 0, 0, 0, 10);
    stick.rotation.z = Math.PI / 2;
    return group(stick);
  },
  spoon: (m) => {
    const handle = cylinder(0.008, 0.008, 0.18, matte('#cfd6dc'), 0.1, 0, 0, 8);
    handle.rotation.z = Math.PI / 2;
    return group(handle, sphere(0.032, m, 0, 0.008, 0, 1.2, 0.7, 1, 12));
  },
  cake: (m) => {
    const top = sphere(0.045, m, 0, 0.03, 0, 1, 0.75, 1, 14);
    return group(
      cylinder(0.045, 0.034, 0.05, matte('#c98d58'), 0, 0, 0, 14),
      top,
      sphere(0.012, matte('#e0564c'), 0, 0.07, 0),
    );
  },
};

/** A small model of a treat, from its `shape` and `color`. */
export const treatModel = ({ shape, color }) => SHAPES[shape](matte(color));

const speciesOf = (pet) => (pet.model.cat ? 'cat' : 'dog');

export const treatsFor = (pet) =>
  TREATS.filter((treat) => !treat.species || treat.species === speciesOf(pet));

/** Every pet quietly prefers one treat, and always the same one. */
export function favoriteTreatOf(pet) {
  const options = treatsFor(pet);
  return options[hashString(pet.data) % options.length];
}

function recentTreats(pet) {
  pet.treatTimes = (pet.treatTimes ?? []).filter((time) => clock.now - time < TREAT_LIMIT.withinSeconds);
  return pet.treatTimes;
}

function* tossTreat(pet, mesh) {
  const from = mesh.position.clone();
  const isCaught = chance(CATCH_CHANCE[speciesOf(pet)]);
  const to = isCaught ? mouthAt(pet) : vec3(pet.pos.x + 0.25, 0.03, pet.pos.z + 0.4);
  if (isCaught) pet.hop(0.18);
  for (let time = 0; time < TOSS_SECONDS; time += clock.frameSeconds) {
    const progress = time / TOSS_SECONDS;
    mesh.position.lerpVectors(from, to, progress);
    mesh.position.y += Math.sin(progress * Math.PI) * 0.35;
    mesh.rotation.x += clock.frameSeconds * 12;
    yield seconds(0);
  }
  if (!isCaught) {
    holdPose(pet, 'sniff', angleToCamera(pet), mesh.position);
    yield seconds(0.7);
  }
}

/** Lowers the treat to the mouth and keeps it there while it is enjoyed. */
function* bringToMouth(pet, mesh, duration) {
  const from = mesh.position.clone();
  for (let time = 0; time < duration; time += clock.frameSeconds) {
    mesh.position.lerpVectors(from, mouthAt(pet), Math.min(1, time / duration));
    yield seconds(0);
  }
}

function* eatTreat(pet, treat, mesh) {
  const isSlow = treat.style === 'chew' || treat.style === 'lick';
  if (treat.style === 'chew') holdPose(pet, 'gnaw', angleToCamera(pet) + 0.5);
  if (treat.style === 'lick') holdPose(pet, 'lick', angleToCamera(pet));
  const duration = isSlow ? 4 : 0.9;
  let nextBite = 0;
  for (let time = 0; time < duration; time += clock.frameSeconds) {
    mesh.position.copy(mouthAt(pet));
    mesh.scale.setScalar(lerp(1, 0.15, time / duration));
    if ((nextBite -= clock.frameSeconds) < 0) {
      nextBite = 0.3;
      pet.open(0.16);
      if (treat.style !== 'lick') sound.crunch();
    }
    yield seconds(0);
  }
  mesh.visible = false;
}

function* enjoyTreat(pet, treat, mesh) {
  setStatus(pet, 'getting a treat');
  const [x, z] = spotInFront(pet);
  walkTo(pet, x, z, true);
  yield untilStill(pet);
  const head = pet.headPos();
  mesh.position.set(pet.pos.x, head.y + 0.4 * pet.root.scale.x + 0.1, pet.pos.z + 0.42);
  scene.add(mesh);
  holdPose(pet, 'sit', angleToCamera(pet), mesh.position);
  pet.delight = 0.5;
  yield seconds(0.8);
  if (treat.style === 'toss') yield* tossTreat(pet, mesh);
  else yield* bringToMouth(pet, mesh, 0.45);
  yield* eatTreat(pet, treat, mesh);

  changeNeed(pet, 'food', treat.food);
  changeNeed(pet, 'joy', treat.joy);
  if (treat.clean) changeNeed(pet, 'clean', treat.clean);
  holdPose(pet, 'sit', angleToCamera(pet));
  pet.delight = 1;
  emitParticles('heart', pet.headPos(), 3);
  const isFavorite = favoriteTreatOf(pet) === treat;
  if (isFavorite) discoverFavorite(pet, 'treat', treat.name.toLowerCase());
  if (treat.key === 'biscuit' && pet.data.fav.food === BISCUIT_FOOD_INDEX)
    discoverFavorite(pet, 'food', 'biscuit treats');
  if (
    pet === session.selectedPet &&
    !scripts.some((script) => script.key === 'treat' && !script.ps.includes(pet))
  ) {
    say(
      isFavorite
        ? `${pet.data.name}’s absolute favorite!`
        : `${pet.data.name} says thank you for the ${treat.name.toLowerCase()}.`,
    );
  }
  saveGame();
  updateHud();
  yield seconds(1.4);
}

function startTreat(pet, treat) {
  stopPetScript(pet);
  const mesh = treatModel(treat);
  recentTreats(pet).push(clock.now);
  playScript([pet], enjoyTreat(pet, treat, mesh), () => {
    scene.remove(mesh);
    mesh.traverse((part) => part.geometry?.dispose());
  }).key = 'treat';
}

const isBusy = (pet) => ['bath', 'eat'].includes(pet.activity) || pet.script?.key === 'treat' || pet.leapArc;

function pay(price) {
  if (savedGame.coins < price) {
    say(`That costs ${price} coins. Tap Earn at the top to see how to get more.`);
    return false;
  }
  savedGame.coins -= price;
  sound.pop();
  updateHud();
  return true;
}

export function giveTreat(treat) {
  const pet = session.selectedPet;
  if (!pet) return;
  const { name } = pet.data;
  if (isBusy(pet)) return say(`${name} is still busy with the last one.`);
  if (recentTreats(pet).length >= TREAT_LIMIT.count) {
    return say(`${name} has had plenty of treats for now. How about a game?`);
  }
  if (pay(treat.price)) startTreat(pet, treat);
}

/** One each for every pet here, all at once. Everyone gets something they like. */
export function treatEveryone() {
  const guestsOfHonor = petsHere().filter(
    (pet) => !isBusy(pet) && recentTreats(pet).length < TREAT_LIMIT.count,
  );
  if (!guestsOfHonor.length) return say('Everybody has had plenty of treats for now.');
  const total = guestsOfHonor.reduce((sum, pet) => sum + favoriteOrBiscuit(pet).price, 0);
  if (!pay(total)) return;
  guestsOfHonor.forEach((pet) => startTreat(pet, favoriteOrBiscuit(pet)));
  say(`Treats for everybody! ${total} coins, and a lot of wagging.`);
}

/** Their favorite once you have found it, a biscuit until then. */
const favoriteOrBiscuit = (pet) => (pet.data.found?.treat ? favoriteTreatOf(pet) : TREATS[0]);
