/**
 * Now and then a pet needs a groom, or picks up a small trouble for the vet to put right. This keeps
 * track of it, shows it on the pet, and acts out the symptoms.
 */
import { AILMENTS, CARE_SCHEDULE } from '../../config/care-needs.js';
import { sound } from '../../audio/sound-effects.js';
import { sneeze } from '../../audio/voices.js';
import { pick, randomBetween, vec3 } from '../../core/helpers.js';
import { updateCamera } from '../../engine/camera.js';
import { emitParticles } from '../../engine/particles.js';
import { petsHere, ownPets } from '../../house/travel.js';
import { bandage, headBow, knot } from '../../outings/care/care-looks-models.js';
import { saveGame, savedGame } from '../../save/game-save.js';
import { session } from '../../state/session.js';
import { startIdle } from '../behavior/decisions.js';
import { writeDiary } from '../personality/nature.js';

/** Knots are seated by looking in at the body from this many radii away. */
const FROM_OUTSIDE = 4;
const SYMPTOM_EVERY = [7, 14];
const HISTORY_KEPT = 6;
/** Where knots cling: [along the back 0–1, side, height], in body sizes. */
const KNOT_SPOTS = [
  [0.25, 0.95, 0.45],
  [0.55, -0.9, 0.6],
  [0.75, 0.8, 0.75],
];

/** Notes the salon and the clinic keep on each pet. */
export function chartOf(pet) {
  const health = (pet.data.health ??= {});
  health.weights ??= [];
  health.history ??= [];
  return health;
}

export const ailmentOf = (pet) => AILMENTS[pet.data.health?.ail] ?? null;

export const needsGroom = (pet) =>
  (pet.data.health?.groom ?? 0) > CARE_SCHEDULE.groomAfter || pet.data.clean < CARE_SCHEDULE.dirtyBelow;

export function markGroomed(pet) {
  chartOf(pet).groom = 0;
}

export const today = () => new Date().toLocaleDateString(undefined, { month: 'short', day: 'numeric' });

export function fallIll(pet, key = pick(Object.keys(AILMENTS))) {
  chartOf(pet).ail = key;
  writeDiary(`${pet.data.name} ${AILMENTS[key].notice}.`);
  saveGame();
}

export function cure(pet) {
  const health = chartOf(pet);
  if (!health.ail) return;
  health.history = [...health.history, [today(), AILMENTS[health.ail].name]].slice(-HISTORY_KEPT);
  if (health.ail === 'paw') health.bandage = CARE_SCHEDULE.bandageStays;
  delete health.ail;
  saveGame();
}

/** Surprise troubles can be switched off at the clinic’s front desk. */
export const troublesAreOff = () => !!savedGame.care.off;

export function setTroublesOff(isOff) {
  savedGame.care.off = isOff;
  saveGame();
}

function countTheTime(dt) {
  const pets = ownPets();
  for (const pet of pets) {
    const health = chartOf(pet);
    health.groom = (health.groom ?? 0) + dt;
    for (const timer of ['bandage', 'bowFor']) {
      if (health[timer] > 0) health[timer] -= dt;
    }
  }
  const care = savedGame.care;
  care.wait ??= randomBetween(CARE_SCHEDULE.firstTrouble[1], CARE_SCHEDULE.firstTrouble[0]);
  // one patient at a time is plenty
  if (care.off || pets.some(ailmentOf)) return;
  care.wait -= dt;
  const well = petsHere().filter((pet) => !pet.isVisitor && !pet.script);
  if (care.wait > 0 || !well.length) return;
  care.wait = randomBetween(CARE_SCHEDULE.nextTrouble[1], CARE_SCHEDULE.nextTrouble[0]);
  fallIll(pick(well));
}

const nose = (pet) => pet.headPos().add(vec3(Math.sin(pet.yaw) * 0.2, -0.1, Math.cos(pet.yaw) * 0.2));

const SYMPTOMS = {
  sniffles(pet) {
    sneeze(pet);
    emitParticles('drop', nose(pet), 4, { z: 0.08, g: 2 });
    pet.hop(0.05);
  },
  ear(pet) {
    startIdle(pet, 'scratch', 2.5);
    pet.headTiltTimer = 2.5;
    pet.headTiltAngle = 0.4;
  },
  paw(pet) {
    startIdle(pet, 'sit', 3);
    pet.headTiltTimer = 2;
    pet.headTiltAngle = -0.25;
  },
  tummy(pet) {
    startIdle(pet, 'lie', 5);
    sound.tone(95, 60, 0.5, 'sawtooth', 0.04);
  },
  tooth(pet) {
    pet.open(0.5);
    pet.headTiltTimer = 2;
    pet.headTiltAngle = 0.34;
  },
};

/** What should be showing on this pet right now. */
function looksFor(pet) {
  const health = pet.data.health ?? {};
  return {
    bandage: health.bandage > 0,
    knots: pet.isBeingDetangled ?? (!pet.isVisitor && needsGroom(pet) ? KNOT_SPOTS.length : 0),
    bow: health.bowFor > 0 ? health.bow : null,
  };
}

function dressWithLooks(pet) {
  const looks = looksFor(pet);
  const key = JSON.stringify(looks);
  if (pet.careLooks?.key === key) return;
  pet.careLooks?.parts.forEach((part) => {
    part.removeFromParent();
    part.traverse((piece) => piece.geometry?.dispose());
  });
  const M = pet.model;
  const parts = [];
  if (looks.bandage) parts.push(pet.at('fLp', bandage(M), vec3(...M.B.fLp)));
  for (const [u, side, height] of KNOT_SPOTS.slice(0, looks.knots)) {
    const [y, z] = [M.H + height * M.Rb, (u - 0.5) * M.L];
    const skin = M.surf([side * M.Rb * FROM_OUTSIDE, y, z], [-side, 0, 0]);
    parts.push(pet.at('chest', knot(M, skin, side), vec3(skin.x + side * M.fl * 0.4, skin.y, skin.z)));
  }
  if (looks.bow) {
    const [x, y, z] = M.hc;
    const top = M.surf([x + M.hs * 0.55, y + M.hs * 4, z], [0, -1, 0]);
    parts.push(pet.at('head', headBow(M.hs, looks.bow), vec3(top.x, top.y + M.fl, top.z)));
  }
  pet.careLooks = { key, parts };
}

function actOut(pet, dt) {
  const ailment = ailmentOf(pet);
  pet.sore = pet.data.health?.ail === 'paw';
  pet.ailPace = ailment?.pace ?? 1;
  if (!ailment || pet.script || pet.activity !== 'idle' || pet.free) return;
  pet.symptomIn = (pet.symptomIn ?? randomBetween(4, 2)) - dt;
  if (pet.symptomIn > 0) return;
  pet.symptomIn = randomBetween(SYMPTOM_EVERY[1], SYMPTOM_EVERY[0]);
  SYMPTOMS[pet.data.health.ail](pet);
}

function tick(dt) {
  if (session.mode !== 'play' || !dt) return;
  savedGame.care ??= {};
  countTheTime(dt);
  for (const pet of petsHere()) {
    actOut(pet, dt);
    dressWithLooks(pet);
  }
}

/** Runs once at start-up, in the order listed in app/features.js. */
export function setup() {
  updateCamera.extend(
    (base) =>
      function (dt, isInstant) {
        base(dt, isInstant);
        if (!isInstant) tick(dt);
      },
  );
}
