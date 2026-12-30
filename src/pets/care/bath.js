import { sound } from '../../audio/sound-effects.js';
import { REWARDS } from '../../config/rewards.js';
import { randomBetween, vec3 } from '../../core/helpers.js';
import { chance } from '../../core/units.js';
import { matte } from '../../engine/materials.js';
import { emitParticles, particleMaterials } from '../../engine/particles.js';
import { sphere } from '../../engine/shapes.js';
import { earnCoins } from '../../game/coins.js';
import { changeNeed, isNear, pets, say } from '../../game/session.js';
import { petsHere } from '../../house/travel.js';
import { roamTo } from '../movement/personal-space.js';
import { saveGame } from '../../save/game-save.js';
import { finishScript, scripts, stopPetScript } from '../../scripting/script-runner.js';
import { clock } from '../../state/clock.js';
import { props } from '../../state/props.js';
import { session } from '../../state/session.js';
import { setMenu, setTool } from '../../ui/toolbar.js';

export function startBath() {
  const pet = session.selectedPet;
  if (!pet) {
    return;
  }
  for (const s of [...scripts]) {
    if (s.stage) {
      finishScript(s);
    }
  }
  stopPetScript(pet);
  pet.leapArc = null;
  petsHere().forEach(
    (other) =>
      other !== pet &&
      !other.script &&
      isNear(other, 0, 0.9, 1.4) &&
      roamTo(other, other.pos.x < 0 ? -2.2 : 2.2, 1, true),
  );
  pet.activity = 'bath';
  pet.pose = 'stand';
  pet.free = true;
  pet.busy = 0;
  pet.onEat = null;
  pet.leap(0, 0.02, 0.92, (other) => {
    other.wantYaw = 0.75;
  });
  pet.undress(true);
  props.tub.visible = true;
  sound.splash();
  emitParticles('bub', vec3(0, 0.5, 1), 10, {
    sp: 4,
  });
  foamCount = 0;
  setTool('soap');
}

export let foamCount = 0;

export function endBath() {
  const p = pets.find((other) => other.activity === 'bath');
  if (p) {
    p.foam.forEach((f) => f.parent && f.parent.remove(f));
    p.foam = [];
    p.undress(false);
    p.set('idle', {
      t: 2,
    });
    p.leap(0.3, 0, 1.75, (q) => {
      q.free = false;
    });
  }
  props.tub.visible = false;
}

export function scrub(pet, h, dt) {
  if (session.tool === 'soap') {
    if (pet.activity !== 'bath') {
      return;
    }
    if (pet.foam.length < 46 && chance(dt * 26)) {
      const f = sphere(
        randomBetween(0.085, 0.045),
        particleMaterials.fm ||
          (particleMaterials.fm = matte('#fff', {
            emissive: '#cfe8f2',
            emissiveIntensity: 0.25,
          })),
        0,
        0,
        0,
        1,
        1,
        1,
        10,
      );
      const q = h.p
        .clone()
        .add(vec3(randomBetween(0.09, -0.09), randomBetween(0.09, -0.09), randomBetween(0.05, -0.03)));
      pet.bones[h.b].worldToLocal(q);
      f.position.copy(q);
      pet.bones[h.b].add(f);
      pet.foam.push(f);
      foamCount++;
      if (foamCount % 4 === 0) {
        sound.splash();
      }
      if (chance(0.3)) {
        emitParticles('bub', h.p, 1, {
          z: 0.1,
        });
      }
    }
    if (pet.foam.length >= 34) {
      say('Nice and foamy! Now tap Rinse.');
    }
  } else if (session.tool === 'rinse') {
    if (pet.activity !== 'bath') {
      return;
    }
    if (chance(dt * 24)) {
      emitParticles('drop', h.p.clone().add(vec3(0, 0.25, 0.1)), 1, {
        z: 0.1,
        vy: -0.4,
        g: 4,
      });
    }
    for (const f of [...pet.foam]) {
      if (f.getWorldPosition(vec3(0, 0, 0)).distanceTo(h.p) < 0.27) {
        f.parent.remove(f);
        pet.foam.splice(pet.foam.indexOf(f), 1);
        sound.splash();
        emitParticles('drop', h.p, 1, {
          z: 0.09,
          g: 4,
        });
      }
    }
    if (!pet.foam.length && foamCount >= 20) {
      foamCount = 0;
      pet.data.clean = 100;
      changeNeed(pet, 'joy', 6);
      pet.shake = 1.1;
      emitParticles('star', pet.headPos(), 8, {
        sp: 3,
      });
      sound.yay();
      earnCoins(REWARDS.bath.coins, 'bath');
      say(pet.data.name + ' is squeaky clean!');
      saveGame();
      setTimeout(() => {
        if (pet.activity === 'bath') {
          endBath();
          setMenu('pet');
        }
      }, 1500);
    }
  } else if (session.tool === 'brush') {
    changeNeed(pet, 'clean', dt * 9);
    changeNeed(pet, 'joy', dt * 3);
    pet.delight = Math.max(pet.delight, 0.6);
    if (chance(dt * 7)) {
      emitParticles('star', h.p, 1, {
        z: 0.11,
      });
    }
    pet.petted = clock.now + 1.2;
    if (pet.activity !== 'bath') {
      pet.activity = 'idle';
      pet.pose = 'sit';
    }
    earnCoins(REWARDS.br.coins, 'br' + pet.data.id, REWARDS.br.cooldownSeconds);
  }
}
