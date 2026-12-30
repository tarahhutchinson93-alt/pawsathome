/**
 * Growing
 */
import { clamp, lerp } from '../../core/helpers.js';
import { scene } from '../../engine/renderer.js';
import { pets, say } from '../../game/session.js';
import { birthdayName, showBirthdayButton } from './birthdays.js';
import { monthsPerHour, petScale, seniorAmount } from './life-stages.js';
import { writeDiary } from '../personality/nature.js';
import { Pet } from '../pet.js';
import { saveGame } from '../../save/game-save.js';
import { adoption } from '../../state/adoption.js';
import { lookalike } from '../../state/lookalike.js';
import { session } from '../../state/session.js';

export function rebuildPet(pet) {
  const i = pets.indexOf(pet);
  const n = new Pet(pet.data);
  n.pos.copy(pet.pos);
  n.yaw = n.wantYaw = pet.yaw;
  n.loc = pet.loc;
  n.lab = '';
  scene.add(n.root);
  pet.remove();
  pets[i] = n;
  if (session.selectedPet === pet) {
    session.selectedPet = n;
  }
  n.set('idle', {
    t: 3,
    pose: 'sit',
  });
  return n;
}

export const needsAdultScale = (p) =>
  (p === session.closetPet && session.mode === 'closet') || (p === adoption.previewPet && lookalike.brush)
    ? 1.02
    : p === adoption.previewPet
      ? lerp(1, petScale(p.data), 0.75)
      : petScale(p.data);

export function updateAging(dt) {
  for (const pet of pets) {
    const z = needsAdultScale(pet);
    if (Math.abs(pet.root.scale.x - z) > 0.0005) {
      pet.root.scale.setScalar(z);
    }
    if (pet.isVisitor || pet.data.due) {
      continue;
    }
    pet.data.age += (monthsPerHour(pet.data) * dt) / 3600;
    if (pet.data.age >= pet.data.nb) {
      pet.data.age = pet.data.nb;
      pet.data.due = 1;
      writeDiary('It’s ' + pet.data.name + '’s ' + birthdayName(pet.data) + '!');
      saveGame();
      showBirthdayButton();
      if (session.mode === 'play') {
        say('It’s ' + pet.data.name + '’s ' + birthdayName(pet.data) + '!');
      }
    }
  }
  if (adoption.previewPet) {
    adoption.previewPet.root.scale.setScalar(needsAdultScale(adoption.previewPet));
  }
}

export const voicePitch = (pet) =>
  clamp((0.95 / pet.root.scale.x) ** 0.75, 0.78, 1.75) * (1 - 0.1 * seniorAmount(pet.data));
