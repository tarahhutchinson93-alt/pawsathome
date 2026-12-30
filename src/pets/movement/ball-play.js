import { sound } from '../../audio/sound-effects.js';
import { REWARDS } from '../../config/rewards.js';
import { randomBetween, vec3 } from '../../core/helpers.js';
import { TAU, chance } from '../../core/units.js';
import { emitParticles } from '../../engine/particles.js';
import { camera3d } from '../../engine/renderer.js';
import { earnCoins } from '../../game/coins.js';
import { changeNeed, pets, say } from '../../game/session.js';
import { ballModels } from '../../game/spawning.js';
import { blocked, freeCell, navGrid } from '../../house/pathfinding.js';
import { currentPlaceKey, petsHere } from '../../house/travel.js';
import { OUTINGS } from '../../outings/destinations.js';
import { TOY_NAMES, discoverFavorite } from '../personality/nature.js';
import { saveGame } from '../../save/game-save.js';
import { finishScript, scripts, stopPetScript } from '../../scripting/script-runner.js';
import { props } from '../../state/props.js';
import { roomState } from '../../state/room-state.js';
import { session } from '../../state/session.js';

export function grabBall(pet) {
  if (props.ball.o === ballModels.snow) {
    const b = props.ball.o.position.clone();
    props.ball.on = false;
    props.ball.o.visible = false;
    emitParticles('snow', b, 12, {
      z: 0.12,
      g: 3,
      sp: 2,
    });
    sound.tone(300, 120, 0.1, 'triangle', 0.2);
    pet.hop(0.2);
    changeNeed(pet, 'joy', 6);
    earnCoins(REWARDS.snowballSnack.coins, 'snow', REWARDS.snowballSnack.cooldownSeconds);
    pet.set('idle', {
      pose: pet.model.cat ? 'groom' : 'sniff',
      t: 2.6,
    });
    say(
      pet.model.cat
        ? pet.data.name + ' got it! Now there’s snow on that paw.'
        : pet.data.name + ' caught it… and now where did it go?',
    );
    saveGame();
    return;
  }
  if (pet.model.cat) {
    const a = randomBetween(TAU);
    props.ball.v.set(Math.cos(a) * 2, 1.6, Math.sin(a) * 2);
    pet.hop(0.18);
    changeNeed(pet, 'joy', 3);
    sound.pop();
    pet.bats = (pet.bats || 0) + 1;
    emitParticles('star', props.ball.o.position, 1);
    if (pet.bats > 4) {
      pet.bats = 0;
      props.ball.on = false;
      endThrow(pet);
    }
  } else {
    props.ball.by = pet;
    pet.wag = 1;
    pet.go(randomBetween(0.5, -0.5), 1.95, true, () => {
      props.ball.by = null;
      props.ball.on = false;
      props.ball.o.position.copy(pet.headPos());
      props.ball.v.set(0, 0.6, 0.6);
      props.ball.rest = 1;
      endThrow(pet);
      pet.faceTo(camera3d.position.x, camera3d.position.z);
      pet.set('idle', {
        pose: 'sit',
        t: 4,
      });
    });
  }
}

export function endThrow(pet) {
  changeNeed(pet, 'energy', -3);
  if (pet.data.fav.toy === session.tool) {
    discoverFavorite(pet, 'toy', TOY_NAMES[session.tool]);
  }
  changeNeed(pet, 'joy', 10);
  pet.delight = 1;
  emitParticles('heart', pet.headPos(), 4);
  sound.voice(pet);
  earnCoins(REWARDS.fetchBall.coins, 'ball');
  say(
    pet.data.name +
      (pet.model.cat ? ' had a great time batting that.' : ' brought it back!') +
      ' Throw again?',
  );
  saveGame();
}
/* your chosen pet always plays; the others join in if they feel like it */

export /* your chosen pet always plays; the others join in if they feel like it */
function ballJoiners() {
  for (const pet of pets) {
    pet.join =
      pet.loc === currentPlaceKey() &&
      (pet === session.selectedPet ||
        (!pet.script &&
          !pet.leapArc &&
          pet.data.energy > 35 &&
          !pet.data.due &&
          chance(0.15 + pet.data.per.play * 0.6)));
  }
}

export function throwBall(at) {
  if (props.ball.by) {
    return;
  }
  for (const s of [...scripts]) {
    if (s.stage) {
      finishScript(s);
    }
  }
  ballJoiners();
  for (const p of pets) {
    if (p.join) {
      stopPetScript(p);
    }
  }
  props.ball.o.visible = true;
  props.ball.on = true;
  props.ball.rest = 0;
  const f = vec3(camera3d.position.x * 0.5, 1.1, 2.7);
  props.ball.o.position.copy(f);
  const dsc = session.tool === 'disc';
  const T = dsc ? 1.35 : 0.75;
  props.ball.g = dsc ? 2.4 : 9.8;
  props.ball.v.set((at.x - f.x) / T, (0 - f.y) / T + (props.ball.g / 2) * T, (at.z - f.z) / T);
  if (session.tool === 'duck') {
    sound.tone(900, 1500, 0.12, 'square', 0.06);
  } else {
    sound.pop();
  }
  petsHere().forEach((pet) => {
    if (!pet.join) {
      return;
    }
    if (pet.activity === 'walk' || pet.activity === 'idle') {
      pet.activity = 'idle';
      pet.pose = 'stand';
    }
    pet.bats = 0;
    pet.stalked = false;
    pet.stalkT = 0;
    if (!pet.model.cat && chance(0.6)) {
      setTimeout(() => sound.voice(pet), 200);
    }
  });
  say('Go get it!');
}

export function updateBall(dt) {
  const o = props.ball.o;
  if (!o.visible) {
    return;
  }
  if (props.ball.by) {
    const pet = props.ball.by;
    const h = vec3(0, 0, 0)
      .copy(pet.model.nose)
      .sub(vec3(...pet.model.B.head))
      .add(vec3(0, -pet.model.hs * 0.36, 0.07));
    pet.bones.head.localToWorld(h);
    o.position.copy(h);
    return;
  }
  props.ball.v.y -= (props.ball.g || 9.8) * dt;
  const dsc = o === ballModels.disc;
  const fl0 = dsc ? 0.03 : 0.12;
  o.position.addScaledVector(props.ball.v, dt);
  if (o.position.y < fl0) {
    o.position.y = fl0;
    if (dsc) {
      props.ball.g = 9.8;
    }
    if (o === ballModels.jingle && Math.abs(props.ball.v.y) > 0.4) {
      sound.tone(2400, 2300, 0.12, 'triangle', 0.05);
    }
    props.ball.v.y = Math.abs(props.ball.v.y) > 0.6 ? -props.ball.v.y * 0.55 : 0;
    props.ball.v.x *= 0.86;
    props.ball.v.z *= 0.86;
    if (props.ball.v.y > 0.8) {
      sound.tone(180, 120, 0.07, 'sine', 0.2);
    }
  }
  const X = session.place === 'yard' ? OUTINGS[session.outingKey].b.x1 + 0.5 : roomState.halfWidth - 0.35;
  const Z0 = session.place === 'yard' ? OUTINGS[session.outingKey].b.z0 - 0.3 : roomState.backZ + 0.3;
  if (navGrid && o.position.y < 0.5 && blocked(o.position.x, o.position.z) && session.place !== 'yard') {
    const q = freeCell(o.position.x, o.position.z);
    const a = q[0] - o.position.x;
    const b = q[1] - o.position.z;
    const l = Math.hypot(a, b) || 1;
    const sp1 = Math.hypot(props.ball.v.x, props.ball.v.z) * 0.5;
    o.position.x += (a / l) * Math.min(l, 0.06);
    o.position.z += (b / l) * Math.min(l, 0.06);
    props.ball.v.x = (a / l) * (sp1 + 0.3);
    props.ball.v.z = (b / l) * (sp1 + 0.3);
  }
  if (Math.abs(o.position.x) > X) {
    o.position.x = Math.sign(o.position.x) * X;
    props.ball.v.x *= -0.5;
  }
  if (o.position.z < Z0) {
    o.position.z = Z0;
    props.ball.v.z *= -0.5;
  }
  if (o.position.z > 2.5) {
    o.position.z = 2.5;
    props.ball.v.z *= -0.5;
  }
  if (dsc) {
    o.rotation.set(0, o.rotation.y + Math.hypot(props.ball.v.x, props.ball.v.z) * dt * 5, 0);
    return;
  }
  o.rotation.x += props.ball.v.z * dt * 7;
  o.rotation.z -= props.ball.v.x * dt * 7;
}
