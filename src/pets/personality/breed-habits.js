/**
 * Breed habits you will see around the house
 */
import { sound } from '../../audio/sound-effects.js';
import { speak } from '../../audio/voices.js';
import { randomBetween } from '../../core/helpers.js';
import { chance, seconds } from '../../core/units.js';
import { emitParticles } from '../../engine/particles.js';
import { camera3d } from '../../engine/renderer.js';
import { changeNeed, say } from '../../game/session.js';
import { ITEM_ACTIONS } from '../../house/object-actions.js';
import { freeCell, walkableBounds } from '../../house/pathfinding.js';
import { doorAt } from '../../house/travel.js';
import { stageNow } from '../behavior/decisions.js';
import { SOLO_HABITS, playSolo, setStatus, useItem } from '../behavior/furniture-use.js';
import { seniorAmount } from '../growth/life-stages.js';
import { drive } from './breed-drives.js';
import { burrowyAlone } from './burrowy-alone.js';
import { fetchyAlone } from './fetchy-alone.js';
import { herdTheFamily } from './herd-the-family.js';
import { howlyAlone } from './howly-alone.js';
import { huntqAlone } from './huntq-alone.js';
import { noseyAlone } from './nosey-alone.js';
import { angleToCamera, naturalChoices, spotInFront } from './persona-habits.js';
import { holdPose, untilStill, walkTo } from '../../scripting/script-runner.js';
import { roomState } from '../../state/room-state.js';
import { session } from '../../state/session.js';

const moreSoloHabits = {
  herdy: herdTheFamily,
  fetchy: fetchyAlone,
  nosey: noseyAlone,
  burrowy: burrowyAlone,
  *sprinty(p) {
    const b = walkableBounds();
    setStatus(p, 'going very, very fast');
    for (let i = 0; i < 5; i++) {
      const q = freeCell(i % 2 ? b.x0 + 0.4 : b.x1 - 0.4, randomBetween(b.z1, b.z0 + 0.8));
      walkTo(p, q[0], q[1], true);
      yield untilStill(p);
    }
    holdPose(p, 'bow', angleToCamera(p), camera3d.position);
    p.wiggleTimer = 0.7;
    yield seconds(0.8);
    holdPose(p, 'lie', angleToCamera(p));
    p.wag = 1;
    if (p === session.selectedPet) {
      say('Zero to blur in one second. ' + p.data.name + ' is done for the day.');
    }
    changeNeed(p, 'joy', 11);
    changeNeed(p, 'energy', -7);
    yield seconds(3);
  },
  *sentry(p) {
    const d = doorAt();
    const q = freeCell(d[0] - 0.5, d[1]);
    walkTo(p, q[0], q[1]);
    yield untilStill(p);
    setStatus(p, 'on guard at the door');
    holdPose(p, 'sit', Math.PI / 2, null);
    yield seconds(3);
    holdPose(p, 'snoop', Math.PI / 2);
    yield seconds(1);
    if (chance(0.6)) {
      holdPose(p, 'stand', Math.PI / 2);
      p.open(0.25);
      speak(p, 'alert');
      yield seconds(1.3);
    }
    holdPose(p, 'lie', Math.PI / 2);
    yield seconds(4);
    if (p === session.selectedPet) {
      say('All clear. ' + p.data.name + ' checked twice.');
    }
    changeNeed(p, 'joy', 6);
  },
  *lapcuddle(pet) {
    const q = spotInFront(pet);
    walkTo(pet, q[0], q[1]);
    yield untilStill(pet);
    setStatus(pet, 'staying close to you');
    holdPose(pet, 'sit', angleToCamera(pet), camera3d.position);
    pet.delight = 0.5;
    yield seconds(2);
    pet.slowBlink();
    holdPose(pet, 'lie', angleToCamera(pet), camera3d.position);
    yield seconds(2);
    holdPose(pet, 'chin', angleToCamera(pet));
    if (pet.model.cat) {
      sound.purr();
    }
    emitParticles('heart', pet.headPos(), 1);
    yield seconds(7);
    changeNeed(pet, 'joy', 9);
  },
  huntq: huntqAlone,
  howly: howlyAlone,
};

function extendNaturalChoices(base) {
  return function (pet, add) {
    base(pet, add);
    const D = drive(pet.data);
    const e = pet.data.energy;
    const ok = seniorAmount(pet.data);
    const c = pet.model.cat;
    const y = session.place === 'yard';
    const go = (k) => () => playSolo(pet, k);
    const busy = !!stageNow();
    if (e < 24 || pet.isDozing) {
      return;
    }
    const act = 1 - 0.75 * ok;
    if (D.herd > 0.35 && !busy) {
      add(1.7 * D.herd * act, 'herdy', go('herdy'));
    }
    if (D.fetch > 0.4) {
      add(1.35 * D.fetch * act, 'fetchy', go('fetchy'));
    }
    if (D.nose > 0.4) {
      add(1.6 * D.nose, 'nosey', go('nosey'));
    }
    if (D.dig > 0.4) {
      add(1.3 * D.dig * act * (y ? 1.5 : 1), 'burrowy', go('burrowy'));
    }
    if (D.run > 0.5 && e > 45 && !busy) {
      add(1.3 * D.run * act * (y ? 1.6 : 1), 'sprinty', go('sprinty'));
    }
    if (D.guard > 0.4 && !y) {
      add(1.35 * D.guard, 'sentry', go('sentry'));
    }
    if (D.lap > 0.45) {
      add((pet === session.selectedPet ? 1.6 : 0.9) * D.lap, 'lapcuddle', go('lapcuddle'));
    }
    if (D.hunt > 0.4) {
      add(1.25 * D.hunt * act, 'huntq', go('huntq'));
    }
    if (D.talk > 0.55) {
      add(0.75 * D.talk, 'howly', go('howly'));
    }
    if (D.climb > 0.5 && !y) {
      for (const k of ['tower', 'shelf', 'perch', 'steps']) {
        const i = roomState.items.find((q) => q.k === k && !q.busy);
        if (i && c) {
          add(1.1 * D.climb * act, k, () => useItem(pet, i, true));
        }
      }
    }
    if (D.water > 0.5) {
      const i = !y && roomState.items.find((q) => q.k === 'fountain' && !q.busy);
      if (i && ITEM_ACTIONS.paddle) {
        add(1.1 * D.water, 'fountain', () => useItem(pet, i, true, 0, ITEM_ACTIONS.paddle));
      }
    }
    if (y && session.outingKey === 'farm' && !busy && pet.isVisitor) {
      add(1.5, 'herdy', go('herdy'));
    }
  };
}
/** Runs once at start-up, in the order listed in app/features.js. */
export function setup() {
  Object.assign(SOLO_HABITS, moreSoloHabits);
  naturalChoices.extend(extendNaturalChoices);
}
